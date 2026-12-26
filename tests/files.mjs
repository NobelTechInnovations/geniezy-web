/** The site's own source files, for tests that look at every page. */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
export const read = (file) => readFileSync(path.join(ROOT, file), 'utf8');
export const files = (dir) => readdirSync(path.join(ROOT, dir), { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name.endsWith('.js'))
  .map((f) => path.relative(ROOT, path.join(f.parentPath, f.name)));
