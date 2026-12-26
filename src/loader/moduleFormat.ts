import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';

const packageTypeCache = new Map<string, 'module' | 'commonjs' | undefined>();

const readPackageType = (
  packageJsonPath: string
): 'module' | 'commonjs' | undefined => {
  if (packageTypeCache.has(packageJsonPath)) {
    return packageTypeCache.get(packageJsonPath);
  }

  try {
    const parsed = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as {
      type?: string;
    };
    const type =
      parsed.type === 'module' || parsed.type === 'commonjs'
        ? parsed.type
        : undefined;
    packageTypeCache.set(packageJsonPath, type);
    return type;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      packageTypeCache.set(packageJsonPath, undefined);
      return undefined;
    }
    throw error;
  }
};

const findPackageType = (
  filePath: string
): 'module' | 'commonjs' | undefined => {
  let dir = dirname(filePath);

  while (true) {
    const packageJsonPath = join(dir, 'package.json');
    if (existsSync(packageJsonPath)) {
      // The nearest package.json defines the package scope. Node treats a
      // missing `type` field as CommonJS; never keep walking past it into a
      // parent project that may declare `"type": "module"`.
      return readPackageType(packageJsonPath) ?? 'commonjs';
    }

    const parent = dirname(dir);
    if (parent === dir) {
      return undefined;
    }
    dir = parent;
  }
};

/**
 * Decide the Node module format for a resolved file.
 */
export function formatForFile(
  filePath: string
): 'addon' | 'builtin' | 'commonjs' | 'module' | 'json' | 'wasm' {
  const ext = extname(filePath).toLowerCase();

  if (ext === '.node') {
    return 'addon';
  }
  if (ext === '.json') {
    return 'json';
  }
  if (ext === '.wasm') {
    return 'wasm';
  }
  if (ext === '.cts' || ext === '.cjs') {
    return 'commonjs';
  }
  if (ext === '.mts' || ext === '.mjs') {
    return 'module';
  }

  return findPackageType(filePath) === 'module' ? 'module' : 'commonjs';
}

export function isTransformableFile(filePath: string): boolean {
  return ['.ts', '.tsx', '.mts', '.cts', '.jsx'].includes(
    extname(filePath).toLowerCase()
  );
}

export function isNodeModulesPath(filePath: string): boolean {
  return (
    filePath.includes('/node_modules/') || filePath.includes('\\node_modules\\')
  );
}
