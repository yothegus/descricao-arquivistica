// src/vista-termos.ts
import { ItemView, TFile, WorkspaceLeaf, debounce } from "obsidian";
import { caminhoDoLink } from "./arvore";
import { ESQUEMAS } from "./esquema/index";
import { escolherIcone } from "./icones";
import { itensDe, nomeVisivel, textoDe } from "./valores";
import { aoMudarVocabularios, chaveBusca, indiceVocabularios, normalizarTermo } from "./vocabulario";

export const TIPO_VISTA_TERMOS = "anb-termos-em-uso";

export function iconeTermos(): string {
	return escolherIcone(["tags", "tag", "list"]);
}

/** Pontos de acesso da descrição (NOBRADE 8.1), na ordem do esquema. */
const CHAVES = ["pa_assuntos", "pa_lugares", "pa_nomes", "pa_eventos", "pa_periodos"] as const;

export interface Uso {
	readonly termo: string;
	/** Caminho do link, quando o valor é [[link]] (registro de autoridade, por exemplo). */
	readonly link: string | null;
	readonly notas: TFile[];
}

const COLACAO = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

/** Termos usados em cada ponto de acesso, com as descrições que os usam. */
export function coletarTermos(app: ItemView["app"]): Map<string, Uso[]> {
	const porChave = new Map<string, Map<string, Uso>>(CHAVES.map((c) => [c, new Map()]));
	for (const arquivo of app.vault.getMarkdownFiles()) {
		const fm = app.metadataCache.getFileCache(arquivo)?.frontmatter;
		if (fm?.["tipo_registro"] !== "descricao") continue;
		for (const chave of CHAVES) {
			const usos = porChave.get(chave);
			if (usos === undefined) continue;
			for (const item of itensDe(fm[chave])) {
				const ehLink = Array.isArray(item) || /^\[\[[^\]]+\]\]$/.test(textoDe(item));
				const termo = ehLink ? nomeVisivel(item) : normalizarTermo(textoDe(item));
				if (termo === "") continue;
				const id = `${ehLink ? "link" : "texto"}|${termo}`;
				const uso = usos.get(id) ?? { termo, link: ehLink ? caminhoDoLink(item) : null, notas: [] };
				if (!uso.notas.includes(arquivo)) uso.notas.push(arquivo);
				usos.set(id, uso);
			}
		}
	}
	const saida = new Map<string, Uso[]>();
	for (const [chave, usos] of porChave) saida.set(chave, [...usos.values()].sort((a, b) => COLACAO.compare(a.termo, b.termo)));
	return saida;
}

/** Situação do termo no vocabulário importado (vazio quando é preferido ou não há vocabulário). */
function situacao(chave: string, termo: string): { texto: string; classe: string } | null {
	const c = indiceVocabularios().consultar(chave, termo);
	if (c.tipo === "ausente") return { texto: "Fora do vocabulário", classe: "is-fora" };
	if (c.tipo === "remissiva") return { texto: `Use: ${c.termo.termo}`, classe: "is-remissiva" };
	if (c.tipo === "grafia") return { texto: `Grafia: ${c.termo.termo}`, classe: "is-remissiva" };
	return null;
}

function rotuloGrupo(chave: string): string {
	const rotulo = ESQUEMAS.descricao.propriedades.find((p) => p.chave === chave)?.rotulo ?? chave;
	const nome = rotulo.replace(/^Ponto de acesso:\s*/, "");
	return nome.charAt(0).toLocaleUpperCase("pt-BR") + nome.slice(1);
}

export class VistaTermos extends ItemView {
	private filtro = "";
	private lista: HTMLElement | null = null;
	private readonly abertos = new Set<string>();
	private readonly agendar = debounce(() => this.desenharLista(), 300, true);

	constructor(leaf: WorkspaceLeaf) {
		super(leaf);
	}

	getViewType(): string {
		return TIPO_VISTA_TERMOS;
	}

	getDisplayText(): string {
		return "Termos em uso";
	}

	getIcon(): string {
		return iconeTermos();
	}

