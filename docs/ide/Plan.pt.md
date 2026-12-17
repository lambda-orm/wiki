# Plan

O que o λORM faz com uma consulta, sem executá-la: a sentença que envia a cada fonte, como lê cada campo da sua
coluna, os filtros que o mapping e a view acrescentam e o que roda em memória. É uma aba de uma
[consulta](Queries.md), ao lado de **executar**.

**plan** é uma aba da consulta, entre **executar** e **histórico** (só no modo consulta). Ao ser aberta, pede ao
gateway o plano da consulta como ela está, com as suas opções; pede de novo quando a consulta ou as suas opções mudam,
meio segundo depois de parar de digitar (não a cada tecla). Não envia dados nem executa nada. Precisa de `read`.

Tem duas subabas (o navegador lembra a escolhida):

- **Diagrama**: o que o λORM faz com a consulta, em swimlanes, da esquerda para a direita:

    | Lane | O que tem |
    | --- | --- |
    | **domain** | uma tabela por sentença (a raiz e cada include, ligado ao seu pai pela sua relação), como o [assistente](QueryWizard.md) desenha uma consulta: as propriedades do seu map como linhas, com as suas expressões e o que se faz com elas além da consulta (`readExp`, uma máscara da view, `writeExp`, `default`); abaixo, o seu filtro (e os filtros que a view acrescenta, com a sua origem), sort e page |
    | **mapping** | a tabela do seu mapping, cada propriedade ligada por uma linha à sua coluna; os filtros que o mapping acrescenta, com a sua origem |
    | **dialect** | a sentença que é executada: o SQL quebrado nas suas cláusulas, ou o pipeline do MongoDB como JSON |
    | **source** | a source onde é executada |
    | **in memory** | o que o λORM faz em memória depois das sentenças |

    Uma tabela, uma linha ou uma seção escolhida mostra o seu detalhe à direita; uma propriedade e a sua coluna se
    iluminam juntas. A roda dá zoom, arrastar o move, e **afastar**, **aproximar** e **ajustar** estão na sua barra.

- **YAML**: o mesmo, como YAML, com **copiar** e **baixar**.

Os mappings, as expressões de cada campo e os filtros e máscaras da view são a metadata completa da consulta: precisam
de `metadata.read` (data-gateway ≥ 9.11). Sem ela, ou com um gateway anterior, o plano mostra só as suas sentenças e
sources, e uma linha acima diz por quê (`"reader" não tem metadata.read: mostra-se só o plano…`). Uma consulta com um
erro o mostra como o [resultado](Queries.md#the-result), com **use …** quando o gateway sugere um nome.

![A aba Plan: seu diagrama, com uma sentença escolhida](images/ide-query-plan.png)

## O que pede ao gateway {#gateway}

| O quê | Requisição | Precisa |
| --- | --- | --- |
| as sentenças e as suas fontes | [`POST /plan`](../data-gateway/Rest.md#plan): `{ entity, dialect, source, sentence, children?, inMemory? }` | `read` |
| os mappings, os campos e os filtros | [`POST /metadata`](../data-gateway/Rest.md#metadata) | `metadata.read` (data-gateway ≥ 9.11) |

O YAML da subaba é o que eles respondem. O mesmo plano é `dgw plan`, `orm_plan` por MCP e `query.plan` por WebSocket
([as operações](../data-gateway/Rest.md#summary)).
