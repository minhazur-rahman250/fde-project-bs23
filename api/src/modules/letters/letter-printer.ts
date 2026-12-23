import { readFile } from 'node:fs/promises';
import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import puppeteer, { type Browser } from 'puppeteer';
import { AppConfig } from '../../platform/config.js';
import { ApiError } from '../../platform/errors.js';
import { errorKind } from '../../platform/logger.js';
import { Semaphore } from './semaphore.js';

const PRINTS_AT_ONCE = 2;
const QUEUE_WAIT_MS = 10_000;
const PRINT_TIMEOUT_MS = 10_000;
const FONTS = new URL('../../../assets/fonts/', import.meta.url);

export const letterFailed = () => new ApiError(500, 'The letter could not be produced.');

/** Prints the text of a letter to PDF; tests replace it. */
export abstract class LetterPrinter {
  abstract print(text: string): Promise<Buffer>;
}

/** Prints with one shared Chromium, started on first use and restarted once when it fails. */
@Injectable()
export class ChromiumLetterPrinter extends LetterPrinter implements OnApplicationShutdown {
  private readonly slots = new Semaphore(PRINTS_AT_ONCE, QUEUE_WAIT_MS);
  private browser: Promise<Browser> | null = null;
  private css: Promise<string> | null = null;

  constructor(
    private readonly config: AppConfig,
    private readonly logger: PinoLogger,
  ) {
    super();
  }

  async print(text: string): Promise<Buffer> {
    const release = await this.slots.acquire();
    if (!release) {
      this.logger.error('letter queue timeout');
      throw letterFailed();
    }
    try {
      return await this.printWithRetry(await this.html(text));
    } finally {
      release();
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.dropBrowser(this.browser);
  }

  private async printWithRetry(html: string): Promise<Buffer> {
    for (let attempt = 1; ; attempt++) {
      const browser = (this.browser ??= this.launch());
      try {
        return await printPage(await browser, html);
      } catch (error) {
        this.logger.error({ error: errorKind(error), attempt }, 'letter print failed');
        await this.dropBrowser(browser);
        if (attempt === 2) throw letterFailed();
      }
    }
  }

  private launch(): Promise<Browser> {
    return puppeteer.launch({
      executablePath: this.config.chromiumPath,
      args: this.config.chromiumSandbox ? [] : ['--no-sandbox', '--disable-dev-shm-usage'],
    });
  }

  /** Closes a browser unless another print has already replaced it. */
  private async dropBrowser(browser: Promise<Browser> | null): Promise<void> {
    if (!browser || this.browser !== browser) return;
    this.browser = null;
    await browser.then((b) => b.close()).catch(() => undefined);
  }

  private async html(text: string): Promise<string> {
    this.css ??= loadCss();
    const [company = '', title = '', ...body] = text.split('\n').map(escapeHtml);
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<style>${await this.css}</style></head>
<body><h1>${company}</h1><h2>${title}</h2><p>${body.join('\n').trim()}</p></body></html>`;
  }
}

async function printPage(browser: Browser, html: string): Promise<Buffer> {
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(PRINT_TIMEOUT_MS);
    await page.setJavaScriptEnabled(false);
    // The page holds everything it needs, so nothing may be fetched from the network.
    await page.setRequestInterception(true);
    page.on('request', (request) => {
      const inline = /^(data|about):/.test(request.url());
      void (inline ? request.continue() : request.abort()).catch(() => undefined);
    });
    await page.setContent(html, { timeout: PRINT_TIMEOUT_MS });
    const pdf = await page.pdf({ format: 'A4', timeout: PRINT_TIMEOUT_MS });
    return Buffer.from(pdf);
  } finally {
    await page.close().catch(() => undefined);
  }
}

async function loadCss(): Promise<string> {
  const face = async (family: string, file: string) => {
    const data = await readFile(new URL(file, FONTS), 'base64');
    return `@font-face{font-family:"${family}";src:url(data:font/ttf;base64,${data})}`;
  };
  return [
    await face('Noto Sans', 'NotoSans-Regular.ttf'),
    await face('Noto Sans Bengali', 'NotoSansBengali-Regular.ttf'),
    '@page{margin:25mm}',
    'body{font:12pt/1.6 "Noto Sans","Noto Sans Bengali"}',
    'h1{font-size:18pt;font-weight:normal;margin:0}',
    'h2{font-size:14pt;font-weight:normal;margin:0 0 10mm}',
    'p{white-space:pre-line}',
  ].join('\n');
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (char) => ENTITIES[char]!);
