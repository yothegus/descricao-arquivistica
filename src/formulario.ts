// src/formulario.ts
import { AbstractInputSuggest, App, MarkdownView, Modal, Notice, Plugin, Setting, TFile, debounce, setIcon } from "obsidian";
import { ajudaPropriedade } from "./esquema/ajuda";
import { FORMATOS, FORMATOS_DIGITAIS, FORMATOS_FISICOS, ehAcrescimoLocal, especie, especieDigital } from "./esquema/dimensao";
import { ESQUEMAS } from "./esquema/index";
import { ehIdNivel, nivelPorId, podeSerPai, type IdNivel } from "./esquema/niveis";
import type { DefPropriedade, TipoRegistro, TipoValor } from "./esquema/tipos";
import { escolherIcone } from "./icones";
import { lerDuracao, lerQuantidade } from "./medidas";
import { TIPOS_REGISTRO } from "./rotulos-css";
import { exigida } from "./validacao";
import { enderecoParaNota, lerRaizes, textoRaizAusente, uriNesteComputador } from "./raizes";
import { isoValida, itensDe, lerObjetoDigital, nomeVisivel, textoDe, vazio } from "./valores";
import { PROPRIEDADES_VOCABULARIO, chaveBusca } from "./vocabulario";
import { abrirSeletorTermo, haVocabularioPara } from "./vocabulario-comandos";

/** Nomes das áreas de cada norma, pelo primeiro número do elemento. */
const AREAS: Readonly<Record<TipoRegistro, Readonly<Record<string, string>>>> = {
	descricao: {
		"1": "1 Área de identificação",
		"2": "2 Área de contextualização",
		"3": "3 Área de conteúdo e estrutura",
		"4": "4 Área de condições de acesso e uso",
		"5": "5 Área de fontes relacionadas",
		"6": "6 Área de notas",
		"7": "7 Área de controle da descrição",
		"8": "8 Área de pontos de acesso e indexação de assuntos",
	},
	entidade: { "1": "1 Área de identificação", "2": "2 Área de descrição", "3": "3 Área de relacionamentos", "4": "4 Área de controle" },
	instituicao: {
		"1": "1 Área de identificação",
		"2": "2 Área de contato",
		"3": "3 Área de descrição",
		"4": "4 Área de acesso",
		"5": "5 Área de serviços",
		"6": "6 Área de controle",
	},
	funcao: { "1": "1 Área de identificação", "2": "2 Área de contextualização", "3": "3 Área de relacionamentos", "4": "4 Área de controle" },
};

const NOME_TIPO: Readonly<Record<TipoRegistro, string>> = {
	descricao: "Descrição arquivística (NOBRADE)",
	entidade: "Registro de autoridade (ISAAR(CPF))",
	instituicao: "Instituição com acervo arquivístico (ISDIAH)",
	funcao: "Função (ISDF)",
};

/** Formato esperado nos campos de texto com regra de forma. */
const FORMATO_CAMPO: Partial<Record<TipoValor, string>> = {
	data: "AAAA-MM-DD",
	"data-iso": "AAAA, AAAA-MM ou AAAA-MM-DD",
	numero: "número",
	duracao: "HH:MM:SS",
};

/** Campos de texto que merecem caixa de várias linhas. */
const TEXTOS_LONGOS: ReadonlySet<string> = new Set(["condicoes_acesso", "dimensao_suporte", "status_legal"]);
const CONTROLADAS: ReadonlySet<string> = new Set(PROPRIEDADES_VOCABULARIO.map((p) => p.chave));

function tipoDe(app: App, arquivo: TFile): TipoRegistro | null {
	const valor: unknown = app.metadataCache.getFileCache(arquivo)?.frontmatter?.["tipo_registro"];
	return typeof valor === "string" && (TIPOS_REGISTRO as readonly string[]).includes(valor) ? (valor as TipoRegistro) : null;
}

