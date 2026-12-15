// src/esquema/descricao.ts
import { CODECS, FORMATOS, VALORES_ESPECIE } from "./dimensao";
import { IDS_NIVEIS, type IdNivel } from "./niveis";
import type { DefPropriedade, DefSecao } from "./tipos";

/** NOBRADE 1.5.1. */
export const GENEROS_DOCUMENTAIS: readonly string[] = [
	"bibliográfico",
	"cartográfico",
	"eletrônico",
	"filmográfico",
	"iconográfico",
	"micrográfico",
	"sonoro",
	"textual",
	"tridimensional",
];

/** NOBRADE 1.5.9. */
export const SUPORTES: readonly string[] = [
	"acetato", "aço", "algodão", "alumínio", "bronze", "cera", "cerâmica", "cobre", "couro", "diacetato",
	"ferro", "gesso", "latão", "linho", "louça", "madeira", "mármore", "metal", "nitrato", "ouro",
	"papel", "pedra", "pergaminho", "plástico", "poliéster", "prata", "seda", "triacetato", "vidro", "vinil",
];

const TODOS_MENOS_ACERVO: readonly IdNivel[] = IDS_NIVEIS.filter((n) => n !== "acervo");
const NIVEIS_0_A_1: readonly IdNivel[] = ["acervo", "acervo_subunidade", "fundo", "colecao"];
const NIVEIS_4_E_5: readonly IdNivel[] = ["dossie", "processo", "item"];
// NOBRADE, Estrutura e uso: condições de acesso obrigatórias "somente para descrições em níveis 0 e 1".
const ACESSO_OBRIGATORIO: readonly IdNivel[] = ["acervo", "fundo", "colecao"];

