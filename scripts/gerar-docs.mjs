// scripts/gerar-docs.mjs
// Regrava docs/esquema.md a partir do esquema (npm run docs).
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const saida = join(RAIZ, ".testes", "doc-esquema.cjs");
mkdirSync(dirname(saida), { recursive: true });
await build({
	entryPoints: [join(RAIZ, "scripts", "doc-esquema.ts")],
	bundle: true,
	platform: "node",
	format: "cjs",
	outfile: saida,
	loader: { ".md": "text" },
	alias: { obsidian: join(RAIZ, "tests", "apoio", "mock-obsidian.ts") },
	logLevel: "error",
});
const { gerarDocEsquema } = createRequire(import.meta.url)(saida);
writeFileSync(join(RAIZ, "docs", "esquema.md"), gerarDocEsquema());
console.log("docs/esquema.md atualizado.");
