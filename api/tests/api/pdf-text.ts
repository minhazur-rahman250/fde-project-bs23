import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

/**
 * Reads the text of a PDF made by Chromium. For joined Bangla letters the file holds the exact
 * characters as "ActualText"; common npm readers ignore that and give the letters out of order.
 */
export function pdfText(pdf: Buffer): string {
  const objects = readObjects(pdf);
  const fonts = new Map<string, Map<string, string>>();
  for (const { head } of objects.values()) {
    const resources = /\/Font\s*<<(.*?)>>/s.exec(head)?.[1] ?? '';
    for (const [, name, id] of resources.matchAll(/\/(\w+) (\d+) 0 R/g)) {
      const cmapId = /\/ToUnicode (\d+) 0 R/.exec(objects.get(id!)?.head ?? '')?.[1];
      fonts.set(name!, readCmap(objects.get(cmapId ?? '')?.stream ?? ''));
    }
  }
  const pages = [...objects.values()].filter(({ stream }) => /\bBT\b/.test(stream));
  return pages.map(({ stream }) => readPage(stream, fonts)).join('\n');
}

/** What pdftotext reads, or null when it is not installed: a second opinion on the text. */
export function pdftotext(pdf: Buffer): string | null {
  try {
    execFileSync('pdftotext', ['-v'], { stdio: 'ignore' });
  } catch (error) {
    // Some versions end with a code above 0 for -v; only a missing program counts as not installed.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
  }
  const folder = mkdtempSync(join(tmpdir(), 'letter-'));
  try {
    const file = join(folder, 'letter.pdf');
    writeFileSync(file, pdf);
    return execFileSync('pdftotext', ['-enc', 'UTF-8', file, '-']).toString('utf8');
  } finally {
    rmSync(folder, { recursive: true });
  }
}

interface PdfObject {
  head: string;
  stream: string;
}

function readObjects(pdf: Buffer): Map<string, PdfObject> {
  const raw = pdf.toString('latin1');
  const objects = new Map<string, PdfObject>();
  for (const match of raw.matchAll(/(?:^|\n)(\d+) 0 obj\s(.*?)(?:stream\r?\n|endobj)/gs)) {
    const start = match.index + match[0].length;
    const compressed = match[0].endsWith('endobj') ? null : pdf.subarray(start);
    const length = Number(/\/Length (\d+)/.exec(match[2]!)?.[1] ?? 0);
    const deflated = /FlateDecode/.test(match[2]!);
    const bytes = compressed?.subarray(0, length);
    const stream = bytes ? (deflated ? inflateSync(bytes) : bytes).toString('latin1') : '';
    objects.set(match[1]!, { head: match[2]!, stream });
  }
  return objects;
}

const utf16 = (hex: string) => Buffer.from(hex, 'hex').swap16().toString('utf16le');

function readCmap(cmap: string): Map<string, string> {
  const characters = new Map<string, string>();
  for (const [, block] of cmap.matchAll(/beginbfchar(.*?)endbfchar/gs)) {
    for (const [, glyph, text] of block!.matchAll(/<(\w+)>\s*<(\w+)>/g)) {
      characters.set(glyph!.toUpperCase(), utf16(text!));
    }
  }
  for (const [, block] of cmap.matchAll(/beginbfrange(.*?)endbfrange/gs)) {
    for (const [, from, to, text] of block!.matchAll(/<(\w+)>\s*<(\w+)>\s*<(\w+)>/g)) {
      const first = parseInt(text!, 16);
      for (let i = 0; i <= parseInt(to!, 16) - parseInt(from!, 16); i++) {
        const glyph = (parseInt(from!, 16) + i).toString(16).toUpperCase().padStart(4, '0');
        characters.set(glyph, String.fromCharCode(first + i));
      }
    }
  }
  return characters;
}

function readPage(stream: string, fonts: Map<string, Map<string, string>>): string {
  let text = '';
  let font = new Map<string, string>();
  let exact = false;
  let line: string | undefined;
  const tokens =
    /\/(\w+) [\d.]+ Tf|\/ActualText\s*<(\w+)>\s*>>\s*BDC|\b(EMC)\b|([\d.-]+) Tm|<([0-9A-Fa-f]+)>/g;
  for (const [, fontName, actual, endMark, height, glyphs] of stream.matchAll(tokens)) {
    if (fontName) font = fonts.get(fontName) ?? font;
    else if (actual) {
      text += utf16(actual.replace(/^FEFF/i, ''));
      exact = true;
    } else if (endMark) exact = false;
    else if (height) {
      // One line is printed in several pieces, one per font; a new height is a new line.
      if (line !== undefined && height !== line) text += '\n';
      line = height;
    } else if (glyphs && !exact) {
      for (const glyph of glyphs.toUpperCase().match(/.{4}/g) ?? []) text += font.get(glyph) ?? '?';
    }
  }
  return text;
}