/** Lista fechada do frontmatter de notas com tipo_registro: descricao. */
export const PROPRIEDADES_DESCRICAO: readonly DefPropriedade[] = [
	{ chave: "tipo_registro", rotulo: "Tipo de registro", tipo: "vocabulario", norma: "Controle do plugin", vocabulario: ["descricao"], obrigatoria: true },
	{ chave: "level", numero: "1.4", rotulo: "Nível de descrição", tipo: "vocabulario", norma: "NOBRADE 1.4", isad: "3.1.4", vocabulario: IDS_NIVEIS, obrigatoria: true },
	{ chave: "parent_id", numero: "1.4", rotulo: "Nível superior", tipo: "link", norma: "NOBRADE 1.4.3; Apêndice A", ricO: "rico:isOrWasIncludedIn", niveis: TODOS_MENOS_ACERVO, alvo: "descricao" },
	{ chave: "reference_code", numero: "1.1", rotulo: "Código de referência", tipo: "texto", norma: "NOBRADE 1.1", isad: "3.1.1", obrigatoria: true },
	{ chave: "titulo", numero: "1.2", rotulo: "Título", tipo: "texto", norma: "NOBRADE 1.2", isad: "3.1.2", obrigatoria: true },
	{ chave: "indicacao_responsabilidade", numero: "1.2", rotulo: "Indicação de responsabilidade", tipo: "lista", norma: "NOBRADE 1.2 (1.2.4.5)", isad: "3.1.2", niveis: NIVEIS_4_E_5 },
	{ chave: "datas", numero: "1.3", rotulo: "Data(s) de produção", tipo: "texto", norma: "NOBRADE 1.3 (1.3.3)", isad: "3.1.3", obrigatoria: true },
	{ chave: "data_inicial", numero: "1.3", rotulo: "Data inicial (ISO 8601)", tipo: "data-iso", norma: "NOBRADE 1.3.2.7", isad: "3.1.3" },
	{ chave: "data_final", numero: "1.3", rotulo: "Data final (ISO 8601)", tipo: "data-iso", norma: "NOBRADE 1.3.2.7", isad: "3.1.3" },
	{ chave: "data_acumulacao", numero: "1.3", rotulo: "Data(s) de acumulação", tipo: "texto", norma: "NOBRADE 1.3.4", isad: "3.1.3" },
	{ chave: "data_assunto", numero: "1.3", rotulo: "Data(s)-assunto", tipo: "texto", norma: "NOBRADE 1.3.5" },
	{ chave: "data_topica", numero: "1.3", rotulo: "Data tópica", tipo: "texto", norma: "NOBRADE 1.3.1", niveis: NIVEIS_4_E_5 },
	// 1.5 na ordem de preenchimento: gênero, quantidade e unidade, suporte, formato, codec, duração e o texto.
	// Medida estruturada: uma por nota; o plugin soma nos níveis superiores.
	{ chave: "generos_documentais", numero: "1.5", rotulo: "Gêneros documentais", tipo: "lista-vocabulario", norma: "NOBRADE 1.5.1", isad: "3.1.5", vocabulario: GENEROS_DOCUMENTAIS },
	{ chave: "dimensao_quantidade", numero: "1.5", rotulo: "Quantidade", tipo: "numero", norma: "NOBRADE 1.5.5", isad: "3.1.5", ricO: "rico:quantity" },
	// O valor é a espécie ou tipo (NOBRADE 1.5.5) ou a unidade da tabela 1.5.7.
	{ chave: "dimensao_unidade", numero: "1.5", rotulo: "Unidade de medida", tipo: "vocabulario", norma: "NOBRADE 1.5.5; 1.5.7", isad: "3.1.5", ricO: "rico:hasUnitOfMeasurement", vocabulario: VALORES_ESPECIE },
	{ chave: "suportes", numero: "1.5", rotulo: "Suportes", tipo: "lista-vocabulario", norma: "NOBRADE 1.5.9", isad: "3.1.5", vocabulario: SUPORTES },
	{ chave: "dimensao_formato", numero: "1.5", rotulo: "Formato", tipo: "vocabulario", norma: "NOBRADE 1.5.5", isad: "3.1.5", ricO: "rico:hasCarrierType", vocabulario: FORMATOS },
	{ chave: "dimensao_codec", numero: "1.5", rotulo: "Codec", tipo: "lista-vocabulario", norma: "NOBRADE 1.5.8", isad: "3.1.5", vocabulario: CODECS },
	{ chave: "dimensao_duracao", numero: "1.5", rotulo: "Duração (HH:MM:SS)", tipo: "duracao", norma: "NOBRADE 1.5.4", isad: "3.1.5", ricO: "rico:RecordResourceExtent" },
	{ chave: "dimensao_suporte", numero: "1.5", rotulo: "Dimensão e suporte", tipo: "texto", norma: "NOBRADE 1.5", isad: "3.1.5", obrigatoria: true },
	{ chave: "entidade_custodiadora", numero: "1.1", rotulo: "Entidade custodiadora", tipo: "link", norma: "NOBRADE 1.1 (1.1.1); ISDIAH 6", ricO: "rico:hasOrHadHolder", niveis: NIVEIS_0_A_1, alvo: "instituicao" },
	{ chave: "produtores", numero: "2.1", rotulo: "Nome(s) do(s) produtor(es)", tipo: "lista-links", norma: "NOBRADE 2.1", isad: "3.2.1", ricO: "rico:hasOrganicProvenance", obrigatoria: true, alvo: "entidade" },
	{ chave: "colecionador", numero: "2.3", rotulo: "Colecionador", tipo: "link", norma: "NOBRADE 2.3.2", isad: "3.2.3", ricO: "rico:hasAccumulator", niveis: ["colecao"], alvo: "entidade" },
	{ chave: "condicoes_acesso", numero: "4.1", rotulo: "Condições de acesso", tipo: "texto", norma: "NOBRADE 4.1", isad: "3.4.1", obrigatoria: ACESSO_OBRIGATORIO },
	{ chave: "idiomas", numero: "4.3", rotulo: "Idioma (ISO 639-2)", tipo: "lista", norma: "NOBRADE 4.3 (4.3.1)", isad: "3.4.3" },
	{ chave: "escritas", numero: "4.3", rotulo: "Sistema de escrita (ISO 15924)", tipo: "lista", norma: "NOBRADE 4.3 (4.3.1)", isad: "3.4.3" },
	// Vínculo ao objeto digital sem copiá-lo para o cofre; não há elemento NOBRADE equivalente.
	{ chave: "objetos_digitais", rotulo: "Objetos digitais (endereços)", tipo: "lista-uri", norma: "EAD 2002 <dao>", ricO: "rico:hasOrHadDigitalInstantiation" },
	{ chave: "funcoes", rotulo: "Funções relacionadas (ISDF)", tipo: "lista-links", norma: "ISDF 6", ricO: "rico:documents", alvo: "funcao" },
	{ chave: "pa_assuntos", numero: "8.1", rotulo: "Ponto de acesso: assunto tópico", tipo: "lista", norma: "NOBRADE 8.1 (8.1.10)" },
	{ chave: "pa_lugares", numero: "8.1", rotulo: "Ponto de acesso: área geográfica", tipo: "lista", norma: "NOBRADE 8.1 (8.1.10)" },
	{ chave: "pa_nomes", numero: "8.1", rotulo: "Ponto de acesso: entidade", tipo: "lista", norma: "NOBRADE 8.1 (8.1.10)" },
	{ chave: "pa_eventos", numero: "8.1", rotulo: "Ponto de acesso: evento", tipo: "lista", norma: "NOBRADE 8.1 (8.1.10)" },
	{ chave: "pa_periodos", numero: "8.1", rotulo: "Ponto de acesso: período", tipo: "lista", norma: "NOBRADE 8.1 (8.1.10)" },
	{ chave: "data_descricao", numero: "7.3", rotulo: "Data da descrição", tipo: "data", norma: "NOBRADE 7.3 (7.3.1)", isad: "3.7.3" },
	{ chave: "data_revisao", numero: "7.3", rotulo: "Data da última revisão", tipo: "data", norma: "NOBRADE 7.3 (7.3.1)", isad: "3.7.3" },
];

