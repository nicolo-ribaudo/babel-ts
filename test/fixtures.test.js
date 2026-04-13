import { test } from "node:test";
import { strict as assert } from "node:assert";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { transform } from "../src/index.js";
import { runInVM } from "./_vm.js";

const OVERWRITE = process.env.OVERWRITE === "true";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, "..");
const fixturesDir = join(__dirname, "fixtures");

function listFixtures() {
  return readdirSync(fixturesDir).filter((entry) =>
    statSync(join(fixturesDir, entry)).isDirectory(),
  );
}

function compileTsOnly(input, tsConfig) {
  const tsResult = ts.transpileModule(input, {
    compilerOptions: {
      ...(tsConfig.compilerOptions ?? {}),
      isolatedModules: true,
    },
    fileName: "input.ts",
  });
  // Drop the trailing sourceMappingURL comment, same as transform() does.
  return tsResult.outputText.replace(/\n?\/\/# sourceMappingURL=[^\n]*\s*$/, "");
}

function checkOrWrite(filePath, actual, label) {
  if (OVERWRITE) {
    // Always end with a single trailing newline.
    writeFileSync(filePath, actual.replace(/\n*$/, "\n"));
    return;
  }
  const expected = readFileSync(filePath, "utf8").replace(/\n+$/, "");
  assert.equal(actual.replace(/\n+$/, ""), expected, label);
}

for (const name of listFixtures()) {
  test(`fixture: ${name}`, async () => {
    const dir = join(fixturesDir, name);
    const input = readFileSync(join(dir, "input.ts"), "utf8");
    const babelConfig = JSON.parse(
      readFileSync(join(dir, "babel.config.json"), "utf8"),
    );
    const tsConfig = JSON.parse(
      readFileSync(join(dir, "ts.config.json"), "utf8"),
    );

    babelConfig.cwd = projectRoot;
    babelConfig.filename = babelConfig.filename ?? "input.ts";

    const pipeline = await transform(babelConfig, tsConfig, input);
    const tsOnlyCode = compileTsOnly(input, tsConfig);

    // 1. Generated JS matches the checked-in expected file. Lets a reviewer
    //    see exactly what each pipeline emits, and locks behavior so a
    //    regression in either pipeline shows up here.
    checkOrWrite(
      join(dir, "out.babel-ts.js"),
      pipeline.code,
      `Babel+TS transpiled output diverged from ${name}/out.babel-ts.js`,
    );
    checkOrWrite(
      join(dir, "out.ts-only.js"),
      tsOnlyCode,
      `TS-only transpiled output diverged from ${name}/out.ts-only.js`,
    );

    // 2. Both transpiled programs, when executed, produce the same stdout
    //    as out.txt — even though the JS itself differs.
    const pipelineOutput = runInVM(pipeline.code, `${name}-babel-then-ts`);
    const tsOnlyOutput = runInVM(tsOnlyCode, `${name}-ts-only`);

    if (OVERWRITE) {
      // Both pipelines must agree at runtime; we'd never want to bake a
      // mismatch into out.txt. Assert before overwriting.
      assert.equal(
        pipelineOutput,
        tsOnlyOutput,
        `Babel+TS and TS-only produced different stdout for ${name}; ` +
          "refusing to overwrite out.txt",
      );
      writeFileSync(join(dir, "out.txt"), pipelineOutput);
      return;
    }

    const expected = readFileSync(join(dir, "out.txt"), "utf8");
    assert.equal(
      pipelineOutput,
      expected,
      `Babel+TS execution diverged from ${name}/out.txt`,
    );
    assert.equal(
      tsOnlyOutput,
      expected,
      `TS-only execution diverged from ${name}/out.txt`,
    );
    assert.equal(pipelineOutput, tsOnlyOutput);
  });
}
