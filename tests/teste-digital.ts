import { TFile } from "obsidian";
import { writeFileSync } from "node:fs";
import { validarCofre } from "../src/validacao";
import { ancestrais, construirArvore, indexarArvore } from "../src/arvore";
import { gerarEad } from "../src/exportar-ead";
import { calcularMedidas, textoDimensao } from "../src/medidas";
import { CODECS, FORMATOS, FORMATOS_DIGITAIS, FORMATOS_FISICOS, VALORES_ESPECIE, definirListasLocais, ehAcrescimoLocal, especie, especieDigital } from "../src/esquema/dimensao";
import { lerListasLocais, LISTAS_LOCAIS_VAZIAS } from "../src/esquema/dimensao";
import { PROPRIEDADES_DESCRICAO as DESCRICAO } from "../src/esquema/descricao";
import { converterCsv, definirVocabularios, PROPRIEDADES_VOCABULARIO } from "../src/vocabulario";
const saida = process.argv[2]!;
let falhas = 0;
const confere = (rot: string, ok: boolean) => { console.log(`${ok ? "ok" : "FALHA"} ${rot}`); if (!ok) falhas++; };

// Ordem do 1.5 no esquema.
const ordem = DESCRICAO.filter((p: any) => p.numero === "1.5").map((p: any) => p.chave);
console.log("ordem 1.5:", ordem.join(", "));
confere("ordem 1.5", ordem.join(",") === "generos_documentais,dimensao_quantidade,dimensao_unidade,suportes,dimensao_formato,dimensao_codec,dimensao_duracao,dimensao_suporte");
confere("sem gênero audiovisual nem suporte digital", !(DESCRICAO.find((p: any) => p.chave === "generos_documentais") as any).vocabulario.includes("audiovisual") && !(DESCRICAO.find((p: any) => p.chave === "suportes") as any).vocabulario.includes("digital"));
confere("formatos = físicos + digitais", FORMATOS.length === FORMATOS_FISICOS.length + FORMATOS_DIGITAIS.length && FORMATOS_DIGITAIS.includes("MP4") && CODECS.includes("FFV1"));
confere("arquivo digital é digital; fita não", especieDigital("arquivo digital") && !especieDigital("fita videomagnética"));

// Leitura das listas locais: descarta o malformado.
const lidas = lerListasLocais({ especies: [{ valor: "cartucho de jogo", plural: "cartuchos de jogo", genero: "eletrônico" }, { valor: "x", genero: "audiovisual" }, { valor: "", genero: "textual" }, "lixo"], formatosFisicos: ["Video 2000", " Video  2000 ", 3], formatosDigitais: ["OGV"], codecs: ["Theora", ""] });
console.log("listas lidas:", JSON.stringify(lidas));
confere("lerListasLocais filtra", lidas.especies.length === 1 && lidas.formatosFisicos.join() === "Video 2000" && lidas.codecs.join() === "Theora");
confere("lerListasLocais vazio", JSON.stringify(lerListasLocais(undefined)) === JSON.stringify(LISTAS_LOCAIS_VAZIAS));

// Aplicação no lugar: o esquema enxerga os acréscimos (mesma referência).
const vocEspecie = (DESCRICAO.find((p: any) => p.chave === "dimensao_unidade") as any).vocabulario;
definirListasLocais(lidas);
confere("espécie local no vocabulário do esquema", vocEspecie === VALORES_ESPECIE && vocEspecie.includes("cartucho de jogo") && especie("cartucho de jogo")?.plural === "cartuchos de jogo");
confere("acréscimos marcados como locais", ehAcrescimoLocal("especie", "cartucho de jogo") && ehAcrescimoLocal("formato", "Video 2000") && ehAcrescimoLocal("codec", "Theora") && !ehAcrescimoLocal("formato", "VHS"));
confere("formato local físico/digital separado", FORMATOS_FISICOS.includes("Video 2000") && FORMATOS_DIGITAIS.includes("OGV") && FORMATOS.includes("OGV"));
// Acréscimo que repete termo da norma é ignorado.
definirListasLocais({ ...lidas, especies: [...lidas.especies, { valor: "fita videomagnética", singular: "fita videomagnética", plural: "X", genero: "textual" }], codecs: ["Theora", "FFV1"] });
confere("acréscimo repetido ignorado", especie("fita videomagnética")?.genero === "filmográfico" && CODECS.filter((c) => c === "FFV1").length === 1);

