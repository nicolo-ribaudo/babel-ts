import { test } from "node:test";
import { strict as assert } from "node:assert";
import { transform } from "../src/index.js";
import { runInVM } from "./_vm.js";

const tsES5 = { compilerOptions: { module: "commonjs", target: "es5" } };

// Ordered newest → oldest by ECMAScript spec year. Iteratively turning on
// the first N entries simulates the gradual migration the README describes:
// the newest features move to Babel first, the older ones stay on TS until
// you get around to them.
const PLUGINS = [
  "@babel/plugin-transform-numeric-separator", // ES2021
  "@babel/plugin-transform-optional-chaining", // ES2020
  "@babel/plugin-transform-nullish-coalescing-operator", // ES2020
  "@babel/plugin-transform-spread", // ES2015
  "@babel/plugin-transform-template-literals", // ES2015
  "@babel/plugin-transform-arrow-functions", // ES2015
  "@babel/plugin-transform-block-scoping", // ES2015
];

const input = `\
const big: number = 1_000_000;
const data: { inner?: { value: number } } = { inner: { value: 42 } };
const fallback: number = data.inner?.value ?? -1;
const arr: number[] = [1, 2, 3];
const greet = (name: string): string => \`Hello, \${name}!\`;
const more: number[] = [...arr, 4];
console.log(greet("World"));
console.log(big);
console.log(fallback);
console.log(more.join(","));
`;

const expected = "Hello, World!\n1000000\n42\n1,2,3,4\n";

for (let n = 0; n <= PLUGINS.length; n++) {
  const enabled = PLUGINS.slice(0, n);
  const label =
    n === 0
      ? "no Babel transforms (TS does everything)"
      : `${n} plugin${n === 1 ? "" : "s"}, newest first up to ${enabled[n - 1]}`;

  test(`gradual migration — ${label}`, async () => {
    const result = await transform(
      {
        babelrc: false,
        configFile: false,
        presets: ["@babel/preset-typescript"],
        plugins: enabled,
      },
      tsES5,
      input,
    );
    const stdout = runInVM(result.code, `gradual-migration-${n}`);
    assert.equal(stdout, expected);
  });
}