function rotuloDe(p: DefPropriedade): string {
	return p.numero !== undefined ? `${p.numero} ${p.rotulo}` : p.rotulo;
}

function ehLink(valor: unknown): boolean {
	return Array.isArray(valor) || /^\[\[[^\]]+\]\]$/.test(textoDe(valor));
}

/** Valor comparável: listas sem itens vazios, textos sem espaços nas pontas. */
function normalizar(p: DefPropriedade, valor: unknown): unknown {
	if (p.tipo.startsWith("lista")) {
		return itensDe(valor)
			.map((v) => (Array.isArray(v) ? `[[${nomeVisivel(v)}]]` : textoDe(v)))
			.filter((v) => v !== "");
	}
	if (p.tipo === "numero") return lerQuantidade(valor) ?? (vazio(valor) ? null : textoDe(valor));
	if (p.tipo === "link" && Array.isArray(valor)) return `[[${nomeVisivel(valor)}]]`;
	return vazio(valor) ? "" : typeof valor === "number" ? valor : textoDe(valor);
}

/** Valor como vai para o frontmatter. */
function paraYaml(p: DefPropriedade, valor: unknown): unknown {
	const v = normalizar(p, valor);
	if (Array.isArray(v)) return v;
	if (v === "" || v === null) return p.tipo === "numero" || p.tipo === "data" ? null : "";
	return v;
}

/** Nome com que uma nota aparece nas sugestões. */
function nomeDaNota(app: App, nota: TFile): string {
	const fm = app.metadataCache.getFileCache(nota)?.frontmatter;
	const forma = textoDe(fm?.["forma_autorizada"]);
	if (forma !== "") return forma;
	const titulo = textoDe(fm?.["titulo"]);
	const codigo = textoDe(fm?.["reference_code"]);
	return [codigo, titulo].filter((t) => t !== "").join(" ") || nota.basename;
}

/** Sugestão de notas de um tipo para os campos de vínculo. */
class SugestaoNota extends AbstractInputSuggest<TFile> {
	constructor(
		private readonly appRef: App,
		private readonly entrada: HTMLInputElement,
		private readonly aceita: (nota: TFile) => boolean,
		private readonly aoEscolher: (nota: TFile) => void,
	) {
		super(appRef, entrada);
		this.limit = 30;
	}

	protected getSuggestions(consulta: string): TFile[] {
		const k = chaveBusca(consulta);
		return this.appRef.vault
			.getMarkdownFiles()
			.filter((f) => this.aceita(f))
			.filter((f) => k === "" || chaveBusca(`${nomeDaNota(this.appRef, f)} ${f.basename}`).includes(k))
			.sort((a, b) => nomeDaNota(this.appRef, a).localeCompare(nomeDaNota(this.appRef, b), "pt-BR"))
			.slice(0, this.limit);
	}

	renderSuggestion(nota: TFile, el: HTMLElement): void {
		el.createDiv({ text: nomeDaNota(this.appRef, nota) });
		if (nomeDaNota(this.appRef, nota) !== nota.basename) el.createDiv({ cls: "anb-form-sugestao-nota", text: nota.basename });
	}

	selectSuggestion(nota: TFile): void {
		this.aoEscolher(nota);
		this.entrada.value = "";
		this.close();
	}
}

/** Pergunta o que fazer com alterações não salvas quando o formulário é fechado. */
class ConfirmarSaida extends Modal {
	constructor(
		app: App,
		private readonly salvar: () => Promise<boolean>,
	) {
		super(app);
	}

	onOpen(): void {
		this.titleEl.setText("Alterações não salvas");
		this.contentEl.createEl("p", { text: "Os campos foram alterados e ainda não foram salvos na nota." });
		new Setting(this.contentEl)
			.addButton((b) =>
				b
					.setButtonText("Salvar")
					.setCta()
					.onClick(async () => {
						if (await this.salvar()) this.close();
					}),
			)
			.addButton((b) => b.setButtonText("Descartar").onClick(() => this.close()));
	}

