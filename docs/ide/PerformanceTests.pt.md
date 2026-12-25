# Testes de desempenho {#performance-tests}

Um teste de desempenho executa consultas e scripts que já existem, muitas vezes e muitos ao mesmo tempo, e diz quanto demoram e
quantos o gateway responde por segundo. Responde a três perguntas: se uma consulta é rápida o bastante, quantas chamadas ao
mesmo tempo o gateway aguenta, e se uma mudança o melhorou ou o piorou.

Precisa de IDE ≥ 1.39.0, web ou desktop. O gateway não precisa de nada novo, exceto `scripts.enabled` para executar scripts.

![Os resultados de um teste de desempenho](images/ide-performance-results.png)

## Um teste novo {#new}

O **+** da [barra](index.md#the-bar) → **Novo teste de desempenho**, ou o **+** do **workbench** ou de uma pasta: um nome, uma
descrição e a pasta. As suas abas:

| Aba | O que tem |
| --- | --- |
| **Informação** | o nome, a descrição, o esquema e as datas |
| **Config** | o teste como YAML, com o que está errado nele |
| **Árvore** | o mesmo como uma árvore de passos, com um formulário para cada um: adicionar, duplicar, mover, remover |
| **Diagrama** | o mesmo como um diagrama; enquanto é executado, com os tempos de cada passo |
| **Resultados** | o relatório de cada execução, e a comparação de duas |

**Config** e **Árvore** mudam o mesmo texto: use a que preferir.

![Os passos como uma árvore](images/ide-performance-tree.png)

## Os passos {#steps}

```yaml
stage: default
timeout: 10s
limits: { p95: 100ms, errors: 1% }
steps:
  - name: warm-up
    run: storefront.productById
    data: { id: 1 }
    times: 50
    warmup: true
  - sleep: 200ms..500ms
  - name: load
    mode: cycle
    concurrency: [1, 10, 50]
    duration: 10s
    steps:
      - run: storefront.productById
        data: [{ id: 1 }, { id: 2 }, { id: 3 }]
      - name: product page
        mode: parallel
        steps:
          - run: storefront.categories
          - run: storefront.ordersOf
            data: { customerId: VINET }
```

| Um passo é | Com | O que faz |
| --- | --- | --- |
| uma **chamada** | `run` | executa uma consulta ou um script de um [projeto](Application.md), pelo seu nome |
| | `saved` | executa um do [workbench](Projects.md), pela sua pasta e nome: `Reports/Sales` |
| uma **pausa** | `sleep` | espera `2s`, ou um tempo entre dois: `100ms..500ms` |
| uma **série** | `steps`, `mode` | executa os seus passos, que também podem ser séries |

O `mode` de uma série é `sequence` (um após o outro, o padrão), `parallel` (todos ao mesmo tempo) ou `cycle` (a cada vez toma
o próximo passo e, depois do último, de novo o primeiro).

Uma chamada ou uma série também tem:

| Chave | O que é |
| --- | --- |
| `name` | como se chama no diagrama e nos resultados |
| `times` ou `duration` | quanto se repete: um número de vezes, dividido entre todos os que rodam ao mesmo tempo, ou um tempo (`30s`, `2m`; uma hora no máximo) |
| `concurrency` | quantos ao mesmo tempo. Uma lista, `[1, 10, 50]`, é uma **rampa**: um nível após o outro, até o primeiro que não cumpre os limites |
| `warmup: true` | é executado, mas não é medido |
| `data` | de uma chamada: os seus parâmetros. Uma lista de objetos é usada em rodízio, para que nem todas as chamadas peçam o mesmo |

E o teste: `stage` e `view` (sem eles, os padrão), `timeout` de cada chamada (30 s sem ele) e `limits`.

## Os limites {#limits}

`limits` diz quando o teste passa: `p50`, `p95` e `p99` (o tempo que 50, 95 ou 99 % das chamadas não ultrapassam), `errors` (no
máximo, `1%`) e `perSecond` (as chamadas por segundo, no mínimo). Sem limites não há **Passou** nem **Falhou**: só os tempos.

## Executá-lo {#run}

**Executar** o começa e **Parar** o termina: o que foi medido até ali fica como um relatório. Antes, diz quantas chamadas ao
mesmo tempo haverá.

- **As chamadas são feitas pelo servidor da IDE**, não pelo navegador, que envia só algumas ao mesmo tempo. Os tempos são os
  que há entre esse servidor e o `management` do gateway, cujos limites (`rateLimit`, sessões) também contam.
- Faz no máximo 500 chamadas ao mesmo tempo: `DATA_GATEWAY_IDE_PERF_MAX_CONCURRENCY` ([Implantação](Deploying.md#its-targets)).
- **Um teste que escreve pergunta antes**, com os nomes do que escreve, ou pode escrever. No fim nada é desfeito: use um
  stage com dados de teste.

![O diagrama enquanto é executado](images/ide-performance-diagram.png)

## Os relatórios {#reports}

Cada execução deixa um relatório: as chamadas, os erros, as chamadas por segundo, a média e os percentis do teste e de cada
passo (de cada nível, em uma rampa), como foram ao longo do tempo, e os erros pela sua mensagem. De uma rampa, diz quantas
chamadas ao mesmo tempo aguentou.

**Comparar com** põe outra execução ao lado, com a diferença de cada número. Se o teste mudou entre as duas, avisa.

## Onde ficam guardados {#kept}

Os testes e os seus relatórios (os últimos 50 de cada teste) ficam no **navegador**, ou no aplicativo de desktop: ninguém mais os
vê, e somem se os dados do site forem apagados. **Exportar**, na barra, dá o YAML do teste ou o JSON de um relatório.
