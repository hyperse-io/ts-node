import { registerHooks } from 'node:module';
import { load, resolve } from './esm.js';

process.on('uncaughtException', (err) => {
  console.error(err);
  process.exit(1);
});

registerHooks({ resolve, load });
