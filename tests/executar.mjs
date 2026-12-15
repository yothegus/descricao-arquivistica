// tests/executar.mjs
// Executa os testes: compila cada um com a API do Obsidian simulada, roda em Node com relógio fixo
// e compara a saída com a de referência em tests/saidas. Uso: npm test [-- --atualizar] [nome...]
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { TESTES } from "./lista.mjs";

const PASTA_TESTES = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(PASTA_TESTES, "..");
const COMPILADOS = join(RAIZ, ".testes");
const SAIDAS = join(PASTA_TESTES, "saidas");

const argumentos = process.argv.slice(2);
const atualizar = argumentos.includes("--atualizar");
const filtro = argumentos.filter((a) => !a.startsWith("--"));
const selecionados = filtro.length > 0 ? TESTES.filter((t) => filtro.includes(t.nome)) : TESTES;

// SAIDA_TESTES: pasta fixa para guardar os arquivos gerados (EAD, EAC, modelos) e validá-los depois.
const fixa = process.env.SAIDA_TESTES;
const temporaria = fixa !== undefined && fixa !== "" ? resolve(fixa) : mkdtempSync(join(tmpdir(), "descricao-arquivistica-"));
mkdirSync(temporaria, { recursive: true });
mkdirSync(COMPILADOS, { recursive: true });
mkdirSync(SAIDAS, { recursive: true });

/** Saída comparável em qualquer sistema: sem a pasta temporária e com quebras \n. */
function normalizar(texto) {
	return texto.replace(/\r\n/g, "\n").split(temporaria).join("<saida>").split(temporaria.replace(/\\/g, "/")).join("<saida>");
}

function primeiraDiferenca(esperado, obtido) {
	const a = esperado.split("\n");
	const b = obtido.split("\n");
	for (let i = 0; i < Math.max(a.length, b.length); i++) {
		if (a[i] !== b[i]) return `linha ${i + 1}\n  esperado: ${a[i] ?? "(fim)"}\n  obtido:   ${b[i] ?? "(fim)"}`;
	}
	return "";
}

let falhas = 0;
for (const t of selecionados) {
	const saida = join(COMPILADOS, `${t.nome}.cjs`);
	try {
		await build({
			entryPoints: [join(PASTA_TESTES, `${t.nome}.ts`)],
			bundle: true,
			platform: "node",
			format: "cjs",
			outfile: saida,
			loader: { ".md": "text" },
			external: ["jsdom"],
			alias: { obsidian: join(PASTA_TESTES, "apoio", `${t.mock ?? "mock-obsidian"}.ts`) },
			logLevel: "error",
		});
	} catch {
		console.log(`FALHA ${t.nome}: não compilou`);
		falhas++;
		continue;
	}
	const args = (t.args ?? []).map((a) => {
		if (!a.startsWith("@")) return join(PASTA_TESTES, a);
		const pasta = join(temporaria, a.slice(1));
		mkdirSync(pasta, { recursive: true });
		return pasta;
	});
	const r = spawnSync(process.execPath, ["--require", join(PASTA_TESTES, "apoio", "data-fixa.cjs"), saida, ...args], {
		cwd: RAIZ,
		encoding: "utf8",
		timeout: 120000,
		env: { ...process.env, TZ: "America/Sao_Paulo" },
	});
	const obtido = normalizar(r.stdout ?? "");
	const referencia = join(SAIDAS, `${t.nome}.txt`);
	if (r.status !== 0) {
		console.log(`FALHA ${t.nome}: saiu com código ${r.status}`);
		console.log((obtido + (r.stderr ?? "")).split("\n").slice(-15).join("\n"));
		falhas++;
		continue;
	}
	if (!atualizar && !existsSync(referencia) && process.env.CI) {
		console.log(`FALHA ${t.nome}: falta a saída de referência tests/saidas/${t.nome}.txt`);
		falhas++;
		continue;
	}
	if (atualizar || !existsSync(referencia)) {
		writeFileSync(referencia, obtido);
		console.log(`ok   ${t.nome} (saída de referência gravada)`);
		continue;
	}
	const esperado = readFileSync(referencia, "utf8").replace(/\r\n/g, "\n");
	if (esperado === obtido) {
		console.log(`ok   ${t.nome}`);
	} else {
		console.log(`FALHA ${t.nome}: saída diferente da referência (${primeiraDiferenca(esperado, obtido)})`);
		falhas++;
	}
}

if (fixa === undefined || fixa === "") rmSync(temporaria, { recursive: true, force: true });
console.log(`\n${selecionados.length - falhas} de ${selecionados.length} testes passaram.`);
process.exit(falhas === 0 ? 0 : 1);
