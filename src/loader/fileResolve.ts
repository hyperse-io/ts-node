import { statSync } from 'node:fs';
import { extname, join } from 'node:path';

const JS_TO_TS: Record<string, string[]> = {
  '.js': ['.ts', '.tsx', '.js', '.jsx'],
  '.jsx': ['.tsx', '.jsx'],
  '.mjs': ['.mts', '.mjs'],
  '.cjs': ['.cts', '.cjs'],
};

const BARE_EXTENSIONS = [
  '.ts',
  '.tsx',
  '.mts',
  '.cts',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.node',
];

const isFile = (filePath: string) => {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
};

const isDirectory = (filePath: string) => {
  try {
    return statSync(filePath).isDirectory();
  } catch {
    return false;
  }
};

/**
 * Resolve a filesystem path to an existing source file.
 * `.js` / `.mjs` / `.cjs` specifiers prefer the matching TypeScript source.
 */
export function resolveExistingFile(filePath: string): string | undefined {
  const ext = extname(filePath).toLowerCase();
  const mapped = JS_TO_TS[ext];

  if (mapped) {
    const stem = filePath.slice(0, -ext.length);
    for (const candidate of mapped) {
      const resolved = stem + candidate;
      if (isFile(resolved)) {
        return resolved;
      }
    }
  }

  if (isFile(filePath)) {
    return filePath;
  }

  if (!ext) {
    for (const candidate of BARE_EXTENSIONS) {
      const resolved = filePath + candidate;
      if (isFile(resolved)) {
        return resolved;
      }
    }
  }

  if (isDirectory(filePath)) {
    for (const candidate of BARE_EXTENSIONS) {
      const resolved = join(filePath, `index${candidate}`);
      if (isFile(resolved)) {
        return resolved;
      }
    }
  }

  return undefined;
}
