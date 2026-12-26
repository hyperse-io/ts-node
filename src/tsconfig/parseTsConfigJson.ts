/**
 * Parse tsconfig JSONC (comments and trailing commas).
 * `get-tsconfig` swallows parse errors and returns an empty config, so the
 * loader uses this to reject a damaged file instead of dropping `paths`.
 */
export function parseTsConfigJson(raw: string): unknown {
  return JSON.parse(stripJsonc(raw.replace(/^\uFEFF/, '')));
}

const stripJsonc = (input: string): string => {
  let output = '';
  let index = 0;
  let inString = false;

  while (index < input.length) {
    const char = input[index];

    if (inString) {
      output += char;
      if (char === '\\') {
        output += input[index + 1] ?? '';
        index += 2;
        continue;
      }
      if (char === '"') {
        inString = false;
      }
      index += 1;
      continue;
    }

    if (char === '"') {
      inString = true;
      output += char;
      index += 1;
      continue;
    }

    if (char === '/' && input[index + 1] === '/') {
      index += 2;
      while (index < input.length && input[index] !== '\n') {
        index += 1;
      }
      continue;
    }

    if (char === '/' && input[index + 1] === '*') {
      index += 2;
      while (
        index < input.length &&
        !(input[index] === '*' && input[index + 1] === '/')
      ) {
        index += 1;
      }
      index += 2;
      continue;
    }

    output += char;
    index += 1;
  }

  return output.replace(/,(\s*[}\]])/g, '$1');
};
