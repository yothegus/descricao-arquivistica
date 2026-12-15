// scripts/instalar-exemplo.mjs
// Copia o plugin compilado para o cofre de exemplo (npm run exemplo), para abri-lo no Obsidian.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const destino = join(RAIZ, "exemplo", ".obsidian", "plugins", "descricao-arquivistica");
const arquivos = ["main.js", "manifest.json", "styles.css"];
const faltam = arquivos.filter((a) => !existsSync(join(RAIZ, a)));
if (faltam.length > 0) {
	console.error(`Falta ${faltam.join(", ")}: rode npm run build antes.`);
	process.exit(1);
}
mkdirSync(destino, { recursive: true });
for (const a of arquivos) copyFileSync(join(RAIZ, a), join(destino, a));
console.log(`Plugin copiado para ${destino}. Abra a pasta exemplo/ como cofre no Obsidian.`);
