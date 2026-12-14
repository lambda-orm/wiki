# Gateway ou ORM

Duas formas de um conjunto de serviços chegar aos seus dados: cada serviço com um ORM da sua linguagem (Prisma,
Hibernate, EF Core, SQLAlchemy, GORM…) e o seu próprio pool, ou todos através do Data Gateway. Esta página diz o que
cada um dá, o que muda quando uma leitura de vários níveis é consumida em streaming e onde estão os limites. Os produtos
são comparados um a um em [Comparação](Comparison.md).

## O que o gateway dá {#advantages}

- **Um só acesso aos dados para todas as linguagens.** Com um ORM por serviço, cada linguagem tem o seu mapeamento, as
  suas regras e os seus erros. Com o gateway, o domínio, as suas relações e as suas consultas são definidos uma vez, e
  cada serviço usa a mesma consulta a partir de Node.js, Go, Rust, C#, Java, Python ou
  [`dgw`](../clients/cli/index.md), por REST, WebSocket ou MCP.
- **A segurança num só lugar.** Os serviços têm uma key ou um token do gateway, não as credenciais do banco. As views,
  os seus roles e os filtros por linha (`readExp`, `writeExp`) são verificados pelo gateway em cada transporte
  ([Segurança](Security.md)), então um serviço novo não pode pulá-los por engano. As métricas, os traces e os logs de
  todos os acessos saem de um só componente ([Operação](Operations.md)).
- **Um pool em vez de um por serviço.** Dez serviços com pools de 10 são 100 conexões ao banco; um gateway tem um pool,
  dimensionado uma vez. Importa mais com muitas réplicas ou com funções serverless.
- **Desempenho que não depende de quem escreve a consulta.** Uma consulta por relação e nunca uma por linha, as
  leituras de um nível em paralelo, cada filho de um include de um lido uma vez por consulta, streaming por lotes
  ([Desempenho](../Performance.md)): todos os clientes os têm sem fazer nada. Com um ORM por serviço, cada equipe
  precisa saber evitar o N+1 do seu ORM.
- **Consumidores que não teriam ORM.** Um front-end, um script, um pipeline ou um agente de IA por [MCP](Mcp.md) leem
  os dados com as suas permissões, sem um backend escrito à mão no meio.
- **As mesmas funções para todos os serviços.** As [mudanças de dados](Changes.md), os arquivos, as consultas com nome
  e a sincronização do esquema estão disponíveis para todos de uma vez.

## O que o ORM no serviço dá {#orm-advantages}

