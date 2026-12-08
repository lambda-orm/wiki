# Linha de comando: dgw {#dgw}

`dgw` executa as consultas do λORM e as operações de um Data Gateway a partir de um terminal, um script ou um pipeline.
É um binário estático, sem nada para instalar junto (nem Node, nem runtime), para Linux, macOS e Windows. É construído
sobre o [cliente Go](ClientGo.md), então tem os mesmos cinco transportes (o esquema da URL escolhe REST, WebSocket ou
MCP), as mesmas operações e os mesmos códigos de erro, e passa a mesma suíte de conformidade, cada operação executada
como seu comando.

Não é a [CLI do λORM](../cli/index.md) (`lambdaorm`), que trabalha sobre um esquema e seus bancos de dados a partir de
um projeto; `dgw` trabalha sobre um gateway, pela rede, com a credencial de um usuário.

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key

dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
NAME                     PRICE
Côte de Blaye            263.5
Thüringer Rostbratwurst  123.79
…
```

## Instalar {#install}

| Como | |
| --- | --- |
| Um binário | Linux, macOS e Windows, amd64 e arm64: [Downloads](../Downloads.md#dgw), ou as releases de [`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli/releases) (`dgw_<version>_<os>_<arch>.tar.gz` / `.zip`, com `checksums.txt`) |
| Go ≥ 1.22 | `go install github.com/lambda-orm/data-gateway-cli/cmd/dgw@latest` |

No Linux e no macOS, descompacte-o e coloque `dgw` no `PATH` (no Windows, o `dgw.exe` do `.zip` numa pasta do `PATH`):

```sh
tar -xzf dgw_0.2.0_linux_amd64.tar.gz          # uma pasta dgw_0.2.0_linux_amd64/ com dgw, README.md e LICENSE
sudo install dgw_0.2.0_linux_amd64/dgw /usr/local/bin/
dgw version --client
```

Os binários ainda não são assinados: o macOS diz que não pode verificar o desenvolvedor (`xattr -d com.apple.quarantine dgw`), e
o SmartScreen do Windows pode avisar (**Mais informações** → **Executar assim mesmo**). `checksums.txt` tem o SHA-256 de cada arquivo
(`sha256sum -c checksums.txt --ignore-missing`).

Completação do shell: `dgw completion bash|zsh|fish|powershell --help`.

## A conexão {#connection}

| Flag | Ambiente | |
| --- | --- | --- |
| `--url`, `-u` | `DATA_GATEWAY_URL` | a URL do esquema: `http(s)://` REST, `ws(s)://` JSON-RPC sobre WebSocket, `mcp+http(s)://` MCP Streamable HTTP, `mcp+sse(s)://` MCP HTTP+SSE, `mcp+ws(s)://` MCP sobre WebSocket. Sem o esquema (`http://host:8080`), a raiz do gateway (`schemas`) |
| `--api-key` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` (ou `--api-key-header`) |
| `--token` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer` |
| `--profile`, `-p` | `DGW_PROFILE` | um gateway conhecido por um nome (abaixo) |
| `--stage`, `--timeout`, `--header "Name: value"` | | o stage das consultas, quanto uma operação pode demorar (30s por padrão), outro cabeçalho |
| `--output`, `-o` | `DGW_OUTPUT` | `json` (padrão), `yaml`, `table`, `ndjson` ou `raw` |

Uma credencial nunca faz parte da URL (`?apiKey=` ou `user:pass@` é um erro). Uma flag fica no histórico do shell,
então prefira o ambiente: num pipeline, os segredos do CI como `DATA_GATEWAY_API_KEY` ou `DATA_GATEWAY_TOKEN`.

### Perfis {#profiles}

Um perfil dá nome a um gateway: sua URL e os **nomes** das variáveis que têm suas credenciais, nunca as próprias
credenciais. Eles são guardados em `~/.config/dgw/config.yaml` (`DGW_CONFIG` ou `--config` para outro arquivo), que
só o seu usuário pode ler.

```sh
dgw profile set local --url http://localhost:8080/ --api-key-env NORTHWIND_KEY
dgw profile set prod  --url https://api.example.com/data/northwind --token-env PROD_TOKEN --output table
dgw profile use local          # o atual
dgw profile list
dgw -p prod schema entities    # outro, para um comando
```

Cada configuração vem da primeira fonte que a tem: as flags, depois o perfil escolhido com `--profile` ou
`DGW_PROFILE`, depois o ambiente, depois o perfil atual.

## Comandos {#commands}

