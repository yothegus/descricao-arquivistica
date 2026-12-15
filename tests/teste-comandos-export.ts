import { FuzzySuggestModal, Notice, TFile } from "obsidian";
import { app, arquivos } from "./apoio/cofre-teste";
import { registrarComandosDeExportacao } from "../src/exportacao";

// Vault com escrita em memória.
const gravados = new Map<string, string>();
const pastas = new Set<string>();
app.vault.getAbstractFileByPath = (p: string) => (gravados.has(p) ? new TFile(p) : pastas.has(p) ? { path: p } : arquivos.find((f) => f.path === p) ?? null);
app.vault.createFolder = async (p: string) => { if (pastas.has(p)) throw new Error("pasta existe"); pastas.add(p); };
app.vault.create = async (p: string, d: string) => { if (gravados.has(p)) throw new Error("existe"); gravados.set(p, d); };
app.vault.modify = async (f: TFile, d: string) => { gravados.set(f.path, d); };
let ativo: TFile | null = null;
app.workspace = { getActiveFile: () => ativo };
const plugin: any = { app, manifest: { name: "Descrição Arquivística", version: "0.7.0" }, cmds: [] as any[], addCommand(c: any) { this.cmds.push(c); } };
registrarComandosDeExportacao(plugin);
const ead = plugin.cmds.find((c: any) => c.id === "exportar-ead");
const eac = plugin.cmds.find((c: any) => c.id === "exportar-eac-cpf");
const f = (n: string) => arquivos.find((a) => a.basename === n)!;
const espera = () => new Promise((r) => setTimeout(r, 20));

(async () => {
  ativo = f("Peixoto");
  console.log("EAD disponível com entidade aberta:", ead.checkCallback(true));
  for (const nota of ["Dossie Tel", "Fundo FP", "Item 1", "Acervo AN"]) {
    ativo = f(nota);
    console.log(`\n[${nota}] disponível:`, ead.checkCallback(true));
    ead.checkCallback(false);
    const m: any = FuzzySuggestModal.ultima;
    console.log("  placeholder:", m.placeholder);
    for (const o of m.getItems()) console.log("  -", m.getItemText(o));
  }
  // Escolhe cada opção do dossiê.
  ativo = f("Dossie Tel");
  ead.checkCallback(false);
  const m: any = FuzzySuggestModal.ultima;
  for (const o of m.getItems()) { m.onChooseItem(o); await espera(); }
  // Repetir sobrescreve (modify) sem erro.
  m.onChooseItem(m.getItems()[0]); await espera();
  ativo = f("Peixoto");
  eac.callback();
  const me: any = FuzzySuggestModal.ultima;
  console.log("\nEAC opções:", me.getItems().map((o: any) => me.getItemText(o)));
  me.onChooseItem(me.getItems()[0]); await espera();
  me.onChooseItem(me.getItems()[1]); await espera();
  ativo = null; eac.callback(); const m2: any = FuzzySuggestModal.ultima;
  console.log("EAC sem entidade aberta:", m2.getItems().map((o: any) => m2.getItemText(o)));
  console.log("\nPastas:", [...pastas]);
  console.log("Arquivos:", [...gravados.keys()]);
  console.log("\nAvisos:"); for (const n of Notice.ultimas) console.log("  *", n);
})();
