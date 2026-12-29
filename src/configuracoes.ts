// src/configuracoes.ts
import { App, Notice, Plugin, PluginSettingTab, Setting, type SettingDefinitionItem } from "obsidian";
import { LISTAS_LOCAIS_VAZIAS, definirListasLocais, lerListasLocais, type ListasLocais } from "./esquema/dimensao";
import { EditarListasLocais } from "./listas-locais";
import { gravarRaizes, lerNomesDeRaizes, lerRaizes, temArmazenamentoLocal } from "./raizes";
import { AJUDA_RAIZES, ConfigurarRaizes } from "./raizes-modal";
import { avisarMudancaDeListas } from "./vocabulario";
import { abrirConfiguracaoVocabularios } from "./vocabulario-comandos";

/** Preferências do plugin (só preferências: os registros ficam nas notas). */
export type ModoCampos = "painel" | "formulario";

export interface Configuracoes {
	modoCampos: ModoCampos;
	/** Acréscimos do usuário às listas do 1.5 (espécie, formato, codec). */
	listasLocais: ListasLocais;
	/** Só os nomes das raízes externas. As pastas ficam no localStorage de cada computador (raizes.ts). */
	raizesExternas: readonly string[];
}

export const PADRAO: Configuracoes = { modoCampos: "painel", listasLocais: LISTAS_LOCAIS_VAZIAS, raizesExternas: [] };

/** No corpo da janela: oculta o painel de propriedades nas notas do plugin. */
const CLASSE_SEM_PAINEL = "anb-sem-painel-propriedades";

export interface PluginComConfiguracoes extends Plugin {
	configuracoes: Configuracoes;
	salvarConfiguracoes(): Promise<void>;
}

/** Lê data.json aceitando só valores conhecidos. */
export function lerConfiguracoes(dados: unknown): Configuracoes {
	const lidos = typeof dados === "object" && dados !== null ? (dados as Partial<Record<keyof Configuracoes, unknown>>) : {};
	return {
		modoCampos: lidos.modoCampos === "formulario" ? "formulario" : PADRAO.modoCampos,
		listasLocais: lerListasLocais(lidos.listasLocais),
		raizesExternas: lerNomesDeRaizes(lidos.raizesExternas),
	};
}

/** Contagem para a descrição da configuração. */
function resumoListas(l: ListasLocais): string {
	const n = l.especies.length + l.formatosFisicos.length + l.formatosDigitais.length + l.codecs.length;
	return n === 0 ? "Nenhum acréscimo." : `${n} acréscimo(s): ${l.especies.length} unidade(s) de medida, ${l.formatosFisicos.length + l.formatosDigitais.length} formato(s), ${l.codecs.length} codec(s).`;
}

/** Aplica o modo nas janelas abertas, inclusive as destacadas. */
export function registrarModoCampos(plugin: PluginComConfiguracoes): () => void {
	const docs = new Set<Document>([plugin.app.workspace.containerEl.doc]);
	const aplicar = (): void => {
		for (const doc of docs) doc.body.toggleClass(CLASSE_SEM_PAINEL, plugin.configuracoes.modoCampos === "formulario");
	};
	plugin.registerEvent(
		plugin.app.workspace.on("window-open", (janela) => {
			docs.add(janela.doc);
			aplicar();
		}),
	);
	plugin.registerEvent(plugin.app.workspace.on("window-close", (janela) => docs.delete(janela.doc)));
	plugin.register(() => {
		for (const doc of docs) doc.body.removeClass(CLASSE_SEM_PAINEL);
	});
	aplicar();
	return aplicar;
}

const NOME_MODO = "Edição dos campos";
const DESCRICAO_MODO =
	"Nas notas do plugin, edite os campos no painel de propriedades do Obsidian ou no formulário em janela. Com o formulário, o painel fica oculto nessas notas; abra o formulário pelo botão no cabeçalho da nota ou pelo comando.";
const OPCOES_MODO: Record<string, string> = { painel: "Painel de propriedades", formulario: "Formulário em janela" };
const NOME_VOCABULARIOS = "Vocabulários controlados";
const DESCRICAO_VOCABULARIOS = "Escolha, para cada vocabulário importado, os pontos de acesso (8.1) que ele controla.";
const NOME_LISTAS = "Acréscimos locais às listas do 1.5";
const DESCRICAO_LISTAS =
	"Unidades de medida, formatos e codecs que faltam nas listas do plugin. Gêneros documentais e suportes seguem a NOBRADE e não recebem acréscimos.";
