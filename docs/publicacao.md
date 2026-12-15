# Publicação

## 1. Repositório no GitHub

```sh
git init
git add .
git commit -m "Descrição Arquivística 1.0.0"
git branch -M main
git remote add origin https://github.com/yothegus/descricao-arquivistica.git
git push -u origin main
```

O `.gitignore` deixa de fora `node_modules`, `main.js` e `styles.css`: os arquivos do plugin são montados pelo GitHub Actions. O `.gitattributes` mantém quebras de linha LF, necessárias para os testes passarem também no Windows.

Depois do primeiro push, o workflow **Verificação** roda lint, testes e build. Confira na aba Actions que ele termina sem erro.

## 2. Lançamento

A versão do `manifest.json`, do `package.json` e a chave de `versions.json` precisam ser iguais à tag. Para a 1.0.0 já estão prontas; para as próximas, use `npm version x.y.z`, que atualiza os três arquivos, faz o commit e cria a tag.

```sh
git tag 1.0.0
git push origin 1.0.0
```

A tag dispara o workflow **Lançamento**, que:

1. confere se a tag bate com as versões;
2. roda lint, testes e build;
3. atesta a procedência de `main.js`, `manifest.json` e `styles.css` (`actions/attest`);
4. cria um **rascunho** de lançamento com os três arquivos.

Revise o texto do rascunho na aba Releases e publique. A tag não leva o prefixo `v`, como pede o Obsidian.

Qualquer pessoa pode conferir a procedência de um arquivo baixado:

```sh
gh attestation verify main.js --repo yothegus/descricao-arquivistica
```

## 3. Diretório de plugins do Obsidian

Desde 2026, a inscrição é feita no diretório [community.obsidian.md](https://community.obsidian.md):

1. Entre com a conta do Obsidian e ligue a conta do GitHub ao perfil (o diretório confere que o repositório é seu).
2. Use "Add a plugin or theme" e indique o repositório.
3. A revisão automática lê o `manifest.json` do ramo principal e os arquivos do último lançamento. Se apontar problemas, corrija, lance uma versão nova e aguarde a nova revisão.

Pontos já atendidos:

| Exigência | Situação |
| --- | --- |
| `README.md`, `LICENSE` e `manifest.json` na raiz | Sim |
| `id` sem "obsidian", só minúsculas e hífen | `descricao-arquivistica` |
| Nome só com caracteres latinos básicos, sem "Obsidian" nem "Plugin" | `Descricao Arquivistica` (a interface usa "Descrição Arquivística") |
| Descrição com até 250 caracteres, terminada em ponto | Sim |
| Lançamento com `main.js`, `manifest.json`, `styles.css` e tag igual à versão | Pelo workflow |
| Sem telemetria, anúncios ou código ofuscado | Sim |
| Uso de rede e de arquivos fora do cofre declarados no README | Seção "Privacidade e rede" |
| Lint com as regras oficiais (`eslint-plugin-obsidianmd`) | Sem erros nem avisos |

## 4. Antes de publicar uma versão nova

- [ ] `npm run verificar` sem erros.
- [ ] Checklist de aceitação do README conferido num cofre de teste, no computador e, se possível, no celular.
- [ ] `CHANGELOG.md` atualizado.
- [ ] `minAppVersion` revisado se uma API mais nova passou a ser usada.
