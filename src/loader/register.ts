import { registerHooks } from 'node:module';
import { load, resolve } from './esm.js';

registerHooks({ resolve, load });
