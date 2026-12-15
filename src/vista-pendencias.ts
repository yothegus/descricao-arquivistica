// src/vista-pendencias.ts
import { ItemView, Keymap, WorkspaceLeaf, debounce, setIcon } from "obsidian";
import { escolherIcone } from "./icones";
import { contar, validarCofre, type ResultadoNota, type ResultadoValidacao } from "./validacao";
import { aoMudarVocabularios } from "./vocabulario";

export const TIPO_VISTA_PENDENCIAS = "anb-pendencias";

export function iconePendencias(): string {
	return escolherIcone(["list-checks", "clipboard-check", "check-square", "list"]);
}

export class VistaPendencias extends ItemView {
	private mostrarAvisos = true;
	private resultado: ResultadoValidacao | null = null;
	private readonly agendarDesenho = debounce(() => this.desenhar(true), 500, true);

	constructor(leaf: WorkspaceLeaf) {
		super(leaf);
	}

	getViewType(): string {
		return TIPO_VISTA_PENDENCIAS;
	}

	getDisplayText(): string {
		return "Pendências de descrição";
	}

	getIcon(): string {
		return iconePendencias();
	}

	async onOpen(): Promise<void> {
		this.registerEvent(this.app.metadataCache.on("changed", () => this.agendarDesenho()));
		this.registerEvent(this.app.metadataCache.on("resolved", () => this.agendarDesenho()));
		this.registerEvent(this.app.vault.on("rename", () => this.agendarDesenho()));
		this.registerEvent(this.app.vault.on("delete", () => this.agendarDesenho()));
		this.registerEvent(this.app.workspace.on("file-open", () => this.marcarAtiva()));
		// Vocabulário importado ou removido muda os avisos dos pontos de acesso.
		this.register(aoMudarVocabularios(() => this.agendarDesenho()));
		this.app.workspace.onLayoutReady(() => this.desenhar(true));
	}

	async onClose(): Promise<void> {
		this.agendarDesenho.cancel();
	}

	/** revalidar = false só redesenha (filtro de avisos), sem reler o cofre. */
	private desenhar(revalidar: boolean): void {
		if (revalidar || this.resultado === null) this.resultado = validarCofre(this.app);
		const resultado = this.resultado;
		const raiz = this.contentEl;
		raiz.empty();
		raiz.addClass("anb-pendencias");

		const cabecalho = raiz.createDiv({ cls: "anb-pendencias-cabecalho" });
		cabecalho.createSpan({ text: `${resultado.erros} erro(s) · ${resultado.avisos} aviso(s) · ${resultado.notas.length} registro(s)` });
		const filtro = cabecalho.createDiv({
			cls: "clickable-icon",
			attr: { "aria-label": this.mostrarAvisos ? "Ocultar avisos" : "Mostrar avisos" },
		});
		setIcon(filtro, escolherIcone(this.mostrarAvisos ? ["eye", "list"] : ["eye-off", "list"]));
		filtro.addEventListener("click", () => {
			this.mostrarAvisos = !this.mostrarAvisos;
			this.desenhar(false);
		});

		const visiveis = resultado.notas.filter((n) => contar(n, "erro") > 0 || (this.mostrarAvisos && contar(n, "aviso") > 0));
		if (resultado.notas.length === 0) {
			raiz.createDiv({ cls: "anb-pendencias-vazio", text: "Nenhuma nota de registro no cofre." });
			return;
		}
		if (visiveis.length === 0) {
			raiz.createDiv({ cls: "anb-pendencias-vazio", text: this.mostrarAvisos ? "Nenhuma pendência." : "Nenhum erro (avisos ocultos)." });
			return;
		}
		for (const nota of visiveis) this.desenharNota(raiz, nota);
		this.marcarAtiva();
	}

	private desenharNota(pai: HTMLElement, nota: ResultadoNota): void {
		const bloco = pai.createDiv({ cls: "anb-pend-nota" });
		const linha = bloco.createDiv({ cls: "anb-no-linha anb-pend-linha", attr: { "data-caminho": nota.arquivo.path } });
		linha.createSpan({ cls: "anb-no-nivel", text: nota.categoria });
		if (nota.codigo !== "") linha.createSpan({ cls: "anb-no-codigo", text: nota.codigo });
		linha.createSpan({ cls: "anb-no-titulo", text: nota.titulo });
		const erros = contar(nota, "erro");
		const avisos = contar(nota, "aviso");
		if (erros > 0) linha.createSpan({ cls: "anb-pend-contagem is-erro", text: String(erros), attr: { "aria-label": `${erros} erro(s)` } });
		if (avisos > 0 && this.mostrarAvisos) {
			linha.createSpan({ cls: "anb-pend-contagem is-aviso", text: String(avisos), attr: { "aria-label": `${avisos} aviso(s)` } });
		}
		// Ctrl/Cmd+clique abre em nova aba.
		linha.addEventListener("click", (evt) => {
			void this.app.workspace.getLeaf(Keymap.isModEvent(evt)).openFile(nota.arquivo);
		});

		const lista = bloco.createEl("ul", { cls: "anb-pend-lista" });
		for (const pendencia of nota.pendencias) {
			if (pendencia.gravidade === "aviso" && !this.mostrarAvisos) continue;
			lista.createEl("li", { cls: `anb-pend-item is-${pendencia.gravidade}`, text: pendencia.mensagem });
		}
	}

	private marcarAtiva(): void {
		const caminho = this.app.workspace.getActiveFile()?.path;
		this.contentEl.querySelectorAll(".anb-pend-linha").forEach((el) => {
			el.toggleClass("is-active", el.getAttribute("data-caminho") === caminho);
		});
	}
}