	async onOpen(): Promise<void> {
		const raiz = this.contentEl;
		raiz.empty();
		raiz.addClass("anb-termos");
		const busca = raiz.createEl("input", {
			cls: "anb-termos-busca",
			attr: { type: "search", placeholder: "Filtrar termos usados", spellcheck: "false" },
		});
		busca.addEventListener("input", () => {
			this.filtro = busca.value;
			this.desenharLista();
		});
		this.lista = raiz.createDiv({ cls: "anb-termos-lista" });
		this.registerEvent(this.app.metadataCache.on("changed", () => this.agendar()));
		this.registerEvent(this.app.vault.on("delete", () => this.agendar()));
		this.registerEvent(this.app.vault.on("rename", () => this.agendar()));
		this.register(aoMudarVocabularios(() => this.agendar()));
		this.app.workspace.onLayoutReady(() => this.desenharLista());
	}

	async onClose(): Promise<void> {
		this.agendar.cancel();
	}

	private desenharLista(): void {
		const lista = this.lista;
		if (lista === null) return;
		lista.empty();
		const filtro = chaveBusca(this.filtro);
		const todos = coletarTermos(this.app);
		const totalTermos = [...todos.values()].reduce((t, u) => t + u.length, 0);
		if (totalTermos === 0) {
			lista.createDiv({ cls: "anb-termos-vazio", text: "Nenhum ponto de acesso preenchido nas descrições." });
			return;
		}
		let mostrados = 0;
		for (const chave of CHAVES) {
			const usos = (todos.get(chave) ?? []).filter((u) => filtro === "" || chaveBusca(u.termo).includes(filtro));
			if (usos.length === 0) continue;
			mostrados += usos.length;
			lista.createDiv({ cls: "anb-termos-grupo", text: `8.1 ${rotuloGrupo(chave)} (${usos.length})` });
			for (const uso of usos) this.desenharUso(lista, chave, uso);
		}
		if (mostrados === 0) lista.createDiv({ cls: "anb-termos-vazio", text: "Nenhum termo usado corresponde ao filtro." });
	}

	private desenharUso(pai: HTMLElement, chave: string, uso: Uso): void {
		const id = `${chave}|${uso.link ?? ""}|${uso.termo}`;
		const det = pai.createEl("details", { cls: "anb-termos-item" });
		det.open = this.abertos.has(id);
		det.addEventListener("toggle", () => {
			if (det.open) this.abertos.add(id);
			else this.abertos.delete(id);
		});
		const resumo = det.createEl("summary", { cls: "anb-termos-resumo" });
		resumo.createSpan({ cls: "anb-termos-termo", text: uso.termo });
		const s = uso.link === null ? situacao(chave, uso.termo) : null;
		if (s !== null) resumo.createSpan({ cls: `anb-termos-marca ${s.classe}`, text: s.texto });
		resumo.createSpan({ cls: "anb-termos-contagem", text: String(uso.notas.length) });

		const corpo = det.createDiv({ cls: "anb-termos-corpo" });
		if (uso.link !== null) {
			const destino = this.app.metadataCache.getFirstLinkpathDest(uso.link, "");
			if (destino !== null) this.linkNota(corpo, destino, "Abrir o registro vinculado", "is-registro");
			else corpo.createDiv({ cls: "anb-termos-nota", text: `Link sem nota correspondente: ${uso.link}` });
		}
		for (const nota of uso.notas) {
			const fm = this.app.metadataCache.getFileCache(nota)?.frontmatter;
			const titulo = textoDe(fm?.["titulo"]) || nota.basename;
			const codigo = textoDe(fm?.["reference_code"]);
			this.linkNota(corpo, nota, titulo, "", codigo);
		}
	}

	private linkNota(pai: HTMLElement, nota: TFile, texto: string, classe: string, detalhe = ""): void {
		const linha = pai.createDiv({ cls: `anb-termos-nota-link ${classe}`.trim() });
		const a = linha.createEl("a", { text: texto, attr: { href: "#" } });
		a.addEventListener("click", (evento) => {
			evento.preventDefault();
			void this.app.workspace.getLeaf(false).openFile(nota);
		});
		if (detalhe !== "") linha.createSpan({ cls: "anb-termos-codigo", text: detalhe });
	}
}
