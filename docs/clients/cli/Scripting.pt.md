# dgw em scripts e pipelines {#scripting}

O dgw é feito para ser chamado de um script de shell, um `Makefile` ou um pipeline: os resultados vão para stdout no
formato pedido, os erros para stderr com seu código primeiro, e o código de saída diz o que aconteceu.

## Formatos de saída {#output}

`-o` (`--output`), o `output` do perfil ou `DGW_OUTPUT` escolhem o formato; `json` por padrão.

| `-o` | |
| --- | --- |
| `json` | indentado, com as chaves na ordem em que o gateway as dá; `--compact` para uma linha |
| `yaml` | YAML em blocos, as chaves na mesma ordem |
| `table` | uma lista de objetos em colunas (as chaves de todos, na ordem em que aparecem); um objeto em duas colunas, chave e valor; um valor que é um objeto ou uma lista, como JSON |
| `ndjson` | um elemento de uma lista por linha (para `jq`, `split`, uma fila) |
| `raw` | para o shell: um elemento de uma lista por linha, seus valores separados por tabs; um objeto sozinho, um valor por linha; `null` vazio |

```sh
dgw x 'Products.map(p => [p.name, p.price]).page(1,3)' -o table
NAME                          PRICE
Chai                          18
Chang                         19
Aniseed Syrup                 10

dgw x 'Products.map(p => [p.name, p.price]).page(1,3)' -o ndjson
{"name":"Chai","price":18}
{"name":"Chang","price":19}
{"name":"Aniseed Syrup","price":10}
```

```sh
# raw: read the values in the shell
dgw x 'Products.filter(p => p.price > 100).map(p => [p.name, p.price])' -o raw |
while IFS=$'\t' read -r name price; do echo "$name costs $price"; done

# a single value
count=$(dgw x 'Orders.map(p => count(p.id))' -o raw)

# jq on ndjson
dgw query Northwind.customersOf -v country=Germany -o ndjson | jq -r .name
```

`dgw stream` escreve `ndjson` por padrão, à medida que as linhas chegam ([Comandos de dados](Data.md#stream)). Os
comandos de um stage, sem `-o`, dizem em palavras o que fizeram; com `-o json` dão o resultado do gateway
([Schema e stages](Schema.md#preview)).

## Erros {#errors}

Os erros vão para stderr, com o código do erro primeiro, seu nome e status, o código do banco de dados quando há, e a
mensagem; para um nome que não existe, os mais próximos:

```text
dgw: forbidden (ForbiddenError, 403): …
dgw: not_found (NotFoundError, 404): …
  Prodcts doesn't exist; did you mean Products?
```

Os códigos são os mesmos dos erros de todos os clientes:

| Código | Quando |
| --- | --- |
| `invalid` | 400, 415 ou 422: a consulta, o modelo ou um valor estão errados |
| `unauthorized` | 401: sem credencial, ou uma errada |
| `forbidden` | 403: falta a permissão à credencial |
| `not_found` | 404: um nome que o schema não tem |
| `unique`, `foreign_key`, `conflict` | 409: uma chave única, uma chave estrangeira, qualquer outro conflito |
| `timeout` | 408 ou 504, ou `--timeout` se esgotou |
| `too_large`, `rate_limited`, `unavailable`, `internal` | 413, 429, 503 (o schema não está pronto), qualquer outro status |
| `truncated` | MCP: a lista foi cortada em `mcp.maxRows` (`--truncated` pega as linhas cortadas) |
| `unsupported` | a operação não está nesse transporte |
| `transport` | a conexão falhou |

```sh
if ! out=$(dgw x 'Categories.insert()' -d @category.json 2>&1); then
  case "$out" in
    "dgw: unique"*) echo "already there" ;;
    *) echo "$out" >&2; exit 1 ;;
  esac
fi
```

## Códigos de saída {#exit}

| Código de saída | |
| --- | --- |
| `0` | feito |
| `1` | o gateway respondeu um erro, ou uma verificação é falsa: `stage exists` de um stage sem estado, `fetch` com diferenças, `health` não está bem, `schema file validate` com problemas, `schema file put` de uma versão que mudou, `test` com uma falha, um job que falhou, uma confirmação respondida com não |
| `2` | uso: um comando ou uma flag que não existe, um argumento faltando, dados que não são JSON, um perfil que não existe, sem URL, uma confirmação necessária sem terminal (`--yes`) |
| `3` | sem conexão: o gateway não pode ser alcançado (recusada, fechada, um handshake rejeitado) |

```sh
dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
dgw fetch > /dev/null || echo "the database drifted from the schema"
until dgw ping > /dev/null 2>&1; do sleep 2; done
```

## Em um pipeline {#pipeline}

- As credenciais dos segredos do CI, como `DATA_GATEWAY_API_KEY`, `DATA_GATEWAY_TOKEN` ou
  `DATA_GATEWAY_USER` + `DATA_GATEWAY_PASSWORD`: nunca como flags.
- Sem `dgw login`: sem uma sessão, a credencial abre uma para cada comando de management e a fecha no fim; ou
  `DATA_GATEWAY_SESSION` com uma aberta antes.
- `--yes` nos comandos que perguntam (`push`, `pull`, `import`, `seed`, `migrate --to`…), `--confirm <stage>` no
  `drop`; `--dry-run` para ver a prévia em um pull request sem mudar nada.
- `--wait` quando outro job do schema pode estar rodando.

```yaml
# GitHub Actions
jobs:
  schema:
    runs-on: ubuntu-latest
    env:
      DATA_GATEWAY_URL: ${{ vars.GATEWAY_URL }}
      DATA_GATEWAY_ADMIN_URL: ${{ vars.GATEWAY_ADMIN_URL }}
      DATA_GATEWAY_TOKEN: ${{ secrets.GATEWAY_TOKEN }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-go@v5
        with: { go-version: stable }
      - name: Install dgw
        run: go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
      - name: Wait for the gateway
        run: timeout 60 bash -c 'until dgw ping > /dev/null 2>&1; do sleep 2; done'
      - name: What the push would run
        run: dgw push --dry-run
      - name: Bring the databases to the schema
        run: dgw push --yes --wait
      - name: Seed the stage if empty
        run: dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
      - name: Check that the database didn't drift
        run: dgw fetch
      - name: Run the tests of the schema
        run: dgw test
      - name: Check the data
        run: |
          count=$(dgw x 'Orders.filter(p => p.customerId == id).map(p => count(p.id))' -v id=ALFKI -o raw)
          test "$count" -gt 0
```

```sh
# a backup of a stage, every night
dgw -p prod export --stage default --compact > "backup-$(date +%F).json"

# the generated code is up to date with the schema
dgw build -l go -m --out domain && git diff --exit-code domain
```

## Vindo do comando lambdaorm {#lambdaorm}

Cada comando do `lambdaorm` e seu lugar no `dgw`. O dgw pergunta ao gateway pela rede: o workspace é do gateway,
escolhido pela rota do schema.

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
| `-w <workspace>`, `-s <stage>`, `-e <envfile>` | a rota do schema (`--url`, `--schema`), `--stage`, as variáveis do workspace (`dgw schema variables set`) |
