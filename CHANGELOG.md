# @hyperse/ts-node

## 1.3.2

### Patch Changes

- [`e123763`](https://github.com/hyperse-io/ts-node/commit/e1237635eeb3590bfe4d4920ffcbb01020bb938d) Thanks [@tianyingchun](https://github.com/tianyingchun)! - fix: harden loader hooks for native addons, dependency resolution, non-TS aliases, import attributes, uncaught exception handlers, encoded file URLs, and tsconfig path-mapping fallback

## 1.3.1

### Patch Changes

- [`d3378b6`](https://github.com/hyperse-io/ts-node/commit/d3378b62aca78d09b4cb58d33ea5b15aa8b88d86) Thanks [@tianyingchun](https://github.com/tianyingchun)! - Fix module format detection so it stops at the nearest package.json boundary; packages without an explicit `type` are treated as CommonJS and no longer inherit a parent project's `"type": "module"`.

## 1.3.0

### Minor Changes

- [`a70a243`](https://github.com/hyperse-io/ts-node/commit/a70a243affa157c9aa524d510602ad2a77db1c0f) Thanks [@tianyingchun](https://github.com/tianyingchun)! - Replace `@swc-node/register` with in-process `registerHooks()` and `@swc/core`. Requires Node.js >= 22.15.0.

## 1.2.0

### Minor Changes

- [`352d978`](https://github.com/hyperse-io/ts-node/commit/352d978ef8ae6177a3e69f6ae2426b4589564142) Thanks [@tianyingchun](https://github.com/tianyingchun)! - Support tsconfig without `baseUrl` (TypeScript 6.0), normalize inherited preset `baseUrl`, and default `TsConfig.getCompilerOptions()` resolution to the tsconfig directory.

## 1.1.0

### Minor Changes

- [`3147ed0`](https://github.com/hyperse-io/ts-node/commit/3147ed080bfe002852a2b18443b851c051c838c9) Thanks [@tianyingchun](https://github.com/tianyingchun)! - update dependencies and improve tsconfig handling

## 1.0.3

### Patch Changes

- [`951d679`](https://github.com/hyperse-io/ts-node/commit/951d679b0e320008c717aea75176dd3bb856f6e6) Thanks [@tianyingchun](https://github.com/tianyingchun)! - fix swc-node `SWC_NODE_PROJECT` compatibility

## 1.0.2

### Patch Changes

- [`cea8af7`](https://github.com/hyperse-io/ts-node/commit/cea8af71a40f8ca46a378b9c15b5f94190f4f9b1) Thanks [@tianyingchun](https://github.com/tianyingchun)! - Fix tsconfig resolution

## 1.0.1

### Patch Changes

- [#13](https://github.com/hyperse-io/ts-node/pull/13) [`21708c5`](https://github.com/hyperse-io/ts-node/commit/21708c5eaabe496d447f8cd9a4d9918cb601bc35) Thanks [@tianyingchun](https://github.com/tianyingchun)! - rename to `@hyperse/ts-node` change kernal to `swc/node`
