# Configuração {#configuration}

Tudo o que o gateway faz é decidido por **um único arquivo YAML**, montado no contêiner, nunca embutido na imagem:
quais esquemas ele serve e em quais rotas, quais transportes abre, quem pode usá-los e com quais limites. Esta página
explica cada parte e termina com a [referência](#reference) de todas as chaves; o
[Primeiros passos](GettingStarted.md) tem um arquivo completo e pequeno.

- Caminho: `DATA_GATEWAY_CONFIG_PATH` (padrão `/config/data-gateway.config.yaml`). Ele é **obrigatório**: sem ele o
  gateway registra o erro e encerra com o código 1. Um valor inválido (uma porta que não é um número, uma ação ou
  ferramenta desconhecida) também impede a inicialização, com a lista de problemas; uma seção ou chave desconhecida gera
  um aviso e é ignorada.
- `$VAR` e `${VAR}` são substituídos por variáveis de ambiente em qualquer parte do arquivo, inclusive dentro de um texto
  (`"${HOST}:${PORT}"`). Uma variável não definida conta como **não configurada**: um transporte cujo `port: $VAR` não está
  definido não é exposto; uma chave ou uma senha de um usuário cujo valor não está definido impede a inicialização.
- Os esquemas do λORM (`lambdaORM.yaml`, fontes, mapeamentos, stages, fila) permanecem em seus workspaces. O arquivo do gateway
  diz onde eles estão, como cada um é acessado e como é exposto.

## Transportes e portas {#transports-and-ports}

Um transporte é exposto **apenas quando tem uma porta**. Não há portas padrão, nem no código nem na imagem:

| `transports.<name>` | Resultado |
| --- | --- |
| ausente | não exposto |
| presente sem `port`, ou `port: $VAR` com a variável não definida | não exposto (registrado no log: `mcpHttp not exposed: no port configured`) |
| `port` que não é um inteiro de 1 a 65535 | erro de configuração: o gateway não inicia |
| dois transportes no mesmo `host:port` | erro de configuração |
| nenhum transporte exposto | erro de configuração |

Assim, o mesmo arquivo pode expor o MCP apenas onde `DATA_GATEWAY_MCP_PORT` estiver definida. Os transportes são descritos em
[Transportes](Transports.md).

## Esquemas {#schemas}

Um **esquema** é um workspace do λORM (uma pasta com `lambdaORM.yaml`) servido em uma **rota** (`iot/v1`). Eles são declarados
de duas formas, que podem ser combinadas.

**Descobertos (`orm.workspacePath`).** A pasta é percorrida na inicialização: toda pasta com um `lambdaORM.yaml` é um esquema
e seu caminho relativo é sua rota. Abaixo de um esquema o percurso para (um workspace tem pastas próprias).

```
/workspace                          (orm.workspacePath)
├── iot/
│   ├── v1/lambdaORM.yaml    →  schema "iot/v1"       →  /iot/v1/...
│   └── v2/lambdaORM.yaml    →  schema "iot/v2"       →  /iot/v2/...
└── accounts/
    └── v1/lambdaORM.yaml    →  schema "accounts/v1"  →  /accounts/v1/...
```

**Declarados (`orm.schemas[]` com `workspace`).** A rota não depende de onde a pasta está: um volume por
esquema, ou uma instância que serve apenas alguns esquemas.

```yaml
orm:
  workspacePath: /workspace
  schemas:
    - path: accounts/v1
      workspace: /mnt/accounts          # a folder with lambdaORM.yaml, or the file itself
```

**Ajustados.** Uma entrada de `orm.schemas[]` sem `workspace` ajusta um esquema descoberto (seu `path` deve corresponder a um deles).
O que um esquema pode ajustar:

| Chave de um esquema | Efeito | Se não for configurada |
| --- | --- | --- |
| `transports` | os transportes que o expõem; nos demais suas rotas não existem (`404`) | todos os transportes expostos |
| `authentication` | substitui a autenticação (como um usuário entra) para este esquema, em todos os seus transportes | a do transporte, senão a global |
| `authorization` | `roles`: o que o gateway acrescenta aos seus [papéis do λORM](Security.md#roles) (`stages`, `actions`, os limites, `approval`); `context`: as [chaves do contexto](Security.md#context) que o cliente escolhe | nenhuma ação, o stage do esquema; nenhuma chave |
| `env` | variáveis que seu worker recebe (abaixo) | seu `.env` e as variáveis base |
| `scripts` | `enabled` e os limites dos scripts | `scripts` |
| `mcp.maxRows`, `mcp.tools` | limite de linhas e ferramentas de seu servidor MCP | `mcp` |
| `server.timeout`, `server.maxConcurrent`, `server.maxStreams`, `server.maxResponseBytes` | timeout, operações simultâneas, leituras em streaming ao mesmo tempo e tamanho da resposta | `server` |
| `cache`, `outbox` | o [cache](#cache) das suas leituras; para onde vai o seu [outbox](Changes.md#the-outbox) | `cache`, `outbox` |
| `runtime.mode`, `runtime.maxMemoryMb`, `runtime.checkConnections`, `runtime.workers` | `thread` / `process`, memória de seu worker, se suas conexões são verificadas na inicialização, quantos workers ele tem | **ainda não disponível**; `runtime` |

O mais específico sempre prevalece e **substitui** os demais: esquema → transporte → global.

**Regras:**

- Pelo menos um entre `orm.workspacePath` ou um `orm.schemas[]` com `workspace`. Com `orm.watch` (o padrão), um volume
  vazio inicia e espera pelo seu primeiro esquema, e um ajuste de um esquema que ainda não existe gera um aviso e é
  aplicado quando ele aparece; sem ele, é preciso encontrar pelo menos um esquema.
- Dois esquemas com a mesma rota, ou uma rota que é prefixo de outra (`iot` e `iot/v1`), são um erro.
- Cada segmento de uma rota: `[a-zA-Z0-9_.-]`, e nenhum dos nomes reservados: `health`, `ping`, `metrics`, `version`,
  `schemas`, `mcp`, `sse`, `messages`, `status`, `doc`, `api-docs`, `swagger`, `asyncapi`, `ui`, `whoami`, `typings`, `admin`.
- **Um esquema na raiz:** se o próprio `workspacePath` tem um `lambdaORM.yaml` (ou um esquema declarado usa `path: ""`),
  ele é servido na raiz (`/execute`). Somente quando é o único esquema.
- **Recarga a quente** (`orm.watch`, ativo por padrão): uma pasta nova com um `lambdaORM.yaml` é um esquema novo, um
  `lambdaORM.yaml` ou `.env` alterado recarrega seu esquema blue-green (continua a última versão que iniciou se a nova
  não inicia), uma pasta que sai leva seu esquema. Ver [Administração](Admin.md#workspaces-in-the-volume).
- Cada esquema usa a `infrastructure.queue` (Kafka) de seu próprio `lambdaORM.yaml`, se tiver uma.

## Ambiente de cada esquema {#environment-of-each-schema}

O λORM substitui as `$VAR` de um `lambdaORM.yaml` pelo ambiente. Para que um esquema não possa ler as credenciais de outro
nem os segredos do gateway, **cada worker de esquema recebe apenas suas próprias variáveis**, da maior para a
menor prioridade:

| Fonte | Exemplo |
| --- | --- |
| `schemas[].env` no arquivo do gateway (os valores podem usar as variáveis do gateway) | `DB_CONNECTION: $IOT_V1_DB` |
| um arquivo `.env` no workspace do esquema (opcional) | `/workspace/iot/v1/.env` |
| as variáveis base: `PATH`, `HOME`, `TZ`, `LANG`, `NODE_*`, `LD_LIBRARY_PATH`, `ORACLE_*` e `runtime.env.passthrough` | `TZ=UTC` |

Todos os `lambdaORM.yaml` podem usar os mesmos nomes, e o gateway mapeia cada um para seu segredo real:

```yaml
orm:
  workspacePath: /workspace
  schemas:
    - path: iot/v1
      env: { DB_CONNECTION: $IOT_V1_DB }
    - path: iot/v2
      env: { DB_CONNECTION: $IOT_V2_DB }      # iot/v2 can be an exact copy of iot/v1
runtime:
  env:
    isolate: true                           # false: every schema gets the whole environment (local development)
    passthrough: [ KAFKA_BROKER ]           # variables every schema receives
```

Uma variável usada em `schemas[].env` que não está definida fica indefinida: esse esquema não consegue se conectar e é exibido em
`error` com o motivo; os demais iniciam.

## Runtime {#runtime}

A seção `runtime` ainda não está disponível: o gateway avisa sobre ela e a ignora. O gateway é um processo,
escrito em Rust, que serve todos os esquemas; para separar esquemas (de equipes ou clientes diferentes, um esquema
crítico), execute-os em instâncias separadas.

## Exemplo completo {#complete-example}

```yaml
# data-gateway.config.yaml
orm:
  workspacePath: /workspace
  schemas:
    - path: iot/v1                      # discovered: only adjustments
      transports: [ http ]              # not exposed by MCP
      env: { DB_CONNECTION: $IOT_V1_DB }
      scripts: { enabled: false }
    - path: iot/v2
      env: { DB_CONNECTION: $IOT_V2_DB }
      mcp: { maxRows: 100 }
      runtime: { maxMemoryMb: 1024, workers: 2 }   # two workers: a heavy query doesn't hold back the others
    - path: accounts/v1                 # declared: defines and adjusts
      workspace: /mnt/accounts
      env: { DB_CONNECTION: $ACCOUNTS_DB }
      runtime: { mode: process }
      authorization:                    # o que o gateway acrescenta aos papéis do λORM do seu lambdaORM.yaml
        roles:
          shop.backend: { stages: [ '*' ], actions: [ script, queue, stage.import ] }

runtime:
  schemas: thread
  maxMemoryMb: 512

server:
  timeout: 120000                  # ms per request, message or tool call
  maxConcurrent: 64                # not available yet: simultaneous operations per schema; above it, 429
  requestBodySize: 14MB
  maxResponseBytes: 256MB          # not available yet: 0 = no limit
  compression: { enabled: true, threshold: 8KB }   # br or gzip, as the client accepts (http, management)
  keepAliveTimeout: 65000          # ms an idle connection stays open: longer than the balancer's

logger: { level: info, format: text }   # format json: the log data model of OpenTelemetry on stdout
metrics: { enabled: true }
audit: { enabled: true, includeData: false }

authorization:                     # os usuários e seus papéis do λORM em cada esquema
  roles:                           # os papéis da administração
    admin: { actions: [ roles, observability, persist, schema.admin, session.admin ] }
  users:
    agent:
      roles: [ iot/v1.iot.reader, iot/v2.iot.reader ]
      keys: [ { name: agent, value: $AGENT_KEY } ]
    backend:
      roles: [ accounts/v1.shop.backend ]
      context: { username: backend }
      keys: [ { name: backend, value: $BACKEND_KEY } ]

authentication:                    # for every schema and transport that doesn't set its own
  adapter: local
  type: apikey
  header: X-Api-Key

rateLimit: { windowMs: 30000, max: 600 } # http and mcpHttp, per client address; max: 0 = no rate limit

scripts: { enabled: true, maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }

mcp:
  name: data-gateway
  tools: { include: [], exclude: [] }
  pageSize: 50                     # not available yet
  maxRows: 500

transports:
  http:
    port: $DATA_GATEWAY_HTTP_PORT
    trustedProxies: [ 10.0.0.0/8 ] # the balancer: its X-Forwarded-For gives the client's address (rate limit)
  mcpHttp:
    port: $DATA_GATEWAY_MCP_HTTP_PORT
    trustedProxies: [ 10.0.0.0/8 ]
  mcpWebSocket:
    port: $DATA_GATEWAY_MCP_WS_PORT
  webSocket:
    port: $DATA_GATEWAY_WS_PORT
  management:                      # the API of the IDE; without the variable, not exposed (production)
    port: $DATA_GATEWAY_MANAGEMENT_PORT
    trustedProxies: [ 10.0.0.0/8 ] # the network of the IDE: its X-Forwarded-For gives the browser's address
    sessions: { idleTimeout: 30m, maxLifetime: 12h }
```

## Observabilidade (OpenTelemetry) {#observability}

O gateway exporta traces, métricas e logs por OTLP assim que há um endpoint: as variáveis padrão `OTEL_*` bastam
([Operações](Operations.md#opentelemetry) tem todas), e a seção `observability` é opcional. Ela tem a forma de
`infrastructure.observability` de um `lambdaORM.yaml` ([Observabilidade](../schema/Observability.md)); as variáveis
prevalecem sobre ela. Um único SDK serve o gateway e os seus esquemas, de modo que uma requisição e as sentenças do λORM
formam um único trace; um esquema com o seu próprio `infrastructure.observability` mantém as suas regras de traces.

```yaml
observability:
  serviceName: data-gateway                              # o padrão; OTEL_SERVICE_NAME prevalece
  resource: { deployment.environment.name: production }  # OTEL_RESOURCE_ATTRIBUTES acrescenta
  exporter: { type: otlp, endpoint: http://alloy:4318 }  # OTEL_EXPORTER_OTLP_ENDPOINT prevalece; http/protobuf (ou http/json, grpc)
  traces:
    enabled: true                                        # o padrão
    sampler: { ratio: 1, parentBased: true }             # o padrão; OTEL_TRACES_SAMPLER prevalece
    queryText: sanitized                                 # db.query.text sem valores (none: sem ele)
  metrics: { enabled: true }                             # o padrão: por OTLP e em /metrics
  logs:
    adapters: [ { type: opentelemetry } ]                # o padrão: o log e a auditoria por OTLP
```

Sem um endpoint nada é exportado (as métricas continuam em `/metrics`); `OTEL_SDK_DISABLED=true` desativa tudo. Os
headers do exportador carregam tokens: vão apenas em `OTEL_EXPORTER_OTLP_HEADERS` (`exporter.headers` no arquivo impede
a inicialização).

**Onde é visto** (`explore`): o Grafana da instalação, para que o IDE abra ali os traces de uma
entidade, suas métricas e seus logs. `management` o diz em `GET /observability` (sem credencial); não chega ao SDK do
λORM.

```yaml
observability:
  explore:
    grafana: https://grafana.example.com   # the URL of Grafana
    tempo: tempo                           # the uids of its datasources (these by default)
    prometheus: prometheus
    loki: loki
    orgId: 1
```

Mudar a observabilidade a partir da [administração](Admin.md#observability) (`/admin/observability`) ainda não
está disponível neste gateway: ela é lida desta seção e das variáveis na inicialização.

## O cache das leituras {#cache}

**Ainda não disponível**: o gateway avisa sobre esta seção e a ignora.
O que segue descreve como deve funcionar.

Uma leitura repetida enquanto nada do que ela lê mudou não volta ao banco. Fica
desligado até `cache.enabled: true` (global ou por schema): um cliente pode ver um resultado com até `ttl` de idade
quando outra aplicação escreve no banco.

```yaml
cache:                      # também orm.schemas[].cache
  enabled: true
  ttl: 60s                  # quanto tempo vive um resultado
  maxEntries: 10000         # em memória; os menos usados saem primeiro
  maxRowBytes: 1MB          # um resultado maior não é guardado
  entities:
    Prices: { ttl: 5s }               # outro ttl para o que a lê
    AuditLogs: { enabled: false }     # o que a lê nunca é guardado
```

- **O que é guardado:** o resultado de um `execute` que só lê e de uma [consulta com nome](Rest.md#named-queries) que
  só lê; nunca uma escrita, um script ou um `execute-queued`.
- **De quem:** um resultado é da sua consulta, dos seus `data`, do seu stage, e **do papel e do contexto de quem
  perguntou**: duas identidades com outro papel ou outro tenant nunca compartilham um; e `includeNull` / `includeEmpty`.
- **Até quando:** uma escrita que passa pelo λORM apaga na hora todos os resultados que leem a sua entidade (também por
  um `include` ou uma relação); o que outra aplicação escreve é visto depois de `ttl`, no máximo.
- Com várias réplicas, cada uma tem o seu cache; com [`cluster.valkey`](#cluster) uma escrita em
  qualquer réplica apaga os resultados de todas; sem ele, cada uma vê as próprias escritas: use um `ttl` curto.
- O `/metrics` tem `data_gateway_cache_requests{result="hit|miss"}`, `data_gateway_cache_invalidations` e
  `data_gateway_cache_entries`; o REST responde [`ETag` e `304`](Rest.md#execute).

## Réplicas juntas (Valkey) {#cluster}

**Ainda não disponível**: o gateway avisa sobre esta seção e a ignora.
O que segue descreve como deve funcionar.

Com um Valkey (ou um Redis: o mesmo protocolo) compartilhado, cada réplica avisa as
outras das escritas feitas por ela: o [cache](#cache) de todas apaga o que elas mudam, as
[assinaturas](Changes.md#subscriptions) de todas ficam sabendo, e o [outbox](Changes.md#the-outbox) é despachado por
uma réplica só, a que tem um lease (outra o toma se ela sair).

```yaml
cluster:
  valkey:
    url: $VALKEY_URL           # valkey://[user:password@]host:6379[/db], valkeys:// (TLS); redis://, rediss://
    prefix: data-gateway
```

Só viajam a entidade, a ação, as chaves e quantas linhas, nunca os dados. Se o Valkey cair, cada réplica segue com as
próprias escritas (dito no log e em `data_gateway_cluster_connected`) e ninguém despacha o outbox até ele voltar.

## O estado do gateway {#state}

O que o gateway guarda de si mesmo (as sessões do `management`, o estado da UI de cada
credencial, as [escritas que aguardam](Security.md#approvals), os [usuários e papéis](Security.md#roles) mudados pela
administração) vive em um só lugar:

```yaml
state:
  source:
    dialect: SQLite                       # uma instância: um arquivo
    connection: /data/.data-gateway/state.sqlite
  # várias réplicas: um banco de dados
  # source:
  #   dialect: PostgreSQL                 # também MySQL, MariaDB, SqlServer, Oracle
  #   connection: $DATA_GATEWAY_STATE_URL # postgres://usuario:senha@host:5432/gateway
  refresh: 30s                            # a cada quanto uma réplica olha se os usuários e papéis mudaram
  required: false                         # true: sem seu banco o gateway não inicia
```

- **Sem `state`,** um SQLite do volume (`<orm.workspacePath>/.data-gateway/state.sqlite`), como antes da 4.4.0; sem
  `orm.workspacePath`, memória.
- **Um banco de dados** é usado através do λORM: suas tabelas (`dg_sessions`, `dg_approvals`, `dg_access_items`…) são criadas
  quando o gateway inicia, e uma versão nova adiciona o que precisa (nunca apaga).
- **Várias réplicas** (`cluster.valkey`) com o estado em SQLite são um erro: perderiam dados.
- **Sem seu banco ao iniciar,** o gateway inicia só com os usuários e papéis da configuração (nunca uma ação a mais) e
  tenta de novo; `required: true` (não inicia) ainda não está disponível.
- **`state.mapping`** (ainda não disponível) diz as tabelas e colunas do esquema de sistema num banco, por entidade
  (`{ AccessItems: { table: gw_access, columns: { updatedBy: updated_by } } }`); sem ele, `dg_` e seus nomes.
- **A partir da administração** (ainda não disponível; permissão `persist`): [outro banco ou outro mapping](Admin.md#persist), com o
  estado copiado ali; guardado em `.data-gateway/persist.yaml`, sobre `state.source` e `state.mapping`.

## Os segredos da implantação {#secrets}

Desde a 9.47.0. Os arquivos da configuração guardam as variáveis (`$NOME`); a implantação dá os seus valores. No ambiente,
um valor novo precisa de um reinício. Em uma **pasta de segredos**, não: um arquivo para cada variável, com o nome da
variável e, como conteúdo, o valor. É o que Docker e Kubernetes montam, e o que um agente do OpenBao ou do Vault grava.

| | |
| --- | --- |
| `DATA_GATEWAY_SECRETS_DIR` | a pasta; sem ela, `/run/secrets` se existir. Uma que é indicada e não pode ser lida impede o início |

- **Uma variável toma o seu valor** da pasta, depois do ambiente do gateway, depois do `.env` do esquema.
- **A pasta é lida a cada 2 segundos.** Quando um segredo muda, os esquemas que o usam (no seu `lambdaORM.yaml`, ou no
  storage dos seus backups) são carregados de novo, e os outros não são tocados. O que havia atende até o novo estar
  pronto.
- **Quando um banco de dados recusa a senha,** ou não pode ser alcançado, a pasta é lida na hora. Uma consulta é executada
  de novo com a senha nova; uma escrita não, porque parte dela pode ter sido feita em outro source: ela falha, e a próxima
  funciona.
- Os storages e o repositório tomam o valor novo na próxima vez em que são usados. O que só é lido quando o gateway inicia
  (os usuários e as suas chaves, `state`, os transportes) continua com o anterior até lá: **Segurança → Variáveis** da IDE
  diz quais esperam.
- Um arquivo que desaparece ou está vazio não muda nada: o valor que havia continua.
- Os nomes dos segredos que mudaram vão para o log, nunca os seus valores.

Com o agente do [OpenBao](https://openbao.org), um template para cada variável, em uma pasta que os dois contêineres
montam:

```hcl
template {
  destination = "/run/secrets/SHOP_DB_PASSWORD"
  contents    = "{{ with secret \"secret/data/shop\" }}{{ .Data.data.password }}{{ end }}"
}
```

Monte a **pasta**, não cada arquivo: um agente substitui o arquivo, e um arquivo montado sozinho continua sendo o antigo.

Para trocar a senha de um banco de dados sem nenhuma requisição com falha, tenha dois usuários e alterne-os: a senha
nova é dada ao que não está em uso, e a variável da conexão passa para ele. Com um só usuário, falha o que é pedido
entre a mudança no banco de dados e a mudança na pasta.

## Os storages {#storages}

Desde a 9.47.0. Onde o gateway guarda arquivos, dito uma só vez: o que os usa só nomeia um storage e um dos seus paths: os
backups, e as [consultas que vão para arquivos](Rest.md#exports).

```yaml
storages:
  - name: archive
    type: s3                      # file | ftp | s3
    bucket: acme-backups
    region: eu-west-1
    accessKeyId: $S3_KEY
    secretAccessKey: $S3_SECRET
    paths:
      - { name: daily, path: backups/daily }
  - name: disk
    type: file                    # uma pasta do gateway: em um contêiner, um volume montado
    path: /backups
    paths:
      - { name: daily, path: daily }
```

No `lambdaORM.yaml`, `backup: { storage: archive, path: daily, folder: erp/night }` de um source. `path` é o nome de um
dos seus paths (sem ele, o próprio storage) e `folder`, opcional, uma pasta dentro. Cada esquema tem ali a sua própria
pasta (`backups/daily/erp/night/<rota>`). Os paths são relativos ao storage e nunca saem dele. As chaves de cada tipo
estão abaixo; as suas credenciais, sempre variáveis.

| `type` | Necessárias | Opcionais |
| --- | --- | --- |
| `file` | `path` | |
| `ftp` | `host` | `port`, `user` (`anonymous`), `password`, `path`, `tls` (`true`: FTPS) |
| `s3` | `bucket` | `region` (`us-east-1`), `accessKeyId`, `secretAccessKey`, `path`; de outro S3 (MinIO, R2…), `endpoint` e `pathStyle` (`true` com `endpoint`) |

(9.48.0) Com `encryption`, o que um storage guarda é criptografado e assinado:

```yaml
    encryption:
      recipients: [age1pq1…, age1pq1…]     # chaves públicas: operação e recuperação
      signingKey: ${BACKUP_SIGNING_KEY}    # com a qual o gateway assina
      trustedKeys: [ed25519:…]             # outras assinaturas que aceita, para restaurar o que outro fez
      required: true                       # nada é guardado sem criptografia
```

`lambdaorm backup-keys` cria as chaves. As privadas, que abrem os backups, não são para o gateway: são dadas
[ao restaurar](Rest.md#backup-encryption). Sem nenhuma delas ninguém consegue abrir os backups: guarde uma offline.

Isso é dito em três lugares, do geral ao particular:

| Onde | O que diz |
| --- | --- |
| o storage | `encryption`: as chaves e a regra de tudo o que é guardado nele |
| um path dele | nada: como o storage. `encryption: { … }`: as suas próprias chaves ou regra, e o que ele não diz é do storage. `encryption: false`: não criptografa, e continua assinando |
| `backup` de um source | `encrypt: true` ou `false` para os seus backups; sem ele, como dizem o storage e o path. Cada backup pode [mudá-lo](Rest.md#backup-encryption) |

```yaml
    paths:
      - { name: daily, path: daily }
      - { name: legal, path: legal, encryption: { recipients: [age1pq1…], required: true } }
      - { name: public, path: public, encryption: false }
```

A compressão é dita nos mesmos três lugares, com `compression`: só o algoritmo (`zstd`) ou com o seu nível (`{
algorithm: zstd, level: 9 }`). A do source prevalece sobre a do path, e esta sobre a do storage. Cada backup também pode
escolher outra.

| `algorithm` | `level` | |
| --- | --- | --- |
| `gzip` | 1 a 9, 1 por padrão | o que é usado quando nada o diz |
| `zstd` | 1 a 19, 3 por padrão | costuma ocupar menos e demorar menos |
| `none` | | para um storage que já comprime |

O que é `required` acima não pode ser afrouxado abaixo: com `required` no storage, um path com `encryption: false` é
recusado, e `encrypt: false` também.

## O repositório {#repository}

Desde a 9.47.0. Um repositório git com a configuração, para `pull` e `push` ([Settings](Admin.md#settings)):

```yaml
repository:
  url: https://github.com/acme/gateways.git
  branch: main                    # por padrão
  folder: production              # por padrão, a sua raiz
  username: git                   # por padrão
  password: $GIT_TOKEN
```

### Outros lugares onde guardá-la {#repository-types}

!!! note "Ainda não disponível"
    O que segue, até o início a partir do repositório, e o [vault](#vault) precisam de um gateway posterior ao 9.52.2, que ainda não foi publicado.

`type` diz onde a configuração é guardada; sem ele, `git`:

| `type` | Os seus campos | |
| --- | --- | --- |
| `git` | `url`, `branch`, `username`, `password` | cada `push` é um commit |
| `spring-cloud-config` | `url`, `application`, `profile` (`default`), `label` (`main`), `username`, `password` | somente leitura: as mudanças vão para o repositório que esse servidor serve |
| `s3` | `bucket`, `region`, `accessKeyId`, `secretAccessKey`, `sessionToken`, `endpoint`, `pathStyle` | S3, ou o que fala a sua API |
| `azure-blob` | `account`, `container`, `accountKey` ou `sasToken`, `endpoint` | o token (SAS) precisa ler, escrever, excluir e listar |
| `google-cloud-storage` | `bucket`, `serviceAccountKey`, `endpoint` | a chave é o JSON inteiro que o Google dá |
| `ftp` | `host`, `port`, `user`, `password`, `tls` | |
| `sftp` | `host`, `port`, `user`, `password` ou `privateKey` (`passphrase`), `hostKey` | sem o `hostKey`, o teste diz qual o servidor tem, e nada é enviado a ele |
| `directory` | `path` | uma pasta onde o gateway é executado: um volume. Ela precisa existir |

Todos os tipos têm também:

- `folder`: o caminho da configuração nele. Ali estão `data-gateway.config.yaml` e `schemas/<rota>/`, e tudo é lido dali.
- `compress: true`: cada arquivo é guardado comprimido (zstd).
- `encrypt: true`: cada arquivo é guardado criptografado (age) com a chave de `encryptionKey`, uma variável. **Nova chave**, na IDE, cria uma: guarde uma cópia,
  pois sem ela ninguém abre a configuração. Os nomes dos arquivos não são criptografados.

Uma credencial é sempre uma variável: uma escrita no arquivo impede o `push`.

### Iniciar a partir do repositório {#start-from-the-repository}

Um gateway pode trazer a sua configuração antes de lê-la, de duas maneiras:

- **`repository.loadOnStart: true`**, no arquivo que ele tem. O repositório também precisa dizê-lo, pois o seu arquivo substitui este.
- **A partir da sua implantação**, para um gateway sem arquivos: as variáveis `DATA_GATEWAY_REPOSITORY_*`, uma para cada campo (`DATA_GATEWAY_REPOSITORY_SECRET_ACCESS_KEY`).
  Elas têm prioridade sobre `repository` do arquivo, e a IDE as mostra sem alterá-las.

```sh
DATA_GATEWAY_REPOSITORY_TYPE=git
DATA_GATEWAY_REPOSITORY_URL=https://github.com/acme/gateways.git
DATA_GATEWAY_REPOSITORY_FOLDER=production
DATA_GATEWAY_REPOSITORY_PASSWORD='$GIT_TOKEN'       # o seu valor, ou o nome da variável que o tem
```

Os arquivos vão para onde sempre estão, então o arquivo da configuração e `orm.workspacePath` precisam poder ser escritos. Em um volume, eles são a
última cópia boa:

- Se o repositório não responde em 30 s, ou tem algo com que o gateway não iniciaria, ele inicia com essa cópia, e o log e a IDE o
  dizem. Sem uma cópia, não inicia.
- O que foi alterado aqui e não enviado não é substituído.
- O que é substituído fica em `.data-gateway/settings`. Uma mudança no repositório é usada no próximo início, ou com `pull`.

## O vault {#vault}

O gateway pode procurar os valores das suas variáveis em um vault. Os valores dele vêm primeiro; o que ele não tem é procurado na
[pasta de segredos](#secrets), no ambiente e no `.env` do esquema. Ficam só na memória.

```yaml
vault:
  type: hashicorp            # HashiCorp Vault ou OpenBao
  url: https://vault.acme.com:8200
  path: data-gateway/production
  auth: approle              # token (padrão), approle ou kubernetes
  roleId: data-gateway
  secretId: $VAULT_SECRET_ID
```

| `type` | Os seus campos | As variáveis |
| --- | --- | --- |
| `hashicorp` | `url`, `path`; `mount`, `kvVersion`, `namespace` | as chaves do segredo `path` |
| `aws-secrets-manager` | `region`, `path`; `endpoint` | as que estão dentro do segredo `path` |
| `azure-key-vault` | `url`; `path` ou `prefix` | as que estão dentro do segredo `path` ou, sem ele, um segredo para cada uma |
| `google-secret-manager` | `project`; `path` ou `prefix`, `endpoint` | o mesmo |

- Um segredo com as variáveis dentro as tem em JSON, ou em linhas `NOME=valor`. Com um segredo para cada uma, `-` é lido como `_`: com `prefix: gw-`,
  `gw-LAB-GIT-TOKEN` é `LAB_GIT_TOKEN`.
- **Em uma nuvem**, `auth` é `identity`, a que a nuvem dá à máquina ou ao pod, que não precisa de credencial; ou `credential`, com as suas chaves.
- **`refresh`** diz de quanto em quanto tempo ele é lido de novo: `30s`, ou `5m` em uma nuvem, onde cada leitura é paga. Os esquemas cuja variável mudou são
  carregados de novo, sem reiniciar. Se o vault deixa de responder, os valores que havia continuam.
- **O que abre o vault não pode estar nele:** a sua credencial é uma variável da implantação. Um gateway sem arquivos toma dali o vault inteiro, em `DATA_GATEWAY_VAULT_TYPE`,
  `_URL`, `_PATH`, `_AUTH`, `_TOKEN`…, e então a credencial do repositório pode estar no vault.
- Um que não responde é esperado por 15 s, e depois o gateway não inicia; uma credencial recusada o detém na hora.

**Repositório de configuração** e **Vault**, nos [settings da IDE](../ide/Administration.md#settings), preenchem tudo isso e o testam.

## Arquivos de propriedades {#files}

Uma propriedade pode guardar a chave de um arquivo num armazenamento (S3 — AWS ou outro
com seu `endpoint` — ou Azure Blob): o gateway assina URLs de vida curta para enviá-lo e lê-lo, e os bytes vão direto
entre o cliente e o armazenamento, nunca pelo gateway. Global ou por schema:

```yaml
files:
  storages:
    images:
      type: s3
      bucket: shop-images
      region: eu-west-1
      # endpoint: https://minio.example.com
      accessKeyId: $S3_KEY
      secretAccessKey: $S3_SECRET
      prefix: products/
      maxBytes: 10MB
      types: [ image/png, image/jpeg ]
      expires: 5m
    invoices:
      type: azureBlob
      account: shopfiles
      container: invoices
      accountKey: $AZURE_KEY
  properties:
    Products.photo: images
    Orders.invoice: invoices
```

As rotas estão na [API REST](Rest.md#files). Uma URL de leitura só é assinada para uma chave que uma linha da
[papel](Security.md#views) de quem pede guarda. O S3 assina o tipo e o tamanho de um envio; o Azure não pode, então o
gateway os confere ao assinar. O armazenamento deve permitir a origem da IDE (CORS) para que a
[IDE](../ide/Entities.md#data) envie e leia.

## Referência {#reference}

| Chave | Padrão | Notas |
| --- | --- | --- |
| `orm.workspacePath` | — | a pasta onde os esquemas são descobertos |
| `orm.schemas[]` | `[]` | `path` (obrigatório), `workspace` (define um esquema) e ajustes |
| `orm.watch` | `true` | **ainda não disponível**; recarga a quente dos workspaces; `false`, ou `{ enabled, intervalMs, debounceMs }` |
| `orm.watch.intervalMs` / `debounceMs` | `5000` / `300` | **ainda não disponível**; a varredura dos workspaces; quanto as mudanças são agrupadas |
| `admin.enabled` | — | **removida na 4.0.0** (avisada e ignorada): a [administração](Admin.md) fica ligada quando `transports.management` tem uma porta |
| `admin.allowAnonymous` | `false` | com `authentication: none`, qualquer um administra (só desenvolvimento local) |
| `admin.maxFileBytes` | `2MB` | o maior arquivo gravado |
| `admin.commandTimeoutMs` | `1800000` | **ainda não disponível**; quanto um comando pode demorar: hoje, sempre 30 minutos |
| `admin.model` | `update` | **ainda não disponível**; 8.1.0: o `model.ts` de cada workspace (`src/node/domain`, o do `dgw build`) mantido em dia com seu domínio, escrito cada vez que uma versão do esquema inicia: `update` reescreve o que estiver lá, `create` também o escreve quando não há nenhum, `off` nunca. Os repositórios não são tocados |
| `runtime.transports` | `shared` | **ainda não disponível**; todos os transportes em um único edge worker; `thread` e `process` geram um aviso e rodam como `shared` |
| `runtime.schemas` | `thread` | **ainda não disponível**; `thread` / `process` |
| `runtime.maxMemoryMb` | `512` | **ainda não disponível**; por worker |
| `runtime.workers` | `1` | **ainda não disponível**; workers de cada esquema, de 1 a 64; também `orm.schemas[].runtime.workers` — [vários workers](#runtime) |
| `runtime.checkConnections` | `true` | **ainda não disponível**; um banco de dados fora do ar deixa o esquema em `error`, tentado novamente, em vez de falhar na primeira consulta |
| `runtime.threadpoolSize` | `auto` | **ainda não disponível**; `max(4, 2 × schemas in thread mode)`, no máximo 64 |
| `runtime.heartbeat.intervalMs` / `timeoutMs` | `5000` / `30000` | **ainda não disponível** |
| `runtime.restart.initialDelayMs` / `maxDelayMs` | `1000` / `300000` | **ainda não disponível**; espera crescente entre reinícios |
| `runtime.env.isolate` / `passthrough` | `true` / `[]` | **ainda não disponível** |
| `server.timeout` | `120000` | por requisição HTTP, mensagem WebSocket e chamada de ferramenta MCP; acima dele, `504` |
| `server.maxConcurrent` | `64` | **ainda não disponível**; operações simultâneas por esquema; acima disso, `429`; `0` = sem limite |
| `server.maxStreams` | `0` | **ainda não disponível**; leituras em streaming abertas ao mesmo tempo em cada worker de um esquema; acima disso, `429 TooManyRequestsError` com `Retry-After` na hora, contadas em `data_gateway_throttled_total`; `0` = sem limite. Cada stream ocupa uma conexão do pool enquanto dura: deixe-o abaixo do `max` do pool. Também por esquema |
| `server.requestBodySize` | `14MB` | |
| `server.maxResponseBytes` | `256MB` | **ainda não disponível**; acima disso, `413`; `0` = sem limite. Verificado enquanto o resultado é serializado, linha a linha |
| `server.compression.enabled` / `threshold` | `true` / `8KB` | **ainda não disponível**; as respostas de `http` e `management` a partir desse tamanho vão comprimidas quando o cliente envia `Accept-Encoding`: `br`, senão `gzip`, no seu nível mais rápido |
| `server.keepAliveTimeout` / `headersTimeout` | `65000` / `keepAliveTimeout + 1000` | **ainda não disponível**; ms que uma conexão ociosa fica aberta (mais que a de um balanceador); ms que os cabeçalhos de uma requisição podem levar (mais que `keepAliveTimeout`); para os servidores de todos os transportes |
| `logger.level` | `info` | `error`, `warn`, `info`, `debug` |
| `logger.format` | `text` | `text` (uma linha no stderr) ou `json` (o modelo de dados de logs do OpenTelemetry no stdout): [Logs](Operations.md#logs) |
| `metrics.enabled` | `true` | **ainda não disponível** |
| `audit.enabled` | `true` | a auditoria das escritas ([Segurança](Security.md#audit)); `false` a desativa |
| `audit.includeData` | `false` | `true` adiciona os parâmetros (`data`), que podem conter dados pessoais |
| `authentication` | `{ adapter: none }` | [Segurança](Security.md) |
| `authentication.header` | `X-Api-Key` | o header de `type: apikey` |
| `authentication.adapter: jwt` | — | os tokens de um provedor de identidade: `issuer`, `audience`, `jwksUri`, `jwksHost` (9.44.0), `secret`, `algorithms`, `clockTolerance`, `principal.name`, `principal.roles.claim` (padrão `roles`), `principal.roles.map` (9.44.0), `context` ([Segurança](Security.md#jwt)) |
| `authentication.type` / `header` | — | `local`: `apikey`, `bearer` ou `basic`; as chaves e as senhas são de `authorization.users` (`keys`, `tokens`, `users` num método impedem o gateway de iniciar) |
| `authorization.users.<name>` | — | `roles` (`<schema>.<view>.<role>`, `<schema>.<view>.*`, `<schema>.*`, um papel da administração), `context` (variável → um texto, um número ou um booleano), `password`, `keys` (`{ name, value }`) — [usuários](Security.md#users) |
| `authentication.methods` | — | várias autenticações em ordem: `jwt` e `local` ([Segurança](Security.md#jwt)) |
| `orm.schemas[].view` | `default` | o papel do λORM (`view.role`) de quem chama sem papéis (`adapter: none`) |
| `orm.schemas[].queries.<name>` | — | **ainda não disponível**; `maxRows`, `timeout` de uma [consulta nomeada](Rest.md#named-queries), pelo seu nome `[namespace.]name` |
| `cluster.valkey.url` / `prefix` | — / `data-gateway` | **ainda não disponível**; o Valkey das [réplicas](#cluster) |
| `files.storages.<nome>` | — | `type: s3` (`bucket`, `region`, `endpoint`, `accessKeyId`, `secretAccessKey`) ou `type: azureBlob` (`account`, `container`, `accountKey`, `endpoint`); `prefix`, `maxBytes` (10MB), `types`, `expires` (5m) — [arquivos](#files) |
| `files.properties.<Entidade.propriedade>` | — | o armazenamento dos seus arquivos; também `orm.schemas[].files` |
| `authorization.agents` | `true` | `false`: sem os [usuários dos agentes](../ai/Roles.md) nem o papel `agent_admin`; `orm.schemas[].authorization.agents`, sem os seus papéis em um esquema |
| `authorization.roles.<name>` | — | um papel da administração: `actions` (`roles`, `observability`, `persist`, `schema.admin`, `session.admin`, `settings`; `'*'`) — [papéis](Security.md#roles) |
| `orm.schemas[].authorization.roles.<view.role>` | — | por `view.role` ou por view: `stages` (`'*'` todos), `actions` (`'*'`, `<prefix>.*`), `maxRows`, `maxTotalRows`, `maxBytes`, `maxQueriesPerMinute`, `timeout`, `approval` — [papéis de um esquema](Security.md#roles) |
| `orm.schemas[].authorization.context.<key>` | — | `query`, `ttl` (`60`): uma chave do contexto que o cliente escolhe, verificada — [o contexto](Security.md#context) |
| `orm.schemas[].stage` | — | o stage de um papel sem `stages` |
| `state.source` | o SQLite do volume | `dialect` (`SQLite`, `PostgreSQL`, `MySQL`, `MariaDB`, `SqlServer`, `Oracle`) e `connection` — [o estado](#state) |
| `state.refresh` | `30s` | a cada quanto uma réplica relê os usuários e papéis da administração |
| `state.required` | `false` | **ainda não disponível**; se o gateway inicia sem seu banco |
| `state.mapping.<Entity>` | `dg_…` | **ainda não disponível**; `table`, `columns`: as tabelas do esquema de sistema num banco |
| `observability.explore` | — | `grafana`, `tempo`, `prometheus`, `loki`, `orgId`: [onde é visto](#observability) |
| `mcp.approval` / `mcp.approvalExpires` | `none` / `1h` | **ainda não disponível**; `writes`: toda escrita por MCP [aguarda uma pessoa](Security.md#approvals); também por schema |
| `orm.schemas[].authorization.roles.<view.role>.approval` | — | **ainda não disponível**; `writes`: as escritas desse papel aguardam, em todo transporte |
| `cache.enabled` | `false` | **ainda não disponível**; o [cache das leituras](#cache); também por schema |
| `cache.ttl` / `maxEntries` / `maxRowBytes` | `60s` / `10000` / `1MB` | **ainda não disponível**; |
| `cache.entities.<entity>` | — | **ainda não disponível**; `{ ttl }` ou `{ enabled: false }` para o que a lê |
| `outbox.destinations[]` | `[]` | **ainda não disponível**; para onde vai o [outbox](Changes.md#the-outbox): `type: webhook` (`url`, `secret`, `timeout`, `entities`) ou `type: kafka` (`topic`, `entities`); também por schema |
| `outbox.interval` / `batch` | `1s` / `100` | **ainda não disponível**; de quanto em quanto tempo procura eventos pendentes; quantos por rodada |
| `outbox.dispatch` | `true` | **ainda não disponível**; esta réplica despacha; `false` (ou `DATA_GATEWAY_OUTBOX_DISPATCH=false`) em todas as réplicas menos uma |
| `transports.<t>.authentication` | `authentication` | substitui a global para esse transporte |
| `rateLimit.windowMs` / `rateLimit.max` | `30000` / `600` | **ainda não disponível**; `http` e `mcpHttp`, por endereço do cliente; `max: 0` o desativa. Antes da 8.2.0 `max` era `30` |
| `scripts.enabled` | `false` | `POST /script` e sua ferramenta e seu método |
| `scripts.maxLength` / `timeoutMs` / `maxIterations` | `20000` / `30000` / `100000` | uma requisição pode pedir menos, nunca mais |
| `transactions.enabled` | `false` | as [transações interativas](../usage/Transaction.md); o papel também precisa da ação `transaction` |
| `transactions.idleTimeout` / `maxLifetime` | `30s` / `5m` | sem requisições, e no total: depois é desfeita |
| `transactions.maxPerCredential` / `maxTotal` | `5` / `100` | abertas ao mesmo tempo por um usuário, e em um esquema |
| `mcp.name` | `lambdaorm-data-gateway` | o nome dos servidores MCP dos esquemas; o de management é sempre `data-gateway-management` |
| `mcp.tools.include` / `exclude` | `[]` / `[]` | nomes de [ferramentas](Mcp.md#tools) |
| `mcp.pageSize` | `50` | **ainda não disponível**; página de `tools/list` e `resources/list`: hoje cada lista vem inteira |
| `mcp.maxRows` | `500` | linhas de `orm_execute` / `orm_execute_script`; `0` = sem limite. `orm_execute` lê no máximo `maxRows + 1` ([MCP](Mcp.md#results-and-errors)) |
| `mcp.freeQueries` | `true` | `false`: um agente só com as [consultas nomeadas](Mcp.md#named-queries); também por esquema |
| `mcp.workWrites` | `false` | `true`: o MCP de um esquema também tem as [tools que escrevem](Mcp.md#tools) (modelo, projetos, workbench, comandos, backups, exportações) |
| `mcp.adminWrites` | `false` | `true`: o MCP de management também tem as suas tools que escrevem |
| `transports.http.trustedProxies` / `transports.mcpHttp.trustedProxies` | `[]` | **ainda não disponível**; endereços ou redes (CIDR) cujo `X-Forwarded-For` é aceito: o balanceador, para que o limite de taxa vá pelo endereço de cada cliente |
| `transports.<t>.port` | **nenhum** | sem porta, o transporte não é exposto |
| `transports.<t>.host` | `0.0.0.0` | |
| `transports.<t>.basePath` | `''` | um prefixo antes da rota do esquema (`/data-gateway`), atrás de um ingress com um caminho |
| `transports.<t>.publicUrl` | — | onde quem está fora alcança o transporte, com o seu base path (`https://api.example.com/data`): o que a IDE mostra e abre (9.52.0). Sem ele, o host da conexão da IDE e a porta |
| `transports.<t>.maxConnections` | `1000` | as conexões ao mesmo tempo de `webSocket` e `mcpWebSocket`, e em `management` as do WebSocket e do HTTP+SSE do seu MCP; uma a mais é `503` |
| `transports.http.swagger.enabled` | `true` | **ainda não disponível**; `/doc` e `/api-docs`; hoje são sempre servidos |
| `transports.http.ui` | — | **removida na 4.0.0** (avisada e ignorada): a [UI](../ide/index.md) é o data-gateway-ide |
| `transports.management.port` | **nenhum** | a API da [IDE](../ide/index.md) e a [administração](Admin.md) ([Transportes](Transports.md#management)) |
| `transports.management.sessions.idleTimeout` / `maxLifetime` | `30m` / `12h` | quando uma [sessão](Transports.md#sessions) termina: sem requisições, e depois do login; `30s`, `30m`, `12h`, `7d` ou milissegundos |
| `transports.management.sessions.maxPerCredential` | `0` | sessões simultâneas por usuário; `0` = sem limite; acima dele, um login fecha a mais antiga |
| `transports.management.sessions.store` | `auto` | `auto`: `<orm.workspacePath>/.data-gateway/state.sqlite` (compartilhado pelas réplicas); `memory`: apenas esta réplica |
| `transports.management.trustedProxies` | `[]` | **ainda não disponível**; endereços ou redes (CIDR) cujo `X-Forwarded-For` é aceito: a IDE, para que se veja o endereço do navegador |
| `transports.mcpHttp.legacySse` | `false` | além do Streamable HTTP, o antigo HTTP+SSE para clientes antigos |
| `transports.mcpHttp.stateful` | `false` | Streamable HTTP sem estado: qualquer réplica responde a qualquer requisição; `true` (MCP com estado) **ainda não está disponível** |
| `transports.<ws>.asyncapi.enabled` | `true` | **ainda não disponível**; `GET /asyncapi` e `/asyncapi.json` de `webSocket` e `mcpWebSocket`; hoje são sempre servidos |
| `observability` | — | OpenTelemetry, [acima](#observability); as variáveis `OTEL_*` prevalecem sobre ela |
