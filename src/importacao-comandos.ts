// src/importacao-comandos.ts
import { App, Modal, Notice, Plugin, Setting, TFile, normalizePath } from "obsidian";
import { garantirPasta, nomeArquivoSeguro } from "./arquivos";
import { SUBPASTA_AUTORIDADES, importarLotes } from "./importacao";
import { ErroLeitura, type Lote } from "./importacao-modelo";
import { instrucoesModelo, lerPlanilha, modeloCsv } from "./importar-csv";
import { lerXml } from "./importar-xml";
import { hoje } from "./valores";

/** Suposição: pastas fixas na raiz do cofre, como a de exportações. */
export const PASTA_IMPORTACOES = "Importações";
export const PASTA_MODELOS = "Modelos de importação";

/** Lê um arquivo escolhido pela extensão; sem extensão conhecida, pelo conteúdo. */
export function lerArquivoImportado(nome: string, conteudo: string): Lote {
	const extensao = nome.toLowerCase().split(".").pop() ?? "";
	if (extensao === "xml") return lerXml(conteudo, nome);
	if (extensao === "csv" || extensao === "tsv" || extensao === "txt") return lerPlanilha(conteudo, nome);
	return /^\ufeff?\s*</.test(conteudo) ? lerXml(conteudo, nome) : lerPlanilha(conteudo, nome);
}

function caminhoLivre(app: App, pasta: string, base: string, extensao: string): string {
	for (let n = 1; ; n++) {
		const caminho = normalizePath(`${pasta}/${n === 1 ? base : `${base} ${n}`}.${extensao}`);
		if (app.vault.getAbstractFileByPath(caminho) === null) return caminho;
	}
}

/** Grava o modelo .csv e a nota de instruções sem sobrescrever modelos já preenchidos. */
export async function gerarModelo(app: App): Promise<TFile> {
	await garantirPasta(app, PASTA_MODELOS);
	const csv = await app.vault.create(caminhoLivre(app, PASTA_MODELOS, "modelo-descricoes", "csv"), modeloCsv());
	return app.vault.create(caminhoLivre(app, PASTA_MODELOS, "Instruções do modelo de importação", "md"), instrucoesModelo(csv.name));
}

async function gerarEAbrir(app: App): Promise<void> {
	try {
		const nota = await gerarModelo(app);
		await app.workspace.getLeaf(true).openFile(nota);
		new Notice(`Modelo de planilha gravado em ${PASTA_MODELOS}.`);
	} catch (erro) {
		new Notice(`Não foi possível gravar o modelo: ${String(erro)}`);
	}
}

const descreverLote = (l: Lote): string =>
	`${l.arquivo} (${l.formato}): ${l.descricoes.length} descrição(ões), ${l.entidades.length} registro(s) de autoridade${l.avisos.length > 0 ? `, ${l.avisos.length} aviso(s)` : ""}`;

/** Escolha dos arquivos (no computador ou no celular), resumo do que será criado e pasta de destino. */
class ImportarDescricoes extends Modal {
	private lotes: Lote[] = [];
	private pasta = "";
	private pastaEditada = false;
	private resumo: HTMLElement | null = null;
	private campoPasta: { setValue(v: string): unknown } | null = null;
	private ocupado = false;

