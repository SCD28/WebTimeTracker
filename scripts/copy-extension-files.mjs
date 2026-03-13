import { cp, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(currentDirectory, '..');
const distDirectory = resolve(projectRoot, 'dist');

await mkdir(distDirectory, { recursive: true });
await cp(resolve(projectRoot, 'manifest.json'), resolve(distDirectory, 'manifest.json'), {
  force: true
});
await cp(resolve(projectRoot, 'assets'), resolve(distDirectory, 'assets'), {
  recursive: true,
  force: true
});