const NOME_RAIZES = "Raízes externas";
const DESCRICAO_RAIZES = `Pastas fora do cofre com objetos digitais, para a nota guardar "acervo:Fotos/1970/catedral.jpg" em vez do caminho completo. ${AJUDA_RAIZES}`;

export class AbaConfiguracoes extends PluginSettingTab {
	constructor(
		app: App,
		private readonly plugin: PluginComConfiguracoes,
	) {
		super(app, plugin);
	}

	private abrirListas(aoSalvar?: () => void): void {
		new EditarListasLocais(this.app, this.plugin.configuracoes.listasLocais, async (listas) => {
			this.plugin.configuracoes.listasLocais = lerListasLocais(listas);
			definirListasLocais(this.plugin.configuracoes.listasLocais);
			await this.plugin.salvarConfiguracoes();
			avisarMudancaDeListas();
			aoSalvar?.();
		}).open();
	}

	private abrirRaizes(): void {
		if (!temArmazenamentoLocal(this.app)) {
			new Notice("As raízes externas precisam do Obsidian 1.8.7 ou mais novo.");
			return;
		}
		new ConfigurarRaizes(this.app, lerNomesDeRaizes(this.plugin.configuracoes.raizesExternas), async (raizes, nomes) => {
			gravarRaizes(this.app, raizes);
			if (lerRaizes(this.app).size !== raizes.size) throw new Error("o armazenamento local deste computador não aceitou a gravação.");
			this.plugin.configuracoes.raizesExternas = nomes;
			await this.plugin.salvarConfiguracoes();
			// Redesenha os blocos de objetos digitais e o painel de pendências.
			avisarMudancaDeListas();
			new Notice(raizes.size === 0 ? "Nenhuma raiz externa neste computador." : `Raízes externas neste computador: ${[...raizes.keys()].join(", ")}.`);
		}).open();
	}

	// Obsidian 1.13 ou mais novo: definições declarativas (aparecem na busca das configurações).
	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				name: NOME_MODO,
				desc: DESCRICAO_MODO,
				control: { type: "dropdown", key: "modoCampos", options: OPCOES_MODO, defaultValue: PADRAO.modoCampos },
			},
			{ name: NOME_VOCABULARIOS, desc: DESCRICAO_VOCABULARIOS, action: () => abrirConfiguracaoVocabularios(this.app) },
			{ name: NOME_LISTAS, desc: DESCRICAO_LISTAS, action: () => this.abrirListas() },
			{ name: NOME_RAIZES, desc: DESCRICAO_RAIZES, action: () => this.abrirRaizes() },
		];
	}

	getControlValue(chave: string): unknown {
		return chave === "modoCampos" ? this.plugin.configuracoes.modoCampos : undefined;
	}

	async setControlValue(chave: string, valor: unknown): Promise<void> {
		if (chave !== "modoCampos") return;
		this.plugin.configuracoes.modoCampos = valor === "formulario" ? "formulario" : "painel";
		await this.plugin.salvarConfiguracoes();
	}

	// Versões anteriores à 1.13: a mesma configuração desenhada à mão.
	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		new Setting(containerEl)
			.setName(NOME_MODO)
			.setDesc(DESCRICAO_MODO)
			.addDropdown((d) =>
				d
					.addOptions(OPCOES_MODO)
					.setValue(this.plugin.configuracoes.modoCampos)
					.onChange((valor) => this.setControlValue("modoCampos", valor)),
			);
		new Setting(containerEl)
			.setName(NOME_VOCABULARIOS)
			.setDesc(DESCRICAO_VOCABULARIOS)
			.addButton((b) => b.setButtonText("Configurar").onClick(() => abrirConfiguracaoVocabularios(this.app)));
		const listas = new Setting(containerEl).setName(NOME_LISTAS);
		// Atualiza só a contagem depois de salvar, sem redesenhar a aba.
		const descrever = (): void => {
			listas.setDesc(`${DESCRICAO_LISTAS} ${resumoListas(this.plugin.configuracoes.listasLocais)}`);
		};
		descrever();
		listas.addButton((b) => b.setButtonText("Editar").onClick(() => this.abrirListas(descrever)));
		new Setting(containerEl)
			.setName(NOME_RAIZES)
			.setDesc(DESCRICAO_RAIZES)
			.addButton((b) => b.setButtonText("Configurar").onClick(() => this.abrirRaizes()));
	}
}
