import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { formatForFile } from '../../src/loader/moduleFormat.js';

const writeJson = (filePath: string, value: unknown) => {
  writeFileSync(filePath, JSON.stringify(value));
};

describe('formatForFile', () => {
  let root: string;
  let cjsRoot: string;

  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), 'ts-node-module-format-'));
    writeJson(join(root, 'package.json'), {
      name: 'esm-project',
      type: 'module',
    });

    const cjsPkg = join(root, 'node_modules/cjs-pkg');
    mkdirSync(join(cjsPkg, 'lib'), { recursive: true });
    writeJson(join(cjsPkg, 'package.json'), { name: 'cjs-pkg' });
    writeFileSync(join(cjsPkg, 'lib/mod.js'), 'exports.value = 1;\n');
    writeFileSync(join(cjsPkg, 'lib/mod.ts'), 'export const value = 1;\n');
    writeFileSync(join(cjsPkg, 'lib/mod.mts'), 'export const value = 1;\n');
    writeFileSync(join(cjsPkg, 'lib/mod.mjs'), 'export const value = 1;\n');

    const esmPkg = join(root, 'node_modules/esm-pkg');
    mkdirSync(esmPkg, { recursive: true });
    writeJson(join(esmPkg, 'package.json'), {
      name: 'esm-pkg',
      type: 'module',
    });
    writeFileSync(join(esmPkg, 'index.js'), 'export const value = 1;\n');
    writeFileSync(
      join(esmPkg, 'index.cjs'),
      'module.exports = { value: 1 };\n'
    );
    writeFileSync(join(esmPkg, 'index.cts'), 'export const value = 1;\n');

    const commonjsPkg = join(root, 'node_modules/commonjs-pkg');
    mkdirSync(commonjsPkg, { recursive: true });
    writeJson(join(commonjsPkg, 'package.json'), {
      name: 'commonjs-pkg',
      type: 'commonjs',
    });
    writeFileSync(join(commonjsPkg, 'index.js'), 'exports.value = 1;\n');

    const invalidTypePkg = join(root, 'node_modules/invalid-type-pkg');
    mkdirSync(invalidTypePkg, { recursive: true });
    writeJson(join(invalidTypePkg, 'package.json'), {
      name: 'invalid-type-pkg',
      type: 'esm',
    });
    writeFileSync(join(invalidTypePkg, 'index.js'), 'exports.value = 1;\n');

    const brokenPkg = join(root, 'node_modules/broken-pkg');
    mkdirSync(brokenPkg, { recursive: true });
    writeFileSync(join(brokenPkg, 'package.json'), '{');
    writeFileSync(join(brokenPkg, 'index.js'), 'exports.value = 1;\n');

    mkdirSync(join(root, 'tools/lib'), { recursive: true });
    writeJson(join(root, 'tools/package.json'), { name: 'tools' });
    writeFileSync(join(root, 'tools/lib/run.js'), 'exports.value = 1;\n');
    writeFileSync(join(root, 'tools/lib/run.ts'), 'export const value = 1;\n');

    mkdirSync(join(root, 'packages/ui'), { recursive: true });
    writeJson(join(root, 'packages/ui/package.json'), {
      name: 'ui',
      type: 'module',
    });
    writeFileSync(
      join(root, 'packages/ui/index.ts'),
      'export const value = 1;\n'
    );

    mkdirSync(join(root, 'src'), { recursive: true });
    writeFileSync(join(root, 'src/index.js'), 'export const value = 1;\n');
    writeFileSync(join(root, 'data.json'), '{}\n');
    writeFileSync(join(root, 'mod.wasm'), '');

    cjsRoot = mkdtempSync(join(tmpdir(), 'ts-node-module-format-cjs-'));
    writeJson(join(cjsRoot, 'package.json'), {
      name: 'cjs-project',
      type: 'commonjs',
    });
    mkdirSync(join(cjsRoot, 'packages/esm-tool'), { recursive: true });
    writeJson(join(cjsRoot, 'packages/esm-tool/package.json'), {
      name: 'esm-tool',
      type: 'module',
    });
    writeFileSync(
      join(cjsRoot, 'packages/esm-tool/index.js'),
      'export const value = 1;\n'
    );
  });

  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
    rmSync(cjsRoot, { recursive: true, force: true });
  });

  it('treats a package without type as commonjs without crossing the package scope', () => {
    expect(formatForFile(join(root, 'node_modules/cjs-pkg/lib/mod.js'))).toBe(
      'commonjs'
    );
  });

  it('keeps TypeScript files inside a typeless package on the commonjs side', () => {
    expect(formatForFile(join(root, 'node_modules/cjs-pkg/lib/mod.ts'))).toBe(
      'commonjs'
    );
  });

  it('respects explicit module type in nested packages', () => {
    expect(formatForFile(join(root, 'node_modules/esm-pkg/index.js'))).toBe(
      'module'
    );
  });

  it('respects explicit commonjs type in nested packages', () => {
    expect(
      formatForFile(join(root, 'node_modules/commonjs-pkg/index.js'))
    ).toBe('commonjs');
  });

  it('uses the enclosing project package type for project files', () => {
    expect(formatForFile(join(root, 'src/index.js'))).toBe('module');
  });

  it('stops at a nested project package.json that omits type', () => {
    expect(formatForFile(join(root, 'tools/lib/run.js'))).toBe('commonjs');
    expect(formatForFile(join(root, 'tools/lib/run.ts'))).toBe('commonjs');
  });

  it('uses a nested project package type instead of the repository root', () => {
    expect(formatForFile(join(root, 'packages/ui/index.ts'))).toBe('module');
    expect(formatForFile(join(cjsRoot, 'packages/esm-tool/index.js'))).toBe(
      'module'
    );
  });

  it('does not inherit the parent module type when type is invalid', () => {
    expect(
      formatForFile(join(root, 'node_modules/invalid-type-pkg/index.js'))
    ).toBe('commonjs');
  });

  it('fails when the nearest package.json cannot be parsed', () => {
    expect(() =>
      formatForFile(join(root, 'node_modules/broken-pkg/index.js'))
    ).toThrow();
  });

  it('lets extension override package type', () => {
    expect(formatForFile(join(root, 'node_modules/cjs-pkg/lib/mod.mts'))).toBe(
      'module'
    );
    expect(formatForFile(join(root, 'node_modules/cjs-pkg/lib/mod.mjs'))).toBe(
      'module'
    );
    expect(formatForFile(join(root, 'node_modules/esm-pkg/index.cts'))).toBe(
      'commonjs'
    );
    expect(formatForFile(join(root, 'node_modules/esm-pkg/index.cjs'))).toBe(
      'commonjs'
    );
  });

  it('keeps json, wasm, and native addons independent of package type', () => {
    expect(formatForFile(join(root, 'data.json'))).toBe('json');
    expect(formatForFile(join(root, 'mod.wasm'))).toBe('wasm');
    expect(formatForFile(join(root, 'native.node'))).toBe('addon');
  });

  it('defaults to commonjs when no package.json exists above the file', () => {
    const orphan = mkdtempSync(join(tmpdir(), 'ts-node-module-format-orphan-'));
    const filePath = join(orphan, 'loose.js');
    writeFileSync(filePath, 'exports.value = 1;\n');

    try {
      expect(formatForFile(filePath)).toBe('commonjs');
    } finally {
      rmSync(orphan, { recursive: true, force: true });
    }
  });
});
