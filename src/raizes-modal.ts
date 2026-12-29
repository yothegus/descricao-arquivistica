// src/raizes-modal.ts
import { App, Modal, Notice, Setting } from "obsidian";
import { nomeDeRaizValido, semAspas, uriDeArquivo } from "./caminhos";
import { lerPasta, lerRaizes, raizesEmUso, type Raizes } from "./raizes";

export const AJUDA_RAIZES =
	"O caminho da pasta vale apenas para este computador: não é gravado nas notas nem nas configurações compartilhadas do cofre. Em cada computador, informe onde a mesma pasta está.";

/** O que a pasta digitada significa neste computador. */
function situacao(nome: string, pasta: string): string {
	if (pasta === "") return "Sem pasta neste computador: os arquivos desta raiz não abrem aqui.";
	const lida = lerPasta(pasta);
	if (lida === null) return "Caminho não reconhecido. Use o caminho completo da pasta.";
	return `${nome}:foto.jpg abre ${uriDeArquivo({ ...lida, partes: [...lida.partes, "foto.jpg"] }) ?? ""}`;
}

/** Raízes externas: os nomes são do cofre; a pasta de cada uma, só deste computador. */
export class ConfigurarRaizes extends Modal {
	private readonly pastas = new Map<string, string>();
	private novoNome = "";
	private novaPasta = "";

	constructor(
		app: App,
		private readonly nomes: readonly string[],
		private readonly aoSalvar: (raizes: Raizes, nomes: readonly string[]) => Promise<void>,
	) {
		super(app);
		const atuais = lerRaizes(app);
		// Inclui os nomes já usados nas notas: num computador novo, falta só informar as pastas.
		for (const nome of new Set([...nomes, ...atuais.keys(), ...raizesEmUso(app)])) this.pastas.set(nome, atuais.get(nome) ?? "");
	}

	onOpen(): void {
		this.titleEl.setText("Raízes externas");
		this.desenhar();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private desenhar(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.createEl("p", { cls: "setting-item-description", text: AJUDA_RAIZES });
		for (const [nome, pasta] of this.pastas) {
			const linha = new Setting(contentEl).setName(`${nome}:`).setDesc(situacao(nome, pasta));
			linha.settingEl.addClass("anb-raiz");
			linha
				.addText((t) =>
					t
						.setPlaceholder("Pasta neste computador")
						.setValue(pasta)
						.onChange((v) => {
							this.pastas.set(nome, semAspas(v));
							linha.setDesc(situacao(nome, semAspas(v)));
						}),
				)
				.addExtraButton((b) =>
					b
						.setIcon("trash-2")
						.setTooltip("Remover")
						.onClick(() => {
							this.pastas.delete(nome);
							this.desenhar();
						}),
				);
		}
		const nova = new Setting(contentEl)
			.setName("Nova raiz")
			.setDesc("Nome curto usado nas notas (ex.: acervo) e a pasta neste computador (ex.: Z:\\Acervo, \\\\SERVIDOR\\Acervo ou /mnt/acervo).");
		nova.settingEl.addClass("anb-raiz");
		nova
			.addText((t) => t.setPlaceholder("Nome").setValue(this.novoNome).onChange((v) => (this.novoNome = v.trim().replace(/:$/, "").toLowerCase())))
			.addText((t) => t.setPlaceholder("Pasta neste computador").setValue(this.novaPasta).onChange((v) => (this.novaPasta = semAspas(v))))
			.addButton((b) =>
				b.setButtonText("Acrescentar").onClick(() => {
					if (this.acrescentar()) this.desenhar();
				}),
			);
		new Setting(contentEl)
			.addButton((b) => b.setButtonText("Cancelar").onClick(() => this.close()))
			.addButton((b) =>
				b
					.setButtonText("Salvar")
					.setCta()
					.onClick(() => this.salvar()),
			);
	}

	private acrescentar(): boolean {
		if (!nomeDeRaizValido(this.novoNome)) {
			new Notice("Nome inválido ou reservado. Use de 2 a 31 letras sem acento, números, hífen ou sublinhado, começando por letra.");
			return false;
		}
		if (this.pastas.has(this.novoNome)) {
			new Notice(`A raiz "${this.novoNome}" já existe.`);
			return false;
		}
		this.pastas.set(this.novoNome, this.novaPasta);
		this.novoNome = "";
		this.novaPasta = "";
		return true;
	}

	private salvar(): void {
		// Linha nova preenchida sem clicar em "Acrescentar" também conta.
		if ((this.novoNome !== "" || this.novaPasta !== "") && !this.acrescentar()) return;
		const invalida = [...this.pastas].find(([, pasta]) => pasta !== "" && lerPasta(pasta) === null);
		if (invalida !== undefined) {
			new Notice(`Raiz "${invalida[0]}": informe o caminho completo da pasta, como Z:\\Acervo, \\\\SERVIDOR\\Acervo ou /mnt/acervo.`);
			this.desenhar();
			return;
		}
		const comPasta = new Map([...this.pastas].filter(([, pasta]) => pasta !== ""));
		const nomes = [...this.pastas.keys()].filter((n) => comPasta.has(n) || this.nomes.includes(n));
		this.aoSalvar(comPasta, nomes)
			.then(() => this.close())
			.catch((erro: unknown) => new Notice(`Não foi possível salvar: ${String(erro)}`));
	}
}
