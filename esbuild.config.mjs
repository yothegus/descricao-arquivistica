// esbuild.config.mjs
import esbuild from "esbuild";
import { watch } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import process from "node:process";

const prod = process.argv[2] === "production";

// Script de build (roda no Node): pode usar fs. O plugin em si não usa (ver platform abaixo).

/** styles.css = src/estilos.css + rótulos gerados do esquema; regrava só se mudar (evita recarga à toa). */
async function gerarEstilos() {
	const resultado = await esbuild.build({
		entryPoints: ["src/rotulos-css.ts"],
		bundle: true,
		platform: "node",
		format: "esm",
		write: false,
		logLevel: "silent",
	});
	const codigo = resultado.outputFiles[0].text;
	const modulo = await import(`data:text/javascript;base64,${Buffer.from(codigo).toString("base64")}`);
	const base = await readFile("src/estilos.css", "utf8");
	const css = `${base.trimEnd()}\n\n/* Rótulos gerados do esquema por esbuild.config.mjs. Não edite abaixo desta linha. */\n${modulo.gerarCssRotulos()}\n`;
	const atual = await readFile("styles.css", "utf8").catch(() => "");
	if (atual !== css) await writeFile("styles.css", css);
}

const estilos = {
	name: "estilos",
	setup(build) {
		build.onEnd(async (r) => {
			if (r.errors.length === 0) await gerarEstilos();
		});
	},
};

const context = await esbuild.context({
	banner: {
		js: "/* Arquivo gerado pelo esbuild. Fonte em src/. */",
	},
	entryPoints: ["src/main.ts"],
	bundle: true,
	// "browser" sem módulos nativos do Node como externos: importar fs, path etc. quebra o build (garante mobile).
	platform: "browser",
	external: [
		"obsidian",
		"@codemirror/autocomplete",
		"@codemirror/collab",
		"@codemirror/commands",
		"@codemirror/language",
		"@codemirror/lint",
		"@codemirror/search",
		"@codemirror/state",
		"@codemirror/view",
		"@lezer/common",
		"@lezer/highlight",
		"@lezer/lr",
	],
	// Modelos .md importados como texto e embutidos no main.js.
	loader: { ".md": "text" },
	format: "cjs",
	target: "es2021",
	logLevel: "info",
	sourcemap: prod ? false : "inline",
	treeShaking: true,
	outfile: "main.js",
	minify: prod,
	plugins: [estilos],
});

if (prod) {
	await context.rebuild();
	await context.dispose();
} else {
	await context.watch();
	// estilos.css não é importado pelo main.ts: observado à parte.
	watch("src/estilos.css", () => {
		gerarEstilos().catch((erro) => console.error(erro));
	});
}
