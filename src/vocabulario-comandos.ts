// src/vocabulario-comandos.ts
import { App, Modal, Notice, Plugin, Setting, SuggestModal, TFile, debounce, normalizePath } from "obsidian";
import { gravarTexto } from "./arquivos";
import { hoje, nmtoken, textoDe, vazio } from "./valores";
import {
	COLUNAS_CSV,
	ErroImportacao,
	PROPRIEDADES_VOCABULARIO,
	converterCsv,
	definirVocabularios,
	indiceVocabularios,
	lerVocabulario,
	serializarVocabulario,
	type RelatorioImportacao,
	type Sugestao,
	type Vocabulario,
} from "./vocabulario";
import { fmDe } from "./vinculos";

/** Suposição: pasta fixa na raiz do cofre, um arquivo .json por vocabulário. */
export const PASTA_VOCABULARIOS = "Vocabulários";

function naPasta(caminho: string): boolean {
	return caminho.startsWith(`${normalizePath(PASTA_VOCABULARIOS)}/`) && caminho.endsWith(".json");
}

/** Lê todos os vocabulários da pasta e atualiza o registro; avisa os arquivos fora do formato. */
async function carregarVocabularios(app: App): Promise<void> {
	const arquivos = app.vault.getFiles().filter((f) => naPasta(f.path));
	const lidos: Vocabulario[] = [];
	const invalidos: string[] = [];
	for (const arquivo of arquivos) {
		const vocabulario = lerVocabulario(await app.vault.cachedRead(arquivo));
		if (vocabulario !== null) lidos.push(vocabulario);
		else invalidos.push(arquivo.path);
	}
	definirVocabularios(lidos);
	if (invalidos.length > 0) new Notice(`Vocabulário ignorado (formato não reconhecido): ${invalidos.join(", ")}.`, 8000);
}

function descreverRelatorio(r: RelatorioImportacao): string {
	const partes = [`${r.termos} termos e ${r.remissivas} remissivas`];
	if (r.repetidasUnidas > 0) partes.push(`${r.repetidasUnidas} linhas repetidas unidas`);
	if (r.genericosCalculados > 0) partes.push(`${r.genericosCalculados} termos genéricos calculados`);
	if (r.ignoradasStatus > 0) partes.push(`${r.ignoradasStatus} linhas com status não vigente ignoradas`);
	if (r.remissivasConflitantes > 0) partes.push(`${r.remissivasConflitantes} remissivas ambíguas descartadas`);
	if (r.referenciasSemTermo > 0) partes.push(`${r.referenciasSemTermo} referências a termos inexistentes descartadas`);
	return partes.join("; ");
}

/** Escolha do CSV (no computador ou no celular), nome, código e propriedades controladas. */
class ImportarVocabulario extends Modal {
	private arquivo: File | null = null;
	private nome = "";
	private codigo = "";
	private readonly aplicaA = new Set<string>(["pa_assuntos"]);

