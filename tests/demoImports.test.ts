import { expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// The README gifs are rendered by webpack, which only appends an extension to
// a relative import. TypeScript and Bun also map "./x.js" to "x.ts", so a
// typecheck or a Bun build passes on a path that breaks the render.
const demoSources = join(import.meta.dirname, "..", "docs", "remotion", "src");

// resolve.extensions in @remotion/bundler, plus the path exactly as written.
const webpackSuffixes = ["", ".ts", ".tsx", ".web.js", ".js", ".jsx", ".mjs", ".cjs"];

test("webpack finds every file the README demo imports", () => {
  const scanner = new Bun.Transpiler({ loader: "tsx" });
  const relativeImports = readdirSync(demoSources).flatMap((file) =>
    scanner
      .scanImports(readFileSync(join(demoSources, file), "utf-8"))
      .filter(({ path }) => path.startsWith("."))
      .map(({ path }) => ({ file, path })),
  );

  const missing = relativeImports.filter(
    ({ path }) => !webpackSuffixes.some((suffix) => existsSync(join(demoSources, path + suffix))),
  );

  expect(relativeImports).not.toBeEmpty();
  expect(missing).toEqual([]);
});