	onClose(): void {
		this.contentEl.empty();
	}
}

export class FormularioCampos extends Modal {
	private readonly tipo: TipoRegistro;
	private readonly rascunho = new Map<string, unknown>();
	private readonly original = new Map<string, string>();
	private readonly erros = new Map<string, string>();
	private readonly fechadas = new Set<string>();
	private salvo = false;
	private corpo: HTMLElement | null = null;
	/** Campo que volta a receber o foco depois de redesenhar (lista recém-alterada). */
	private focar: string | null = null;

	constructor(
		app: App,
		private readonly arquivo: TFile,
		tipo: TipoRegistro,
	) {
		super(app);
		this.tipo = tipo;
		const fm = app.metadataCache.getFileCache(arquivo)?.frontmatter ?? {};
		for (const p of ESQUEMAS[tipo].propriedades) {
			const valor: unknown = fm[p.chave];
			this.rascunho.set(p.chave, Array.isArray(valor) ? [...(valor as unknown[])] : valor);
			this.original.set(p.chave, JSON.stringify(normalizar(p, valor)));
		}
	}

	onOpen(): void {
		this.modalEl.addClass("anb-form-modal");
		this.titleEl.setText(`Campos: ${this.arquivo.basename}`);
		this.scope.register(["Mod"], "Enter", () => {
			void this.salvarEFechar();
			return false;
		});
		this.corpo = this.contentEl.createDiv({ cls: "anb-form" });
		const rodape = this.contentEl.createDiv({ cls: "anb-form-rodape" });
		new Setting(rodape)
			.setDesc("Ctrl+Enter (Cmd+Enter no Mac) salva e fecha.")
			.addButton((b) => b.setButtonText("Cancelar").onClick(() => this.close()))
			.addButton((b) =>
				b
					.setButtonText("Salvar")
					.setCta()
					.onClick(() => void this.salvarEFechar()),
			);
		this.desenhar();
	}

	onClose(): void {
		this.contentEl.empty();
		if (!this.salvo && this.alterados().length > 0) new ConfirmarSaida(this.app, () => this.salvar()).open();
	}

	private nivel(): IdNivel | null {
		const v = textoDe(this.rascunho.get("level"));
		return this.tipo === "descricao" && ehIdNivel(v) ? v : null;
	}

	private aplicavel(p: DefPropriedade): boolean {
		if (p.chave === "tipo_registro") return false;
		// Codec só para documentos digitais (ou se já preenchido).
		if (p.chave === "dimensao_codec") return this.digital() || this.lista(p).length > 0 || textoDe(this.rascunho.get("dimensao_unidade")) === "disco óptico de vídeo";
		const nivel = this.nivel();
		return this.tipo !== "descricao" || p.niveis === undefined || nivel === null || p.niveis.includes(nivel);
	}

	private digital(): boolean {
		return especieDigital(textoDe(this.rascunho.get("dimensao_unidade")));
	}

	/** Opções do menu: o Formato muda conforme a unidade de medida (suporte físico ou arquivo digital). */
	private opcoes(p: DefPropriedade): readonly string[] {
		if (p.chave !== "dimensao_formato") return p.vocabulario ?? [];
		const esp = textoDe(this.rascunho.get("dimensao_unidade"));
		if (esp === "" || especie(esp) === undefined) return FORMATOS;
		return this.digital() ? FORMATOS_DIGITAIS : FORMATOS_FISICOS;
	}