	onOpen(): void {
		const { contentEl } = this;
		this.titleEl.setText("Importar vocabulário controlado");
		const ajuda = contentEl.createEl("p", { text: "CSV com uma linha por termo; a única coluna obrigatória é a do termo preferido. Itens de uma mesma célula vão separados por |. Colunas reconhecidas: " });
		COLUNAS_CSV.forEach((coluna, i) => {
			ajuda.createEl("code", { text: coluna });
			ajuda.appendText(i < COLUNAS_CSV.length - 1 ? ", " : ".");
		});

		// Seletor de arquivo do sistema: funciona no computador e no celular, sem copiar o CSV para o cofre.
		const entrada = contentEl.createEl("input", { type: "file", attr: { accept: ".csv,text/csv" } });
		entrada.hide();
		const linhaArquivo = new Setting(contentEl).setName("Arquivo CSV").setDesc("Nenhum arquivo escolhido.");
		linhaArquivo.addButton((b) => b.setButtonText("Escolher arquivo").onClick(() => entrada.click()));

		let campoNome: { setValue(v: string): unknown } | null = null;
		let campoCodigo: { setValue(v: string): unknown } | null = null;
		new Setting(contentEl)
			.setName("Nome do vocabulário")
			.setDesc("Aparece no seletor de termos e nas mensagens de validação.")
			.addText((t) => {
				campoNome = t;
				t.onChange((v) => {
					this.nome = v.trim();
				});
			});
		new Setting(contentEl)
			.setName("Código")
			.setDesc("Sem espaços; identifica a fonte do termo na EAD (atributo source) e dá nome ao arquivo.")
			.addText((t) => {
				campoCodigo = t;
				t.onChange((v) => {
					this.codigo = nmtoken(v).toLowerCase();
				});
			});
		for (const p of PROPRIEDADES_VOCABULARIO) {
			new Setting(contentEl).setName(`Controla o ponto de acesso: ${p.rotulo}`).addToggle((t) =>
				t.setValue(this.aplicaA.has(p.chave)).onChange((ligado) => {
					if (ligado) this.aplicaA.add(p.chave);
					else this.aplicaA.delete(p.chave);
				}),
			);
		}
		entrada.addEventListener("change", () => {
			const escolhido = entrada.files?.[0] ?? null;
			this.arquivo = escolhido;
			if (escolhido === null) return;
			linhaArquivo.setDesc(escolhido.name);
			const base = escolhido.name.replace(/\.[^.]+$/, "");
			if (this.nome === "") {
				this.nome = base;
				campoNome?.setValue(base);
			}
			if (this.codigo === "") {
				this.codigo = nmtoken(base).toLowerCase();
				campoCodigo?.setValue(this.codigo);
			}
		});
		new Setting(contentEl).addButton((b) =>
			b
				.setButtonText("Importar")
				.setCta()
				.onClick(() => {
					void this.importar();
				}),
		);
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private async importar(): Promise<void> {
		if (this.arquivo === null) {
			new Notice("Escolha o arquivo CSV.");
			return;
		}
		if (this.nome === "" || this.codigo === "") {
			new Notice("Preencha o nome e o código do vocabulário.");
			return;
		}
		if (this.aplicaA.size === 0) {
			new Notice("Escolha ao menos um ponto de acesso controlado pelo vocabulário.");
			return;
		}
		try {
			const texto = await this.arquivo.text();
			const { vocabulario, relatorio } = converterCsv(texto, {
				codigo: this.codigo,
				nome: this.nome,
				origem: this.arquivo.name,
				importado: hoje(),
				aplicaA: PROPRIEDADES_VOCABULARIO.map((p) => p.chave).filter((c) => this.aplicaA.has(c)),
			});
			const caminho = await gravarTexto(this.app, PASTA_VOCABULARIOS, `${this.codigo}.json`, serializarVocabulario(vocabulario));
			await carregarVocabularios(this.app);
			new Notice(`Vocabulário gravado em ${caminho}: ${descreverRelatorio(relatorio)}.`, 12000);
			this.close();
		} catch (erro) {
			const mensagem = erro instanceof ErroImportacao ? erro.message : `Falha na importação: ${String(erro)}`;
			new Notice(mensagem, 10000);
			if (!(erro instanceof ErroImportacao)) console.error(erro);
		}
	}
}

/** Acrescenta o termo à lista da propriedade, sem repetir; devolve false se já estava lá. */
async function inserirTermo(app: App, arquivo: TFile, chave: string, termo: string): Promise<boolean> {
	let novo = true;
	await app.fileManager.processFrontMatter(arquivo, (fm: Record<string, unknown>) => {
		const atual = fm[chave];
		const lista: unknown[] = Array.isArray(atual) ? [...(atual as unknown[])] : vazio(atual) ? [] : [atual];
		novo = !lista.some((v) => textoDe(v) === termo);
		if (novo) lista.push(termo);
		fm[chave] = lista;
	});
	return novo;
}

/** Busca no termo e nas remissivas; a remissiva escolhida insere o termo preferido. */
class SeletorTermo extends SuggestModal<Sugestao> {
	/** aoEscolher: entrega o termo em vez de gravá-lo na nota (usado pelo formulário). */
	constructor(
		app: App,
		private readonly arquivo: TFile | null,
		private readonly chave: string,
		private readonly rotulo: string,
		private readonly aoEscolher?: (termo: string) => void,
	) {
		super(app);
		this.limit = 60;
		this.setPlaceholder(`Termo para ponto de acesso: ${rotulo} (busca também nas remissivas)`);
	}