| Comando | |
| --- | --- |
| `execute <query>` (`exec`, `x`) | executa uma consulta do λORM: suas linhas, ou o que uma escrita responde |
| `stream <query>` (`st`) | lê uma consulta em streaming: as linhas à medida que o gateway as lê, uma por linha (gateway ≥ 8.2) |
| `query <name>` (`q`), `queries` | uma consulta dos projetos do esquema pelo seu nome (`Northwind.customersOf`); as que a credencial pode usar |
| `script <script>` | um script do λORM numa transação (`scripts.enabled`) |
| `queued <query> --topic <topic>` | enfileira uma consulta: o gateway a executa em segundo plano |
| `plan`, `metadata`, `model`, `parameters`, `constraints <query>` | o que uma consulta executaria, leria, retornaria, precisaria e verificaria, sem executá-la |
| `approval <id> [--wait]` | o estado de uma escrita que espera uma pessoa aprová-la |
| `subscribe --entity <e> \| --query <q> \| --name <n>` | as escritas de uma entidade, ou o resultado de uma consulta cada vez que muda, como NDJSON (`ws://`) |
| `listen <event>…` | as notificações do gateway (`schema.statusChanged`, `queue.completed`, `queue.failed`) como NDJSON (`ws://`) |
| `schema get\|version\|domain\|views` | o esquema como o gateway o carregou |
| `schema entities\|enums\|sources\|stages [name]`, `schema mappings [mapping [entity]]` | todos, ou um |
| `schema search <text>`, `schema describe <entity>…` | os nomes que contêm um texto; algumas entidades, duas linhas cada |
| `schema typings` | as declarações TypeScript do domínio (`> model.d.ts`) |
| `stage exists\|export\|import <stage>` | os dados de um stage (`exists` sai com 1 quando o stage não existe) |
| `files list`, `files upload <entity> <property> <file>`, `files url <entity> <property> <key>` | os arquivos de uma propriedade: enviar um (dgw envia seus bytes ao armazenamento e imprime sua chave), uma URL para ler um |
| `version [--client]`, `health`, `ping`, `schemas`, `whoami` | o gateway: sua versão, se está bem, se responde, seus esquemas (na sua raiz), a credencial |
| `profile list\|show\|set\|use\|remove`, `completion` | a configuração |

`dgw <command> --help` tem as flags e os exemplos de cada um.

### A consulta e seus dados {#data}

A consulta, ou o script, é o texto do argumento, o conteúdo de um arquivo (`@query.txt`) ou a stdin (`-`). Seus dados
são `--data` (`-d`): JSON, `@data.json` ou `-`. Você pode adicionar `--var name=value` (`-v`), repetido quanto for
preciso: o valor é lido como JSON quando é um JSON válido (`50`, `true`, `null`, `[1,2]`, `"50"`), e como um texto
caso contrário. As opções da consulta: `--view`, `--context name=value`, `--include-null`, `--include-empty`, `--stage`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw query Northwind.customersOf -v country=Germany -o ndjson | jq -r .name
```

Uma escrita que aguarda aprovação (`approval.required` no gateway) responde `{ approval, status: "pending" }`. Com
`--wait`, dgw pergunta até que uma pessoa decida, imprime o resultado, e sai com 1 quando a escrita é rejeitada ou expira.

### Saída para scripts {#output}

| `-o` | |
| --- | --- |
| `json` | indentado (`--compact` para uma linha); as chaves na ordem em que o gateway as dá |
| `yaml` | |
| `table` | uma lista de objetos em colunas; um objeto como chave e valor |
| `ndjson` | um elemento de uma lista por linha (para `jq`, `split`, uma fila) |
| `raw` | para o shell: um elemento de uma lista por linha, seus valores separados por tabulações (`while IFS=$'\t' read -r name price`); um objeto sozinho, um valor por linha |

```sh
dgw x 'Products.filter(p => p.price > 100).map(p => [p.name, p.price])' -o raw |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

Os erros vão para a stderr, com seu código primeiro (`dgw: forbidden (ForbiddenError, 403): …`). Os códigos são os
mesmos dos erros dos clientes (`invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`, `conflict`, `timeout`, …).

| Código de saída | |
| --- | --- |
| `0` | feito |
| `1` | o gateway respondeu um erro, ou uma verificação é falsa (`stage exists`, uma aprovação rejeitada) |
| `2` | uso: um comando, uma flag, dados que não são JSON, um perfil que não existe |
| `3` | sem conexão: o gateway não pode ser alcançado |

### Ler em streaming {#stream}

Desde a 0.2.0, `dgw stream` (`st`) lê uma consulta em streaming, de um gateway 8.2 ou posterior por `http(s)://` ou
`ws(s)://`: escreve as linhas à medida que o gateway as lê, uma por linha com `-o ndjson` (o seu padrão) ou `raw`,
sem o resultado inteiro em memória; `json`, `yaml` e `table` esperam por todas. `--batch-size` são as linhas de cada
lote (de 1 a 10 000), `--max-rows` o máximo de linhas que a consulta pode dar (mais é um erro), e `--limit`
interrompe a leitura no gateway depois dessa quantidade de linhas. Um erro depois das primeiras linhas chega depois
delas, com o seu código de saída.

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
dgw st 'Products.map(p => [p.name, p.price])' -o raw --limit 10 |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done
```

### Num pipeline {#pipeline}

```yaml
# GitHub Actions
- name: Wait for the gateway
  run: timeout 60 bash -c 'until dgw ping > /dev/null 2>&1; do sleep 2; done'
- name: Seed the stage if empty
  run: dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
- name: Check the data
  run: |
    count=$(dgw x 'Orders.filter(p => p.customerId == id).map(p => count(p.id))' -v id=ALFKI -o raw)
    test "$count" -gt 0
  env:
    DATA_GATEWAY_URL: ${{ vars.GATEWAY_URL }}
    DATA_GATEWAY_TOKEN: ${{ secrets.GATEWAY_TOKEN }}
```

A suíte dos clientes, o código-fonte e o registro de alterações do `dgw` estão em
[`packages/cli`](https://github.com/lambda-orm/data-gateway/tree/main/packages/cli) do repositório do gateway;
[`lambda-orm/data-gateway-cli`](https://github.com/lambda-orm/data-gateway-cli) é o seu espelho, com as releases.
