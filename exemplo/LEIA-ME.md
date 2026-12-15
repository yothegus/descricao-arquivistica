# Cofre de exemplo

Este cofre mostra o plugin Descrição Arquivística em uso. **Os dados são ilustrativos:** códigos, textos e medidas não reproduzem a descrição oficial de nenhuma instituição, e a Coleção audiovisual de exemplo, a Emissora de Exemplo, a colecionadora e o Centro de Documentação de Exemplo são fictícios.

## Como abrir

1. Instale o plugin neste cofre. Quem clonou o repositório roda `npm install`, `npm run build` e `npm run exemplo`. Quem baixou o lançamento copia `main.js`, `manifest.json` e `styles.css` para `exemplo/.obsidian/plugins/descricao-arquivistica/`.
2. No Obsidian, escolha "Abrir pasta como cofre" e selecione a pasta `exemplo`.
3. Confie no autor do cofre e ative os plugins da comunidade, se o Obsidian pedir.

## O que olhar

| Onde | O que mostra |
| --- | --- |
| Árvore de arranjo (ícone na barra lateral) | Os dois conjuntos, com níveis de 1 a 5 |
| `Descrições/Fundo Floriano Peixoto` | Fundo com seção, série, subsérie, dossiê e item; série de fotografias |
| `Descrições/Coleção audiovisual de exemplo` | Três edições em VHS, U-matic e MP4; o 1.5 da coleção soma as quantidades e a duração total (03:15:40) |
| `Autoridades`, `Instituições`, `Funções` | Registros ISAAR(CPF), ISDIAH e ISDF ligados às descrições |
| `Vocabulários/assuntos-exemplo.json` | Vocabulário controlado que controla os pontos de acesso de assunto e de evento |
| `Bases/` | Tabelas do Bases: descrições por nível, durações com soma em segundos e em horas, registros de autoridade |
| Painel de pendências | Nenhuma pendência: o exemplo passa na validação |

## Fórmula de duração (Bases)

A duração fica como texto `HH:MM:SS`. Em `Bases/Acervo audiovisual.base`, a fórmula abaixo a converte em segundos, e o resumo da coluna soma os valores:

```yaml
formulas:
  segundos: 'if(dimensao_duracao, dimensao_duracao.split(":").reduce(acc * 60 + number(value), 0))'
  horas: 'if(formula.segundos, (formula.segundos / 3600).round(2))'
summaries:
  Duração total: 'values.filter(value).reduce(acc + number(value), 0)'
```

## Para experimentar

- Abra uma descrição e use o comando "Abrir formulário dos campos".
- Com o Fundo Floriano Peixoto aberto, rode "Exportar EAD 2002 (escolher escopo)"; o arquivo vai para a pasta `Exportações`.
- Mude a duração de uma edição e veja a soma da coleção mudar no guia de preenchimento.