	private desenhar(): void {
		const corpo = this.corpo;
		if (corpo === null) return;
		const rolagem = corpo.scrollTop;
		corpo.empty();
		const nivel = this.nivel();
		corpo.createDiv({
			cls: "anb-form-subtitulo",
			text: nivel !== null ? `${NOME_TIPO[this.tipo]} · ${nivelPorId(nivel).rotulo}` : NOME_TIPO[this.tipo],
		});
		const porArea = new Map<string, DefPropriedade[]>();
		for (const p of ESQUEMAS[this.tipo].propriedades) {
			if (!this.aplicavel(p)) continue;
			const area = (p.numero ?? "").split(".")[0] ?? "";
			porArea.set(area, [...(porArea.get(area) ?? []), p]);
		}
		const areas = [...porArea.keys()].sort((a, b) => Number(a || 99) - Number(b || 99));
		for (const area of areas) {
			const det = corpo.createEl("details", { cls: "anb-form-area" });
			det.open = !this.fechadas.has(area);
			det.addEventListener("toggle", () => {
				if (det.open) this.fechadas.delete(area);
				else this.fechadas.add(area);
			});
			det.createEl("summary", { cls: "anb-form-area-titulo", text: AREAS[this.tipo][area] ?? "Outros campos" });
			for (const p of porArea.get(area) ?? []) this.campo(det, p);
		}
		// Redesenhar não pode tirar o usuário do lugar em que estava.
		corpo.scrollTop = rolagem;
		if (this.focar !== null) {
			const campo = [...corpo.querySelectorAll<HTMLElement>(".anb-form-campo")].find((el) => el.dataset["chave"] === this.focar);
			campo?.querySelector<HTMLElement>(".anb-form-entrada")?.focus();
			this.focar = null;
		}
	}

	private definir(p: DefPropriedade, valor: unknown, redesenhar = false): void {
		this.rascunho.set(p.chave, valor);
		if (redesenhar) this.desenhar();
	}

	/** Valores do campo como lista (o vínculo único vira lista de zero ou um item). */
	private lista(p: DefPropriedade): string[] {
		return itensDe(this.rascunho.get(p.chave))
			.map((v) => (Array.isArray(v) ? `[[${nomeVisivel(v)}]]` : textoDe(v)))
			.filter((v) => v !== "");
	}

	/** O rótulo do Formato acompanha a unidade de medida: suporte físico ou arquivo digital. */
	private rotuloCampo(p: DefPropriedade): string {
		if (p.chave !== "dimensao_formato") return rotuloDe(p);
		const unidade = textoDe(this.rascunho.get("dimensao_unidade"));
		if (unidade === "" || especie(unidade) === undefined) return rotuloDe(p);
		return this.digital() ? "1.5 Formato do arquivo (contêiner)" : "1.5 Formato do suporte";
	}

