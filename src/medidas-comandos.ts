// src/medidas-comandos.ts
import { Notice, Plugin, type App, type TFile } from "obsidian";
import { construirArvore } from "./arvore";
import { calcularMedidas, textoDimensao, type Medidas } from "./medidas";
import { textoDe } from "./valores";

/** Medidas de uma descrição, calculadas sobre a árvore inteira (a soma depende dos níveis inferiores). */
export function medidasDaNota(app: App, arquivo: TFile): Medidas | null {
	const arvore = construirArvore(app);
	return calcularMedidas(app, [...arvore.raizes, ...arvore.orfas.map((o) => o.no)]).get(arquivo.path) ?? null;
}

export function registrarComandoDimensao(plugin: Plugin): void {
	const app = plugin.app;
	plugin.addCommand({
		id: "preencher-dimensao",
		name: "Preencher o texto do 1.5 a partir das medidas",
		checkCallback: (verificando) => {
			const arquivo = app.workspace.getActiveFile();
			const fm = arquivo !== null ? app.metadataCache.getFileCache(arquivo)?.frontmatter : undefined;
			if (arquivo === null || fm?.["tipo_registro"] !== "descricao") return false;
			const efetiva = medidasDaNota(app, arquivo)?.efetiva ?? null;
			if (efetiva === null) return false;
			if (verificando) return true;
			if (textoDe(fm["dimensao_suporte"]) !== "") {
				new Notice("O texto do 1.5 já está preenchido. Apague-o para preenchê-lo a partir das medidas.", 8000);
				return true;
			}
			const novo = textoDimensao(efetiva);
			void app.fileManager.processFrontMatter(arquivo, (dados: Record<string, unknown>) => {
				dados["dimensao_suporte"] = novo;
			});
			new Notice(`1.5 preenchido: ${novo}`, 8000);
			return true;
		},
	});
}
