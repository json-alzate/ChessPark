#!/usr/bin/env node
// Empaqueta el bot del navegador: node tools/runner-playtest/bot.mjs  ->  tools/runner-playtest/.build/runner-bot.js
import { build } from 'esbuild';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
await build({ entryPoints: [join(here, 'browser-bot.ts')], bundle: true, platform: 'browser', format: 'iife', outfile: join(here, '.build', 'runner-bot.js'), logLevel: 'error', tsconfig: join(here, 'tsconfig.json') });
console.log(join(here, '.build', 'runner-bot.js'));
