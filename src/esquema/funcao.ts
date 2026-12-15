// src/esquema/funcao.ts
import { NIVEIS_DETALHAMENTO, STATUS_REGISTRO } from "./controle";
import type { DefPropriedade, DefSecao } from "./tipos";

/** ISDF 1.2 e 5.1.1: a função e suas subdivisões. */
export const TIPOS_FUNCAO: readonly string[] = [
	"função",
	"subfunção",
	"procedimento operacional",
	"atividade",
	"tarefa",
	"transação",
];

/** Lista fechada do frontmatter de notas com tipo_registro: funcao (ISDF, 1. ed.). */
export const PROPRIEDADES_FUNCAO: readonly DefPropriedade[] = [
	{ chave: "tipo_registro", rotulo: "Tipo de registro", tipo: "vocabulario", norma: "Controle do plugin", vocabulario: ["funcao"], obrigatoria: true },
	{ chave: "tipo_funcao", numero: "1.1", rotulo: "Tipo", tipo: "vocabulario", norma: "ISDF 5.1.1", vocabulario: TIPOS_FUNCAO, obrigatoria: true },
	{ chave: "forma_autorizada", numero: "1.2", rotulo: "Forma(s) autorizada(s) do nome", tipo: "texto", norma: "ISDF 5.1.2", obrigatoria: true },
	{ chave: "formas_paralelas", numero: "1.3", rotulo: "Forma(s) paralela(s) do nome", tipo: "lista", norma: "ISDF 5.1.3" },
	{ chave: "outras_formas", numero: "1.4", rotulo: "Outra(s) forma(s) do nome", tipo: "lista", norma: "ISDF 5.1.4" },
	{ chave: "classificacao", numero: "1.5", rotulo: "Classificação", tipo: "texto", norma: "ISDF 5.1.5" },
	{ chave: "datas", numero: "2.1", rotulo: "Datas", tipo: "texto", norma: "ISDF 5.2.1" },
	{ chave: "data_inicial", numero: "2.1", rotulo: "Data inicial (ISO 8601)", tipo: "data-iso", norma: "ISDF 5.2.1" },
	{ chave: "data_final", numero: "2.1", rotulo: "Data final (ISO 8601)", tipo: "data-iso", norma: "ISDF 5.2.1" },
	// Direção: "A rel_superior [[B]]" = B é a função da qual A é subdivisão. O nome da propriedade é a categoria (5.3.3).
	{ chave: "rel_superior", numero: "3.3", rotulo: "Relacionamento hierárquico: superior", tipo: "lista-links", norma: "ISDF 5.3 (hierárquico)", ricO: "rico:isOrWasSubeventOf", alvo: "funcao" },
	{ chave: "rel_subordinado", numero: "3.3", rotulo: "Relacionamento hierárquico: subordinado", tipo: "lista-links", norma: "ISDF 5.3 (hierárquico)", ricO: "rico:hasOrHadSubevent", alvo: "funcao" },
	{ chave: "rel_predecessor", numero: "3.3", rotulo: "Relacionamento temporal: antecessor", tipo: "lista-links", norma: "ISDF 5.3 (temporal)", ricO: "rico:followsInTime", alvo: "funcao" },
	{ chave: "rel_sucessor", numero: "3.3", rotulo: "Relacionamento temporal: sucessor", tipo: "lista-links", norma: "ISDF 5.3 (temporal)", ricO: "rico:precedesInTime", alvo: "funcao" },
	{ chave: "rel_associativo", numero: "3.3", rotulo: "Relacionamento associativo", tipo: "lista-links", norma: "ISDF 5.3 (associativo)", ricO: "rico:isRelatedTo", alvo: "funcao" },
	{ chave: "identificador_registro", numero: "4.1", rotulo: "Identificador da descrição da função", tipo: "texto", norma: "ISDF 5.4.1", obrigatoria: true },
	{ chave: "instituicao_responsavel", numero: "4.2", rotulo: "Identificadores da instituição", tipo: "link", norma: "ISDF 5.4.2", alvo: "instituicao" },
	{ chave: "status_registro", numero: "4.4", rotulo: "Status", tipo: "vocabulario", norma: "ISDF 5.4.4", vocabulario: STATUS_REGISTRO },
	{ chave: "nivel_detalhamento", numero: "4.5", rotulo: "Nível de detalhamento", tipo: "vocabulario", norma: "ISDF 5.4.5", vocabulario: NIVEIS_DETALHAMENTO },
	{ chave: "data_descricao", numero: "4.6", rotulo: "Data de criação", tipo: "data", norma: "ISDF 5.4.6" },
	{ chave: "data_revisao", numero: "4.6", rotulo: "Data da última revisão", tipo: "data", norma: "ISDF 5.4.6" },
	{ chave: "idiomas_registro", numero: "4.7", rotulo: "Idioma(s) (ISO 639-2)", tipo: "lista", norma: "ISDF 5.4.7" },
	{ chave: "escritas_registro", numero: "4.7", rotulo: "Forma(s) de escrita (ISO 15924)", tipo: "lista", norma: "ISDF 5.4.7" },
];

const AREA_CONTEXTUALIZACAO = "2 Área de contextualização";
const AREA_RELACIONAMENTOS = "3 Área de relacionamentos";
const AREA_CONTROLE = "4 Área de controle";

/** Seções de texto narrativo no corpo da nota (lista fechada). */
export const SECOES_FUNCAO: readonly DefSecao[] = [
	{ numero: "2.2", titulo: "Descrição", area: AREA_CONTEXTUALIZACAO, norma: "ISDF 5.2.2" },
	{ numero: "2.3", titulo: "História", area: AREA_CONTEXTUALIZACAO, norma: "ISDF 5.2.3" },
	{ numero: "2.4", titulo: "Legislação", area: AREA_CONTEXTUALIZACAO, norma: "ISDF 5.2.4" },
	{ numero: "3.4", titulo: "Descrição e datas dos relacionamentos", area: AREA_RELACIONAMENTOS, norma: "ISDF 5.3.4; 5.3.5" },
	{ numero: "4.3", titulo: "Regras e/ou convenções utilizadas", area: AREA_CONTROLE, norma: "ISDF 5.4.3" },
	{ numero: "4.8", titulo: "Fontes", area: AREA_CONTROLE, norma: "ISDF 5.4.8" },
	{ numero: "4.9", titulo: "Notas de manutenção", area: AREA_CONTROLE, norma: "ISDF 5.4.9" },
];
