# Funcionalidades {#features}

Uma visão geral do que o Data Gateway faz hoje (gateway 9.51.0), com links para as páginas que descrevem cada
funcionalidade. O Data Gateway e o λORM, o seu motor, são escritos em Rust: um binário numa imagem Docker. O que ainda
não está disponível está no [fim](#not-yet).

## Transportes e APIs {#transports-and-apis}

- [REST](data-gateway/Rest.md) com o seu documento OpenAPI (`/openapi.json`) e o Swagger UI (`/doc`): consultas,
  scripts, consultas nomeadas, o esquema e os seus elementos, os stages; uma leitura como JSON com um `ETag`, ou
  [em streaming como NDJSON](data-gateway/Rest.md#streaming).
- [WebSocket](data-gateway/WebSocket.md): JSON-RPC 2.0, os mesmos métodos, `query.stream` com cancelamento, e as
  notificações do gateway (`schema.statusChanged`, `workspace.changed`).
- [Assinaturas](data-gateway/Changes.md#subscriptions) das mudanças dos dados, por WebSocket e SSE: as chaves escritas
  numa entidade, ou o novo resultado de uma consulta quando ele muda, só o que o papel de quem assinou vê.
- [MCP](data-gateway/Mcp.md) para agentes de IA (Streamable HTTP, o HTTP+SSE mais antigo, e por WebSocket): cada
  operação de um esquema é uma ferramenta, com o domínio nas suas descrições; a [administração](data-gateway/Admin.md)
  tem um MCP próprio, cujas ferramentas que escrevem vêm desligadas.
- [Arquivos de propriedades](data-gateway/Rest.md#files): URLs assinadas para S3 (AWS, MinIO, R2…) e Azure Blob, para
  enviar e ler um arquivo direto do armazenamento.
- [Vários esquemas por instância](data-gateway/Configuration.md), cada um na sua própria rota, com as suas próprias
  variáveis e conexões; um esquema único pode ficar na raiz.
- [As linhas de uma consulta para arquivos](data-gateway/Rest.md#exports) de um storage do gateway (uma pasta, um FTP ou
  um S3): JSON Lines, divididos, comprimidos e criptografados.
- Cada [transporte](data-gateway/Transports.md) na sua própria porta, que pode vir de uma variável: um transporte sem
  porta não é exposto.

## Segurança {#security}

- [Autenticação](data-gateway/Security.md#authentication): API keys, Bearer, Basic (senhas como hashes scrypt), e os
  [tokens de um provedor de identidade](data-gateway/Security.md#jwt) (JWT, descoberta OIDC, JWKS); global, por
  transporte ou por esquema.
- [Usuários e seus papéis](data-gateway/Security.md#roles): em cada esquema, um papel de uma view do λORM (entidades,
  propriedades, linhas); o gateway acrescenta as suas [ações](data-gateway/Security.md#permissions) (`script`,
  `transaction`, `call`, `stage.export`, `stage.import`, `ddl`, as seções do esquema).
- [Limites por papel](data-gateway/Security.md#roles): as linhas de uma leitura, essas mais as dos seus includes,
  o tamanho de uma resposta, as consultas por minuto e o tempo de uma consulta.
- [As chaves do contexto que um cliente escolhe](data-gateway/Security.md#context) (`options.context`), verificadas por
  uma consulta do esquema.
- [Usuários e papéis](data-gateway/Admin.md#roles) geridos pela administração, sobre os da configuração, com cada
  mudança registrada (quem, quando, antes, depois, por quê).
- [Sessões](data-gateway/Transports.md#sessions) do `management` guardadas no estado do gateway (SQLite por padrão, ou
  um banco compartilhado pelas suas réplicas), por isso sobrevivem a um reinício.
- Erros dos bancos de dados com uma `category` que é a mesma em todas as engines (`unique`, `foreign_key`, `not_null`,
  `deadlock`, `query_timeout`…), e a entidade e a ação que falharam.

## Administração {#administration}

- [Workspaces](data-gateway/Admin.md) criados, editados e removidos pela [IDE](ide/Administration.md) ou pelo `dgw`: o
  `lambdaORM.yaml` como YAML ou elemento por elemento (seus comentários, ordem e estilo mantidos), as variáveis do seu
  `.env`; o esquema recarrega sem reiniciar.
- Os comandos do λORM (`push`, `pull`, `fetch`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`,
  `seed`, `test`) como jobs, cada um executando só o que a sua prévia mostrou.
- O código de um domínio para os clientes: Node, Java (também com as anotações de JPA), Kotlin, C#, Python, Go e Rust
  (`dgw build -l <linguagem>`).
- As conexões das fontes testadas antes de serem salvas, e a estrutura dos bancos de dados como o λORM a lê.
- [Um source adicionado passo a passo](ide/SourceWizard.md): do banco de dados de um
  [produto conhecido](schema/KnownSchemas.md) (411 deles: Keycloak, Grafana, Odoo…), de qualquer outro banco de dados, ou
  de uma API REST com o seu documento OpenAPI, escolhendo as suas entidades e propriedades. Alguns produtos vêm com dados
  de exemplo, e alguns são fontes públicas, prontas para consultar.
- [Backups](data-gateway/Rest.md#backups) de um source ou de um [stage](data-gateway/Rest.md#stage-backups) inteiro, em um
  [storage](data-gateway/Configuration.md#storages): parados e retomados, comprimidos, criptografados e assinados, e
  restaurados no mesmo source ou em outro.
- Os [settings do gateway](data-gateway/Admin.md#settings): a sua configuração vista e alterada, e guardada em um
  repositório git.
- O [histórico de um esquema](data-gateway/Admin.md#history): cada mudança da administração, com quem, antes, depois e
  o seu JSON Patch.
- Os [projetos da aplicação](data-gateway/Admin.md#projects): os seus arquivos e os seus elementos (consultas, scripts,
  funções…), uma função ou um script salvo só se os seus testes passam.
- O [workbench](data-gateway/Admin.md#workbench) de cada workspace (projetos, pastas, consultas, scripts, diagramas,
  painéis, testes de desempenho), e o estado da IDE de cada usuário, guardados pelo gateway.

## Operação {#operations}

- Um binário na imagem Docker [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), com o
  cliente do Oracle dentro; a configuração montada, nunca embutida na imagem.
- [Os segredos da implantação](data-gateway/Configuration.md#secrets) em uma pasta: uma senha que é trocada passa a ser
  usada sem reiniciar.
- [Sondas de saúde](data-gateway/Operations.md) para Kubernetes.
- [OpenTelemetry](data-gateway/Operations.md#opentelemetry): traces, métricas (por OTLP e em `/metrics` para o Prometheus)
  e logs, com as variáveis `OTEL_*` padrão; o trace de quem chama (`traceparent`) continua no gateway e no λORM.
- [A auditoria das escritas](data-gateway/Security.md#audit): uma linha JSON para cada uma, com quem, o quê e o seu trace.
- [O trace de uma execução](data-gateway/Rest.md#trace) (`options.trace`): o que o λORM fez para uma consulta, como uma
  árvore de spans com os seus tempos (a sua compilação, as conexões, cada sentença e os seus includes).
- Uma seção da configuração que ainda não é suportada é avisada na partida, nunca ignorada em silêncio.

## Fontes {#sources}

- Todos os [dialetos do λORM](schema/Engines.md#dialects), por tipo:
  - SQL relacional (servidor): MySQL, MariaDB, PostgreSQL, SqlServer, Oracle, DB2\*, DB2zOS\*, DB2iSeries\*, Informix\*, Firebird\*, MaxDB\*, Virtuoso\*, CrateDB
  - SQL relacional na nuvem: AuroraMySQL, AuroraPostgreSQL, CloudSqlMySQL, CloudSqlPostgreSQL, OracleADW
  - Analíticos / data warehouse: Greenplum, Exasol\*, Vertica\*, Teradata\*, SapHana\*, Netezza\*, Databricks\*, Ocient\*, Kylin\*
  - Embarcados: SQLite (alias SqlLite), SQLjs, LibSQL, H2, HSQLDB\*, Derby\*, Access\*, Dbf\*
  - Colunares distribuídos (CQL): Cassandra\*, ScyllaDB\*
  - Séries temporais, com SQL: TimescaleDB, GreptimeDB, DolphinDB\*
  - Séries temporais, por HTTP: InfluxDB, TDengine, Machbase, IoTDB, TimechoDB, Timestream\*
  - Documentos, com o protocolo do MongoDB: MongoDB, FerretDB, CosmosDB\* (sua API do MongoDB)
  - Documentos, por HTTP: CouchDB, Couchbase, CosmosDBNoSQL, DynamoDB
  - Chave-valor: Redis, Valkey, Etcd
  - Busca de texto: Elasticsearch, OpenSearch, Solr
  - APIs: Http (REST), Grpc
  - \* Em desenvolvimento: veja [o estado de cada dialeto](schema/Engines.md#dialects).
- [Uma API REST como fonte](schema/HttpSource.md): o dialeto `Http`, com OAuth2 client credentials e cabeçalhos
  repassados do contexto de quem chama.
- [Uma API gRPC como fonte](schema/GrpcSource.md): o dialeto `Grpc`, com o `.proto` da API e os métodos da AIP do
  Google.
- Uma consulta pode envolver várias fontes, mesmo de engines diferentes; os
  [stages](schema/SchemaExample-MultiplesStages.md) decidem onde cada entidade é guardada.
- [Engines](schema/Engines.md): o que muda entre elas (tipos, strings vazias, `upsert`, …).

## Linguagem de consultas {#query-language}

- Uma [linguagem de consultas](queries/Query-Language.md) baseada em expressões lambda de JavaScript, o mesmo texto em
  todos os canais.
- [Select](queries/Select.md), [insert](queries/Insert.md), [bulk insert](queries/BulkInsert.md),
  [update](queries/Update.md) e [delete](queries/Delete.md).
- [Joins](queries/Join.md) e [agrupamento](queries/Grouping.md) implícitos.
- Carregamento antecipado de relações com [include](queries/Include.md), também entre bancos de dados: uma consulta por
  relação, nunca uma por linha.
- [Consultas entre fontes](queries/CrossSource.md): filtrar, mapear, agrupar e ordenar por campos de relações guardadas
  em outras fontes.
- [Caminhos JSON, vetores e pontos](queries/JsonVectorsPoints.md): `p.meta.address.zip` e `jsonSet`; `cosineDistance`,
  `l2Distance` e `innerProduct` para busca por similaridade (RAG); `distance`, `within` e `inside` para geografia.
- [Operadores e funções](queries/operatorsAndFunctions/OperatorsAndFunctions.md).
- [Metadados de uma consulta](queries/Metadata.md): os parâmetros, o modelo, as restrições e o plano de execução de uma
  consulta, sem executá-la; e os seus [metadados](data-gateway/Rest.md#metadata) completos (a source, o mapping e a
  tabela de cada sentença, as suas cláusulas como escritas e como resolvidas, os filtros do mapping e da view, como cada
  campo é lido e escrito), com a ação `metadata.read`.

## Escritas e transações {#writes-and-transactions}

- Inserts com os seus filhos (`Orders.insert().include(p => p.details)`), [bulk insert](queries/BulkInsert.md),
  `upsert`, `bulkMerge` e `bulkDelete`.
- `update` e `delete` respondem o número de linhas afetadas: 0 significa não encontrado, ou um conflito com bloqueio
  otimista.
- `update().include()` de uma relação composta salva o agregado inteiro.
- [Scripts](usage/Script.md): um caso de uso inteiro (variáveis, condições, laços e várias consultas) em uma transação
  e uma chamada.
- [Transações interativas](usage/Transaction.md): begin, várias requisições, commit ou rollback, com limites de tempo e
  de quantidade.
- Os procedimentos e funções dos bancos de dados que o esquema declara, chamados pelo nome.

## Esquema {#schema}

- Um [esquema](schema/Schema.md) em YAML ou JSON que desacopla o domínio da infraestrutura.
- [Mappings](schema/SchemaDefinition.md) entre o domínio e os bancos de dados, e
  [herança de entidades](schema/SchemaExample-Extend.md) (`extends`, de uma ou várias entidades; as abstratas em
  `domain.abstracts`).
- [Variáveis de ambiente](schema/SchemaDefinition-EnvironmentVariables.md) para conexões e segredos.
- Índices, chaves únicas, restrições, valores padrão e propriedades calculadas, escritos como
  [expressões](schema/SchemaDefinition-Expressions.md).
- [Stages](schema/SchemaExample-MultiplesStages.md): várias infraestruturas para o mesmo domínio (desenvolvimento,
  produção, CQRS).
- [Listeners](schema/SchemaExample-Listener.md), executados na transação da sentença que os dispara.
- [Aplicação](schema/SchemaDefinition-Application.md): projetos com consultas nomeadas, scripts e funções.

## Controle de acesso {#access-control}

- [Views](schema/Views.md): restringem entidades e propriedades, as mascaram, acrescentam calculadas, marcam dados
  pessoais (PII).
- [Papéis](schema/Roles.md): o que cada papel de uma view lê e escreve, quais linhas e quais propriedades; verificado
  ao construir a sentença, e visível no seu plano.
- [Contexto e filtros de linhas](schema/Context.md): quem executa uma consulta, e as linhas que cada view vê.

## Sincronização e migrações {#synchronization-and-migrations}

- [Sincronização](schema/SchemaSynchronization.md) entre o esquema e os bancos de dados:
  [push](schema/SchemaSynchronization-Push.md), [pull](schema/SchemaSynchronization-Pull.md),
  [fetch](schema/SchemaSynchronization-Fetch.md) (a divergência), [introspect](schema/SchemaSynchronization-Introspect.md)
  e [incorporate](schema/SchemaSynchronization-Incorporate.md), pela IDE ou pelo `dgw`, cada um com a sua prévia.
- Comandos de stage em [algumas fontes ou entidades](schema/SchemaSynchronization.md#some-sources-or-entities).
- [Migrações](schema/SchemaSynchronization-Migrations.md): as mudanças que podem perder dados param o `push` a menos que
  sejam permitidas, cada mudança é escrita com o seu desfazer, e `migrate` volta a uma versão.
- [Seed](schema/SchemaSynchronization-Seed.md): os dados com que um stage começa, inseridos só onde faltam.

## Desempenho {#performance}

- [Desempenho](Performance.md): o que o torna rápido e o que foi medido.
- Consultas compiladas uma vez e guardadas em cache, com os seus valores como parâmetros.
- Includes que leem as chaves de cada nível com `IN`; as leituras de um nível espalhadas em várias conexões, e
  decodificadas em outros núcleos.
- Pools de conexões em todas as engines; leituras em streaming, com a memória de um lote.

## Ferramentas e clientes {#tools-and-clients}

- A [IDE](ide/index.md) do Data Gateway, no navegador (Docker) ou como [aplicativo de desktop](ide/Download.md):
  conexões, explorador, formulários de entidades, consultas com autocompletar, o assistente de consultas, o assistente
  de um source novo, diagramas e administração; os seus componentes React são o [`@lambdaorm/ui`](ide/Embedding.md).
- O [`dgw`](clients/cli/index.md), a linha de comando: consultas, scripts, o esquema, os comandos de um stage e o código de um
  domínio, para terminais e pipelines.
- [Clientes](clients/index.md) em Node.js, Java, C#, Python, Go e Rust: uma API sobre REST, WebSocket e MCP,
  repositórios, consultas tipadas e transações; em Java também dois provedores de JPA (3.1 e 3.2) e os starters de
  Spring Boot.
- Qualquer outra linguagem: o documento OpenAPI do gateway.

## Ainda não disponível {#not-yet}

O gateway ainda não faz isto: execuções em fila (Kafka) e a entrega do outbox, escritas que esperam por uma pessoa, o
cache de resultados, os limites de taxa por endereço, o MCP com estado e as réplicas juntas (Valkey). Uma execução em
fila ou uma aprovação são respondidas com `501` ([Ainda não disponível](data-gateway/Comparison.md#not-yet)).
