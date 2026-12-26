import { dirname, extname, join } from 'node:path';
import type { Options } from '@swc/core';
import { searchProjectDir } from '../tool/searchProjectDir.js';
import { TsConfig } from '../tsconfig/index.js';

const TARGETS = new Set([
  'es3',
  'es5',
  'es2015',
  'es2016',
  'es2017',
  'es2018',
  'es2019',
  'es2020',
  'es2021',
  'es2022',
  'es2023',
  'es2024',
]);

const toSwcTarget = (
  target?: string
): NonNullable<Options['jsc']>['target'] => {
  const normalized = (target ?? 'es2020').toLowerCase();
  if (normalized === 'esnext' || normalized === 'latest') {
    return 'es2024';
  }
  if (TARGETS.has(normalized)) {
    return normalized as NonNullable<Options['jsc']>['target'];
  }
  return 'es2020';
};

const readCompilerOptions = (filename: string) => {
  const projectCwd =
    searchProjectDir({ cwd: dirname(filename) }) ?? process.cwd();
  const tsConfigPath = join(
    projectCwd,
    process.env['HPS_TS_NODE_PROJECT'] ?? 'tsconfig.json'
  );

  try {
    return new TsConfig(tsConfigPath).getCompilerOptions(dirname(tsConfigPath));
  } catch {
    return undefined;
  }
};

/**
 * Build a minimal SWC config from the nearest tsconfig.
 */
export function createSwcOptions(
  filename: string,
  format: 'commonjs' | 'module'
): Options {
  const compilerOptions = readCompilerOptions(filename);
  const ext = extname(filename).toLowerCase();
  const tsx = ext === '.tsx' || ext === '.jsx';
  const jsx = compilerOptions?.jsx;
  const automaticJsx = jsx === 'react-jsx' || jsx === 'react-jsxdev';

  return {
    filename,
    sourceMaps: compilerOptions?.inlineSourceMap
      ? 'inline'
      : (compilerOptions?.sourceMap ?? true),
    jsc: {
      parser: {
        syntax: 'typescript',
        tsx,
        decorators: true,
      },
      target: toSwcTarget(compilerOptions?.target),
      transform: {
        legacyDecorator: Boolean(compilerOptions?.experimentalDecorators),
        decoratorMetadata: Boolean(compilerOptions?.emitDecoratorMetadata),
        useDefineForClassFields: compilerOptions?.useDefineForClassFields,
        react: tsx
          ? {
              runtime: automaticJsx ? 'automatic' : 'classic',
              pragma: compilerOptions?.jsxFactory,
              pragmaFrag: compilerOptions?.jsxFragmentFactory,
              importSource: compilerOptions?.jsxImportSource,
            }
          : undefined,
      },
      keepClassNames: true,
      // SWC removes `with { type: 'json' }` / `assert { ... }` by default,
      // which breaks native ESM JSON imports in transformed TypeScript files.
      experimental: {
        keepImportAssertions: true,
      },
    },
    module: {
      type: format === 'commonjs' ? 'commonjs' : 'es6',
    },
  };
}
