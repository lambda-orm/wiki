# Linha de comando: dgw {#dgw}

`dgw` (0.6.0) é a linha de comando do Data Gateway: as consultas de λORM e as operações de um gateway a partir de um
terminal, um script ou um pipeline, e o trabalho sobre um schema que o antigo CLI `lambdaorm` fazia (push, pull,
import, export, build…), agora executado pelo gateway. É um único binário estático para Linux, macOS e Windows, sem
nada para instalar junto. É construído sobre o [cliente Go](../go/index.md): os mesmos transportes, operações e códigos de
erro, e passa a mesma suíte de conformidade, cada operação executada como seu comando.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

## Substitui o CLI lambdaorm {#lambdaorm}

O comando `lambdaorm` (`@lambdaorm/cli`) executava o λORM no Node sobre um workspace local. Está obsoleto: o schema é
servido pelo Data Gateway, e o `dgw` pergunta ao gateway, pela rede e com a credencial de um usuário. Os comandos que
mudam um stage rodam no gateway como jobs, com uma prévia antes.

| `lambdaorm` | `dgw` |
| --- | --- |
| `lambdaorm init` | `dgw schema create <route> [--dialect … --connection-var …]` |
| `lambdaorm version` | `dgw version` |
| `lambdaorm schema` | `dgw schema get\|domain\|entities\|mappings\|stages\|views…`; o `lambdaORM.yaml`: `dgw schema file get\|put\|validate` |
| `lambdaorm build -l <language>` | `dgw build -l node\|java\|kotlin\|csharp\|python\|go\|rust --out <folder>` |
| `lambdaorm push` | `dgw push [--allow-destructive]` |
| `lambdaorm pull` | `dgw pull [--keep]` |
| `lambdaorm fetch` | `dgw fetch` (sai com 1 quando os bancos de dados e o schema diferem) |
| `lambdaorm read` | `dgw read [--source …]` |
| `lambdaorm introspect` | `dgw introspect -d @data.json -n <entity>` |
| `lambdaorm incorporate` | `dgw incorporate -d @data.json -n <entity>` |
| `lambdaorm drop` | `dgw drop --confirm <stage>` |
| `lambdaorm import` | `dgw import -d @data.json` |
| `lambdaorm export` | `dgw export [--save]` |
| `lambdaorm migrate` | `dgw migrate --list\|--to <version>` |
| `lambdaorm seed` | `dgw seed` |
| `lambdaorm test` | `dgw test [-f <functions>]` |
| `lambdaorm execute` | `dgw execute <query>` (`x`) |
| `lambdaorm script` | `dgw script <script>` |
| `lambdaorm plan`, `metadata`, `parameters`, `model`, `constraints` | `dgw plan`, `metadata`, `parameters`, `model`, `constraints` |
| `-w <workspace>`, `-s <stage>`, `-e <envfile>` | a rota do schema na URL (`--url`, `--schema`), `--stage`, as variáveis do workspace (`dgw schema variables set`) |

## Instalação {#install}

