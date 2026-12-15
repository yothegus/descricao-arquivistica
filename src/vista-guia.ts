// src/vista-guia.ts
import { ItemView, MarkdownView, TFile, WorkspaceLeaf, debounce, type CachedMetadata } from "obsidian";
import { ajudaPropriedade, ajudaSecao, type Ajuda } from "./esquema/ajuda";
import { ESQUEMAS } from "./esquema/index";
import { ehIdNivel, nivelPorId, type IdNivel } from "./esquema/niveis";
import type { DefPropriedade, DefSecao, TipoRegistro } from "./esquema/tipos";
import { escolherIcone } from "./icones";
import { TIPOS_REGISTRO } from "./rotulos-css";
import { tituloSecao } from "./secoes";
import { notaDuracaoParcial, textoDimensao } from "./medidas";
import { medidasDaNota } from "./medidas-comandos";
import { abrirFormulario } from "./formulario";
import { exigida } from "./validacao";
import { PROPRIEDADES_VOCABULARIO, aoMudarVocabularios } from "./vocabulario";
import { abrirSeletorTermo, haVocabularioPara } from "./vocabulario-comandos";

export const TIPO_VISTA_GUIA = "anb-guia-preenchimento";

export function iconeGuia(): string {
	return escolherIcone(["book-open", "help-circle", "info"]);
}

const NOME_TIPO: Readonly<Record<TipoRegistro, string>> = {
	descricao: "Descrição arquivística (NOBRADE)",
	entidade: "Registro de autoridade (ISAAR(CPF))",
	instituicao: "Instituição com acervo arquivístico (ISDIAH)",
	funcao: "Função (ISDF)",
};

type Foco = { readonly tipo: "propriedade"; readonly chave: string } | { readonly tipo: "secao"; readonly numero: string };

interface Contexto {
	readonly vista: MarkdownView;
	readonly arquivo: TFile;
	readonly tipo: TipoRegistro;
	readonly nivel: IdNivel | null;
}

function chaveFoco(foco: Foco | null): string {
	if (foco === null) return "";
	return foco.tipo === "propriedade" ? `p:${foco.chave}` : `s:${foco.numero}`;
}

function rotuloPropriedade(p: DefPropriedade): string {
	return p.numero !== undefined ? `${p.numero} ${p.rotulo}` : p.rotulo;
}

function tipoDe(cache: CachedMetadata | null): TipoRegistro | null {
	const valor: unknown = cache?.frontmatter?.["tipo_registro"];
	return typeof valor === "string" && (TIPOS_REGISTRO as readonly string[]).includes(valor) ? (valor as TipoRegistro) : null;
}

function nivelDe(cache: CachedMetadata | null): IdNivel | null {
	const valor: unknown = cache?.frontmatter?.["level"];
	return typeof valor === "string" && ehIdNivel(valor) ? valor : null;
}

/** Campo aplicável ao nível: na descrição, alguns só valem para certos níveis. */
function aplicavel(p: DefPropriedade, ctx: Contexto): boolean {
	if (p.chave === "tipo_registro") return false;
	if (ctx.tipo !== "descricao" || p.niveis === undefined || ctx.nivel === null) return true;
	return p.niveis.includes(ctx.nivel);
}

/** Títulos ## da lista fechada presentes na nota, com a linha de cada um. */
function secoesPresentes(cache: CachedMetadata | null, secoes: readonly DefSecao[]): Map<string, number> {
	const porTitulo = new Map(secoes.map((s) => [tituloSecao(s), s.numero]));
	const presentes = new Map<string, number>();
	for (const h of cache?.headings ?? []) {
		if (h.level !== 2) continue;
		const numero = porTitulo.get(h.heading.trim());
		if (numero !== undefined && !presentes.has(numero)) presentes.set(numero, h.position.start.line);
	}
	return presentes;
}

/**
 * Elemento sob o cursor. No painel de propriedades usa classes internas do Obsidian
 * (.metadata-property e data-property-key), as mesmas dos rótulos; no editor, a linha do cursor.
 */