const AREA_2 = "2 Área de contextualização";
const AREA_3 = "3 Área de conteúdo e estrutura";
const AREA_4 = "4 Área de condições de acesso e uso";
const AREA_5 = "5 Área de fontes relacionadas";
const AREA_6 = "6 Área de notas";
const AREA_7 = "7 Área de controle da descrição";

/** Seções de texto narrativo no corpo da nota (lista fechada). */
export const SECOES_DESCRICAO: readonly DefSecao[] = [
	{ numero: "2.2", titulo: "História administrativa/Biografia", area: AREA_2, norma: "NOBRADE 2.2", isad: "3.2.2" },
	{ numero: "2.3", titulo: "História arquivística", area: AREA_2, norma: "NOBRADE 2.3", isad: "3.2.3" },
	{ numero: "2.4", titulo: "Procedência", area: AREA_2, norma: "NOBRADE 2.4", isad: "3.2.4" },
	{ numero: "3.1", titulo: "Âmbito e conteúdo", area: AREA_3, norma: "NOBRADE 3.1", isad: "3.3.1" },
	{ numero: "3.2", titulo: "Avaliação, eliminação e temporalidade", area: AREA_3, norma: "NOBRADE 3.2", isad: "3.3.2" },
	{ numero: "3.3", titulo: "Incorporações", area: AREA_3, norma: "NOBRADE 3.3", isad: "3.3.3" },
	{ numero: "3.4", titulo: "Sistema de arranjo", area: AREA_3, norma: "NOBRADE 3.4", isad: "3.3.4" },
	{ numero: "4.2", titulo: "Condições de reprodução", area: AREA_4, norma: "NOBRADE 4.2", isad: "3.4.2" },
	{ numero: "4.3", titulo: "Idioma", area: AREA_4, norma: "NOBRADE 4.3 (4.3.3, 4.3.4)", isad: "3.4.3" },
	{ numero: "4.4", titulo: "Características físicas e requisitos técnicos", area: AREA_4, norma: "NOBRADE 4.4", isad: "3.4.4" },
	{ numero: "4.5", titulo: "Instrumentos de pesquisa", area: AREA_4, norma: "NOBRADE 4.5", isad: "3.4.5" },
	{ numero: "5.1", titulo: "Existência e localização dos originais", area: AREA_5, norma: "NOBRADE 5.1", isad: "3.5.1" },
	{ numero: "5.2", titulo: "Existência e localização de cópias", area: AREA_5, norma: "NOBRADE 5.2", isad: "3.5.2" },
	{ numero: "5.3", titulo: "Unidades de descrição relacionadas", area: AREA_5, norma: "NOBRADE 5.3", isad: "3.5.3" },
	{ numero: "5.4", titulo: "Nota sobre publicação", area: AREA_5, norma: "NOBRADE 5.4", isad: "3.5.4" },
	{ numero: "6.1", titulo: "Notas sobre conservação", area: AREA_6, norma: "NOBRADE 6.1" },
	{ numero: "6.2", titulo: "Notas gerais", area: AREA_6, norma: "NOBRADE 6.2", isad: "3.6.1" },
	{ numero: "7.1", titulo: "Nota do arquivista", area: AREA_7, norma: "NOBRADE 7.1", isad: "3.7.1" },
	{ numero: "7.2", titulo: "Regras ou convenções", area: AREA_7, norma: "NOBRADE 7.2", isad: "3.7.2" },
];
