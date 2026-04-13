import { test } from "node:test";
import { strict as assert } from "node:assert";
import { transform } from "../src/index.js";

const tsES5 = { compilerOptions: { module: "commonjs", target: "es5" } };

test("Babel strips TS types; TS then lowers to ES5", async () => {
  const result = await transform(
    { babelrc: false, configFile: false, presets: ["@babel/preset-typescript"] },
    tsES5,
    'const x: number = 42;\nconsole.log("x=" + x);',
  );

  assert.doesNotMatch(result.code, /:\s*number/);
  assert.match(result.code, /\bvar\s+x\b/);
  assert.doesNotMatch(result.code, /\bconst\b/);
});

test("Babel transforms run before TS sees the code", async () => {
  const result = await transform(
    {
      babelrc: false,
      configFile: false,
      presets: ["@babel/preset-typescript"],
      plugins: ["@babel/plugin-transform-arrow-functions"],
    },
    tsES5,
    "const f: () => number = () => 1;\nconsole.log(f());",
  );

  assert.match(result.code, /function\s*\(/);
  assert.doesNotMatch(result.code, /=>/);
  assert.doesNotMatch(result.code, /:\s*\(\)\s*=>\s*number/);
});

test("forces isolatedModules on TS even if compilerOptions omits it", async () => {
  const result = await transform(
    { babelrc: false, configFile: false, presets: ["@babel/preset-typescript"] },
    tsES5,
    "export type Foo = number;\nexport const bar = 1;\nconsole.log(bar);",
  );

  assert.match(result.code, /exports\.bar/);
  assert.doesNotMatch(result.code, /Foo/);
});

test("strips the trailing sourceMappingURL comment", async () => {
  const result = await transform(
    { babelrc: false, configFile: false, presets: ["@babel/preset-typescript"] },
    tsES5,
    "console.log(1);",
  );

  assert.doesNotMatch(result.code, /sourceMappingURL/);
});

test("returns a non-null source map by default", async () => {
  const result = await transform(
    { babelrc: false, configFile: false, presets: ["@babel/preset-typescript"] },
    tsES5,
    "console.log(1);",
  );

  assert.ok(result.map, "expected map to be non-null");
  assert.equal(result.map.version, 3);
});

// The array-spread-divergence fixture covers this end-to-end; these two
// tests pin down exactly *what* differs in the generated JS depending on
// whether Babel or TypeScript is the one lowering array spread.
const arraySpreadInput =
  "const a: number[] = [1, 2];\nconsole.log([...a, 3].join(','));";

test("array spread transformed by Babel", async () => {
  const result = await transform(
    {
      babelrc: false,
      configFile: false,
      presets: ["@babel/preset-typescript"],
      plugins: ["@babel/plugin-transform-spread"],
    },
    tsES5,
    arraySpreadInput,
  );

  // Babel emits `[].concat(...)`. TS, if it had done the lowering, would
  // have used its `__spreadArray` helper instead.
  assert.match(result.code, /\[\]\.concat\(/);
  assert.doesNotMatch(result.code, /__spreadArray/);
  assert.doesNotMatch(result.code, /\.\.\./);
});

test("array spread ignored by Babel, transformed by TypeScript", async () => {
  const result = await transform(
    {
      babelrc: false,
      configFile: false,
      presets: ["@babel/preset-typescript"],
    },
    tsES5,
    arraySpreadInput,
  );

  // Babel left the spread alone (no transform plugin), so TS target es5
  // lowered it with its own `__spreadArray` helper.
  assert.match(result.code, /__spreadArray/);
  assert.doesNotMatch(result.code, /\[\]\.concat\(/);
  assert.doesNotMatch(result.code, /\.\.\./);
});