	getSuggestions(consulta: string): Sugestao[] {
		this.emptyStateText = consulta.trim().length < 2 ? "Digite ao menos duas letras do termo ou da remissiva." : "Nenhum termo encontrado.";
		return indiceVocabularios().buscar(this.chave, consulta, this.limit);
	}

	renderSuggestion(s: Sugestao, el: HTMLElement): void {
		const conteudo = el.createDiv({ cls: "suggestion-content" });
		conteudo.createDiv({ cls: "suggestion-title", text: s.termo.termo });
		const detalhes = [
			s.remissiva !== null ? `remissiva: ${s.remissiva}` : null,
			s.termo.bt.length > 0 ? `TG: ${s.termo.bt.slice(0, 3).join("; ")}` : null,
			s.vocabulario.nome,
		].filter((d): d is string => d !== null);
		conteudo.createDiv({ cls: "suggestion-note", text: detalhes.join(" · ") });
	}

	onChooseSuggestion(s: Sugestao): void {
		const termo = s.termo.termo;
		if (this.aoEscolher !== undefined || this.arquivo === null) {
			this.aoEscolher?.(termo);
			return;
		}
		inserirTermo(this.app, this.arquivo, this.chave, termo)
			.then((novo) => {
				const via = s.remissiva !== null ? `"${s.remissiva}" é remissiva; ` : "";
				new Notice(novo ? `${via}"${termo}" incluído em ponto de acesso: ${this.rotulo}.` : `"${termo}" já estava em ponto de acesso: ${this.rotulo}.`);
			})
			.catch((erro: unknown) => {
				new Notice(`Não foi possível gravar o termo: ${String(erro)}`);
			});
	}
}

/** Há ao menos um vocabulário carregado. */
export function haVocabularios(): boolean {
	return PROPRIEDADES_VOCABULARIO.some((p) => indiceVocabularios().porPropriedade(p.chave).length > 0);
}

/** Algum vocabulário controla o campo: só então aparece o botão de escolha de termo. */
export function haVocabularioPara(chave: string): boolean {
	return indiceVocabularios().porPropriedade(chave).length > 0;
}

/** Liga e desliga, por vocabulário, os pontos de acesso que ele controla (reescreve aplicaA no .json). */
class ConfigurarVocabularios extends Modal {
	private itens: { arquivo: TFile; vocabulario: Vocabulario; aplicaA: Set<string> }[] = [];

