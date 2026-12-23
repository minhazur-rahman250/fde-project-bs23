import console from 'node:console';
import { readdirSync, readFileSync } from 'node:fs';
import process from 'node:process';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = 200;
const assets = new URL('../dist/assets/', import.meta.url);

const bytes = readdirSync(assets)
  .filter((name) => /\.(js|css)$/.test(name))
  .reduce((sum, name) => sum + gzipSync(readFileSync(new URL(name, assets))).length, 0);
const size = (bytes / 1024).toFixed(1);

console.log(`Code and styles: ${size} KB compressed (limit ${LIMIT_KB} KB).`);
if (bytes > LIMIT_KB * 1024) process.exit(1);