// Medidas, validação e EAD com contêiner e codec.
const base = (nivel: string, pai: string | null, codigo: string, extra: any = {}) => ({ tipo_registro: "descricao", level: nivel, ...(pai ? { parent_id: `[[${pai}]]` } : {}), reference_code: codigo, titulo: codigo, datas: "2001", condicoes_acesso: "Livre.", produtores: ["[[Prod]]"], dimensao_suporte: "", ...extra });
const dig = (q: number, f: string, c: string[], d: string) => ({ dimensao_unidade: "arquivo digital", dimensao_quantidade: q, dimensao_formato: f, dimensao_codec: c, dimensao_duracao: d });
const notas: Record<string, any> = {
  "Col": base("colecao", null, "BR GMM DIG", { colecionador: "[[Prod]]" }),
  "Matriz": base("dossie", "Col", "BR GMM DIG.1", dig(2, "MKV (Matroska)", ["FFV1", "PCM (sem compressão)"], "02:00:00")),
  "Acesso": base("dossie", "Col", "BR GMM DIG.2", dig(2, "MP4", ["H.264/AVC", "AAC"], "02:00:00")),
  "Acesso2": base("dossie", "Col", "BR GMM DIG.3", dig(1, "MP4", ["H.264/AVC", "AAC"], "00:30:00")),
  "Fita": base("dossie", "Col", "BR GMM DIG.4", { dimensao_unidade: "fita videomagnética", dimensao_quantidade: 1, dimensao_formato: "MP4", dimensao_codec: ["H.264/AVC"], generos_documentais: ["filmográfico"] }),
  "Digital fisico": base("dossie", "Col", "BR GMM DIG.5", { ...dig(1, "VHS", [], "00:10:00"), generos_documentais: ["eletrônico"] }),
  "Local": base("dossie", "Col", "BR GMM DIG.6", { dimensao_unidade: "cartucho de jogo", dimensao_quantidade: 3, dimensao_formato: "Video 2000", generos_documentais: ["eletrônico"] }),
  "Termos": base("dossie", "Col", "BR GMM DIG.7", { dimensao_unidade: "arquivo digital", dimensao_quantidade: 1, pa_eventos: ["Proclamação da República", "Evento livre"], pa_periodos: ["Primeira República"], pa_nomes: ["Guarda Nacional", "[[Prod]]"] }),
  "Prod": { tipo_registro: "entidade", tipo_entidade: "pessoa", forma_autorizada: "Produtor", datas_existencia: "-", identificador_registro: "E1" },
};
const arquivos = Object.keys(notas).map((n) => new TFile(n + ".md"));
const app: any = {
  vault: { getMarkdownFiles: () => arquivos, cachedRead: async () => "" },
  metadataCache: { getFileCache: (f: TFile) => ({ frontmatter: notas[f.basename], headings: [] }), getFirstLinkpathDest: (p: string) => arquivos.find((f) => f.basename === p) ?? null },
};
confere("8.1 inteiro controlável", PROPRIEDADES_VOCABULARIO.map((p) => p.chave).join(",") === "pa_assuntos,pa_lugares,pa_nomes,pa_eventos,pa_periodos");
const { vocabulario: vh } = converterCsv("ID,Termo,Status\nE1,Proclamação da República,Ativo\nP1,Primeira República,Ativo\nN1,Guarda Nacional,Ativo\n", { codigo: "historia", nome: "História", origem: "h.csv", importado: "2026-12-15", aplicaA: ["pa_eventos", "pa_periodos", "pa_nomes"] });
definirVocabularios([vh]);
const arvore = construirArvore(app);
const m = calcularMedidas(app, arvore.raizes).get("Col.md")!;
const texto = m.efetiva ? textoDimensao(m.efetiva) : "";
console.log("coleção:", texto);
confere("parcelas por contêiner e codec", /2 arquivos digitais \(MKV \(Matroska\): FFV1, PCM \(sem compressão\)\)/.test(texto) && /3 arquivos digitais \(MP4: H\.264\/AVC, AAC\)/.test(texto));
console.log("validação 1.5:");
const msgs: string[] = [];
for (const n of validarCofre(app).notas) for (const p of n.pendencias) if (/1\.5/.test(p.mensagem)) { msgs.push(`[${n.arquivo.basename}] ${p.mensagem}`); console.log(`  [${n.arquivo.basename}] ${p.gravidade}: ${p.mensagem}`); }
confere("aviso: contêiner em fita", msgs.some((x) => x.startsWith("[Fita]") && /"MP4" é de arquivo digital/.test(x)));
confere("aviso: codec em fita", msgs.some((x) => x.startsWith("[Fita]") && /Codec informado/.test(x)));
confere("aviso: formato físico em arquivo digital", msgs.some((x) => x.startsWith("[Digital fisico]") && /"VHS" é de suporte físico/.test(x)));
confere("espécie e formato locais aceitos", !msgs.some((x) => x.startsWith("[Local]") && /fora|não consta|vocabulário/i.test(x)));
confere("matriz sem aviso de formato", !msgs.some((x) => x.startsWith("[Matriz]") && /Formato|Codec/.test(x)));
(async () => {
  const indice = indexarArvore(arvore);
  const no = indice.nos.get("Col.md")!;
  const r = await gerarEad(app, no, { incluirFilhos: true, ancestrais: ancestrais(indice, no), gerador: "teste" });
  writeFileSync(`${saida}/ead-digital.xml`, r.xml);
  const ext = r.xml.split("\n").filter((l) => /<extent/.test(l));
  console.log(ext.slice(0, 4).join("\n"));
  const subj = r.xml.split("\n").filter((l) => /altrender="(evento|periodo)"|<name/.test(l)).map((l) => l.trim());
  console.log(subj.join("\n"));
  confere("evento controlado com source", subj.includes('<subject altrender="evento" source="historia" authfilenumber="E1">Proclamação da República</subject>'));
  confere("evento livre sem source", subj.includes('<subject altrender="evento">Evento livre</subject>'));
  confere("período controlado", subj.includes('<subject altrender="periodo" source="historia" authfilenumber="P1">Primeira República</subject>'));
  confere("nome em texto controlado", subj.includes('<name source="historia" authfilenumber="N1">Guarda Nacional</name>'));
  const msgsTermos = validarCofre(app).notas.find((n) => n.arquivo.basename === "Termos")!.pendencias.map((p) => p.mensagem).filter((m) => /8\.1/.test(m));
  console.log("validação 8.1:", msgsTermos.join(" | "));
  confere("termo livre de evento avisado", msgsTermos.some((m) => /"Evento livre" não consta de História/.test(m)) && !msgsTermos.some((m) => /Prod|Guarda/.test(m)));
  definirVocabularios([]);
  confere("extent com codec", ext.some((l) => l.includes('unit="arquivos digitais (MP4: H.264/AVC, AAC)">3<')));
  definirListasLocais(LISTAS_LOCAIS_VAZIAS);
  confere("restaura listas", especie("cartucho de jogo") === undefined && !FORMATOS.includes("Video 2000") && !CODECS.includes("Theora"));
  console.log("FALHAS:", falhas);
  process.exit(falhas === 0 ? 0 : 1);
})();
