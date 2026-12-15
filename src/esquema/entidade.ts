// src/esquema/entidade.ts
import { NIVEIS_DETALHAMENTO, STATUS_REGISTRO } from "./controle";
import type { DefPropriedade, DefSecao } from "./tipos";

/** ISAAR(CPF) 5.1.1. */
export const TIPOS_ENTIDADE: readonly string[] = ["entidade coletiva", "pessoa", "família"];

/** Lista fechada do frontmatter de notas com tipo_registro: entidade (ISAAR(CPF), 2. ed.). */
export const PROPRIEDADES_ENTIDADE: readonly DefPropriedade[] = [
	{ chave: "tipo_registro", rotulo: "Tipo de registro", tipo: "vocabulario", norma: "Controle do plugin", vocabulario: ["entidade"], obrigatoria: true },
	{ chave: "tipo_entidade", numero: "1.1", rotulo: "Tipo de entidade", tipo: "vocabulario", norma: "ISAAR(CPF) 5.1.1", vocabulario: TIPOS_ENTIDADE, obrigatoria: true },
	{ chave: "forma_autorizada", numero: "1.2", rotulo: "Forma(s) autorizada(s) do nome", tipo: "texto", norma: "ISAAR(CPF) 5.1.2", obrigatoria: true },
	{ chave: "formas_paralelas", numero: "1.3", rotulo: "Formas paralelas do nome", tipo: "lista", norma: "ISAAR(CPF) 5.1.3" },
	{ chave: "formas_outras_regras", numero: "1.4", rotulo: "Formas normalizadas do nome de acordo com outras regras", tipo: "lista", norma: "ISAAR(CPF) 5.1.4" },
	{ chave: "outras_formas", numero: "1.5", rotulo: "Outras formas do nome", tipo: "lista", norma: "ISAAR(CPF) 5.1.5" },
	{ chave: "identificadores_entidade", numero: "1.6", rotulo: "Identificadores para entidades coletivas", tipo: "lista", norma: "ISAAR(CPF) 5.1.6" },
	{ chave: "datas_existencia", numero: "2.1", rotulo: "Datas de existência", tipo: "texto", norma: "ISAAR(CPF) 5.2.1", obrigatoria: true },
	{ chave: "data_inicial", numero: "2.1", rotulo: "Data inicial (ISO 8601)", tipo: "data-iso", norma: "ISAAR(CPF) 5.2.1" },
	{ chave: "data_final", numero: "2.1", rotulo: "Data final (ISO 8601)", tipo: "data-iso", norma: "ISAAR(CPF) 5.2.1" },
	{ chave: "locais", numero: "2.3", rotulo: "Locais", tipo: "lista", norma: "ISAAR(CPF) 5.2.3" },
	{ chave: "status_legal", numero: "2.4", rotulo: "Status legal", tipo: "texto", norma: "ISAAR(CPF) 5.2.4" },
	{ chave: "funcoes", numero: "2.5", rotulo: "Funções (descrições ISDF)", tipo: "lista-links", norma: "ISAAR(CPF) 5.2.5; ISDF 6", ricO: "rico:performsOrPerformed", alvo: "funcao" },
	// Direção: "A rel_superior [[B]]" = B é superior de A. O nome da propriedade é a categoria (5.3.2).
	{ chave: "rel_superior", numero: "3.2", rotulo: "Relacionamento hierárquico: superior", tipo: "lista-links", norma: "ISAAR(CPF) 5.3 (hierárquico)", ricO: "rico:isOrWasSubordinateTo", alvo: "entidade" },
	{ chave: "rel_subordinado", numero: "3.2", rotulo: "Relacionamento hierárquico: subordinado", tipo: "lista-links", norma: "ISAAR(CPF) 5.3 (hierárquico)", ricO: "rico:hasOrHadSubordinate", alvo: "entidade" },
	{ chave: "rel_predecessor", numero: "3.2", rotulo: "Relacionamento temporal: predecessor", tipo: "lista-links", norma: "ISAAR(CPF) 5.3 (temporal)", ricO: "rico:isSuccessorOf", alvo: "entidade" },
	{ chave: "rel_sucessor", numero: "3.2", rotulo: "Relacionamento temporal: sucessor", tipo: "lista-links", norma: "ISAAR(CPF) 5.3 (temporal)", ricO: "rico:hasSuccessor", alvo: "entidade" },
	{ chave: "rel_familial", numero: "3.2", rotulo: "Relacionamento familial", tipo: "lista-links", norma: "ISAAR(CPF) 5.3 (familial)", ricO: "rico:hasFamilyAssociationWith", alvo: "entidade" },
	{ chave: "rel_associativo", numero: "3.2", rotulo: "Relacionamento associativo", tipo: "lista-links", norma: "ISAAR(CPF) 5.3 (associativo)", ricO: "rico:isAgentAssociatedWithAgent", alvo: "entidade" },
	{ chave: "identificador_registro", numero: "4.1", rotulo: "Identificador do registro de autoridade", tipo: "texto", norma: "ISAAR(CPF) 5.4.1", obrigatoria: true },
	{ chave: "instituicao_responsavel", numero: "4.2", rotulo: "Identificadores da instituição", tipo: "link", norma: "ISAAR(CPF) 5.4.2", alvo: "instituicao" },
	{ chave: "status_registro", numero: "4.4", rotulo: "Status", tipo: "vocabulario", norma: "ISAAR(CPF) 5.4.4", vocabulario: STATUS_REGISTRO },
	{ chave: "nivel_detalhamento", numero: "4.5", rotulo: "Nível de detalhamento", tipo: "vocabulario", norma: "ISAAR(CPF) 5.4.5", vocabulario: NIVEIS_DETALHAMENTO },
	{ chave: "data_descricao", numero: "4.6", rotulo: "Data de criação", tipo: "data", norma: "ISAAR(CPF) 5.4.6" },
	{ chave: "data_revisao", numero: "4.6", rotulo: "Data da última revisão", tipo: "data", norma: "ISAAR(CPF) 5.4.6" },
	{ chave: "idiomas_registro", numero: "4.7", rotulo: "Idioma(s) (ISO 639-2)", tipo: "lista", norma: "ISAAR(CPF) 5.4.7" },
	{ chave: "escritas_registro", numero: "4.7", rotulo: "Sistema(s) de escrita (ISO 15924)", tipo: "lista", norma: "ISAAR(CPF) 5.4.7" },
];

