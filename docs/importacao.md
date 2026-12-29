# Importação

O comando **Importar descrições (EAD, EAC-CPF ou planilha CSV)** aceita, de uma vez, vários arquivos:

- **EAD 2002** (`.xml`): descrições com a hierarquia inteira, inclusive exportações do AtoM.
- **EAC-CPF 2010** (`.xml`): registros de autoridade.
- **Planilha CSV** feita a partir do modelo do plugin.

A janela mostra o que cada arquivo traz antes de gravar. A importação cria as notas na pasta escolhida (registros de autoridade e instituições na subpasta `Autoridades`) e termina com a nota **Relatório da importação**, que lista o que foi criado, pulado e avisado.

## Regras

| Situação | O que acontece |
| --- | --- |
| Código de referência que já existe no cofre | A descrição é pulada e listada no relatório; os níveis de baixo se ligam à nota existente |
| Registro de autoridade que já existe (mesmo identificador ou mesma forma autorizada) | É pulado e reaproveitado nos vínculos |
| Produtor, colecionador ou nome em ponto de acesso sem registro no cofre | Um registro mínimo é criado e ligado; sem o tipo de entidade na fonte, ele fica vazio e aparece no painel de pendências |
| Custodiadora sem descrição no cofre | Uma descrição mínima de instituição (ISDIAH) é criada e ligada; o campo só vale para acervo, fundo e coleção |
| Função (ISDF) | Vira link se houver nota de função com a mesma forma autorizada; senão, fica como texto |
| Seção "Regras ou convenções" (7.2) | Vem da fonte; o texto padrão do modelo não é acrescentado |
| Nível não reconhecido | Vira série logo abaixo de fundo ou seção, e fundo na raiz; o relatório avisa |

Nenhuma nota existente é alterada.

## EAD 2002 → plugin

A correspondência é a inversa da exportação (ver [exportacao.md](exportacao.md)), com estes cuidados:

- **Código de referência:** `unitid` que já começa com o código do país é usado como está. Senão, o código é composto com o do nível superior e um ponto (`BR GMM AV` + `TUP` → `BR GMM AV.TUP`); na raiz, com `@countrycode` e `@repositorycode`.
- **Medidas:** o `extent` com unidade vira medida estruturada só no nível mais baixo que a traz. Acima dele, as quantidades são somas e o plugin as recalcula.
- **Pontos de acesso:** `subject` (com `altrender="evento"` ou `"periodo"`), `geogname`, nomes e `function`. Outros, como `occupation`, ficam de fora e aparecem como aviso.
- **Objetos digitais:** `dao` e `daoloc`, com `href` com ou sem o namespace XLink. Na EAD e na planilha, arquivo dentro de uma raiz externa deste computador é gravado com o nome dela (`acervo:…`).
- **Segurança:** o XML é lido pelo próprio Obsidian, sem baixar DTD nem esquema. Arquivos com entidades declaradas no DTD interno (`<!ENTITY>`) e arquivos acima de 50 MB são recusados. EAD3 não é aceito.

## EAC-CPF → plugin

Também é o inverso da exportação. O `recordId` (ou o `otherRecordId`) vira o identificador do registro. As relações com outras entidades (`cpfRelation`) viram links `rel_*` e notas na seção 3.3; as relações com descrições (`resourceRelation`) não são importadas, porque as descrições se ligam à entidade pelo produtor.

## Planilha CSV

O comando **Gerar modelo de planilha para importação (CSV)** grava, na pasta `Modelos de importação`, o arquivo `modelo-descricoes.csv` e a nota **Instruções do modelo de importação**, com cada coluna, se é obrigatória, os valores aceitos e um exemplo.

| Regra | Detalhe |
| --- | --- |
| Arquivo | UTF-8 (com ou sem BOM), separado por ponto e vírgula, vírgula ou tabulação |
| Linhas | Uma descrição por linha; a ordem não importa |
| Cabeçalho | O do modelo. A chave entre colchetes identifica a coluna, por exemplo `1.2 Título [titulo]`; colunas desconhecidas são ignoradas com aviso |
| Coluna obrigatória | Nível de descrição `[level]`, que aceita o identificador (`serie`), o nome (`Série`) ou o número da NOBRADE |
| Hierarquia | A coluna `[parent_id]` recebe o código de referência do nível superior, de outra linha ou de uma descrição já existente no cofre |
| Vários valores | Separados por `\|`, por exemplo `textual\|iconográfico` |
| Datas | ISO 8601; datas DD/MM/AAAA (comuns no Excel) são convertidas |
| Listas fechadas | Grafia sem diferença de acentos e maiúsculas: `Fita videomagnética` vira `fita videomagnética` |
| Textos das seções | Colunas `[secao 3.1]` etc.; a célula pode ter vários parágrafos |
