---
'@hyperse/ts-node': patch
---

Fix module format detection so it stops at the nearest package.json boundary; packages without an explicit `type` are treated as CommonJS and no longer inherit a parent project's `"type": "module"`.
