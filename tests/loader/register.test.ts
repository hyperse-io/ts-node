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
  writeFileSync(
    join(fixtureRoot, 'src/index.ts'),
    [
      "import { value } from '@lib/value';",
      "import { dep } from './dep.js';",
      "import { Box } from './decorated.js';",
      'console.log(value);',
      'console.log(dep);',
      'console.log((Box as { tagged?: boolean }).tagged);',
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
  });
});
