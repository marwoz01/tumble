// three >= 0.186 ships build/three.cjs, which calls process.emitWarning (a Node API) when it loads.
// @react-three/fiber's native entry loads three through require(), so Metro picks that file.
// React Native's `process` is only { env }, so without this no-op the app crashes on startup.
// Must stay the first import in index.ts.
type ProcessWithWarning = { emitWarning?: (...args: unknown[]) => void };

const proc = (globalThis as { process?: ProcessWithWarning }).process;
if (proc && typeof proc.emitWarning !== 'function') {
  proc.emitWarning = () => undefined;
}

export {};
