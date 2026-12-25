# Linha de comando: dgw {#dgw}

`dgw` (0.7.0) é a linha de comando do Data Gateway: as consultas do λORM e as operações de um gateway a partir de um
terminal, um script ou um pipeline, e o trabalho sobre um schema (push, pull, import,
export, build…), executado pelo gateway. É um único binário estático para Linux, macOS e Windows, sem
nada para instalar junto. É construído sobre o [cliente Go](../go/index.md): os mesmos
transportes, operações e códigos de erro, e passa a mesma suíte de conformidade, cada operação executada como seu
comando.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/northwind
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

| Página | |
| --- | --- |
| Visão geral (esta página) | instalação, versões, a conexão, as flags globais, perfis, sessões |
| [Comandos de dados](Data.md) | `execute`, `stream`, `query`, `script`, `plan`, `metadata`…, o schema como o gateway o carregou, `stage exists\|export\|import`, o gateway |
| [Schema e stages](Schema.md) | os workspaces, o `lambdaORM.yaml` e suas variáveis, e os comandos do λORM sobre um stage: `push`, `pull`, `fetch`, `read`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`, `seed`, `test`, `jobs` |
| [Build](Build.md) | `dgw build`: o código do domínio para cada cliente |
| [Scripting](Scripting.md) | formatos de saída, erros e códigos de saída, pipelines e CI, vindo do comando `lambdaorm` |
| [Labs](Labs.md) | os 13 labs do dgw |

## Como funciona {#how}

O Data Gateway, escrito em Rust como o λORM, seu motor, serve os schemas, e o `dgw` pergunta a ele pela rede com a
credencial de um usuário. As consultas vão para a porta de dados; os comandos que mudam um stage rodam no gateway como
jobs, com uma prévia primeiro. Vindo do comando `lambdaorm`: [Scripting](Scripting.md#lambdaorm).

## Instalação {#install}

| Como | |
| --- | --- |
| Um binário | Linux, macOS e Windows, amd64 e arm64: [Downloads](../../Downloads.md#dgw), ou os releases `packages/cli/v<version>` de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, com `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` (fica em `$(go env GOPATH)/bin`: adicione-o ao `PATH`) |
| A partir do código | `cd packages/cli && go build -o dgw ./cmd/dgw` em um checkout de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway) |

```sh
tar -xzf dgw_0.7.0_linux_amd64.tar.gz
sudo install dgw_0.7.0_linux_amd64/dgw /usr/local/bin/
dgw version --client
```

```sh
go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
export PATH="$PATH:$(go env GOPATH)/bin"
dgw --version
```

Os binários ainda não são assinados: o macOS diz que não pode verificar o desenvolvedor
(`xattr -d com.apple.quarantine dgw`), e o Windows SmartScreen pode avisar.

Autocompletar do shell (os comandos, as flags, os perfis e os formatos): `dgw completion bash|zsh|fish|powershell
--help` diz como carregá-lo em cada shell.

```sh
source <(dgw completion bash)                # this shell
dgw completion zsh > "${fpath[1]}/_dgw"      # every zsh
```

### Versões {#versions}

| dgw | Gateway | O que trouxe |
| --- | --- | --- |
| 0.7.0 | ≥ 9.6 | `TRACEPARENT`: o contexto do trace de quem executa o `dgw`, enviado em cada requisição |
| 0.6.0 | ≥ 9.6 | `build -l python`, `build -l rust`; um usuário e sua senha (`DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD`) |
| 0.5.0 | ≥ 9.3 | `build -l go\|csharp\|java\|kotlin`, `--namespace`, `--jpa` |
| 0.4.1 | ≥ 9.1 | os comandos de um stage dizem em palavras o que fizeram |
| 0.4.0 | ≥ 9.1 | sessões de management (`login`, `logout`, `session`), os workspaces (`schema create\|file\|set…`), os comandos de um stage, `build`, `read` |
| 0.3.0 | | o módulo passou para `github.com/lambda-orm/data-gateway/packages/cli` |
| 0.2.0 | ≥ 8.2 | `dgw stream` |
| 0.1.0 | | a primeira: as consultas, o schema, os perfis, os cinco transportes |

`dgw version` dá as versões do dgw, do seu cliente Go e do gateway; `--client` só as duas primeiras, sem conectar.

```sh
dgw version
{
  "dgw": "0.7.0",
  "client": "0.12.0",
  "gateway": "9.39.0"
}
```

## A conexão {#connection}

Um gateway tem dois tipos de portas: os dados (`http`, `webSocket`, `mcpHttp`: as consultas e o schema como foi
carregado) e `management` (as sessões e a administração: os workspaces, os comandos de um stage, o código). O `dgw`
precisa da URL do primeiro para os [comandos de dados](Data.md), e da URL do segundo para
[Schema e stages](Schema.md) e [Build](Build.md). As portas de um gateway: [Transportes](../../data-gateway/Transports.md).

### A URL dos dados {#url}

`--url` (`-u`) ou `DATA_GATEWAY_URL` é a URL de um schema: seu esquema escolhe o transporte, seu path nomeia o schema.

| Esquema | Transporte |
| --- | --- |
| `http://`, `https://` | REST |
| `ws://`, `wss://` | JSON-RPC sobre WebSocket |
| `mcp+http://`, `mcp+https://` | MCP Streamable HTTP |
| `mcp+sse://`, `mcp+sses://` | MCP HTTP+SSE (o antigo) |
| `mcp+ws://`, `mcp+wss://` | MCP sobre WebSocket |

