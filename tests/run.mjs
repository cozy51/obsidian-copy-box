// Bundles the tests with a stand-in for the Obsidian API, then runs them with Node's test runner.
import { spawnSync } from "node:child_process";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const folder = fileURLToPath(new URL(".", import.meta.url));
const root = join(folder, "..");
// Inside node_modules, so the bundles can load jsdom from this project and git ignores them.
const output = await mkdtemp(join(root, "node_modules", ".copy-box-tests-"));
try {
  const entryPoints = (await readdir(folder)).filter(name => name.endsWith(".test.ts")).map(name => join(folder, name));
  await build({
    entryPoints, outdir: output, outExtension: { ".js": ".mjs" }, bundle: true, format: "esm", platform: "node",
    external: ["jsdom", "@codemirror/*"], alias: { obsidian: join(folder, "obsidian-stub.ts") }, logLevel: "warning",
  });
  const files = (await readdir(output)).map(name => join(output, name));
  process.exitCode = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit" }).status ?? 1;
} finally {
  await rm(output, { recursive: true, force: true });
}