	private campo(pai: HTMLElement, p: DefPropriedade): void {
		const s = new Setting(pai).setName(this.rotuloCampo(p));
		s.settingEl.addClass("anb-form-campo");
		s.settingEl.dataset["chave"] = p.chave;
		if (exigida(p, this.tipo, this.nivel())) s.nameEl.createSpan({ cls: "anb-form-obrigatorio", text: "Obrigatório" });
		const ajuda = ajudaPropriedade(this.tipo, p.chave);
		if (ajuda !== undefined) s.setDesc(ajuda.exemplo !== undefined ? `${ajuda.texto} Ex.: ${ajuda.exemplo}` : ajuda.texto);
		const erroEl = s.infoEl.createDiv({ cls: "anb-form-erro" });
		const mostrarErro = (mensagem: string): void => {
			if (mensagem === "") this.erros.delete(p.chave);
			else this.erros.set(p.chave, `${rotuloDe(p)}: ${mensagem}`);
			erroEl.setText(mensagem);
		};
		const valor = this.rascunho.get(p.chave);

		switch (p.tipo) {
			case "texto":
				if (TEXTOS_LONGOS.has(p.chave)) {
					s.addTextArea((t) => t.setValue(textoDe(valor)).onChange((v) => this.definir(p, v)));
				} else {
					s.addText((t) => t.setValue(textoDe(valor)).onChange((v) => this.definir(p, v)));
				}
				return;
			case "data":
			case "data-iso":
			case "numero":
			case "duracao":
				s.addText((t) => {
					const exemplo = FORMATO_CAMPO[p.tipo] ?? "";
					t.setPlaceholder(exemplo).setValue(textoDe(valor));
					const conferir = (v: string): void => {
						const texto = v.trim();
						let ok = true;
						if (texto !== "") {
							if (p.tipo === "data") ok = /^\d{4}-\d{2}-\d{2}$/.test(texto) && isoValida(texto);
							else if (p.tipo === "data-iso") ok = isoValida(texto);
							else if (p.tipo === "numero") ok = lerQuantidade(texto) !== null;
							else ok = lerDuracao(texto) !== null;
						}
						mostrarErro(ok ? "" : `use o formato ${exemplo}.`);
						this.definir(p, p.tipo === "numero" && ok && texto !== "" ? lerQuantidade(texto) : texto);
					};
					t.onChange(conferir);
				});
				return;
			case "vocabulario":
				s.addDropdown((d) => {
					const opcoes = this.opcoes(p);
					const local = (v: string): string =>
						(p.chave === "dimensao_unidade" && ehAcrescimoLocal("especie", v)) || (p.chave === "dimensao_formato" && ehAcrescimoLocal("formato", v))
							? `${v} (acréscimo local)`
							: v;
					d.addOption("", "—");
					for (const v of opcoes) d.addOption(v, p.chave === "level" && ehIdNivel(v) ? nivelPorId(v).rotulo : local(v));
					const atual = textoDe(valor);
					if (atual !== "" && !opcoes.includes(atual)) d.addOption(atual, `${atual} (fora da lista)`);
					// Nível e unidade de medida mudam os campos que aparecem (aplicáveis, formatos, codec).
					d.setValue(atual).onChange((v) => this.definir(p, v, p.chave === "level" || p.chave === "dimensao_unidade"));
				});
				return;
			case "link":
				this.editorLinks(s, p, true);
				return;
			case "lista-links":
				this.editorLinks(s, p, false);
				return;
			case "lista-vocabulario":
				this.editorLista(s, p, (controle, adicionar) => {
					const usados = new Set(this.lista(p));
					const livres = (p.vocabulario ?? []).filter((v) => !usados.has(v));
					if (livres.length === 0) return;
					const sel = controle.createEl("select", { cls: "dropdown" });
					sel.createEl("option", { text: "Adicionar…", attr: { value: "" } });
					for (const v of livres) {
						const local = p.chave === "dimensao_codec" && ehAcrescimoLocal("codec", v);
						sel.createEl("option", { text: local ? `${v} (acréscimo local)` : v, attr: { value: v } });
					}
					sel.addEventListener("change", () => {
						if (sel.value !== "") adicionar(sel.value);
					});
				});
				return;
			case "lista-uri":
				this.editorLista(s, p, (controle, adicionar) => {
					const entrada = controle.createEl("input", {
						cls: "anb-form-entrada",
						attr: { type: "text", placeholder: "Cole o endereço da web ou o caminho do arquivo" },
					});
					const incluir = (): void => {
						const texto = entrada.value.trim();
						if (texto === "") return;
						// Arquivo dentro de uma raiz externa deste computador fica relativo a ela.
						const endereco = enderecoParaNota(texto, lerRaizes(this.app));
						if (endereco === null) {
							mostrarErro("não é endereço da web, endereço file:// nem caminho de arquivo.");
							return;
						}
						mostrarErro("");
						adicionar(endereco);
					};
					entrada.addEventListener("keydown", (evento) => {
						if (evento.key === "Enter" && !evento.isComposing) {
							evento.preventDefault();
							incluir();
						}
					});
					const botao = controle.createEl("button", { text: "Adicionar" });
					botao.addEventListener("click", incluir);
				});
				return;
			case "lista":
				this.editorLista(s, p, (controle, adicionar) => {
					const entrada = controle.createEl("input", { cls: "anb-form-entrada", attr: { type: "text", placeholder: "Digite e tecle Enter" } });
					entrada.addEventListener("keydown", (evento) => {
						if (evento.key === "Enter" && !evento.isComposing && entrada.value.trim() !== "") {
							evento.preventDefault();
							adicionar(entrada.value.trim());
						}
					});
					// Pontos de acesso de nomes: sugere registros de autoridade (link) e aceita texto livre.
					if (p.chave === "pa_nomes") {
						entrada.placeholder = "Busque um registro de autoridade ou digite e tecle Enter";
						new SugestaoNota(this.app, entrada, (f) => tipoDe(this.app, f) === "entidade", (f) => adicionar(this.linkPara(f)));
					}
					if (CONTROLADAS.has(p.chave) && haVocabularioPara(p.chave)) {
						const botao = controle.createEl("button", { text: "Escolher termo do vocabulário" });
						botao.addEventListener("click", () => abrirSeletorTermo(this.app, this.arquivo, p.chave, adicionar));
					}
				});
				return;
		}
	}

