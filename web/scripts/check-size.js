import console from 'node:console';
import { readdirSync, readFileSync } from 'node:fs';
import process from 'node:process';
import { gzipSync } from 'node:zlib';

// NFR-WEB-02: all JavaScript and CSS together, after gzip.
const LIMIT_KB = 200;
const assets = new URL('../dist/assets/', import.meta.url);

const bytes = readdirSync(assets)
  .filter((name) => /\.(js|css)$/.test(name))
  .reduce((sum, name) => sum + gzipSync(readFileSync(new URL(name, assets))).length, 0);
const size = (bytes / 1024).toFixed(1);

if (bytes > LIMIT_KB * 1024) {
  console.error(`The app is ${size} KB after gzip; the limit is ${LIMIT_KB} KB.`);
  process.exit(1);
}
console.log(`The app is ${size} KB after gzip (limit ${LIMIT_KB} KB).`);
