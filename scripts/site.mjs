// Builds the public site: the engine plus the small sample, and nothing else from public/.
import { cpSync, readdirSync, writeFileSync } from "node:fs";
import { build } from "vite";

process.env.VITE_NO_COURSE = "1";
await build({ build: { outDir: "dist-site", emptyOutDir: true } });
cpSync("public/sample", "dist-site/sample", { recursive: true });
writeFileSync("dist-site/.nojekyll", "");

const odd = readdirSync("dist-site").filter((f) => ![".nojekyll", "assets", "index.html", "sample"].includes(f));
if (odd.length) throw new Error(`Unexpected files in the public build: ${odd.join(", ")}`);