	private linkPara(nota: TFile): string {
		return `[[${this.app.metadataCache.fileToLinktext(nota, this.arquivo.path, true)}]]`;
	}

	/** Chips dos valores, com remoção, e um controle para acrescentar. Vínculo único guarda texto. */
	private editorLista(
		s: Setting,
		p: DefPropriedade,
		controles: (pai: HTMLElement, adicionar: (v: string) => void) => void,
		unico = false,
	): void {
		s.settingEl.addClass("anb-form-lista");
		const itens = s.controlEl.createDiv({ cls: "anb-form-itens" });
		const adicionar = (v: string): void => {
			const atual = this.lista(p);
			if (unico) this.definir(p, v);
			else if (!atual.includes(v)) this.definir(p, [...atual, v]);
			this.focar = p.chave;
			this.desenhar();
		};
		for (const [i, item] of this.lista(p).entries()) {
			const chip = itens.createSpan({ cls: "anb-form-chip" });
			const link = ehLink(item);
			const objeto = p.tipo === "lista-uri" ? lerObjetoDigital(item) : null;
			chip.createSpan({ text: link ? nomeVisivel(item) : (objeto?.rotulo ?? item) });
			if (objeto !== null) {
				const uri = uriNesteComputador(objeto, lerRaizes(this.app));
				chip.setAttribute("title", objeto.externo === undefined ? objeto.uri : `${item}\n${uri ?? textoRaizAusente(objeto.externo)}`);
			}
			if (link && this.app.metadataCache.getFirstLinkpathDest(nomeVisivel(item), this.arquivo.path) === null) {
				chip.addClass("is-quebrado");
				chip.setAttribute("title", "Link sem nota correspondente");
			}
			const remover = chip.createSpan({ cls: "anb-form-chip-remover", attr: { "aria-label": "Remover" } });
			setIcon(remover, "x");
			remover.addEventListener("click", () => {
				const atual = this.lista(p);
				atual.splice(i, 1);
				this.definir(p, unico ? "" : atual, true);
			});
		}
		controles(s.controlEl.createDiv({ cls: "anb-form-acrescentar" }), adicionar);
	}

	/** Vínculo: só notas existentes do tipo certo, escolhidas na lista de sugestões. */
	private editorLinks(s: Setting, p: DefPropriedade, unico: boolean): void {
		const aceita = (f: TFile): boolean => {
			if (f.path === this.arquivo.path) return false;
			if (p.alvo === undefined || tipoDe(this.app, f) !== p.alvo) return false;
			if (p.chave !== "parent_id") return true;
			// Nível superior: só descrições cujo nível pode ficar acima do nível desta nota.
			const nivel = this.nivel();
			const outro = textoDe(this.app.metadataCache.getFileCache(f)?.frontmatter?.["level"]);
			return nivel === null || !ehIdNivel(outro) || podeSerPai(outro, nivel);
		};
		this.editorLista(
			s,
			p,
			(controle, adicionar) => {
				if (unico && this.lista(p).length > 0) return;
				const entrada = controle.createEl("input", { cls: "anb-form-entrada", attr: { type: "text", placeholder: "Digite para buscar" } });
				new SugestaoNota(this.app, entrada, aceita, (f) => adicionar(this.linkPara(f)));
			},
			unico,
		);
	}

