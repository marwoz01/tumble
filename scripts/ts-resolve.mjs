// Lets Node run the TypeScript sources directly (node --experimental-strip-types):
// resolves extensionless relative imports like `./rules` to `./rules.ts`.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { register } from 'node:module';

if (!globalThis.__tumbleResolve) {
  globalThis.__tumbleResolve = true;
  register(import.meta.url);
}

export async function resolve(specifier, context, next) {
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
    const url = new URL(`${specifier}.ts`, context.parentURL);
    if (existsSync(fileURLToPath(url))) return next(url.href, context);
  }
  return next(specifier, context);
}
