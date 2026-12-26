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
    isValidFileUrl(parentURL) &&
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

  // Dependencies inside node_modules must resolve with Node's native rules.
  // Applying the consumer project's tsconfig paths to them can hijack a
  // package's own imports (and native addons such as sharp's .node binding).
  if (
    context.parentURL &&
    isValidFileUrl(context.parentURL) &&
    isNodeModulesPath(fileURLToPath(context.parentURL))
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
      if (isTransformableFile(resolved)) {
        return toResolvedUrl(resolved);
      }
      if (rewritten === specifier) {
        return nextResolve(specifier, context);
      }
      // An alias matched a non-TypeScript file (.json, .node, .js, ...).
      // Return the URL directly so Node chooses the right loader; do not set
      // `format: "commonjs"` (that makes Node compile addons as JavaScript)
      // and do not pass a file URL back to nextResolve (CJS treats it as a
      // bare package name and fails with MODULE_NOT_FOUND).
      return {
        url: pathToFileURL(resolved).href,
        shortCircuit: true,
      };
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
