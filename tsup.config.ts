import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: {
      main: "src/main/main.ts"
    },
    platform: "node",
    target: "node18",
    format: ["cjs"],
    shims: false,
    sourcemap: true,
    splitting: false,
    clean: false,
    dts: false,
    outDir: "dist/main",
    external: ["electron"],
    minify: false
  },
  {
    entry: {
      preload: "src/preload.ts"
    },
    platform: "node",
    target: "node18",
    format: ["cjs"],
    sourcemap: true,
    splitting: false,
    clean: false,
    dts: false,
    outDir: "dist/preload",
    external: ["electron"],
    minify: false
  },
  {
    entry: {
      index: "src/renderer/index.ts"
    },
    platform: "browser",
    target: "es2020",
    format: ["esm"],
    sourcemap: true,
    splitting: false,
    clean: false,
    dts: false,
    outDir: "dist/renderer",
    minify: false,
    outExtension: () => ({ js: ".js" })
  }
]);