function focoDaVista(ctx: Contexto, cache: CachedMetadata | null): Foco | null {
	const raiz = ctx.vista.containerEl;
	const ativo = raiz.doc.activeElement;
	if (ativo !== null && raiz.contains(ativo)) {
		const chave = ativo.closest(".metadata-property")?.getAttribute("data-property-key") ?? "";
		if (chave !== "") return { tipo: "propriedade", chave };
	}
	if (ctx.vista.getMode() !== "source") return null;
	const editor = ctx.vista.editor;
	const linha = editor.getCursor().line;
	const fm = cache?.frontmatterPosition;
	if (fm !== undefined && linha <= fm.end.line) {
		// Sobe até a chave de primeiro nível (sem recuo) que contém a linha.
		for (let l = linha; l > fm.start.line && l < fm.end.line; l--) {
			const m = /^([A-Za-z_][\w.-]*)\s*:/.exec(editor.getLine(l));
			if (m?.[1] !== undefined) return { tipo: "propriedade", chave: m[1] };
		}
		return null;
	}
	const porTitulo = new Map(ESQUEMAS[ctx.tipo].secoes.map((s) => [tituloSecao(s), s.numero]));
	let numero: string | null = null;
	for (const h of cache?.headings ?? []) {
		if (h.position.start.line > linha) break;
		if (h.level === 1) numero = null;
		else if (h.level === 2) numero = porTitulo.get(h.heading.trim()) ?? null;
	}
	return numero === null ? null : { tipo: "secao", numero };
}

export class VistaGuia extends ItemView {
	private contexto: Contexto | null = null;
	private arquivo: TFile | null = null;
	private tipo: TipoRegistro | null = null;
	private nivel: IdNivel | null = null;
	private focoAtual = "";
	private caixaAtual: HTMLElement | null = null;
	private readonly itens = new Map<string, HTMLElement>();
	private readonly abertos = new Set<string>();
	private readonly agendarDesenho = debounce(() => this.desenhar(), 200, true);

	constructor(leaf: WorkspaceLeaf) {
		super(leaf);
	}

	getViewType(): string {
		return TIPO_VISTA_GUIA;
	}

	getDisplayText(): string {
		return "Guia de preenchimento";
	}

	getIcon(): string {
		return iconeGuia();
	}