const AREA_DESCRICAO = "2 Área de descrição";
const AREA_RELACIONAMENTOS = "3 Área de relacionamentos";
const AREA_CONTROLE = "4 Área de controle";

/** Seções de texto narrativo no corpo da nota (lista fechada). */
export const SECOES_ENTIDADE: readonly DefSecao[] = [
	{ numero: "2.2", titulo: "História", area: AREA_DESCRICAO, norma: "ISAAR(CPF) 5.2.2" },
	{ numero: "2.5", titulo: "Funções, ocupações e atividades", area: AREA_DESCRICAO, norma: "ISAAR(CPF) 5.2.5" },
	{ numero: "2.6", titulo: "Mandatos/Fontes de autoridade", area: AREA_DESCRICAO, norma: "ISAAR(CPF) 5.2.6" },
	{ numero: "2.7", titulo: "Estruturas internas/Genealogia", area: AREA_DESCRICAO, norma: "ISAAR(CPF) 5.2.7" },
	{ numero: "2.8", titulo: "Contexto geral", area: AREA_DESCRICAO, norma: "ISAAR(CPF) 5.2.8" },
	{ numero: "3.3", titulo: "Descrição e datas dos relacionamentos", area: AREA_RELACIONAMENTOS, norma: "ISAAR(CPF) 5.3.3; 5.3.4" },
	{ numero: "4.3", titulo: "Regras e/ou convenções", area: AREA_CONTROLE, norma: "ISAAR(CPF) 5.4.3" },
	{ numero: "4.8", titulo: "Fontes", area: AREA_CONTROLE, norma: "ISAAR(CPF) 5.4.8" },
	{ numero: "4.9", titulo: "Notas de manutenção", area: AREA_CONTROLE, norma: "ISAAR(CPF) 5.4.9" },
];
