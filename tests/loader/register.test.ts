import { execa } from 'execa';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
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
  const scopedPkgRoot = join(fixtureRoot, 'node_modules/@lib/value');
  mkdirSync(scopedPkgRoot, { recursive: true });
  writeFileSync(
    join(scopedPkgRoot, 'package.json'),
    JSON.stringify({
      name: '@lib/value',
      version: '0.0.0',
      main: 'index.js',
    })
  );
  writeFileSync(
    join(scopedPkgRoot, 'index.js'),
    `exports.value = 'dependency-ok';\n`
  );
  const aliasPkgRoot = join(fixtureRoot, 'node_modules/alias-pkg');
  mkdirSync(aliasPkgRoot, { recursive: true });
  writeFileSync(
    join(aliasPkgRoot, 'package.json'),
    JSON.stringify({
      name: 'alias-pkg',
      version: '0.0.0',
      main: 'index.js',
    })
  );
  writeFileSync(
    join(aliasPkgRoot, 'index.js'),
    "exports.value = require('@lib/value').value;\n"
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
          '@data': ['./src/data.json'],
          '@addon': ['./tools/fake.node'],
          '@addonNoExt': ['./tools/fake'],
        },
      },
    })
  );
  writeFileSync(join(fixtureRoot, 'src/data.json'), '{"answer":42}\n');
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
  writeFileSync(join(fixtureRoot, 'tools/fake.node'), 'not-a-node-addon');
  writeFileSync(
    join(fixtureRoot, 'src/uncaught.ts'),
    [
      "process.on('uncaughtException', (error) => {",
      "  console.log('app-handler:' + (error as Error).message);",
      '  process.exit(0);',
      '});',
      'setTimeout(() => {',
      "  throw new Error('boom');",
      '}, 0);',
      '',
    ].join('\n')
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
      "import jsonData from './data.json' with { type: 'json' };",
      "import aliasJsonData from '@data' with { type: 'json' };",
      "import aliasPkg from 'alias-pkg';",
      'const require = createRequire(import.meta.url);',
      "const nested = require('../tools/run.js') as { value: string };",
      "const cjsAliasJson = require('@data') as { answer: number };",
      'try {',
      "  require('../tools/fake.node');",
      "  console.log('addon-unexpected-ok');",
      '} catch (error) {',
      "  console.log((error as NodeJS.ErrnoException).code ?? 'addon-no-code');",
      '}',
      'try {',
      "  require('@addon');",
      "  console.log('alias-addon-unexpected-ok');",
      '} catch (error) {',
      "  console.log('alias-addon:' + ((error as NodeJS.ErrnoException).code ?? 'no-code'));",
      '}',
      'try {',
      "  require('@addonNoExt');",
      "  console.log('alias-addon-no-ext-unexpected-ok');",
      '} catch (error) {',
      "  console.log('alias-addon-no-ext:' + ((error as NodeJS.ErrnoException).code ?? 'no-code'));",
      '}',
      'console.log(value);',
      'console.log(dep);',
      'console.log((Box as { tagged?: boolean }).tagged);',
      'console.log(cjsPkg.value);',
      'console.log(dualValue);',
      'console.log(nested.value);',
      'console.log(label);',
      "console.log('json-direct:' + jsonData.answer);",
      "console.log('json-alias:' + aliasJsonData.answer);",
      "console.log('json-cjs-alias:' + cjsAliasJson.answer);",
      "console.log('dependency-alias:' + aliasPkg.value);",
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
    // Native addons must reach Node's native addon loader rather than being
    // compiled as JavaScript by the hook.
    expect(stdout).toContain('ERR_DLOPEN_FAILED');
    expect(stdout).toContain('alias-addon:ERR_DLOPEN_FAILED');
    expect(stdout).toContain('alias-addon-no-ext:ERR_DLOPEN_FAILED');
    expect(stdout).toContain('json-direct:42');
    expect(stdout).toContain('json-alias:42');
    expect(stdout).toContain('json-cjs-alias:42');
    // The dependency's own import of '@lib/value' must not be rewritten by the
    // consumer project's tsconfig paths alias.
    expect(stdout).toContain('dependency-alias:dependency-ok');
  });

  it('does not replace the application uncaughtException handler', async () => {
    const registerUrl = pathToFileURL(
      join(process.cwd(), 'dist/loader/register.js')
    ).href;
    const { stdout, stderr } = await execa(
      'node',
      [
        '--import',
        registerUrl,
        '--no-warnings',
        join(fixtureRoot, 'src/uncaught.ts'),
      ],
      {
        cwd: fixtureRoot,
        env: {
          HPS_TS_NODE_PROJECT: 'tsconfig.json',
        },
      }
    );

    expect(stderr).toBe('');
    expect(stdout).toContain('app-handler:boom');
  });

  it('falls back to Node resolution when tsconfig.json is missing', async () => {
    const registerUrl = pathToFileURL(
      join(process.cwd(), 'dist/loader/register.js')
    ).href;
    const root = mkdtempSync(join(tmpdir(), 'ts-node-no-tsconfig-'));
    try {
      mkdirSync(join(root, 'src'), { recursive: true });
      writeFileSync(
        join(root, 'package.json'),
        JSON.stringify({ name: 'no-tsconfig', type: 'module', private: true })
      );
      writeFileSync(
        join(root, 'src/dep.ts'),
        "export const value = 'no-tsconfig-ok';\n"
      );
      writeFileSync(
        join(root, 'src/index.ts'),
        "import { value } from './dep';\nconsole.log(value);\n"
      );

      const { stdout, stderr } = await execa(
        'node',
        ['--import', registerUrl, '--no-warnings', join(root, 'src/index.ts')],
        {
          cwd: root,
          env: {
            HPS_TS_NODE_PROJECT: 'tsconfig.json',
          },
        }
      );

      expect(stderr).toBe('');
      expect(stdout).toContain('no-tsconfig-ok');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('resolves aliases when the project path contains spaces or non-ASCII characters', async () => {
    const registerUrl = pathToFileURL(
      join(process.cwd(), 'dist/loader/register.js')
    ).href;
    const parent = mkdtempSync(join(tmpdir(), 'ts-node-encoded-'));
    const root = join(parent, 'ts node 项目');
    try {
      mkdirSync(join(root, 'src/lib'), { recursive: true });
      writeFileSync(
        join(root, 'package.json'),
        JSON.stringify({ name: 'encoded-path', type: 'module', private: true })
      );
      writeFileSync(
        join(root, 'tsconfig.json'),
        JSON.stringify({
          compilerOptions: {
            target: 'ES2022',
            module: 'ESNext',
            rootDir: './src',
            outDir: './dist',
            baseUrl: '.',
            paths: {
              '@lib/*': ['./src/lib/*'],
            },
          },
        })
      );
      writeFileSync(
        join(root, 'src/lib/value.ts'),
        "export const value = 'encoded-alias-ok';\n"
      );
      writeFileSync(
        join(root, 'src/index.ts'),
        "import { value } from '@lib/value';\nconsole.log(value);\n"
      );

      const { stdout, stderr } = await execa(
        'node',
        ['--import', registerUrl, '--no-warnings', join(root, 'src/index.ts')],
        {
          cwd: tmpdir(),
          env: {
            HPS_TS_NODE_PROJECT: 'tsconfig.json',
          },
        }
      );

      expect(stderr).toBe('');
      expect(stdout).toContain('encoded-alias-ok');
    } finally {
      rmSync(parent, { recursive: true, force: true });
    }
  });

  it('resolves aliases when tsconfig omits rootDir and outDir', async () => {
    const registerUrl = pathToFileURL(
      join(process.cwd(), 'dist/loader/register.js')
    ).href;
    const root = mkdtempSync(join(tmpdir(), 'ts-node-partial-tsconfig-'));
    try {
      mkdirSync(join(root, 'src/lib'), { recursive: true });
      writeFileSync(
        join(root, 'package.json'),
        JSON.stringify({
          name: 'partial-tsconfig',
          type: 'module',
          private: true,
        })
      );
      writeFileSync(
        join(root, 'tsconfig.json'),
        JSON.stringify({
          compilerOptions: {
            baseUrl: '.',
            paths: {
              '@lib/*': ['./src/lib/*'],
            },
          },
        })
      );
      writeFileSync(
        join(root, 'src/lib/value.ts'),
        "export const value = 'partial-alias-ok';\n"
      );
      writeFileSync(
        join(root, 'src/index.ts'),
        "import { value } from '@lib/value';\nconsole.log(value);\n"
      );

      const { stdout, stderr } = await execa(
        'node',
        ['--import', registerUrl, '--no-warnings', join(root, 'src/index.ts')],
        {
          cwd: root,
          env: {
            HPS_TS_NODE_PROJECT: 'tsconfig.json',
          },
        }
      );

      expect(stderr).toBe('');
      expect(stdout).toContain('partial-alias-ok');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('fails instead of dropping aliases when tsconfig.json is invalid', async () => {
    const registerUrl = pathToFileURL(
      join(process.cwd(), 'dist/loader/register.js')
    ).href;
    const root = mkdtempSync(join(tmpdir(), 'ts-node-broken-tsconfig-'));
    try {
      mkdirSync(join(root, 'src/lib'), { recursive: true });
      writeFileSync(
        join(root, 'package.json'),
        JSON.stringify({
          name: 'broken-tsconfig',
          type: 'module',
          private: true,
        })
      );
      writeFileSync(join(root, 'tsconfig.json'), '{\n');
      writeFileSync(
        join(root, 'src/lib/value.ts'),
        "export const value = 'should-not-load';\n"
      );
      writeFileSync(
        join(root, 'src/index.ts'),
        "import { value } from '@lib/value';\nconsole.log(value);\n"
      );

      const result = await execa(
        'node',
        ['--import', registerUrl, '--no-warnings', join(root, 'src/index.ts')],
        {
          cwd: root,
          reject: false,
          env: {
            HPS_TS_NODE_PROJECT: 'tsconfig.json',
          },
        }
      );

      expect(result.exitCode).not.toBe(0);
      expect(result.stderr).toContain('Invalid tsconfig.json');
      expect(result.stdout).not.toContain('should-not-load');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
