# Trace

O que o λORM fez para uma consulta ao executá-la: a sua compilação, as conexões que tomou, cada sentença que enviou a
uma fonte com os seus includes, as transações, e em streaming o cursor e cada lote, com o tempo de cada um. É uma aba
de uma [consulta](Queries.md), ao lado de **plan**; onde [Plan](Plan.md) diz o que o λORM vai fazer, Trace diz o que
ele fez e quanto demorou.

A caixa **trace** de **executar** (desmarcada por padrão) faz o **run** pedir o trace da consulta (`options.trace`;
data-gateway ≥ 9.15): o que o λORM fez para ela, como spans com os seus tempos. Marcada, aparece uma aba **trace**
entre **plan** e **histórico**; desmarcada, nada muda. Um gateway que não dá o trace o diz (`Este gateway não deu o
trace (precisa de um data-gateway em Rust ≥ 9.15).`).

| Parte | O que tem |
| --- | --- |
| a barra | **total** (o tempo do todo), quantas **sentenças** e **conexões**, os **erros** quando há; **expandir tudo**, **recolher tudo** e **copiar** (os spans como JSON) |
| a árvore | uma linha por span: `execute` (a raiz), `compile`, `connection` (a espera por uma conexão de um pool), `sentence` (cada uma enviada a uma source, com os seus includes), `includes`, `transaction`, `cursor` e `fetch` (uma leitura em streaming); cada uma com o que diz (entidade, source, linhas…), o seu tempo como uma barra sobre o tempo do todo, e a sua duração. ▾ / ▸ recolhem um span com filhos |
| o detalhe | um span escolhido: o seu início e a sua duração, o seu erro, a sua expressão ou a sua sentença, os seus parâmetros (de uma lista longa, os 20 primeiros e quantos mais há) e os seus outros atributos |

É ao vivo: enquanto corre uma leitura em streaming, os spans chegam à medida que acontecem (`rastreando…`), e os que
não terminaram crescem. O trace é `options.trace` do [execute](../data-gateway/Rest.md#trace); não muda nada no
resultado.

![A aba Trace: os spans de uma leitura com includes, um escolhido](images/ide-query-trace.png)

## Como ler um trace {#reading}

Cada span está dentro daquele em que rodou. Para `Orders.include(p => p.details)` (o exemplo do
[execute](../data-gateway/Rest.md#trace)):

```text
execute      Orders.include(p => p.details)               12.4 ms
├ compile    Orders · select · cache                       0.3 ms
└ sentence   Orders · default · 830 rows                  11.7 ms
  ├ connection  default                                    0.3 ms
  └ includes    details · 830 parents · sequential         6.2 ms
    └ sentence  Orders.details · default · 2155 rows       5.9 ms
```

- A `connection` que uma sentença toma e os seus `includes` estão dentro dessa `sentence`, então o tempo de uma
  sentença conta os seus includes. A sentença de cada include está dentro dos seus `includes`, com os ids dos seus
  pais como `parameters`.
- Uma `connection` longa é uma espera por uma conexão livre do pool da sua fonte.
- `includes` diz em `mode` como foram lidos: `spread` ou `parallel` (em outras conexões livres do pool, ao mesmo
  tempo) ou `sequential` (um depois do outro, na conexão da consulta, como numa transação).
- Uma consulta entre fontes tem um `execute` dentro de outro: o λORM roda a outra fonte antes.

A caixa **trace** e a opção **trace** das [Opções](Queries.md#options) são uma só: marcar uma marca a outra.
