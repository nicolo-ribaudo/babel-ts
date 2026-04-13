import babel from "@babel/core";
import ts from "typescript";
import remapping from "@jridgewell/remapping";

const SOURCE_MAPPING_URL_RE = /\n?\/\/# sourceMappingURL=[^\n]*\s*$/;

export async function transform(babelConfig, tsConfig, code, inputSourceMap) {
  if (typeof code !== "string") {
    throw new TypeError("`code` must be a string");
  }

  const babelOptions = {
    filename: "input.ts",
    ...babelConfig,
    sourceMaps: true,
    inputSourceMap:
      inputSourceMap == null ? undefined : JSON.parse(inputSourceMap),
  };
  const sourceFilename = babelOptions.filename;

  const babelResult = await babel.transformAsync(code, babelOptions);
  if (!babelResult || babelResult.code == null) {
    throw new Error("Babel produced no output");
  }

  const tsCompilerOptions = {
    ...(tsConfig?.compilerOptions ?? {}),
    isolatedModules: true,
    sourceMap: true,
    inlineSourceMap: false,
    inlineSources: false,
  };

  const tsResult = ts.transpileModule(babelResult.code, {
    compilerOptions: tsCompilerOptions,
    fileName: sourceFilename,
  });

  // TODO: Figure out if we can just make TS not append this comment
  const outputCode = tsResult.outputText.replace(SOURCE_MAPPING_URL_RE, "");

  let outputMap = null;
  if (tsResult.sourceMapText) {
    const tsMap = JSON.parse(tsResult.sourceMapText);
    if (babelResult.map) {
      let chained = false;
      const remapped = remapping(tsMap, () => {
        if (chained) return null;
        chained = true;
        return babelResult.map;
      });
      outputMap = { ...remapped };
    } else {
      outputMap = tsMap;
    }
  } else if (babelResult.map) {
    outputMap = babelResult.map;
  }

  return { code: outputCode, map: outputMap };
}
