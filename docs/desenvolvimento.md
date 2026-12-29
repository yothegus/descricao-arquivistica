# Desenvolvimento

## Requisitos

- Node.js 20 ou mais novo (o GitHub Actions usa o 24).
- Para validar XML (opcional): Python 3 com `lxml`.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm ci` | Instala as dependências na versão travada do `package-lock.json` |
| `npm run dev` | Compila e observa mudanças (com mapa de código) |
| `npm run build` | Confere os tipos e gera `main.js` e `styles.css` |
| `npm run lint` | ESLint com as regras do diretório de plugins do Obsidian (`eslint-plugin-obsidianmd`), sem tolerar avisos |
| `npm test` | Roda os testes (ver abaixo) |
| `npm run test:atualizar` | Regrava as saídas de referência dos testes |
| `npm run docs` | Regera `docs/esquema.md` a partir do esquema |
| `npm run exemplo:gerar` | Regera as notas do cofre de exemplo a partir de `scripts/gerar-exemplo.ts` |
| `npm run exemplo` | Copia o plugin compilado para `exemplo/.obsidian/plugins/` |
| `npm run verificar` | Lint, testes e build, na ordem do CI |
| `npm version x.y.z` | Atualiza `package.json`, `manifest.json` e `versions.json` e cria o commit e a tag |

Para testar num cofre de desenvolvimento, crie a pasta `.obsidian/plugins/descricao-arquivistica/` nele e copie (ou ligue) `main.js`, `manifest.json` e `styles.css`. Com o plugin Hot Reload, um arquivo vazio `.hotreload` na pasta recarrega o plugin a cada build.

## Estrutura

| Caminho | Conteúdo |
| --- | --- |
| `src/main.ts` | Carga do plugin: painéis, comandos, configurações |
| `src/esquema/` | Esquema dos quatro tipos de registro, níveis, listas do 1.5 e textos de ajuda |
| `src/validacao.ts` | Validação das notas e do cofre (painel de pendências) |
| `src/arvore.ts`, `src/vista-*.ts` | Árvore de arranjo e painéis laterais |
| `src/formulario.ts`, `src/rotulos.ts` | Formulário em janela e rótulos do painel de propriedades |
| `src/medidas*.ts` | Medidas estruturadas do 1.5 e somas |
| `src/vocabulario*.ts` | Vocabulários controlados: conversão de CSV, índice, seletor de termos |
| `src/exportar-ead.ts`, `src/exportar-eac.ts`, `src/xml.ts` | Exportação |
| `src/importar-*.ts`, `src/importacao*.ts` | Importação de EAD, EAC-CPF e CSV |
| `src/objetos-digitais.ts` | Bloco de objetos digitais com link e prévia |
| `src/caminhos.ts`, `src/raizes*.ts` | Caminhos do Windows, de rede, do macOS e do Linux; raízes externas por computador |
| `templates/` | Modelos das notas novas, embutidos no `main.js` |
| `tests/` | Testes, simulação da API do Obsidian e saídas de referência |
| `scripts/` | Geração da documentação e do exemplo, versão, validação de XML |
| `exemplo/` | Cofre de exemplo |

## Regras do código

- Sem `fs`, `path`, `child_process` nem rede no plugin: o build usa `platform: "browser"` e falha se um módulo do Node for importado. Scripts e testes podem usar o Node.
- Registros só no frontmatter das notas. `data.json` guarda apenas configurações, e nunca caminhos deste computador: esses vão para `App.saveLocalStorage`.
- Textos da interface em português do Brasil, com maiúscula só na primeira palavra (a regra `sentence-case` do lint confere).
- Comentários curtos, em português.
- Ao mudar o esquema, rode `npm run docs`; ao mudar modelos ou o gerador do exemplo, `npm run exemplo:gerar`. Os testes falham se a documentação ou o exemplo estiverem desatualizados.

## Testes

`npm test` (arquivo `tests/executar.mjs`) compila cada teste com o esbuild, troca o módulo `obsidian` por uma simulação de `tests/apoio/` e roda o resultado no Node com o relógio fixo em 15/12/2026. A saída de cada teste é comparada com `tests/saidas/<teste>.txt`; vários testes também conferem condições e saem com erro se alguma falhar.

| Teste | Cobre |
| --- | --- |
| `teste-esquema*`, `teste-ajuda`, `teste-rotulos` | Esquema, ajuda completa, rótulos |
| `teste-criacao*`, `teste-arvore`, `teste-validacao` | Criação de notas, árvore, validação |
| `teste-vista*`, `teste-guia`, `teste-termo*` | Painéis e seleção de termos |
| `teste-formulario`, `teste-config`, `teste-listas-ui` | Formulário, configurações, acréscimos locais |
| `teste-medidas`, `teste-digital` | Medidas do 1.5, formatos digitais e codecs |
| `teste-vocab*`, `teste-f7` | Vocabulários (com os CSV de `tests/dados/`) |
| `teste-exportacao`, `teste-export-modelos`, `teste-comandos-export`, `teste-objetos*` | Exportação EAD e EAC, objetos digitais |
| `teste-caminhos`, `teste-raizes` | Raízes externas: resolução, conversão, troca de computador, raiz ausente, isolamento do `data.json`, EAD |
| `teste-importacao` | Importação, ida e volta exportar → importar → exportar, planilha |
| `teste-documentacao`, `teste-exemplo` | `docs/esquema.md` em dia; cofre de exemplo válido e exportável |

Para rodar só alguns: `npm test -- teste-medidas teste-digital`. Depois de uma mudança intencional na saída, confira a diferença e rode `npm run test:atualizar`.

## Validação de XML

O plugin não valida contra a DTD. Para validar os XML gerados pelos testes:

```sh
SAIDA_TESTES=/tmp/xml npm test
python -I scripts/validar_xml.py <ead.dtd> <cpf.xsd> /tmp/xml
```

A DTD da EAD 2002 e o esquema EAC-CPF 2010 (`cpf.xsd`, com `xlink.xsd` e `xml.xsd` na mesma pasta) não fazem parte do repositório. O workflow `verificacao.yml` baixa os dois e faz essa validação a cada push; o passo "Baixar a DTD e o esquema" mostra de onde vêm os arquivos. O `cpf.xsd` original importa `xlink.xsd` e `xml.xsd` por endereços remotos, e o lxml não os busca na rede: aponte as duas `xs:import` para as cópias locais, como faz o workflow.
