// src/arquivos.ts
import { App, TFile, normalizePath } from "obsidian";

/** Suposição: pasta fixa na raiz do cofre; os arquivos são regravados a cada exportação. */
export const PASTA_EXPORTACOES = "Exportações";

/** Nome de arquivo sem caracteres proibidos no Windows, Android ou iOS nem os reservados pelo Obsidian. */
export function nomeArquivoSeguro(texto: string): string {
	const semControle = Array.from(texto)
		.map((c) => ((c.codePointAt(0) ?? 0) < 0x20 ? "-" : c))
		.join("");
	const limpo = semControle
		.replace(/[\\/:*?"<>|#^[\]]+/g, "-")
		.replace(/\s+/g, " ")
		.replace(/^[\s.-]+|[\s.]+$/g, "")
		.slice(0, 120)
		.trim();
	return limpo !== "" ? limpo : "sem-identificador";
}

export async function garantirPasta(app: App, pasta: string): Promise<void> {
	let atual = "";
	for (const parte of normalizePath(pasta).split("/")) {
		atual = atual === "" ? parte : `${atual}/${parte}`;
		if (app.vault.getAbstractFileByPath(atual) === null) await app.vault.createFolder(atual);
	}
}

/** Cria ou sobrescreve um arquivo de texto no cofre; devolve o caminho gravado. */
export async function gravarTexto(app: App, pasta: string, nome: string, conteudo: string): Promise<string> {
	await garantirPasta(app, pasta);
	const caminho = normalizePath(`${pasta}/${nome}`);
	const existente = app.vault.getAbstractFileByPath(caminho);
	if (existente instanceof TFile) await app.vault.modify(existente, conteudo);
	else await app.vault.create(caminho, conteudo);
	return caminho;
}