	private alterados(): DefPropriedade[] {
		return ESQUEMAS[this.tipo].propriedades.filter((p) => JSON.stringify(normalizar(p, this.rascunho.get(p.chave))) !== this.original.get(p.chave));
	}

	/** Grava só os campos alterados, sobre o frontmatter atual (outras edições feitas enquanto isso ficam). */
	private async salvar(): Promise<boolean> {
		if (this.erros.size > 0) {
			new Notice(`Corrija antes de salvar:\n${[...this.erros.values()].join("\n")}`, 8000);
			return false;
		}
		const alterados = this.alterados();
		if (alterados.length === 0) return true;
		await this.app.fileManager.processFrontMatter(this.arquivo, (fm: Record<string, unknown>) => {
			for (const p of alterados) fm[p.chave] = paraYaml(p, this.rascunho.get(p.chave));
		});
		for (const p of alterados) this.original.set(p.chave, JSON.stringify(normalizar(p, this.rascunho.get(p.chave))));
		new Notice(alterados.length === 1 ? "1 campo salvo." : `${alterados.length} campos salvos.`);
		return true;
	}

	private async salvarEFechar(): Promise<void> {
		if (!(await this.salvar())) return;
		this.salvo = true;
		this.close();
	}
}

export function abrirFormulario(app: App, arquivo: TFile | null): void {
	if (arquivo === null) return;
	const tipo = tipoDe(app, arquivo);
	if (tipo === null) {
		new Notice("A nota não é um registro do plugin: falta a propriedade tipo_registro.");
		return;
	}
	new FormularioCampos(app, arquivo, tipo).open();
}

export function iconeFormulario(): string {
	return escolherIcone(["clipboard-edit", "clipboard-pen", "pencil"]);
}

/** Botão no cabeçalho das notas do plugin (leitura e edição) e comando. */
export function registrarFormulario(plugin: Plugin): void {
	const app = plugin.app;
	const botoes = new Map<MarkdownView, HTMLElement>();
	const atualizar = (): void => {
		app.workspace.iterateAllLeaves((leaf) => {
			const vista = leaf.view;
			if (!(vista instanceof MarkdownView)) return;
			const registro = vista.file !== null && tipoDe(app, vista.file) !== null;
			let botao = botoes.get(vista);
			if (botao === undefined && registro) {
				botao = vista.addAction(iconeFormulario(), "Abrir formulário dos campos", () => abrirFormulario(app, vista.file));
				botoes.set(vista, botao);
			}
			botao?.toggle(registro);
		});
		// Esquece abas fechadas.
		for (const vista of [...botoes.keys()]) if (!vista.containerEl.isConnected) botoes.delete(vista);
	};
	const agendar = debounce(atualizar, 150, true);
	plugin.registerEvent(app.workspace.on("layout-change", agendar));
	plugin.registerEvent(app.workspace.on("file-open", agendar));
	plugin.registerEvent(app.metadataCache.on("changed", agendar));
	app.workspace.onLayoutReady(atualizar);
	plugin.register(() => {
		agendar.cancel();
		for (const botao of botoes.values()) botao.remove();
		botoes.clear();
	});
	plugin.addCommand({
		id: "abrir-formulario",
		name: "Abrir formulário dos campos",
		checkCallback: (verificando) => {
			const arquivo = app.workspace.getActiveFile();
			if (arquivo === null || tipoDe(app, arquivo) === null) return false;
			if (!verificando) abrirFormulario(app, arquivo);
			return true;
		},
	});
}
