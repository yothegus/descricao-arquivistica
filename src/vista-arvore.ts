// src/vista-arvore.ts
import { ItemView, Keymap, WorkspaceLeaf, debounce, setIcon } from "obsidian";
import { TEXTO_ORFANDADE, construirArvore, type Arvore, type NoArvore } from "./arvore";
import { nivelPorId } from "./esquema/niveis";
import { escolherIcone } from "./icones";

export const TIPO_VISTA_ARVORE = "anb-arvore-arranjo";

export function iconeArvore(): string {
	return escolherIcone(["folder-tree", "list-tree", "network", "list"]);
}

export class VistaArvore extends ItemView {
	/** Caminhos dos nós recolhidos; vale enquanto a aba estiver aberta. */
	private readonly recolhidos = new Set<string>();
	private arvore: Arvore | null = null;
	private readonly agendarDesenho = debounce(() => this.desenhar(true), 300, true);

	constructor(leaf: WorkspaceLeaf) {
		super(leaf);
	}

	getViewType(): string {
		return TIPO_VISTA_ARVORE;
	}

	getDisplayText(): string {
		return "Árvore de arranjo";
	}

	getIcon(): string {
		return iconeArvore();
	}

	async onOpen(): Promise<void> {
		this.registerEvent(this.app.metadataCache.on("changed", () => this.agendarDesenho()));
		this.registerEvent(this.app.metadataCache.on("resolved", () => this.agendarDesenho()));
		this.registerEvent(this.app.vault.on("rename", () => this.agendarDesenho()));
		this.registerEvent(this.app.vault.on("delete", () => this.agendarDesenho()));
		this.registerEvent(this.app.workspace.on("file-open", () => this.marcarAtiva()));
		this.app.workspace.onLayoutReady(() => this.desenhar(true));
	}

	async onClose(): Promise<void> {
		this.agendarDesenho.cancel();
	}

	/** reconstruir = false só redesenha (expandir/recolher), sem reler o cofre. */
	private desenhar(reconstruir: boolean): void {
		if (reconstruir || this.arvore === null) this.arvore = construirArvore(this.app);
		const arvore = this.arvore;
		const raiz = this.contentEl;
		raiz.empty();
		raiz.addClass("anb-arvore");

		const cabecalho = raiz.createDiv({ cls: "anb-arvore-cabecalho" });
		cabecalho.createSpan({ cls: "anb-arvore-contagem", text: this.textoContagem(arvore) });
		const acoes = cabecalho.createDiv({ cls: "anb-arvore-acoes" });
		this.criarBotao(acoes, escolherIcone(["chevrons-up-down", "chevron-down"]), "Expandir tudo", () => {
			this.recolhidos.clear();
			this.desenhar(false);
		});
		this.criarBotao(acoes, escolherIcone(["chevrons-down-up", "chevron-right"]), "Recolher tudo", () => {
			this.recolherTudo(arvore);
			this.desenhar(false);
		});

		if (arvore.total === 0) {
			raiz.createDiv({
				cls: "anb-arvore-vazia",
				text: "Nenhuma nota de descrição encontrada. Para começar, use um dos comandos de nova descrição na paleta de comandos.",
			});
			return;
		}

		const lista = raiz.createDiv({ cls: "anb-arvore-lista" });
		for (const no of arvore.raizes) this.desenharNo(lista, no);

		if (arvore.orfas.length > 0) {
			const secao = raiz.createDiv({ cls: "anb-arvore-orfas" });
			secao.createDiv({ cls: "anb-arvore-orfas-titulo", text: `Notas órfãs (${arvore.orfas.length})` });
			for (const orfa of arvore.orfas) {
				const motivo = TEXTO_ORFANDADE[orfa.motivo];
				const aviso = orfa.referencia !== "" ? `${motivo}: ${orfa.referencia}` : motivo;
				this.desenharNo(secao, orfa.no, aviso);
			}
		}
		this.marcarAtiva();
	}

	private textoContagem(arvore: Arvore): string {
		const base = arvore.total === 1 ? "1 descrição" : `${arvore.total} descrições`;
		return arvore.orfas.length > 0 ? `${base} · ${arvore.orfas.length} órfã(s)` : base;
	}

	private criarBotao(pai: HTMLElement, icone: string, rotulo: string, acao: () => void): void {
		const botao = pai.createDiv({ cls: "clickable-icon anb-arvore-botao", attr: { "aria-label": rotulo } });
		setIcon(botao, icone);
		botao.addEventListener("click", acao);
	}

	private desenharNo(pai: HTMLElement, no: NoArvore, aviso?: string): void {
		const item = pai.createDiv({ cls: "anb-no" });
		const linha = item.createDiv({
			cls: "anb-no-linha",
			attr: { "data-caminho": no.arquivo.path, "aria-label": no.codigo !== "" ? `${no.codigo} — ${no.titulo}` : no.titulo },
		});
		const temFilhos = no.filhos.length > 0;
		const recolhido = this.recolhidos.has(no.arquivo.path);

		const seta = linha.createSpan({ cls: "anb-no-seta" });
		if (temFilhos) {
			setIcon(seta, recolhido ? "chevron-right" : "chevron-down");
			seta.addEventListener("click", (evt) => {
				evt.stopPropagation();
				if (recolhido) this.recolhidos.delete(no.arquivo.path);
				else this.recolhidos.add(no.arquivo.path);
				this.desenhar(false);
			});
		}

		const nivel = no.nivel !== null ? nivelPorId(no.nivel) : null;
		linha.createSpan({
			cls: nivel !== null ? "anb-no-nivel" : "anb-no-nivel is-invalido",
			text: nivel !== null ? nivel.rotuloCurto : "?",
			attr: { "aria-label": nivel !== null ? `${nivel.rotulo} (nível ${nivel.codigo})` : "Nível de descrição ausente ou inválido" },
		});
		if (no.codigo !== "") linha.createSpan({ cls: "anb-no-codigo", text: no.codigo });
		linha.createSpan({ cls: "anb-no-titulo", text: no.titulo });

		// Ctrl/Cmd+clique abre em nova aba.
		linha.addEventListener("click", (evt) => {
			void this.app.workspace.getLeaf(Keymap.isModEvent(evt)).openFile(no.arquivo);
		});

		if (aviso !== undefined) item.createDiv({ cls: "anb-no-aviso", text: aviso });

		if (temFilhos && !recolhido) {
			const filhos = item.createDiv({ cls: "anb-no-filhos" });
			for (const filho of no.filhos) this.desenharNo(filhos, filho);
		}
	}

	private recolherTudo(arvore: Arvore): void {
		const visitar = (no: NoArvore): void => {
			if (no.filhos.length === 0) return;
			this.recolhidos.add(no.arquivo.path);
			no.filhos.forEach(visitar);
		};
		arvore.raizes.forEach(visitar);
		arvore.orfas.forEach((orfa) => visitar(orfa.no));
	}

	private marcarAtiva(): void {
		const caminho = this.app.workspace.getActiveFile()?.path;
		this.contentEl.querySelectorAll(".anb-no-linha").forEach((el) => {
			el.toggleClass("is-active", el.getAttribute("data-caminho") === caminho);
		});
	}
}
