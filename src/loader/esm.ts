import { readFileSync } from 'node:fs';
import {
  isBuiltin,
  type LoadHookSync,
  type ResolveHookSync,
} from 'node:module';
import { dirname, isAbsolute, resolve as resolvePath } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { transformSync } from '@swc/core';
import { HpsSpecifierLoader } from '../tool/HpsSpecifierLoader.js';
import { isValidFileUrl } from '../tool/normalizeUrl.js';
import { resolveExistingFile } from './fileResolve.js';
import {
  formatForFile,
  isNodeModulesPath,
  isTransformableFile,
} from './moduleFormat.js';
import { createSwcOptions } from './swcOptions.js';

const toResolvedUrl = (filePath: string) => {
  const format = formatForFile(filePath);
  return {
    url: pathToFileURL(filePath).href,
    format,
    shortCircuit: true as const,
  };
};

const toFilePath = (specifier: string, parentURL?: string) => {
  if (isValidFileUrl(specifier)) {
    return fileURLToPath(specifier);
  }

  if (isAbsolute(specifier)) {
    return specifier;
  }

  if (
    parentURL &&
    (specifier.startsWith('./') ||
      specifier.startsWith('../') ||
      specifier.startsWith('.\\') ||
      specifier.startsWith('..\\'))
  ) {
    return resolvePath(dirname(fileURLToPath(parentURL)), specifier);
  }

  return undefined;
};

export const resolve: ResolveHookSync = (specifier, context, nextResolve) => {
  if (
    specifier.startsWith('node:') ||
    specifier.startsWith('data:') ||
    isBuiltin(specifier)
  ) {
    return nextResolve(specifier, context);
  }

  // Resolve tsconfig paths against the importing project first.
  const rewritten = new HpsSpecifierLoader(
    specifier,
    context.parentURL
  ).resolve();

  const filePath = toFilePath(rewritten, context.parentURL);
  if (filePath) {
    const resolved = resolveExistingFile(filePath);
    if (resolved) {
      return toResolvedUrl(resolved);
    }
  }

  const result = nextResolve(rewritten, context);
  if (result.url.startsWith('file:')) {
    const resolvedPath = fileURLToPath(result.url);
    if (isTransformableFile(resolvedPath)) {
      return {
        ...result,
        format: formatForFile(resolvedPath),
        shortCircuit: true,
      };
    }
  }

  return result;
};

export const load: LoadHookSync = (url, context, nextLoad) => {
  if (!url.startsWith('file:')) {
    return nextLoad(url, context);
  }

  const filename = fileURLToPath(url);
  if (isNodeModulesPath(filename) || !isTransformableFile(filename)) {
    return nextLoad(url, context);
  }

  const format =
    context.format === 'commonjs' || context.format === 'module'
      ? context.format
      : formatForFile(filename) === 'commonjs'
        ? 'commonjs'
        : 'module';

  const source = readFileSync(filename, 'utf8');
  const compiled = transformSync(source, createSwcOptions(filename, format));

  return {
    format,
    source: compiled.code,
    shortCircuit: true,
  };
};
