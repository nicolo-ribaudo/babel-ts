import vm from "node:vm";

// Executes CommonJS-shaped code in a fresh vm context, captures `console.log`,
// and returns the captured output (with a trailing newline when non-empty).
export function runInVM(code, label) {
  const logs = [];
  const ctx = {
    console: {
      log: (...args) => {
        logs.push(args.map((a) => String(a)).join(" "));
      },
    },
    module: { exports: {} },
    exports: {},
  };
  ctx.global = ctx;
  vm.createContext(ctx);
  try {
    vm.runInContext(code, ctx, { filename: `${label}.js` });
  } catch (err) {
    throw new Error(`execution failed for ${label}: ${err.message}`);
  }
  return logs.join("\n") + (logs.length ? "\n" : "");
}