	onOpen(): void {
		const { contentEl } = this;
		this.titleEl.setText("Importar descrições");
		contentEl.createEl("p", {
			cls: "setting-item-description",
			text: "Aceita arquivos XML em EAD 2002 (hierarquia de descrições) ou EAC-CPF 2010 (registros de autoridade) e planilhas CSV feitas a partir do modelo do plugin. Escolha vários arquivos de uma vez para importar registros de autoridade e descrições juntos. Nada é sobrescrito: código de referência que já existe no cofre é pulado.",
		});
		const entrada = contentEl.createEl("input", { type: "file", attr: { accept: ".xml,.csv,text/xml,application/xml,text/csv", multiple: "" } });
		entrada.hide();
		const linhaArquivos = new Setting(contentEl).setName("Arquivos").setDesc("Nenhum arquivo escolhido.");
		linhaArquivos.addButton((b) => b.setButtonText("Escolher arquivos").onClick(() => entrada.click()));
		this.resumo = contentEl.createDiv({ cls: "anb-importacao-resumo" });
		new Setting(contentEl)
			.setName("Pasta de destino")
			.setDesc(`Criada se não existir; registros de autoridade e instituições vão para a subpasta "${SUBPASTA_AUTORIDADES}".`)
			.addText((t) => {
				this.campoPasta = t;
				t.onChange((v) => {
					this.pasta = v.trim();
					this.pastaEditada = true;
				});
			});
		new Setting(contentEl)
			.addButton((b) => b.setButtonText("Gerar modelo de planilha").onClick(() => void gerarEAbrir(this.app)))
			.addButton((b) =>
				b
					.setButtonText("Importar")
					.setCta()
					.onClick(() => void this.importar()),
			);
		entrada.addEventListener("change", () => {
			const escolhidos = Array.from(entrada.files ?? []);
			if (escolhidos.length === 0) return;
			linhaArquivos.setDesc(escolhidos.map((f) => f.name).join(", "));
			void this.ler(escolhidos);
		});
	}

	onClose(): void {
		this.contentEl.empty();
	}

	/** Lê e analisa os arquivos sem gravar nada; mostra o resumo. */
	async ler(arquivos: readonly File[]): Promise<void> {
		this.lotes = [];
		const erros: string[] = [];
		for (const f of arquivos) {
			try {
				this.lotes.push(lerArquivoImportado(f.name, await f.text()));
			} catch (erro) {
				erros.push(erro instanceof ErroLeitura ? erro.message : `${f.name}: ${String(erro)}`);
			}
		}
		const resumo = this.resumo;
		if (resumo !== null) {
			resumo.empty();
			const lista = resumo.createEl("ul");
			for (const l of this.lotes) lista.createEl("li", { text: descreverLote(l) });
			for (const e of erros) lista.createEl("li", { cls: "anb-importacao-erro", text: e });
		}
		if (!this.pastaEditada && arquivos[0] !== undefined) {
			this.pasta = `${PASTA_IMPORTACOES}/${nomeArquivoSeguro(arquivos[0].name.replace(/\.[^.]+$/, ""))} ${hoje()}`;
			this.campoPasta?.setValue(this.pasta);
		}
	}

	private async importar(): Promise<void> {
		if (this.ocupado) return;
		if (this.lotes.length === 0) {
			new Notice("Escolha ao menos um arquivo que possa ser importado.");
			return;
		}
		if (this.pasta === "") {
			new Notice("Informe a pasta de destino.");
			return;
		}
		this.ocupado = true;
		try {
			const r = await importarLotes(this.app, this.lotes, this.pasta);
			new Notice(
				`Importação concluída: ${r.descricoes.length} descrição(ões), ${r.entidades.length + r.minimos.length} registro(s) de autoridade, ${r.instituicoes.length} instituição(ões), ${r.puladas.length} pulado(s).`,
				10000,
			);
			await this.app.workspace.getLeaf(true).openFile(r.relatorio);
			this.close();
		} catch (erro) {
			new Notice(`Falha na importação: ${String(erro)}`, 10000);
			console.error(erro);
		} finally {
			this.ocupado = false;
		}
	}
}

export function abrirImportacao(app: App): ImportarDescricoes {
	const modal = new ImportarDescricoes(app);
	modal.open();
	return modal;
}

export function registrarImportacao(plugin: Plugin): void {
	const app = plugin.app;
	plugin.addCommand({
		id: "importar-descricoes",
		name: "Importar descrições (EAD, EAC-CPF ou planilha CSV)",
		callback: () => {
			abrirImportacao(app);
		},
	});
	plugin.addCommand({
		id: "gerar-modelo-importacao",
		name: "Gerar modelo de planilha para importação (CSV)",
		callback: () => void gerarEAbrir(app),
	});
}
