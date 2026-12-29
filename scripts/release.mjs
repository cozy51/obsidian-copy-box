// Collects the files to attach to a GitHub release in release/<version>/.
import { copyFile, mkdir, readFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const json = async name => JSON.parse(await readFile(join(root, name), "utf8"));
const { version, minAppVersion } = await json("manifest.json");
if ((await json("package.json")).version !== version) throw new Error("package.json と manifest.json のバージョンが違います。");
if ((await json("versions.json"))[version] !== minAppVersion) throw new Error("versions.json に " + version + " がありません。");

const output = join(root, "release", version);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of ["main.js", "manifest.json", "styles.css"]) await copyFile(join(root, name), join(output, name));
console.log("release/" + version + "/ に main.js、manifest.json、styles.css を生成しました。");
