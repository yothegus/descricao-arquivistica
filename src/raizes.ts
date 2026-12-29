// src/raizes.ts
import { requireApiVersion, type App } from "obsidian";
import {
	juntar,
	lerCaminhoLogico,
	lerCaminhoNativo,
	nomeDeRaizValido,
	relativo,
	semAspas,
	textoDeArquivo,
	textoLogico,
	uriDeArquivo,
	type CaminhoLogico,
	type CaminhoNativo,
} from "./caminhos";
import { comRotulo, itensDe, lerObjetoDigital, separarRotulo, textoDe, type ObjetoDigital } from "./valores";

/** Raiz externa → pasta neste computador, como o usuário escreveu (Z:\Acervo\, \\SERVIDOR\Acervo, /mnt/acervo). */
export type Raizes = ReadonlyMap<string, string>;

// localStorage do cofre nesta máquina: não é sincronizado, ao contrário de data.json.
const CHAVE_LOCAL = "descricao-arquivistica-raizes-externas";

/** Pasta de uma raiz; null se o texto não for caminho absoluto. */
export function lerPasta(texto: string): CaminhoNativo | null {
	const pasta = lerCaminhoNativo(texto);
	return pasta !== null && uriDeArquivo(pasta) !== null ? pasta : null;
}

// O armazenamento local por cofre existe desde o Obsidian 1.8.7. A revisão do diretório só reconhece
// a proteção com requireApiVersion e o número escrito junto da chamada.
export function temArmazenamentoLocal(): boolean {
	return requireApiVersion("1.8.7");
}

/** Raízes com pasta neste computador; vazio em cofre sem raízes. */
export function lerRaizes(app: App): Raizes {
	const dados: unknown = requireApiVersion("1.8.7") ? app.loadLocalStorage(CHAVE_LOCAL) : null;
	const raizes = new Map<string, string>();
	if (typeof dados !== "object" || dados === null) return raizes;
	for (const [nome, pasta] of Object.entries(dados)) {
		if (nomeDeRaizValido(nome) && typeof pasta === "string" && lerPasta(pasta) !== null) raizes.set(nome, pasta);
	}
	return raizes;
}

export function gravarRaizes(app: App, raizes: Raizes): void {
	if (requireApiVersion("1.8.7")) app.saveLocalStorage(CHAVE_LOCAL, raizes.size > 0 ? Object.fromEntries(raizes) : null);
}

/** Nomes de raiz de data.json: só os nomes, nunca as pastas. */
export function lerNomesDeRaizes(dados: unknown): string[] {
	if (!Array.isArray(dados)) return [];
	return [...new Set(dados.filter((n): n is string => typeof n === "string" && nomeDeRaizValido(n)))];
}

/** Nomes de raiz usados nos objetos digitais do cofre: num computador novo, são as pastas a informar. */
export function raizesEmUso(app: App): string[] {
	const nomes = new Set<string>();
	for (const nota of app.vault.getMarkdownFiles()) {
		for (const valor of itensDe(app.metadataCache.getFileCache(nota)?.frontmatter?.["objetos_digitais"])) {
			const externo = lerObjetoDigital(textoDe(valor))?.externo;
			if (externo !== undefined) nomes.add(externo.raiz);
		}
	}
	return [...nomes];
}

/** Endereço que abre o objeto neste computador; null se a raiz dele não tem pasta aqui. */
export function uriNesteComputador(objeto: ObjetoDigital, raizes: Raizes): string | null {
	if (objeto.externo === undefined) return objeto.uri;
	const pasta = lerPasta(raizes.get(objeto.externo.raiz) ?? "");
	return pasta !== null ? uriDeArquivo(juntar(pasta, objeto.externo)) : null;
}

export function textoRaizAusente(externo: CaminhoLogico): string {
	return `Raiz externa "${externo.raiz}" não configurada neste computador. Informe a pasta em Configurações do plugin → Raízes externas.`;
}

/** Caminho com raiz externa, se o arquivo estiver dentro de uma; entre raízes aninhadas, a mais próxima do arquivo. */
function relativizar(arquivo: CaminhoNativo, raizes: Raizes): CaminhoLogico | null {
	let melhor: CaminhoLogico | null = null;
	for (const [raiz, texto] of raizes) {
		const pasta = lerPasta(texto);
		const caminho = pasta !== null ? relativo(arquivo, pasta) : null;
		if (caminho !== null && (melhor === null || caminho.length < melhor.caminho.length)) melhor = { raiz, caminho };
	}
	return melhor;
}

/**
 * Endereço como vai para a nota, sempre com "/": relativo à raiz externa quando o arquivo está
 * dentro de uma; senão, o caminho absoluto. Endereços da web não mudam. null se não for endereço.
 */
export function enderecoParaNota(texto: string, raizes: Raizes): string | null {
	const { rotulo, endereco: bruto } = separarRotulo(texto);
	const endereco = semAspas(bruto);
	const objeto = lerObjetoDigital(endereco);
	if (objeto === null) return null;
	if (objeto.externo !== undefined) return comRotulo(rotulo, textoLogico(objeto.externo));
	const arquivo = lerCaminhoNativo(endereco) ?? lerCaminhoNativo(objeto.uri);
	const dentro = arquivo !== null ? relativizar(arquivo, raizes) : null;
	// Relê o resultado: nome que não volta igual fica com o caminho absoluto.
	if (dentro !== null && lerCaminhoLogico(textoLogico(dentro))?.caminho === dentro.caminho) return comRotulo(rotulo, textoLogico(dentro));
	if (/^file:/i.test(endereco)) return comRotulo(rotulo, endereco.replace(/\\/g, "/"));
	return comRotulo(rotulo, (arquivo !== null ? textoDeArquivo(arquivo) : null) ?? endereco);
}
