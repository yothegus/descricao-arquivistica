// scripts/gerar-exemplo.mjs
// Regrava as notas do cofre de exemplo a partir de scripts/gerar-exemplo.ts (npm run exemplo:gerar).
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const saida = join(RAIZ, ".testes", "gerar-exemplo.cjs");
mkdirSync(dirname(saida), { recursive: true });
await build({
	entryPoints: [join(RAIZ, "scripts", "gerar-exemplo.ts")],
	bundle: true,
	platform: "node",
	format: "cjs",
	outfile: saida,
	loader: { ".md": "text" },
	alias: { obsidian: join(RAIZ, "tests", "apoio", "mock-obsidian.ts") },
	logLevel: "error",
});
const { gerarExemplo } = createRequire(import.meta.url)(saida);
for (const a of gerarExemplo()) {
	const destino = join(RAIZ, "exemplo", a.caminho);
	mkdirSync(dirname(destino), { recursive: true });
	writeFileSync(destino, a.texto);
}
console.log("Notas do cofre de exemplo regravadas em exemplo/.");
