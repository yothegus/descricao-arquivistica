import { Plugin, TFile, Notice } from "obsidian";
import { registrarComandosDeCriacao } from "../src/criacao";
const arquivos = new Map<string, string>(); const fms = new Map<string, any>(); let ativo: TFile | null = null;
const app = {
  workspace: { getActiveFile: () => ativo, getLeaf: (_: boolean) => ({ openFile: async (f: TFile) => { ativo = f; } }) },
  metadataCache: { getFileCache: (f: TFile) => ({ frontmatter: fms.get(f.path) }), fileToLinktext: (f: TFile) => f.basename },
  fileManager: { getNewFileParent: () => ({ path: "/" }) },
  vault: { getAbstractFileByPath: (p: string) => (arquivos.has(p) ? new TFile(p) : null), create: async (p: string, d: string) => { arquivos.set(p, d); return new TFile(p); } },
};
const plugin = new Plugin(app); registrarComandosDeCriacao(plugin as any);
const ids = plugin.cmds.map(c => c.id); if (new Set(ids).size !== ids.length) console.log("ERRO: id de comando duplicado");
const cmd = (id: string) => { const c = plugin.cmds.find(c => c.id === id); if (!c) throw new Error("sem comando " + id); return c; };
const espera = () => new Promise(r => setTimeout(r, 5));
(async () => {
  console.log(plugin.cmds.length, "comandos:\n " + plugin.cmds.map(c => `${c.id} = ${c.name}`).join("\n "));
  ativo = null; cmd("nova-descricao-fundo").callback(); await espera();
  fms.set("Fundo sem título.md", { tipo_registro: "descricao", level: "fundo", reference_code: "BR RJAN FP" });
  cmd("nova-descricao-serie").callback(); await espera();                       // regressão: vínculo
  ativo = null; cmd("novo-registro-autoridade-familia").callback(); await espera();
  cmd("novo-registro-autoridade-entidade-coletiva").callback(); await espera();
  cmd("nova-instituicao").callback(); await espera();
  ativo = null; cmd("nova-funcao-funcao").callback(); await espera();
  fms.set("Função sem título.md", { tipo_registro: "funcao", tipo_funcao: "função" });
  cmd("nova-funcao-atividade").callback(); await espera();                      // subordinada à função ativa
  fms.set("Atividade sem título.md", { tipo_registro: "funcao", tipo_funcao: "atividade" });
  cmd("nova-funcao-funcao").callback(); await espera();                         // função nunca é subordinada
  for (const [p, d] of arquivos) {
    const fm = d.split(/^---$/m)[1]!;
    const pega = (k: string) => new RegExp(`^${k}:.*$`, "m").exec(fm)?.[0];
    const campos = ["level", "parent_id", "reference_code", "tipo_entidade", "identificador", "tipo_funcao", "rel_superior", "data_descricao", "status_registro"].map(pega).filter(Boolean);
    console.log(`[${p}] ${campos.join(" | ")}`);
  }
  console.log("avisos:\n " + Notice.ultimas.join("\n "));
})();
