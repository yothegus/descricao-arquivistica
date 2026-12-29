# Exportação

Os comandos **Exportar EAD 2002 (escolher escopo)** e **Exportar EAC-CPF (escolher escopo)** gravam os arquivos na pasta `Exportações` do cofre (`Exportações/EAD` e `Exportações/EAC-CPF`). Arquivos de mesmo nome são substituídos.

## EAD 2002

O escopo é escolhido na hora: só a nota, a nota com os níveis abaixo dela, ou a unidade inteira (fundo ou coleção). A raiz exportada vira `<archdesc>`; os níveis abaixo, `<c>` dentro de `<dsc>`.

| Plugin | EAD 2002 |
| --- | --- |
| `reference_code` | `eadid` (raiz) e `did/unitid`, com `@countrycode` e `@repositorycode` |
| `level` | `@level`; níveis sem equivalente usam `otherlevel` (ver [esquema.md](esquema.md#níveis-de-descrição)) |
| `titulo` | `did/unittitle` |
| `datas`, `data_inicial`, `data_final` | `did/unitdate` com `@normal` |
| `data_acumulacao`, `data_assunto` | `did/unitdate` com `@datechar` |
| 1.5 (texto e medidas) | `did/physdesc`: `extent` com `@unit`, `genreform`, `physfacet type="suporte"` |
| `produtores`, `colecionador` | `did/origination` (`persname`, `corpname`, `famname`) |
| `entidade_custodiadora` | `did/repository` (na raiz e onde a nota declara a sua) |
| `idiomas`, `escritas`, seção 4.3 | `did/langmaterial` |
| `objetos_digitais` | `did/dao` (só o endereço). Com raiz externa, `@href` leva o caminho lógico codificado (`acervo:D%C3%A9cada%20de%2070/ata.pdf`), nunca a pasta do computador; outros sistemas precisam saber a que lugar `acervo` corresponde |
| `data_topica`, `indicacao_responsabilidade` | `did/note` com rótulo |
| Seções 2.2 a 6.2 | `bioghist`, `custodhist`, `acqinfo`, `scopecontent`, `appraisal`, `accruals`, `arrangement`, `userestrict`, `phystech`, `otherfindaid`, `originalsloc`, `altformavail`, `relatedmaterial`, `bibliography`, `odd` |
| `condicoes_acesso` | `accessrestrict` |
| 7.1, 7.2 e datas da 7.3 | `processinfo`; a 7.2 da raiz vai para `eadheader/profiledesc/descrules` |
| Pontos de acesso (8.1) | `controlaccess`: `subject`, `geogname`, nomes, `subject altrender="evento"` e `"periodo"`, `function` |

Produtores e custodiadora não repetidos nos níveis de baixo são herdados do nível superior mais próximo, como pede a NOBRADE 2.1. As medidas estruturadas saem somadas em cada nível.

### Critérios garantidos pelo plugin

- `eadid` presente.
- `@level` do `archdesc` coerente com o nível da nota raiz.
- Todos os elementos fechados e caracteres especiais escapados.
- Declaração `<?xml version="1.0" encoding="UTF-8"?>` e `DOCTYPE` da EAD 2002.

O plugin **não** valida o arquivo contra a DTD. Para validar, use um editor XML ou o script do repositório (ver [desenvolvimento.md](desenvolvimento.md#validação-de-xml)).

## EAC-CPF

Um arquivo por registro de autoridade (`tipo_registro: entidade`), nomeado pelo identificador do registro. O escopo é o registro aberto ou todos os registros do cofre.

| Plugin | EAC-CPF 2010 |
| --- | --- |
| `identificador_registro` | `control/recordId` (NMTOKEN) e, se diferente, `otherRecordId` |
| `status_registro` | `maintenanceStatus` e `publicationStatus` |
| `instituicao_responsavel` | `maintenanceAgency` |
| `data_descricao`, `data_revisao`, seção 4.9 | `maintenanceHistory` |
| Seção 4.3 | `conventionDeclaration` |
| Seção 4.8 | `sources` |
| `tipo_entidade` | `identity/entityType` |
| `forma_autorizada`, `formas_paralelas`, `formas_outras_regras`, `outras_formas` | `nameEntry` / `nameEntryParallel` |
| `datas_existencia`, `data_inicial`, `data_final` | `existDates` |
| `locais`, `status_legal`, `funcoes` | `places`, `legalStatus`, `functions` |
| Seções 2.2, 2.5 a 2.8 | `biogHist`, `functions`, `mandates`, `structureOrGenealogy`, `generalContext` |
| `rel_*` e seção 3.3 | `cpfRelation` com `@cpfRelationType` |
| Descrições que citam a entidade | `resourceRelation` (`creatorOf`, `subjectOf`, `other`) |

Os relacionamentos declarados só de um lado aparecem nos dois registros exportados.