```sh
dgw schema entities --url http://localhost:8080/northwind       # REST
dgw schema entities --url ws://localhost:8083/northwind         # WebSocket
dgw schema entities --url mcp+http://localhost:8081/northwind   # MCP
dgw schemas --url http://localhost:8080 -o table                # the root of the gateway: its schemas
```

Sem o schema no path (`http://host:8080`), a URL é a raiz do gateway: ali funcionam `schemas`, `version`, `health` e
`ping`. Algumas operações não estão em todos os transportes: `schemas`, `queries`, `schema typings` e `stream`
precisam de REST ou WebSocket, e nos outros falham com o código `unsupported`. Por MCP, uma lista maior que
`mcp.maxRows` é um erro (`truncated`), a menos que `--truncated` peça as linhas cortadas.

### Credenciais {#credentials}

| Flag | Ambiente | |
| --- | --- | --- |
| `--api-key` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` (outro header com `--api-key-header`) |
| `--token` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer` (um JWT do gateway ou de um provedor de identidade) |
| | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | um usuário do gateway e sua senha, enviados como `Authorization: Basic`; a senha só do ambiente, nunca de um perfil; um token vem antes deles |
| `--session` | `DATA_GATEWAY_SESSION` | o token de uma sessão de management já aberta ([abaixo](#sessions)) |

Uma credencial nunca faz parte da URL: `?apiKey=` ou `user:pass@` é um erro. Uma flag fica no histórico do shell,
então prefira o ambiente: em um pipeline, os segredos do CI como `DATA_GATEWAY_API_KEY` ou `DATA_GATEWAY_TOKEN`. O que
cada credencial é no gateway: [Segurança](../../data-gateway/Security.md#authentication).

### Flags globais {#flags}

Todos os comandos as aceitam:

| Flag | Ambiente | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | a URL do schema, ou da raiz do gateway |
| `--admin-url` | `DATA_GATEWAY_ADMIN_URL` | a URL de `management` (sessões, administração) |
| `--schema` | `DATA_GATEWAY_SCHEMA` | a rota do schema de um comando de management; por padrão, o path de `--url` |
| `--session` | `DATA_GATEWAY_SESSION` | o token de uma sessão de management |
| `--api-key`, `--api-key-header` | `DATA_GATEWAY_API_KEY` | a API key, e seu header (padrão `X-Api-Key`) |
| `--token` | `DATA_GATEWAY_TOKEN` | o token, como `Authorization: Bearer` |
| `--profile`, `-p` | `DGW_PROFILE` | um gateway conhecido por um nome ([abaixo](#profiles)) |
| `--config` | `DGW_CONFIG` | o arquivo dos perfis |
| `--stage` | | o stage das consultas, ou do comando de um stage (por padrão, o stage `default` do schema) |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (padrão), `yaml`, `table`, `ndjson` ou `raw` ([Scripting](Scripting.md#output)) |
| `--timeout` | | quanto uma operação pode demorar (padrão `30s`; `2m`, `500ms`…) |
| `--header`, `-H` | | outro header das requisições, `"Name: value"` (repetível) |
| `--truncated` | | MCP: as linhas de uma lista cortadas em `mcp.maxRows` em vez de falhar |
| | `TRACEPARENT` | o contexto W3C do trace de quem executa o dgw (um pipeline, um script: o carrier do OpenTelemetry no ambiente), enviado com cada requisição para que o gateway o continue |
| `--compact` | | JSON em uma linha |
| `--help`, `-h`; `--version` | | a ajuda de um comando, com suas flags e exemplos; a versão do dgw |

Cada configuração vem da primeira fonte que a tem: as flags, depois o perfil escolhido com `--profile` ou
`DGW_PROFILE`, depois o ambiente, depois o perfil atual. Um perfil escolhido pelo nome ganha do ambiente; o ambiente
ganha do perfil atual.

## Perfis {#profiles}

Um perfil nomeia um gateway: suas URLs e os **nomes** das variáveis que têm suas credenciais, nunca as próprias
credenciais. Ficam em `config.yaml`, na pasta de configuração do usuário (`~/.config/dgw` no Linux,
`~/Library/Application Support/dgw` no macOS, `%AppData%\dgw` no Windows), legível só pelo seu usuário; `DGW_CONFIG`
ou `--config` escolhem outro arquivo.

```sh
dgw profile set local --url http://localhost:8080/northwind --api-key-env NORTHWIND_KEY
dgw profile set prod  --url https://api.example.com/data/northwind --admin-url https://admin.example.com \
  --token-env PROD_TOKEN --output table --timeout 1m
dgw profile use local          # the current one
dgw profile list -o table      # the current one marked
dgw profile show prod
dgw -p prod schema entities    # another one, for one command
dgw profile remove prod        # (rm)
```

| `dgw profile set <name>` | No arquivo | |
| --- | --- | --- |
| `--url` | `url` | a URL do schema, ou da raiz do gateway (obrigatória) |
| `--admin-url` | `adminUrl` | a URL de management |
| `--user` | `user` | o usuário de `dgw login`, e de `DATA_GATEWAY_PASSWORD` |
| `--api-key-env` | `apiKeyEnv` | a variável do ambiente que tem a API key |
| `--api-key-header` | `apiKeyHeader` | o header da API key, quando não é `X-Api-Key` |
| `--token-env` | `tokenEnv` | a variável do ambiente que tem o token |
| `--stage` | `stage` | o stage das consultas |
| `--timeout` | `timeout` | quanto uma operação pode demorar (`30s`, `2m`) |
| `--output` | `output` | o formato dos resultados |

`set` muda só as flags dadas; o primeiro perfil criado vira o atual. Quando a variável de `--api-key-env` está vazia
ao rodar um comando, o dgw avisa.

```yaml
# ~/.config/dgw/config.yaml
current: lab
profiles:
  lab:
    url: http://localhost:9291/lab
    adminUrl: http://localhost:9292
    apiKeyEnv: LAB_API_KEY
```

## Sessões de management {#sessions}

Os comandos de management (os workspaces, os comandos de um stage, `build`, `read`, `jobs`) vão para `--admin-url` com
uma sessão do gateway. `dgw login` abre uma e guarda só seu token, em `sessions.yaml` junto aos perfis (legível só pelo
seu usuário; `DGW_SESSIONS` para outro arquivo), pela URL de management. A sessão é do gateway: ele a guarda no seu
estado, a IDE a lista e pode revogá-la, e ela expira (`sessions.idleTimeout`, `maxLifetime` do gateway): então
`dgw login` de novo. Uma sessão que o gateway diz encerrada é esquecida.

```sh
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login                 # with the API key of the profile
dgw whoami                # the credential, its roles and, by schema, its roles, stages and actions
dgw session current
dgw logout
```

| Comando | |
| --- | --- |
| `login` | abre uma sessão; a credencial é a primeira dada: `--user` (sua senha pedida sem eco, ou `--password-stdin`), `--api-key-env`, `--token-env`; senão, a API key ou o token do perfil ou do ambiente; senão, o `user` do perfil |
| `logout [--all]` | fecha a sessão no gateway e esquece seu token; `--all`, todas as sessões da credencial, em qualquer máquina |
| `session current` | esta sessão como o gateway a lista |
| `session list [--all]` | as sessões da credencial; `--all`, as de todas as credenciais (a ação `session.admin`) |
| `session revoke <id>…` | encerra sessões pelo id (da credencial, ou qualquer uma com `session.admin`) |
| `whoami` | com uma URL de management, `/admin/me`: seus papéis da administração e, por schema, seus papéis, stages e ações; sem ela, a porta de dados diz quem é a credencial |

```sh
dgw login --user modeler                                    # its password asked
echo "$MODELER_PASSWORD" | dgw login --user modeler --password-stdin
dgw login --api-key-env NORTHWIND_ADMIN_KEY
dgw -p prod login
dgw session list --all -o table
dgw session revoke 7f3c…
```

Em um pipeline não é preciso fazer login: sem uma sessão, a API key ou o token abre uma para o comando e a fecha no
fim; `DATA_GATEWAY_SESSION` usa uma já aberta. As sessões no gateway:
[Transportes](../../data-gateway/Transports.md#sessions).

## Leitura em streaming {#stream}

`dgw stream` escreve as linhas de uma leitura à medida que o gateway as lê, uma por linha, sem o resultado inteiro em
memória: [Comandos de dados](Data.md#stream).

## Build {#build}

`dgw build` escreve o código do domínio de um schema (o modelo, um repositório por entidade, os metamodelos das
consultas tipadas) para os clientes de Node.js, Java, Kotlin, C#, Python, Go e Rust: [Build](Build.md).

## Ainda não disponível {#not-yet}

Alguns comandos do dgw ainda não estão disponíveis no Data Gateway, que os responde com 501: `queued` (a fila),
`approval` e o `--wait` de uma aprovação, e `listen` de `queue.completed` / `queue.failed`. Os detalhes:
[Comandos de dados](Data.md#not-yet). `subscribe`, `listen schema.statusChanged` ([por WebSocket](Data.md#subscribe)) e
[`files`](Data.md#files) funcionam.
