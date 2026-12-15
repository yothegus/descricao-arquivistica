// src/main.ts
import { Notice, Plugin, type WorkspaceLeaf } from "obsidian";
import { BuscaDescricao } from "./busca";
import { AbaConfiguracoes, PADRAO, lerConfiguracoes, registrarModoCampos, type Configuracoes } from "./configuracoes";
import { registrarComandosDeCriacao } from "./criacao";
import { definirListasLocais } from "./esquema/dimensao";
import { registrarComandosDeExportacao } from "./exportacao";
import { registrarFormulario } from "./formulario";
import { registrarImportacao } from "./importacao-comandos";
import { NOME_PLUGIN } from "./nome";
import { registrarComandoDimensao } from "./medidas-comandos";
import { registrarObjetosDigitais } from "./objetos-digitais";
import { registrarRotulos } from "./rotulos";
import { contar, validarCofre } from "./validacao";
import { registrarVocabularios } from "./vocabulario-comandos";
import { TIPO_VISTA_ARVORE, VistaArvore, iconeArvore } from "./vista-arvore";
import { TIPO_VISTA_GUIA, VistaGuia } from "./vista-guia";
import { TIPO_VISTA_PENDENCIAS, VistaPendencias, iconePendencias } from "./vista-pendencias";
import { TIPO_VISTA_TERMOS, VistaTermos, iconeTermos } from "./vista-termos";

export default class DescricaoArquivisticaPlugin extends Plugin {
	configuracoes: Configuracoes = { ...PADRAO };
	private aplicarModo: () => void = () => undefined;

	async onload(): Promise<void> {
		this.configuracoes = lerConfiguracoes(await this.loadData());
		definirListasLocais(this.configuracoes.listasLocais);
		this.register(() => definirListasLocais(PADRAO.listasLocais));
		this.addSettingTab(new AbaConfiguracoes(this.app, this));
		this.aplicarModo = registrarModoCampos(this);
		registrarFormulario(this);
		// Comando de verificação: confirma, pela paleta, que o plugin carregou.
		this.addCommand({
			id: "mostrar-versao",
			name: "Mostrar versão",
			callback: () => {
				new Notice(`${NOME_PLUGIN} ${this.manifest.version} carregado.`);
			},
		});
		registrarComandosDeCriacao(this);
		registrarComandosDeExportacao(this);
		registrarImportacao(this);
		registrarVocabularios(this);
		registrarRotulos(this);
		registrarObjetosDigitais(this);
		registrarComandoDimensao(this);

		this.registerView(TIPO_VISTA_ARVORE, (leaf) => new VistaArvore(leaf));
		this.registerView(TIPO_VISTA_PENDENCIAS, (leaf) => new VistaPendencias(leaf));
		this.registerView(TIPO_VISTA_GUIA, (leaf) => new VistaGuia(leaf));
		this.registerView(TIPO_VISTA_TERMOS, (leaf) => new VistaTermos(leaf));
		this.addRibbonIcon(iconeArvore(), "Abrir árvore de arranjo", () => {
			void this.abrirVista(TIPO_VISTA_ARVORE, "esquerda");
		});
		this.addRibbonIcon(iconePendencias(), "Abrir painel de pendências", () => {
			void this.abrirVista(TIPO_VISTA_PENDENCIAS, "direita");
		});
		this.addRibbonIcon(iconeTermos(), "Abrir termos em uso", () => {
			void this.abrirVista(TIPO_VISTA_TERMOS, "esquerda");
		});
		this.addCommand({
			id: "abrir-arvore-arranjo",
			name: "Abrir árvore de arranjo",
			callback: () => {
				void this.abrirVista(TIPO_VISTA_ARVORE, "esquerda");
			},
		});
		this.addCommand({
			id: "abrir-painel-pendencias",
			name: "Abrir painel de pendências",
			callback: () => {
				void this.abrirVista(TIPO_VISTA_PENDENCIAS, "direita");
			},
		});
		this.addCommand({
			id: "abrir-termos-em-uso",
			name: "Abrir termos em uso (pontos de acesso)",
			callback: () => {
				void this.abrirVista(TIPO_VISTA_TERMOS, "esquerda");
			},
		});
		this.addCommand({
			id: "abrir-guia-preenchimento",
			name: "Abrir guia de preenchimento",
			callback: () => {
				void this.abrirVista(TIPO_VISTA_GUIA, "direita");
			},
		});
		this.addCommand({
			id: "validar-nota-atual",
			name: "Validar nota atual",
			callback: () => {
				void this.validarNotaAtual();
			},
		});
		this.addCommand({
			id: "buscar-descricao",
			name: "Buscar descrição (código, título ou nível)",
			callback: () => {
				new BuscaDescricao(this.app).open();
			},
		});
	}

	async salvarConfiguracoes(): Promise<void> {
		await this.saveData(this.configuracoes);
		this.aplicarModo();
	}

	onunload(): void {
		// As abas do plugin não são fechadas aqui (diretriz do Obsidian): voltam ao mesmo lugar ao reativá-lo.
	}

	/** Revela a vista se já estiver aberta; senão, abre na barra lateral indicada. */
	private async abrirVista(tipo: string, lado: "esquerda" | "direita"): Promise<void> {
		const { workspace } = this.app;
		let leaf: WorkspaceLeaf | null = workspace.getLeavesOfType(tipo)[0] ?? null;
		if (leaf === null) {
			leaf = lado === "esquerda" ? workspace.getLeftLeaf(false) : workspace.getRightLeaf(false);
			if (leaf === null) return;
			await leaf.setViewState({ type: tipo, active: true });
		}
		await workspace.revealLeaf(leaf);
	}

	private async validarNotaAtual(): Promise<void> {
		const ativo = this.app.workspace.getActiveFile();
		if (ativo === null) {
			new Notice("Abra uma nota para validar.");
			return;
		}
		const nota = validarCofre(this.app).notas.find((n) => n.arquivo.path === ativo.path);
		if (nota === undefined) {
			new Notice("A nota atual não tem tipo_registro: não é descrição, entidade, instituição nem função.");
			return;
		}
		const erros = contar(nota, "erro");
		const avisos = contar(nota, "aviso");
		if (erros + avisos === 0) {
			new Notice("Nota sem pendências.");
			return;
		}
		new Notice(`Nota com ${erros} erro(s) e ${avisos} aviso(s). Detalhes no painel de pendências.`);
		await this.abrirVista(TIPO_VISTA_PENDENCIAS, "direita");
	}
}