- **Sem salto de rede nem serialização.** Um ORM dá objetos na memória do serviço. Através do gateway cada leitura
  viaja como JSON: numa consulta pequena são milissegundos, numa grande pesa (escrever 520 MB de JSON leva cerca de 4 s
  no [lab TPC-H](../Performance.md#tpc-h)).
- **Um componente a menos.** O gateway precisa de réplicas, implantação e monitoramento; se cair, todos os serviços
  ficam sem dados.
- **Transações com lógica no meio.** Um ORM abre uma transação, lê, decide em código, escreve e confirma. Através do
  gateway uma transação vive dentro de uma requisição (um script, um lote de sentenças).
- **O ecossistema.** Rastreamento de mudanças, lazy loading, migrações maduras e as ferramentas de cada plataforma. Os
  clientes do gateway geram o código do domínio e têm consultas tipadas, mas o ecossistema de um ORM maduro é maior.

## Delegar o trabalho: leituras de vários níveis em streaming {#streaming}

Uma leitura de vários níveis (clientes com a sua nação e os seus pedidos, cada pedido com as suas linhas e a sua peça)
consumida em streaming passa o trabalho pesado ao gateway:

- **As leituras:** uma sentença por relação e nível, em paralelo nas conexões do pool.
- **A árvore:** os filhos unidos aos seus pais em memória; uma peça compartilhada por milhares de linhas é lida uma
  vez, também entre lotes.
- **A resposta:** as linhas decodificadas e escritas como JSON, lote a lote (NDJSON por REST, `query.stream` por
  WebSocket, os streams dos clientes).

O serviço recebe as linhas já montadas, um lote por vez, e processa cada lote quando chega. Não precisa de ORM nem de
pool, e a sua memória não cresce com o tamanho do resultado: pode ser um serviço pequeno e barato.

O streaming também reduz a memória do gateway. A mesma leitura de 50 000 clientes no lab TPC-H (SF1, PostgreSQL),
inteira e em streaming:

| | Inteira (JSON) | Streaming (NDJSON) |
| --- | ---: | ---: |
| Primeiras linhas | 8,6 s | **0,24 s** |
| Todas as linhas | 9,2 s | 7,2 s |
| Memória de pico do gateway | ~2,9 GB | **~0,6 GB** |

Em streaming o gateway guarda um lote com os seus includes, não o resultado inteiro.

### Escalar o gateway {#scaling}

As consultas não guardam estado entre requisições: REST, WebSocket e MCP sem estado não precisam de afinidade de
sessão ([Kubernetes](Operations.md#kubernetes)). O gateway escala com réplicas atrás de um balanceador, por exemplo com
um autoescalonamento por CPU, enquanto os serviços ficam pequenos o tempo todo.

O trabalho não desaparece, ele se move. A economia vem de:

- **A concentração:** um componente ajustado, com o seu cache e as suas leituras em paralelo, em vez de N serviços que o
  fazem cada um à sua maneira.
- **A elasticidade:** só o gateway cresce nos picos.
- **Compartilhar:** o pool e o cache de uma leitura servem a todos os consumidores.

### Os limites {#limits}

- **O banco não escala com o gateway.** Mais réplicas não deixam o banco mais rápido, e cada réplica tem o seu pool: 10
  réplicas com `max: 10` são 100 conexões, e essa soma precisa ficar abaixo do que o banco suporta. O limite real
  costuma ser o banco.
- **Um stream ocupa uma conexão enquanto dura.** No PostgreSQL um stream lê com um cursor, que mantém uma conexão até o
  último lote. Um consumidor lento a ocupa por mais tempo, e muitos streams lentos ao mesmo tempo podem esgotar o pool:
  dimensione-o pensando neles.
- **A memória limitada é a do PostgreSQL.** Nos outros motores a leitura é trazida inteira antes do primeiro lote
  ([Memória limitada por design](../Performance.md#memory-bounded-by-design)); o serviço continua recebendo lotes.
- **O cliente não é grátis.** O serviço ainda recebe e faz o parse de JSON. Com NDJSON faz o parse de uma linha por
  registro e descarta o que já processou: leve e limitado, mas não zero. Pela rede viaja mais do que com o protocolo
  binário do banco.

## Qual, quando {#which}

| Caso | Melhor opção |
| --- | --- |
| Vários serviços, em várias linguagens, sobre os mesmos dados | Gateway |
| Regras de acesso por linha ou por role que precisam valer para todos | Gateway |
| Front-ends, scripts ou agentes de IA que precisam de dados com permissões | Gateway |
| Muitas réplicas ou funções serverless que esgotam as conexões do banco | Gateway |
| Leituras de vários níveis consumidas por serviços pequenos | Gateway, em streaming |
| Um monólito, ou um serviço com lógica transacional complexa, numa linguagem | ORM |
| Processos massivos (ETL, exportações de milhões de linhas) dentro do mesmo serviço | ORM, ou o gateway em streaming |
| Consultas muito frequentes onde cada milissegundo conta | ORM |

Também se combinam: o serviço dono de um domínio, com a sua lógica transacional, usa o seu ORM; as leituras dos outros
serviços, os front-ends, os relatórios, as integrações e os agentes por MCP passam pelo gateway.