| Como | |
| --- | --- |
| Um binário | Linux, macOS e Windows, amd64 e arm64: [Downloads](../../Downloads.md#dgw), ou os releases `packages/cli/v<version>` de [`lambda-orm/data-gateway`](https://github.com/lambda-orm/data-gateway/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, com `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest` (fica em `$(go env GOPATH)/bin`) |

```sh
tar -xzf dgw_0.6.0_linux_amd64.tar.gz
sudo install dgw_0.6.0_linux_amd64/dgw /usr/local/bin/
dgw version --client
```

Os binários ainda não são assinados: o macOS diz que não pode verificar o desenvolvedor
(`xattr -d com.apple.quarantine dgw`), e o Windows SmartScreen pode avisar. Autocompletar do shell:
`dgw completion bash|zsh|fish|powershell --help`.

## A conexão {#connection}

Um gateway tem duas portas: os dados (`http`, `webSocket`, `mcpHttp`: as consultas) e `management` (as sessões e a
administração: os workspaces e os comandos de um stage).

| Flag | Ambiente | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | a URL do schema: `http(s)://` REST, `ws(s)://` WebSocket, `mcp+http(s)://` MCP. Sem o schema (`http://host:8080`), a raiz do gateway (`schemas`) |
| `--api-key` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `--token` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer` |
| | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | um usuário e sua senha, como `Authorization: Basic` (a senha só do ambiente) |
| `--admin-url` | `DATA_GATEWAY_ADMIN_URL` | a URL de `management` |
| `--schema` | `DATA_GATEWAY_SCHEMA` | o schema dos comandos de management (por padrão, o caminho de `--url`) |
| `--profile`, `-p` | `DGW_PROFILE` | um gateway conhecido por um nome (abaixo) |
| `--stage`, `--timeout`, `--header "Name: value"` | | o stage, quanto uma operação pode demorar (30s), outro cabeçalho |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (padrão), `yaml`, `table`, `ndjson` ou `raw` |

Uma credencial nunca faz parte da URL. Uma flag fica no histórico do shell, então prefira o ambiente: em um pipeline,
os segredos do CI como `DATA_GATEWAY_API_KEY` ou `DATA_GATEWAY_TOKEN`.

### Perfis e sessões {#profiles}

Um perfil nomeia um gateway: suas URLs e os **nomes** das variáveis que têm suas credenciais, nunca as credenciais.
Eles ficam em `~/.config/dgw/config.yaml` (`DGW_CONFIG` ou `--config` para outro arquivo). Cada ajuste vem da primeira
fonte que o tem: as flags, o perfil escolhido com `--profile` ou `DGW_PROFILE`, o ambiente, o perfil atual.

```sh
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab       # the current one
dgw login                 # a session of management: only its token is kept (sessions.yaml, 0600)
dgw whoami                # the credential, its roles, stages and actions
dgw logout
```

`dgw login` usa a credencial do perfil, ou `--user` (sua senha pedida sem eco, ou `--password-stdin`),
`--api-key-env`, `--token-env`. Em um pipeline sem sessão, a API key ou o token abre uma para o comando e a fecha no
fim. `dgw session current|list|revoke` mostram e encerram sessões.

## Comandos {#commands}

### Dados {#data-commands}

| Comando | |
| --- | --- |
| `execute <query>` (`exec`, `x`) | executa uma consulta de λORM: suas linhas, ou o que uma escrita responde |
| `stream <query>` (`st`) | lê uma consulta em streaming, suas linhas conforme o gateway as lê ([abaixo](#stream)) |
| `query <name>` (`q`), `queries` | uma consulta nomeada (`Northwind.customersOf`); as que a credencial pode usar |
| `script <script>` | um script de λORM em uma transação (`scripts.enabled`) |
| `plan`, `metadata`, `model`, `parameters`, `constraints <query>` | o que uma consulta executaria, leria, retornaria, precisaria e verificaria, sem executá-la |
| `schema get\|version\|domain\|views`, `schema entities\|enums\|sources\|stages [name]`, `schema mappings [mapping [entity]]` | o schema como o gateway o carregou |
| `schema search <text>`, `schema describe <entity>…`, `schema typings` | nomes que contêm um texto; algumas entidades, duas linhas cada; as declarações TypeScript |
| `stage exists\|export\|import <stage>` | os dados de um stage pela porta de dados (`exists` sai com 1 quando o stage não existe) |
| `version [--client]`, `health`, `ping`, `schemas`, `whoami` | o gateway |
| `profile list\|show\|set\|use\|remove`, `completion` | a configuração |

`queued`, `approval`, `subscribe`, `listen` e `files` são comandos do gateway Node: o gateway em Rust os responde com
501 (ainda não): a fila do `execute`, as aprovações, as assinaturas (SSE) e os arquivos.

### Management {#management}

Com uma sessão (`dgw login`) ou uma credencial, na porta `management`:

| Comando | |
| --- | --- |
| `schema list`, `schema create <route>`, `schema delete <route> --confirm <route>` | os workspaces do gateway |
| `schema file get\|put\|validate` | o `lambdaORM.yaml`, inteiro (`put` com a versão do último `get`; um conflito mostra o diff) |
| `schema set\|add\|remove\|rename <at> …`, `schema references <at>` | um elemento do `lambdaORM.yaml` pelo seu caminho, e o que o usa |
| `schema variables [set NAME[=value]…] [remove NAME…]` | as variáveis do workspace (nunca mostra um valor) |
| `push`, `pull`, `fetch`, `read`, `drop`, `import`, `export`, `introspect`, `incorporate`, `migrate`, `seed`, `test`, `jobs [id]` | os comandos de λORM em um stage, executados pelo gateway como jobs |
| `build` | o código do domínio para uma linguagem ([abaixo](#build)) |

Os comandos que mudam os bancos de dados mostram sua prévia (no stderr) e perguntam; `--yes` executa sem perguntar,
`--dry-run` só a mostra. Sem um terminal nem `--yes` saem com 2. `--source` e `--entities` os limitam, `--wait` espera
um comando que o schema já está executando. Sem `-o` dizem em palavras o que fizeram; com `-o json` dão o resultado do
gateway. `--stage` escolhe o stage (por padrão, o stage `default` do schema). O que cada um faz:
[Sincronização do schema](../../schema/SchemaSynchronization.md).

```sh
dgw push                                       # the tables of the stage, as the schema says
dgw execute 'Countries.bulkInsert().include(p => p.states)' -d @data.json > /dev/null
dgw export > default-export.json
dgw import -d @default-export.json
dgw drop --confirm default
```

### Build {#build}

`dgw build` escreve o código do domínio do schema, gerado pelo gateway, só dentro de `--out`: o modelo e um
repositório por entidade, e os metamodelos das [consultas tipadas](../index.md#typed).

| `-l` | O que escreve | Para |
| --- | --- | --- |
| `node` (padrão) | `model.ts`, um repositório por entidade | [Node.js](../node/index.md) |
| `java`, `kotlin` | uma classe por entidade, seu repositório e seu metamodelo; `--jpa`: as classes com as anotações de JPA | [Java](../java/index.md) |
| `csharp` | `Model.cs`, `Metamodel.cs`, um repositório por entidade | [C#](../csharp/index.md) |
| `python` | `model.py`, um repositório por entidade, `__init__.py` | [Python](../python/index.md) |
| `go` | `model.go`, `metamodel.go`, um repositório por entidade | [Go](../go/index.md) |
| `rust` | `model.rs`, um repositório por entidade, `mod.rs` | [Rust](../rust/index.md) |

`--namespace` é o pacote ou namespace (Go, C#, Java, Kotlin), `--view` o domínio de um `view.role`, `-m` só o modelo,
`-r` só os repositórios. O modelo é reescrito a cada build; um repositório é seu depois de escrito.

```sh
dgw build -l java --out src/main/java/countries/domain
```

## A consulta e seus dados {#data}

A consulta, ou o script, é o texto do argumento, um arquivo (`@query.txt`) ou o stdin (`-`). Seus dados são `--data`
(`-d`): JSON, `@data.json` ou `-`; e `--var name=value` (`-v`), repetido quantas vezes for preciso, lido como JSON
quando é JSON válido e como texto caso contrário. As opções da consulta: `--view`, `--context name=value`,
`--include-null`, `--include-empty`, `--stage`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw query Northwind.customersOf -v country=Germany -o ndjson | jq -r .name
```

## Saída e códigos de saída {#output}

| `-o` | |
| --- | --- |
| `json` | indentado (`--compact` para uma linha) |
| `yaml` | |
| `table` | uma lista de objetos em colunas; um objeto como chave e valor |
| `ndjson` | um elemento de uma lista por linha (para `jq`, `split`, uma fila) |
| `raw` | para o shell: um elemento por linha, seus valores separados por tabulações |

```sh
dgw x 'Products.filter(p => p.price > 100).map(p => [p.name, p.price])' -o raw |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

Os erros vão para o stderr, com seu código primeiro (`dgw: forbidden (ForbiddenError, 403): …`): os [códigos dos
clientes](../index.md#errors).

| Código de saída | |
| --- | --- |
| `0` | feito |
| `1` | o gateway respondeu um erro, ou uma verificação é falsa (`stage exists`, `fetch` com diferenças) |
| `2` | uso: um comando, uma flag, dados que não são JSON, um perfil que não existe, falta uma confirmação |
| `3` | sem conexão: o gateway não é alcançado |

## Leitura em streaming {#stream}

`dgw stream` (`st`) lê uma consulta em streaming por `http(s)://` ou `ws(s)://`: escreve as linhas conforme o gateway
as lê, uma por linha com `-o ndjson` (seu padrão) ou `raw`, sem o resultado inteiro na memória. `--batch-size` são as
linhas de cada lote (1 a 10 000), `--max-rows` o máximo de linhas que a consulta pode dar, e `--limit` para a leitura
no gateway depois dessa quantidade de linhas.

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
```

## Em um pipeline {#pipeline}

```yaml
# GitHub Actions
- name: Wait for the gateway
  run: timeout 60 bash -c 'until dgw ping > /dev/null 2>&1; do sleep 2; done'
- name: Bring the databases to the schema
  run: dgw push --yes
- name: Check the data
  run: |
    count=$(dgw x 'Orders.filter(p => p.customerId == id).map(p => count(p.id))' -v id=ALFKI -o raw)
    test "$count" -gt 0
  env:
    DATA_GATEWAY_URL: ${{ vars.GATEWAY_URL }}
    DATA_GATEWAY_ADMIN_URL: ${{ vars.GATEWAY_ADMIN_URL }}
    DATA_GATEWAY_TOKEN: ${{ secrets.GATEWAY_TOKEN }}
```

## Labs {#labs}

Os [labs do CLI](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli), cada um um gateway no docker
compose e o `dgw`:

| Lab | |
| --- | --- |
| [Simple](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple) | servir um schema, push, bulkInsert de um arquivo, export e import |
| [Extend Model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model) | entidades abstratas; filtros, includes, projeções e agrupamentos |
| [Two stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages) | duas sources com mappings diferentes, `--stage` |
| [Two data sources, the same query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/04-two-datasource-same-query) | um stage sobre dois bancos de dados, `dgw plan` |
| [Northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind) | o banco Northwind, consultas com `--var` e `-o table` |
| [Northwind, multiple data sources](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources) | MariaDB, PostgreSQL e MongoDB em uma consulta |
| [Northwind, multiple stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/07-northwind-multiples-stages) | várias sources e stages, export e import entre eles |
| [Northwind, CQRS](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs) | três stages e um listener que mantém um em dia |
| [Client](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/09-client) | o gateway como serviço: `dgw` e `curl` |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch) | `dgw read` e `dgw fetch` |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/11-pull) | `dgw pull` |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect) | `dgw introspect` |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate) | `dgw incorporate` |
