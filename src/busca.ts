// src/busca.ts
import { App, FuzzySuggestModal, Keymap } from "obsidian";
import { construirArvore, type NoArvore } from "./arvore";
import { nivelPorId } from "./esquema/niveis";

/**
 * Busca por código de referência, título ou nível, como comando (não é uma view).
 * Usa a lista de sugestões do Obsidian porque a API pública não abre a busca global com consulta pronta.
 */
export class BuscaDescricao extends FuzzySuggestModal<NoArvore> {
	private readonly nos: NoArvore[] = [];

	constructor(app: App) {
		super(app);
		this.setPlaceholder("Código de referência, título ou nível…");
		const arvore = construirArvore(app);
		const juntar = (no: NoArvore): void => {
			this.nos.push(no);
			no.filhos.forEach(juntar);
		};
		arvore.raizes.forEach(juntar);
		arvore.orfas.forEach((orfa) => juntar(orfa.no));
	}

	getItems(): NoArvore[] {
		return this.nos;
	}

	getItemText(no: NoArvore): string {
		const nivel = no.nivel !== null ? nivelPorId(no.nivel).rotulo : "nível inválido";
		return no.codigo !== "" ? `${no.codigo} — ${no.titulo} (${nivel})` : `${no.titulo} (${nivel})`;
	}

	onChooseItem(no: NoArvore, evt: MouseEvent | KeyboardEvent): void {
		void this.app.workspace.getLeaf(Keymap.isModEvent(evt)).openFile(no.arquivo);
	}
}
