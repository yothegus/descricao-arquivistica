import { Plugin, TFile, Notice } from "obsidian";
import { registrarComandosDeCriacao } from "../src/criacao";
const arquivos = new Map<string, string>(); const fms = new Map<string, any>(); let ativo: TFile | null = null;
const app = {
  workspace: { getActiveFile: () => ativo, getLeaf: (_: boolean) => ({ openFile: async (f: TFile) => { ativo = f; } }) },
  metadataCache: { getFileCache: (f: TFile) => ({ frontmatter: fms.get(f.path) }), fileToLinktext: (f: TFile) => f.basename },
  fileManager: { getNewFileParent: () => ({ path: "/" }) },
  vault: { getAbstractFileByPath: (p: string) => (arquivos.has(p) ? new TFile(p) : null),
           create: async (p: string, d: string) => { arquivos.set(p, d); return new TFile(p); } },
};
const plugin = new Plugin(app); registrarComandosDeCriacao(plugin as any);
const cmd = (id: string) => plugin.cmds.find(c => c.id === id)!;
const espera = () => new Promise(r => setTimeout(r, 5));
const fmDe = (p: string, extra: any) => fms.set(p, extra);
(async () => {
  console.log("comandos:", plugin.cmds.map(c => c.name).join(" | "));
  ativo = null; cmd("nova-descricao-fundo").callback(); await espera();            // 1: sem pai
  fmDe("Fundo sem título.md", { tipo_registro: "descricao", level: "fundo", reference_code: "BR RJAN FP" });
  cmd("nova-descricao-serie").callback(); await espera();                          // 2: série sob fundo
  cmd("nova-descricao-serie").callback(); await espera();                          // ativo = série (não é pai de série) → sem pai, nome " 2"
  fmDe("Série sem título 2.md", { tipo_registro: "descricao", level: "serie", reference_code: "" });
  cmd("nova-descricao-item").callback(); await espera();                           // 3: item sob série → recusado
  ativo = new TFile("Série sem título 2.md"); cmd("nova-descricao-processo").callback(); await espera(); // 4: processo sob série
  fmDe("Processo sem título.md", { tipo_registro: "descricao", level: "processo" });
  cmd("nova-descricao-item").callback(); await espera();                           // 5: item sob processo
  ativo = null; cmd("nova-descricao-colecao").callback(); await espera();          // 6: coleção mantém colecionador
  for (const [p, d] of arquivos) {
    const fm = d.split(/^---$/m)[1]!;
    const pega = (k: string) => (new RegExp(`^${k}:.*$`, "m").exec(fm)?.[0] ?? `(sem ${k})`);
    console.log(`\n[${p}]`, pega("level"), "|", pega("parent_id"), "|", pega("reference_code"), "|", pega("colecionador"), "|", pega("data_descricao"));
  }
  console.log("\navisos:\n" + Notice.ultimas.join("\n"));
})();
