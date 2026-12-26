import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { normalizeParentUrl } from '../../src/tool/normalizeUrl.js';

describe('normalizeUrl', () => {
  it('should return the correct parent url for posix platform', () => {
    if (process.platform === 'win32') {
      return;
    }

    const parentUrls: string[] = [
      'file:///Users/tianyingchun/Documents/hyperse-io/ts-node/tests/cli-test-program.ts',
      'file:///Users/tianyingchun/Documents/hyperse-io/ts-node/src/index.ts',
      '@test/project-a',
      './src/index.ts',
    ];

    const expectedUrls: string[] = [
      '/Users/tianyingchun/Documents/hyperse-io/ts-node/tests/cli-test-program.ts',
      '/Users/tianyingchun/Documents/hyperse-io/ts-node/src/index.ts',
      '@test/project-a',
      './src/index.ts',
    ];

    parentUrls.forEach((url, index) => {
      expect(normalizeParentUrl(url)).toBe(expectedUrls[index]);
    });
  });

  it('should return the correct parent url for windows platform', () => {
    if (process.platform !== 'win32') {
      return;
    }

    const parentUrls: string[] = [
      'file:///C:/Users/tianyingchun/Documents/hyperse-io/ts-node/tests/cli-test-program.ts',
      'file:///C:/Users/tianyingchun/Documents/hyperse-io/ts-node/src/index.ts',
    ];

    const expectedUrls: string[] = [
      'C:\\Users\\tianyingchun\\Documents\\hyperse-io\\ts-node\\tests\\cli-test-program.ts',
      'C:\\Users\\tianyingchun\\Documents\\hyperse-io\\ts-node\\src\\index.ts',
    ];

    parentUrls.forEach((url, index) => {
      expect(normalizeParentUrl(url)).toBe(expectedUrls[index]);
    });
  });

  it('decodes percent-encoded file URLs', () => {
    const root = mkdtempSync(join(tmpdir(), 'ts-node-url-'));
    try {
      const filePath = join(root, 'ts node 节点', 'src', 'index.ts');
      expect(normalizeParentUrl(pathToFileURL(filePath).href)).toBe(filePath);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