	async onOpen(): Promise<void> {
		this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.acompanhar()));
		this.registerEvent(this.app.workspace.on("file-open", () => this.desenhar()));
		this.registerEvent(
			this.app.metadataCache.on("changed", (arquivo) => {
				if (arquivo === this.arquivo) this.agendarDesenho();
			}),
		);
		// Vocabulário importado ou removido mostra ou esconde o botão de termo.
		this.register(aoMudarVocabularios(() => this.agendarDesenho()));
		// O Obsidian não emite evento de movimento do cursor: consulta leve a cada 300 ms.
		this.registerInterval(window.setInterval(() => this.acompanhar(), 300));
		this.app.workspace.onLayoutReady(() => this.desenhar());
	}

	async onClose(): Promise<void> {
		this.agendarDesenho.cancel();
	}

	/** Nota da área principal (ou de janela destacada) usada mais recentemente. */
	private vistaNota(): MarkdownView | null {
		const leaf = this.app.workspace.getMostRecentLeaf();
		return leaf !== null && leaf.view instanceof MarkdownView ? leaf.view : null;
	}

	private lerContexto(): { ctx: Contexto | null; arquivo: TFile | null; cache: CachedMetadata | null } {
		const vista = this.vistaNota();
		const arquivo = vista?.file ?? null;
		const cache = arquivo !== null ? this.app.metadataCache.getFileCache(arquivo) : null;
		const tipo = tipoDe(cache);
		if (vista === null || arquivo === null || tipo === null) return { ctx: null, arquivo, cache };
		return { ctx: { vista, arquivo, tipo, nivel: tipo === "descricao" ? nivelDe(cache) : null }, arquivo, cache };
	}

	/** Troca de nota, de tipo ou de nível redesenha; senão, só atualiza o elemento atual. */
	private acompanhar(): void {
		if (!this.containerEl.isShown()) return;
		const { ctx, arquivo, cache } = this.lerContexto();
		if (arquivo !== this.arquivo || (ctx?.tipo ?? null) !== this.tipo || (ctx?.nivel ?? null) !== this.nivel) {
			this.desenhar();
			return;
		}
		if (ctx === null) return;
		this.contexto = ctx;
		// Clique no próprio guia não apaga o elemento atual.
		const ativo = this.containerEl.doc.activeElement;
		if (ativo !== null && this.containerEl.contains(ativo)) return;
		const foco = focoDaVista(ctx, cache);
		if (chaveFoco(foco) !== this.focoAtual) this.destacar(foco);
	}

	private desenhar(): void {
		const { ctx, arquivo, cache } = this.lerContexto();
		this.contexto = ctx;
		this.arquivo = arquivo;
		this.tipo = ctx?.tipo ?? null;
		this.nivel = ctx?.nivel ?? null;
		this.focoAtual = "";
		this.caixaAtual = null;
		this.itens.clear();

		const raiz = this.contentEl;
		raiz.empty();
		raiz.addClass("anb-guia");
		if (arquivo === null) {
			raiz.createDiv({ cls: "anb-guia-vazio", text: "Abra uma nota de descrição, entidade, instituição ou função para ver a orientação de preenchimento." });
			return;
		}
		if (ctx === null) {
			raiz.createDiv({ cls: "anb-guia-vazio", text: `"${arquivo.basename}" não é um registro do plugin: falta a propriedade tipo_registro.` });
			return;
		}

		const cabecalho = raiz.createDiv({ cls: "anb-guia-cabecalho" });
		cabecalho.createDiv({ cls: "anb-guia-nota", text: arquivo.basename });
		const nivel = ctx.nivel !== null ? ` · ${nivelPorId(ctx.nivel).rotulo}` : "";
		cabecalho.createDiv({ cls: "anb-guia-tipo", text: `${NOME_TIPO[ctx.tipo]}${nivel}` });
		if (ctx.tipo === "descricao") this.dimensao(cabecalho, ctx.arquivo);
		const abrir = cabecalho.createEl("button", { cls: "anb-guia-formulario", text: "Abrir formulário dos campos" });
		abrir.addEventListener("click", () => abrirFormulario(this.app, ctx.arquivo));

		this.caixaAtual = raiz.createDiv({ cls: "anb-guia-atual" });

		const esquema = ESQUEMAS[ctx.tipo];
		raiz.createDiv({ cls: "anb-guia-grupo", text: "Campos do painel de propriedades" });
		const campos = raiz.createDiv({ cls: "anb-guia-lista" });
		for (const p of esquema.propriedades) {
			if (!aplicavel(p, ctx)) continue;
			const marcas = exigida(p, ctx.tipo, ctx.nivel) ? [{ texto: "Obrigatório", classe: "is-obrigatorio" }] : [];
			const corpo = this.item(campos, `p:${p.chave}`, rotuloPropriedade(p), ajudaPropriedade(ctx.tipo, p.chave), p.norma, marcas);
			this.botaoTermo(corpo, p.chave);
		}

		raiz.createDiv({ cls: "anb-guia-grupo", text: "Seções do corpo da nota" });
		const secoes = raiz.createDiv({ cls: "anb-guia-lista" });
		const presentes = secoesPresentes(cache, esquema.secoes);
		for (const s of esquema.secoes) {
			const linha = presentes.get(s.numero);
			const marca = linha !== undefined ? { texto: "Presente", classe: "is-presente" } : { texto: "Ausente", classe: "is-ausente" };
			const corpo = this.item(secoes, `s:${s.numero}`, tituloSecao(s), ajudaSecao(ctx.tipo, s.numero), s.norma, [marca]);
			if (linha !== undefined) {
				const ir = corpo.createEl("button", { cls: "anb-guia-ir", text: "Ir para a seção" });
				ir.addEventListener("click", () => this.irPara(s));
			}
		}

		this.destacar(focoDaVista(ctx, cache));
	}

	/** Dimensão calculada: medida declarada na nota e soma dos níveis inferiores. */
	private dimensao(pai: HTMLElement, arquivo: TFile): void {
		const medidas = medidasDaNota(this.app, arquivo);
		if (medidas === null || medidas.efetiva === null) return;
		const caixa = pai.createDiv({ cls: "anb-guia-dimensao" });
		const origem = medidas.propria !== null ? "declarada na nota" : "soma dos níveis inferiores";
		caixa.createDiv({ text: `1.5 Dimensão (${origem}): ${textoDimensao(medidas.efetiva)}` });
		if (medidas.propria !== null && medidas.inferiores !== null) {
			caixa.createDiv({ cls: "anb-guia-dimensao-nota", text: `Níveis inferiores: ${textoDimensao(medidas.inferiores)}` });
		}
		const parcial = notaDuracaoParcial(medidas.efetiva);
		if (parcial !== "") caixa.createDiv({ cls: "anb-guia-dimensao-nota", text: parcial });
	}

	/** Um elemento recolhível da lista; devolve o corpo, para acrescentar ações. */
	private item(
		pai: HTMLElement,
		chave: string,
		titulo: string,
		ajuda: Ajuda | undefined,
		norma: string,
		marcas: readonly { texto: string; classe: string }[],
	): HTMLElement {
		const det = pai.createEl("details", { cls: "anb-guia-item" });
		det.open = this.abertos.has(chave);
		det.addEventListener("toggle", () => {
			if (det.open) this.abertos.add(chave);
			else this.abertos.delete(chave);
		});
		const resumo = det.createEl("summary", { cls: "anb-guia-resumo" });
		resumo.createSpan({ cls: "anb-guia-rotulo", text: titulo });
		for (const m of marcas) resumo.createSpan({ cls: `anb-guia-marca ${m.classe}`, text: m.texto });
		this.itens.set(chave, det);
		return this.corpo(det, ajuda, norma);
	}

	private corpo(pai: HTMLElement, ajuda: Ajuda | undefined, norma: string): HTMLElement {
		const corpo = pai.createDiv({ cls: "anb-guia-corpo" });
		if (ajuda !== undefined) {
			corpo.createEl("p", { cls: "anb-guia-texto", text: ajuda.texto });
			if (ajuda.exemplo !== undefined) {
				const exemplo = corpo.createEl("p", { cls: "anb-guia-exemplo" });
				exemplo.createSpan({ cls: "anb-guia-exemplo-rotulo", text: "Exemplo: " });
				exemplo.appendText(ajuda.exemplo);
			}
		}
		corpo.createDiv({ cls: "anb-guia-norma", text: norma });
		return corpo;
	}

	/** Mostra o elemento atual na caixa do topo e o destaca na lista. */
	private destacar(foco: Foco | null): void {
		this.focoAtual = chaveFoco(foco);
		for (const [chave, el] of this.itens) el.toggleClass("is-atual", chave === this.focoAtual);
		const caixa = this.caixaAtual;
		const ctx = this.contexto;
		if (caixa === null || ctx === null) return;
		caixa.empty();
		if (foco === null) {
			caixa.createDiv({
				cls: "anb-guia-dica",
				text: "Clique numa propriedade ou ponha o cursor numa seção da nota para ver aqui a orientação do elemento.",
			});
			return;
		}
		const esquema = ESQUEMAS[ctx.tipo];
		if (foco.tipo === "propriedade") {
			const p = esquema.propriedades.find((x) => x.chave === foco.chave);
			if (p === undefined) {
				caixa.createDiv({ cls: "anb-guia-dica", text: `A propriedade "${foco.chave}" não faz parte da lista deste tipo de registro.` });
				return;
			}
			caixa.createDiv({ cls: "anb-guia-atual-titulo", text: rotuloPropriedade(p) });
			if (exigida(p, ctx.tipo, ctx.nivel)) caixa.createDiv({ cls: "anb-guia-marca is-obrigatorio", text: "Obrigatório" });
			this.botaoTermo(this.corpo(caixa, ajudaPropriedade(ctx.tipo, p.chave), p.norma), p.chave);
			return;
		}
		const s = esquema.secoes.find((x) => x.numero === foco.numero);
		if (s === undefined) return;
		caixa.createDiv({ cls: "anb-guia-atual-titulo", text: tituloSecao(s) });
		this.corpo(caixa, ajudaSecao(ctx.tipo, s.numero), s.norma);
	}

	/** Botão de escolha de termo nos pontos de acesso controlados, quando há vocabulário importado. */
	private botaoTermo(pai: HTMLElement, chave: string): void {
		const ctx = this.contexto;
		if (ctx === null || ctx.tipo !== "descricao" || !haVocabularioPara(chave)) return;
		if (!PROPRIEDADES_VOCABULARIO.some((p) => p.chave === chave)) return;
		const botao = pai.createEl("button", { cls: "anb-guia-ir", text: "Escolher termo do vocabulário" });
		botao.addEventListener("click", () => abrirSeletorTermo(this.app, ctx.arquivo, chave));
	}

	/** Leva o editor ao título da seção; no modo leitura, segue o link para o título. */
	private irPara(secao: DefSecao): void {
		const ctx = this.contexto;
		if (ctx === null) return;
		const linha = secoesPresentes(this.app.metadataCache.getFileCache(ctx.arquivo), [secao]).get(secao.numero);
		if (linha === undefined) return;
		if (ctx.vista.getMode() === "source") {
			const posicao = { line: linha, ch: 0 };
			this.app.workspace.setActiveLeaf(ctx.vista.leaf, { focus: true });
			ctx.vista.editor.setCursor(posicao);
			ctx.vista.editor.scrollIntoView({ from: posicao, to: posicao }, true);
			return;
		}
		void this.app.workspace.openLinkText(`${ctx.arquivo.path}#${tituloSecao(secao)}`, ctx.arquivo.path, false);
	}
}
