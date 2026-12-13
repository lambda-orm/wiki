# O Data Gateway em Rust

O **data-gateway** é o Data Gateway sobre o **λORM escrito em Rust**
([lambdaorm-rust](https://github.com/lambda-orm/lambdaorm-rust): as crates `lambdaorm`, `lambdaorm-base`, `expr3`,
`h3lp`) em vez do `@lambdaorm/lib` em Node. Lê a mesma [configuração](Configuration.md), escuta nas mesmas portas e
serve os mesmos transportes, de modo que a [IDE](../ide/index.md) e todos os [clientes](../clients/index.md) (Node, Go, Rust,
C#, Java, `dgw`) se conectam a qualquer um dos dois sem mudar nada.

**É experimental.** A sua imagem é [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), desde a
9.0.0 (`docker pull flaviorita/data-gateway:9.0.1`; até a 8.2.1 essa imagem era o gateway sobre Node, agora
[`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node)), construída a partir de
`packages/data-gateway` do [repositório do Data Gateway](https://github.com/lambda-orm/data-gateway); as crates do λORM
em Rust ainda não estão no crates.io. Já serve o suficiente para a IDE se conectar, percorrer e consultar um
esquema e editar o seu `lambdaORM.yaml`, e para os clientes e o MCP; o que ainda não faz está [mais abaixo](#not-yet).

## Por quê {#why}

As mesmas consultas, em uma fração do tempo: o λORM em Rust compila uma consulta de 7 a 11 vezes mais rápido, lê os
includes aninhados sem copiar as linhas compartilhadas, distribui as leituras de um nível entre várias conexões e as
decodifica em outros núcleos. Uma página de 10.000 clientes com os seus pedidos, linhas, peças e fornecedores (2,7
milhões de linhas lidas, 690 MB de NDJSON) leva **12 s** através do gateway em Node e **5,3 s** através do de Rust. Veja
[Desempenho](../Performance.md#the-data-gateway-on-node-and-on-rust).

## O que ele serve {#what-it-serves}

| Transporte | O quê |
| --- | --- |
| `http` | `/schemas`, `/transports`, `/openapi.json`, `/doc`; por esquema: `version`, `health`, `ping`, `whoami`, `typings`, `execute` (JSON com ETag, ou [NDJSON](Rest.md#streaming) com `Accept: application/x-ndjson`), `plan`, `metadata`, `model`, `parameters`, `constraints`, `queries` e as [consultas com nome](Rest.md#named-queries), `script`, o esquema e os seus elementos, `search`, `describe`, e os stages (`exists`, `export`, `import`) |
| `webSocket` | JSON-RPC 2.0 por esquema, com os métodos do gateway em Node (`query.stream` com `query.rows` e `query.cancel`); a raiz responde `general.*` e `gateway.schemas`; as notificações `schema.statusChanged` e `workspace.changed`; a credencial também nos subprotocolos |
| `mcpHttp` | MCP Streamable HTTP, sem estado, em `/{schema}/mcp`: as ferramentas, recursos e prompts do gateway em Node |
| `management` | as rotas de `http` atrás de uma [sessão](Transports.md#sessions), `/sessions`, o que a IDE precisa de `/admin` (quem você é, os workspaces, o `lambdaORM.yaml` lido, validado e escrito com a sua versão, arquivos de `data/` e `src/`, variáveis, o estado da UI), `/observability` e o WebSocket de eventos |

Autenticação `none` e `local` (uma API key em um header, Bearer, Basic com senhas em texto puro), e a
[autorização](Security.md) de `authorization.roles` e `users` e de `orm.schemas[].authorization.roles` com as views e os
papéis do λORM, como o gateway em Node a faz. Cada porta vem da sua variável (`port: $DATA_GATEWAY_HTTP_PORT`), e um
transporte cuja variável não está definida não é exposto, como em Node.

## Diferenças com o gateway em Node {#differences-with-the-gateway-on-node}

- **Um processo.** Todos os esquemas rodam no mesmo processo (um λORM cada um), não em workers: as variáveis do seu
  `.env` e de `orm.schemas[].env` compartilham um ambiente (uma variável com valores diferentes em dois esquemas é
  avisada).
- **Sem banco de estado.** As sessões, o estado da UI e o workbench vivem em memória: perdem-se ao reiniciar.
- **O que ele não suporta é avisado ao iniciar**: uma seção da configuração que ele ignora diz isso no log.

## Ainda não {#not-yet}

| Área | Ainda não |
| --- | --- |
| Transportes | `mcpWebSocket`, o SSE legado do MCP e o MCP com estado; `subscribe` (501); `/metrics` e os traces (OTLP); `trustedProxies`, `rateLimit`, `server.maxConcurrent`, `server.maxStreams` e a compressão |
| Autenticação | `jwt`; senhas com hash scrypt; a expiração das keys; a administração de papéis e usuários |
| Administração | criar e remover workspaces; os formulários dos projetos; os comandos (`push`, `pull`, `migrate`…) com a sua prévia; `build`; o histórico; salvar o workbench; escrever arquivos |
| Execução | `state` e `cluster` (tudo em memória); `queue`, `outbox`, aprovações, `files`, `cache`; vigiar os workspaces (só uma escrita por `/admin` recarrega um esquema) |

## Executá-lo {#run-it}

A partir de uma cópia do repositório do Data Gateway, com uma cópia do
[lambdaorm-rust](https://github.com/lambda-orm/lambdaorm-rust) ao lado:

```bash
cd packages/data-gateway
cargo build --release
DATA_GATEWAY_CONFIG_PATH=../data-gateway-node/dev/data-gateway.config.yaml cargo run --release

scripts/docker-build.sh       # a imagem flaviorita/data-gateway:local
```

A configuração é montada em `/config/data-gateway.config.yaml` (`DATA_GATEWAY_CONFIG_PATH`), como na imagem de Node.
Dois labs rodam os dois gateways lado a lado, cada um nas suas portas, com uma IDE conectada aos dois:

| Lab | O quê |
| --- | --- |
| `lab/two-gateways` | Northwind no PostgreSQL, os dois gateways a partir de uma configuração, e a IDE com uma conexão a cada um |
| `lab/tpch` | TPC-H (fator de escala 1 ou 10) no PostgreSQL 17, os dois gateways, a IDE e o Grafana (`npm run ide`) |
