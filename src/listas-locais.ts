// src/listas-locais.ts
import { App, Modal, Notice, Setting, setIcon } from "obsidian";
import {
	CODECS_BASE,
	ESPECIES_NOBRADE,
	FORMATOS_DIGITAIS_BASE,
	FORMATOS_FISICOS_BASE,
	PLURAL_GENERO,
	type DefEspecie,
	type ListasLocais,
} from "./esquema/dimensao";

type ChaveTexto = "formatosFisicos" | "formatosDigitais" | "codecs";

// Termos da norma e do plugin, que já constam e não se repetem como acréscimo.
const FORMATOS_PADRAO: readonly string[] = [...FORMATOS_FISICOS_BASE, ...FORMATOS_DIGITAIS_BASE];

const SECOES: readonly { chave: ChaveTexto; nome: string; desc: string; padrao: readonly string[] }[] = [
	{ chave: "formatosFisicos", nome: "Formatos de suporte físico", desc: "Ex.: Video 2000, fita de 1/4 de polegada.", padrao: FORMATOS_PADRAO },
	{ chave: "formatosDigitais", nome: "Formatos de arquivo digital (contêineres)", desc: "Ex.: OGV, DNG.", padrao: FORMATOS_PADRAO },
	{ chave: "codecs", nome: "Codecs", desc: "Ex.: Theora, HuffYUV.", padrao: CODECS_BASE },
];

/** Edição dos acréscimos locais às listas do 1.5 (unidade de medida, formato, codec). */
export class EditarListasLocais extends Modal {
	private rascunho: { especies: DefEspecie[]; formatosFisicos: string[]; formatosDigitais: string[]; codecs: string[] };

	constructor(
		app: App,
		atuais: ListasLocais,
		private readonly aoSalvar: (listas: ListasLocais) => Promise<void>,
	) {
		super(app);
		this.rascunho = {
			especies: [...atuais.especies],
			formatosFisicos: [...atuais.formatosFisicos],
			formatosDigitais: [...atuais.formatosDigitais],
			codecs: [...atuais.codecs],
		};
	}

	onOpen(): void {
		this.titleEl.setText("Acréscimos locais às listas do 1.5");
		this.desenhar();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private desenhar(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.createEl("p", {
			cls: "setting-item-description",
			text: "Os termos da NOBRADE e do plugin não podem ser removidos. Os acréscimos ficam nas configurações deste cofre e aparecem marcados como \"acréscimo local\". Registre a convenção adotada na nota do arquivista (7.2).",
		});

		new Setting(contentEl).setName("Unidades de medida (espécies ou tipos)").setHeading();
		for (const [i, esp] of this.rascunho.especies.entries()) {
			new Setting(contentEl)
				.setName(esp.valor)
				.setDesc(`Plural: ${esp.plural}; gênero: ${esp.genero}${esp.digital === true ? "; arquivo digital" : ""}`)
				.addExtraButton((b) =>
					b
						.setIcon("trash-2")
						.setTooltip("Remover")
						.onClick(() => {
							this.rascunho.especies.splice(i, 1);
							this.desenhar();
						}),
				);
		}
		let valor = "";
		let plural = "";
		let genero = "";
		let digital = false;
		new Setting(contentEl)
			.setName("Nova unidade")
			.setDesc("Singular, plural e gênero documental (NOBRADE 1.5.1).")
			.addText((t) => t.setPlaceholder("Singular").onChange((v) => (valor = v.trim())))
			.addText((t) => t.setPlaceholder("Plural").onChange((v) => (plural = v.trim())))
			.addDropdown((d) => {
				d.addOption("", "Gênero");
				for (const g of Object.keys(PLURAL_GENERO)) d.addOption(g, g);
				d.onChange((v) => (genero = v));
			})
			.addToggle((t) => t.setTooltip("Arquivo digital: formato como contêiner, com codec").onChange((v) => (digital = v)))
			.addButton((b) =>
				b.setButtonText("Acrescentar").onClick(() => {
					if (valor === "" || genero === "") {
						new Notice("Informe o singular e o gênero.");
						return;
					}
					if (ESPECIES_NOBRADE.some((e) => e.valor === valor) || this.rascunho.especies.some((e) => e.valor === valor)) {
						new Notice(`"${valor}" já está na lista.`);
						return;
					}
					this.rascunho.especies.push({ valor, singular: valor, plural: plural || valor, genero, ...(digital ? { digital: true } : {}) });
					this.desenhar();
				}),
			);

		for (const secao of SECOES) {
			new Setting(contentEl).setName(secao.nome).setHeading();
			const lista = this.rascunho[secao.chave];
			const chips = contentEl.createDiv({ cls: "anb-form-lista" });
			for (const [i, item] of lista.entries()) {
				const chip = chips.createSpan({ cls: "anb-form-chip", text: item });
				const remover = chip.createSpan({ cls: "anb-form-chip-remover", attr: { "aria-label": `Remover ${item}` } });
				setIcon(remover, "x");
				remover.addEventListener("click", () => {
					lista.splice(i, 1);
					this.desenhar();
				});
			}
			let novo = "";
			new Setting(contentEl)
				.setDesc(secao.desc)
				.addText((t) => t.setPlaceholder("Novo termo").onChange((v) => (novo = v.replace(/\s+/g, " ").trim())))
				.addButton((b) =>
					b.setButtonText("Acrescentar").onClick(() => {
						if (novo === "") return;
						if (secao.padrao.includes(novo) || lista.includes(novo)) {
							new Notice(`"${novo}" já está na lista.`);
							return;
						}
						lista.push(novo);
						this.desenhar();
					}),
				);
		}

		new Setting(contentEl)
			.addButton((b) => b.setButtonText("Cancelar").onClick(() => this.close()))
			.addButton((b) =>
				b
					.setButtonText("Salvar")
					.setCta()
					.onClick(() => {
						this.aoSalvar(this.rascunho)
							.then(() => this.close())
							.catch((erro: unknown) => new Notice(`Não foi possível salvar: ${String(erro)}`));
					}),
			);
	}
}
