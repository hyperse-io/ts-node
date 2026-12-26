import { fileURLToPath } from 'node:url';

/**
 * Normalize the parentUrl to the correct path.
 * - `posix`: /Users/tianyingchun/Documents/hyperse-io/ts-node/tests/cli-test-program.ts
 * - `windows`: C:\\Users\\tianyingchun\\Documents\\hyperse-io\\ts-node\\tests\\cli-test-program.ts
 * @param parentUrl - The parentUrl to normalize.
 * - posix: 'file:///Users/tianyingchun/Documents/hyperse-io/ts-node/src/index.ts'
 * - windows: 'file:///C:/Users/tianyingchun/Documents/hyperse-io/ts-node/src/index.ts'
 * @returns The normalized parentUrl.
 */
export function normalizeParentUrl(parentUrl: string): string {
  if (!isValidFileUrl(parentUrl)) {
    return parentUrl;
  }

  // fileURLToPath decodes percent-encoding; URL.pathname does not on Node.
  return fileURLToPath(parentUrl);
}

export function isValidFileUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString);
    return url.protocol === 'file:';
  } catch {
    return false;
  }
}
