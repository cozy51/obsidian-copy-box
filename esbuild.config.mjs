import { build } from "esbuild";
import { readFile } from "node:fs/promises";

const lezerPackages = ["common", "highlight", "markdown"];
const licenses = await Promise.all(lezerPackages.map(async name => {
  const license = await readFile(new URL(`./node_modules/@lezer/${name}/LICENSE`, import.meta.url), "utf8");
  return `@lezer/${name}\n${license.trim()}`;
}));

await build({
  entryPoints: ["main.ts"],
  outfile: "main.js",
  bundle: true,
  external: ["obsidian", "@codemirror/language", "@codemirror/state", "@codemirror/view"],
  format: "cjs",
  platform: "browser",
  target: "es2020",
  logLevel: "info",
  banner: { js: "/*! Built from main.ts using npm run build.\n\n" + licenses.join("\n\n") + "\n*/" },
});
