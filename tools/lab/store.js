// Run folder: gzipped JSON lines, split into numbered files below a size limit.

import { gzipSync } from 'node:zlib';
import { appendFileSync, existsSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const MAX_FILE_BYTES = 18 * 1024 * 1024; // keeps every file below 20 MB
const BLOCK_CHARS = 4 * 1024 * 1024;

// Lines are gathered into blocks; each block is one gzip member appended to
// the current file (a file of several members is still one valid .gz file).
export class JsonlGzWriter {
  constructor(dir, base, maxBytes = MAX_FILE_BYTES) {
    this.dir = dir;
    this.base = base;
    this.maxBytes = maxBytes;
    this.files = [];
    this.pending = [];
    this.pendingChars = 0;
    this.lines = 0;
    this.currentBytes = 0;
  }

  add(line) {
    this.pending.push(line);
    this.pendingChars += line.length + 1;
    this.lines += 1;
    if (this.pendingChars >= BLOCK_CHARS) this.flush();
  }

  name(number) {
    return this.base + '-' + String(number).padStart(4, '0') + '.jsonl.gz';
  }

  flush() {
    if (this.pending.length === 0) return;
    const block = gzipSync(this.pending.join('\n') + '\n', { level: 9 });
    this.pending = [];
    this.pendingChars = 0;
    if (this.files.length === 0) {
      this.files.push(this.base + '.jsonl.gz');
      writeFileSync(join(this.dir, this.files[0]), '');
    } else if (this.currentBytes + block.length > this.maxBytes) {
      if (this.files.length === 1) {
        // A second file is needed: the first one gets its number too.
        renameSync(join(this.dir, this.files[0]), join(this.dir, this.name(1)));
        this.files[0] = this.name(1);
      }
      this.files.push(this.name(this.files.length + 1));
      writeFileSync(join(this.dir, this.files[this.files.length - 1]), '');
      this.currentBytes = 0;
    }
    appendFileSync(join(this.dir, this.files[this.files.length - 1]), block);
    this.currentBytes += block.length;
  }

  // Returns [{ file, bytes }] and the number of lines written.
  close() {
    this.flush();
    return {
      lines: this.lines,
      files: this.files.map((file) => ({ file, bytes: existsSync(join(this.dir, file)) ? statSync(join(this.dir, file)).size : 0 })),
    };
  }
}