	onOpen(): void {
		this.titleEl.setText("Vocabulários controlados");
		void this.carregar();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private async carregar(): Promise<void> {
		const arquivos = this.app.vault.getFiles().filter((f) => naPasta(f.path));
		this.itens = [];
		for (const arquivo of arquivos) {
			const vocabulario = lerVocabulario(await this.app.vault.cachedRead(arquivo));
			if (vocabulario !== null) this.itens.push({ arquivo, vocabulario, aplicaA: new Set(vocabulario.aplicaA) });
		}
		this.itens.sort((a, b) => a.vocabulario.nome.localeCompare(b.vocabulario.nome, "pt-BR"));
		this.desenhar();
	}

	private desenhar(): void {
		const { contentEl } = this;
		contentEl.empty();
		if (this.itens.length === 0) {
			contentEl.createEl("p", { text: `Nenhum vocabulário em ${PASTA_VOCABULARIOS}/. Importe um pelo comando de importação de vocabulário controlado.` });
			return;
		}
		contentEl.createEl("p", {
			cls: "setting-item-description",
			text: "Escolha os pontos de acesso (8.1) que cada vocabulário controla. Em nomes, prefira o link para o registro de autoridade (ISAAR); o vocabulário serve aos nomes que não têm registro próprio.",
		});
		for (const item of this.itens) {
			new Setting(contentEl).setName(`${item.vocabulario.nome} (${item.vocabulario.codigo})`).setDesc(item.arquivo.path).setHeading();
			for (const p of PROPRIEDADES_VOCABULARIO) {
				new Setting(contentEl).setName(`Ponto de acesso: ${p.rotulo}`).addToggle((t) =>
					t.setValue(item.aplicaA.has(p.chave)).onChange((ligado) => {
						if (ligado) item.aplicaA.add(p.chave);
						else item.aplicaA.delete(p.chave);
					}),
				);
			}
		}
		new Setting(contentEl)
			.addButton((b) => b.setButtonText("Cancelar").onClick(() => this.close()))
			.addButton((b) =>
				b
					.setButtonText("Salvar")
					.setCta()
					.onClick(() => void this.salvar()),
			);
	}

	private async salvar(): Promise<void> {
		const semCampo = this.itens.filter((i) => i.aplicaA.size === 0).map((i) => i.vocabulario.nome);
		if (semCampo.length > 0) {
			new Notice(`Escolha ao menos um ponto de acesso para: ${semCampo.join(", ")}.`);
			return;
		}
		let alterados = 0;
		try {
			for (const item of this.itens) {
				const aplicaA = PROPRIEDADES_VOCABULARIO.map((p) => p.chave).filter((c) => item.aplicaA.has(c));
				if (aplicaA.join("|") === item.vocabulario.aplicaA.join("|")) continue;
				// Relê o arquivo no momento da gravação: só aplicaA muda.
				await this.app.vault.process(item.arquivo, (texto) => {
					const atual = lerVocabulario(texto);
					return atual === null ? texto : serializarVocabulario({ ...atual, aplicaA });
				});
				alterados++;
			}
			await carregarVocabularios(this.app);
			new Notice(alterados === 0 ? "Nenhuma alteração." : `${alterados} vocabulário(s) atualizado(s).`);
			this.close();
		} catch (erro) {
			new Notice(`Não foi possível gravar: ${String(erro)}`);
		}
	}
}

export function abrirConfiguracaoVocabularios(app: App): void {
	new ConfigurarVocabularios(app).open();
}

/** Abre o seletor de termos do ponto de acesso ou explica por que não há termos para ele. */
export function abrirSeletorTermo(app: App, arquivo: TFile, chave: string, aoEscolher?: (termo: string) => void): void {
	const p = PROPRIEDADES_VOCABULARIO.find((x) => x.chave === chave);
	if (p === undefined) return;
	if (indiceVocabularios().porPropriedade(chave).length === 0) {
		const motivo = haVocabularios()
			? `Os vocabulários importados não controlam ${p.rotulo}. Ligue-o pelo comando "Configurar pontos de acesso dos vocabulários" ou nas configurações do plugin.`
			: "Importe um vocabulário pelo comando de importação de vocabulário controlado.";
		new Notice(`Nenhum vocabulário para o ponto de acesso ${p.rotulo}. ${motivo}`, 12000);
		return;
	}
	new SeletorTermo(app, arquivo, chave, p.rotulo, aoEscolher).open();
}

export function registrarVocabularios(plugin: Plugin): void {
	const app = plugin.app;
	const recarregar = debounce(() => void carregarVocabularios(app), 500, true);
	// Eventos só depois da carga do cofre: antes dela, "create" dispara para cada arquivo existente.
	app.workspace.onLayoutReady(() => {
		void carregarVocabularios(app);
		plugin.registerEvent(app.vault.on("create", (f) => naPasta(f.path) && recarregar()));
		plugin.registerEvent(app.vault.on("modify", (f) => naPasta(f.path) && recarregar()));
		plugin.registerEvent(app.vault.on("delete", (f) => naPasta(f.path) && recarregar()));
		plugin.registerEvent(app.vault.on("rename", (f, antigo) => (naPasta(f.path) || naPasta(antigo)) && recarregar()));
	});
	plugin.register(() => definirVocabularios([]));

	plugin.addCommand({
		id: "configurar-vocabularios",
		name: "Configurar pontos de acesso dos vocabulários",
		callback: () => abrirConfiguracaoVocabularios(app),
	});

	plugin.addCommand({
		id: "importar-vocabulario",
		name: "Importar vocabulário controlado (CSV)",
		callback: () => {
			new ImportarVocabulario(app).open();
		},
	});
	for (const p of PROPRIEDADES_VOCABULARIO) {
		plugin.addCommand({
			id: `inserir-termo-${p.chave.replace(/^pa_/, "")}`,
			name: `Inserir termo controlado: ${p.rotulo}`,
			checkCallback: (verificando: boolean) => {
				const ativo = app.workspace.getActiveFile();
				if (ativo === null || fmDe(app, ativo)["tipo_registro"] !== "descricao" || !haVocabularioPara(p.chave)) return false;
				if (!verificando) abrirSeletorTermo(app, ativo, p.chave);
				return true;
			},
		});
	}
}

