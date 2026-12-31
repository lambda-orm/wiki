# Testes de desempenho

Um teste de desempenho executa consultas e scripts que já existem, muitos ao mesmo tempo, e diz quanto demoram, quantos passam
por segundo e se cumprem os limites que você define. Use-o para saber quanto um esquema aguenta antes de ir para produção,
ou se uma mudança o deixou mais lento.

O **+** da [barra](index.md#the-bar) → **Novo teste de desempenho**, ou o **+** de uma pasta do
[workbench](Projects.md), pede o seu nome, a sua descrição e a sua pasta.

## Os seus passos {#steps}

**Árvore** e **Config** são o mesmo teste, como formulário e como YAML: o que muda em um muda no outro.

![A árvore de um teste](images/ide-performance-tree.png)

- **Chamada:** uma consulta ou um script de um [projeto](Application.md), ou um salvo no workbench (`saved: Reports/Sales`), com os seus dados. Uma
  lista de dados é usada em rodízio, um em cada chamada.
- **Pausa:** `2s`, ou um intervalo (`100ms..500ms`).
- **Série:** outros passos, um após o outro, todos ao mesmo tempo ou em rodízio (a cada vez, o próximo). Tem quantos são executados **ao mesmo tempo** (`10`, ou
  degraus: `1, 5, 10`), e quantas **vezes** ou por quanto tempo (**duração**).

Sem stage nem vista, um teste usa os padrões. **Tempo máximo de uma chamada** é o de cada uma.

```yaml
limits: { p95: 200ms, errors: 1% }        # também p50, p99 e perSecond (o mínimo)
steps:
- run: customersOf                        # uma consulta ou um script de um projeto, pelo seu nome
  data: { country: Germany }
  times: 20
  warmup: true                            # é executado, mas não é medido
- name: noon
  mode: cycle                             # ou sequence (o padrão), parallel
  concurrency: [1, 5, 10]                 # degraus, ou um número
  duration: 4s                            # de cada degrau; ou times, entre todos
  steps:
  - run: customersOf
    data: [{ country: Germany }, { country: France }]   # usados em rodízio
  - mode: parallel
    steps:
    - run: catalog.cheaperThan
      data: { top: 20 }
    - run: customersOf
      data: { country: Spain }
```

![O YAML de um teste](images/ide-performance-config.png)

O que está errado é dito sobre o editor, com o seu passo, e **Executar** espera até que esteja certo.

## Executá-lo {#running}

**Executar** o inicia. Um que escreve, ou pode escrever, pergunta antes, com os nomes do que escreve: nada é desfeito no fim.

O **Diagrama** o mostra ao vivo: os passos em execução ficam verdes, com quantas chamadas cada um tem (▶ 3), o seu p95 e a sua contagem.
Acima, o tempo decorrido, as chamadas, quantas por segundo e os erros. **Parar** o termina, e o que foi medido
fica. No fim o diagrama continua ali, com **Passou** ou **Falhou**.

![Um teste, em execução](images/ide-performance-live.png)

Uma série com degraus sobe um por um até o que não cumpre os limites: *aguentou 10 ao mesmo tempo*.

## Resultados {#results}

Cada execução deixa o seu relatório: os limites, um por um, cada passo em cada degrau (chamadas, erros, por segundo, média, p50,
p95, p99) e como foi ao longo do tempo. **Comparar com** põe outra execução ao lado, e diz quando o teste não era o mesmo.

![Os resultados](images/ide-performance-results.png)

Os testes e os seus últimos 50 relatórios são guardados no workbench do esquema, para todos os que o usam (gateway ≥ 9.41.0); antes, no navegador.

## O que ele mede {#what-it-measures}

- As chamadas são feitas pelo servidor da IDE, com a sua sessão: os tempos são os dele até o `management` do
  gateway, não os do seu navegador. Execute-o perto do gateway.
- Os limites do gateway também contam: os do [papel](../data-gateway/Security.md#roles) e os das sessões.
- Os scripts precisam de `scripts.enabled` no gateway.
- `DATA_GATEWAY_IDE_PERF_MAX_CONCURRENCY` (500) é o máximo de chamadas ao mesmo tempo que o servidor da IDE faz; com `0`, não executa nenhum teste.
