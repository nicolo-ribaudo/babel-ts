import { test } from "node:test";
import { strict as assert } from "node:assert";
import { transform } from "../src/index.js";

const presetTS = "@babel/preset-typescript";
const tsES5 = { compilerOptions: { module: "commonjs", target: "es5" } };

test("final source map references the original filename", async () => {
  // Both Babel and TS strip the directory in the map's `sources` field when
  // no project root is configured, so we use a basename here. The point of
  // the test is that the chain terminates on Babel's source (the original
  // input) rather than on TypeScript's view of Babel's output.
  const code = [
    'const greeting: string = "hello";',
    "function shout(s: string): string {",
    "  return s.toUpperCase();",
    "}",
    "console.log(shout(greeting));",
  ].join("\n");

  const result = await transform(
    {
      babelrc: false,
      configFile: false,
      filename: "example.ts",
      presets: [presetTS],
      plugins: ["@babel/plugin-transform-arrow-functions"],
    },
    tsES5,
    code,
  );

  assert.ok(result.map);
  assert.deepEqual(result.map.sources, ["example.ts"]);
  // The original TS source should appear in `sourcesContent` (Babel inlines
  // it when sourceMaps is on), which is a stronger signal that the chain
  // walked back to the original input rather than stopping at Babel's output.
  if (result.map.sourcesContent) {
    assert.match(result.map.sourcesContent[0], /const greeting: string/);
  }
});

test("threads an input source map through both stages", async () => {
  // A trivial 1-source identity-ish map: pretend that `code` originated
  // from `orig.ts`. The chain should preserve `orig.ts` in the final map.
  const inputMap = {
    version: 3,
    sources: ["orig.ts"],
    names: [],
    mappings: "AAAA",
    file: "input.ts",
  };

  const result = await transform(
    {
      babelrc: false,
      configFile: false,
      filename: "input.ts",
      presets: [presetTS],
    },
    tsES5,
    "const x: number = 1;\nconsole.log(x);",
    JSON.stringify(inputMap),
  );

  assert.ok(result.map);
  assert.deepEqual(result.map.sources, ["orig.ts"]);
});
