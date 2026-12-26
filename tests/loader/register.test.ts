import { execa } from 'execa';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const fixtureRoot = join(process.cwd(), 'tests/loader/fixture');

const writeFixture = () => {
  mkdirSync(join(fixtureRoot, 'src/lib'), { recursive: true });
  writeFileSync(
    join(fixtureRoot, 'package.json'),
    JSON.stringify({ name: 'loader-fixture', type: 'module', private: true })
  );
  const cjsPkgRoot = join(fixtureRoot, 'node_modules/cjs-pkg');
  mkdirSync(join(cjsPkgRoot, 'lib'), { recursive: true });
  writeFileSync(
    join(cjsPkgRoot, 'package.json'),
    JSON.stringify({
      name: 'cjs-pkg',
      version: '0.0.0',
      main: 'index.js',
    })
  );
  writeFileSync(
    join(cjsPkgRoot, 'index.js'),
    [
      "const mod = require('./lib/mod.js');",
      'exports.value = mod.value;',
      '',
    ].join('\n')
  );
  writeFileSync(join(cjsPkgRoot, 'lib/mod.js'), `exports.value = 'cjs-ok';\n`);
  const dualPkgRoot = join(fixtureRoot, 'node_modules/dual-pkg');
  mkdirSync(join(dualPkgRoot, 'lib'), { recursive: true });
  writeFileSync(
    join(dualPkgRoot, 'package.json'),
    JSON.stringify({
      name: 'dual-pkg',
      version: '0.0.0',
      exports: {
        '.': {
          import: './index.mjs',
          require: './index.cjs',
        },
      },
    })
  );
  writeFileSync(
    join(dualPkgRoot, 'index.mjs'),
    [
      "import cjs from './lib/value.js';",
      'export const value = cjs.value;',
      '',
    ].join('\n')
  );
  writeFileSync(
    join(dualPkgRoot, 'lib/value.js'),
    `exports.value = 'dual-ok';\n`
  );
  writeFileSync(
    join(dualPkgRoot, 'index.cjs'),
    `module.exports = { value: 'cjs-dual' };\n`
  );
  writeFileSync(
    join(fixtureRoot, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        rootDir: './src',
        outDir: './dist',
        sourceMap: true,
        experimentalDecorators: true,
        baseUrl: '.',
        paths: {
          '@lib/*': ['./src/lib/*'],
        },
      },
    })
  );
  writeFileSync(
    join(fixtureRoot, 'src/lib/value.ts'),
    `export const value = 'alias-ok';\n`
  );
  writeFileSync(
    join(fixtureRoot, 'src/dep.ts'),
    `export const dep = 'js-ext-ok';\n`
  );
  writeFileSync(
    join(fixtureRoot, 'src/decorated.ts'),
    [
      'function tagged(target: Function) {',
      '  (target as { tagged?: boolean }).tagged = true;',
      '}',
      '@tagged',
      'export class Box {}',
      '',
    ].join('\n')
  );
  mkdirSync(join(fixtureRoot, 'tools'), { recursive: true });
  writeFileSync(
    join(fixtureRoot, 'tools/package.json'),
    JSON.stringify({ name: 'tools' })
  );
  writeFileSync(
    join(fixtureRoot, 'tools/run.ts'),
    "export const value = 'nested-cjs-ok';\n"
  );
  mkdirSync(join(fixtureRoot, 'packages/ui'), { recursive: true });
  writeFileSync(
    join(fixtureRoot, 'packages/ui/package.json'),
    JSON.stringify({ name: 'ui', type: 'module' })
  );
  writeFileSync(
    join(fixtureRoot, 'packages/ui/index.ts'),
    "export const label = 'nested-esm-ok';\n"
  );
  writeFileSync(
    join(fixtureRoot, 'src/index.ts'),
    [
      "import { createRequire } from 'node:module';",
      "import { value } from '@lib/value';",
      "import { dep } from './dep.js';",
      "import { Box } from './decorated.js';",
      "import cjsPkg from 'cjs-pkg';",
      "import { value as dualValue } from 'dual-pkg';",
      "import { label } from '../packages/ui/index.js';",
      'const require = createRequire(import.meta.url);',
      "const nested = require('../tools/run.js') as { value: string };",
      'console.log(value);',
      'console.log(dep);',
      'console.log((Box as { tagged?: boolean }).tagged);',
      'console.log(cjsPkg.value);',
      'console.log(dualValue);',
      'console.log(nested.value);',
      'console.log(label);',
      '',
    ].join('\n')
  );
};

describe('sync loader', () => {
  beforeAll(() => {
    writeFixture();
  });

  it('resolves aliases, .js specifiers, and legacy decorators', async () => {
    const registerUrl = pathToFileURL(
      join(process.cwd(), 'dist/loader/register.js')
    ).href;
    const { stdout, stderr } = await execa(
      'node',
      [
        '--import',
        registerUrl,
        '--no-warnings',
        join(fixtureRoot, 'src/index.ts'),
      ],
      {
        cwd: fixtureRoot,
        env: {
          HPS_TS_NODE_PROJECT: 'tsconfig.json',
        },
      }
    );

    expect(stderr).toBe('');
    expect(stdout).toContain('alias-ok');
    expect(stdout).toContain('js-ext-ok');
    expect(stdout).toContain('true');
    expect(stdout).toContain('cjs-ok');
    expect(stdout).toContain('dual-ok');
    expect(stdout).toContain('nested-cjs-ok');
    expect(stdout).toContain('nested-esm-ok');
  });
});
