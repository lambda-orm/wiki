# Labs {#labs}

Os [labs de Go](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go) do repositório
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) constroem, passo a passo, uma pequena aplicação
Go sobre o Data Gateway com este cliente. Cada README tem cada arquivo a criar e cada comando a executar.

| Lab | O que mostra | Banco de dados |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l go`, um bulk insert com relações, uma consulta no modelo | PostgreSQL |
| [02 Queries](#queries) | consultas como texto: include, sort, page, map, agregados, variáveis | PostgreSQL |
| [03 Repository](#repository) | os repositórios que o `dgw build` escreve: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | as consultas de um repositório por suas cláusulas | PostgreSQL |
| [05 Transaction](#transaction) | várias escritas em um script; um script que falha não deixa nada | PostgreSQL |
| [06 Typed query](#typed-query) | o metamodelo `QCountry`, valores como variáveis, having | PostgreSQL |
| [10 Fetch and read](#fetch) | o pacote `admin`: a estrutura de um banco de dados, `fetch` como job | MariaDB |
| [11 Pull](#pull) | `pull` a partir da aplicação: sua prévia e seu job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: as entidades de alguns dados no schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: as entidades, suas tabelas e os dados | MariaDB |

## Do que precisam {#requirements}

- Go 1.22 ou posterior, Docker com compose, e [`dgw`](../cli/index.md):

  ```sh
  go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
  export PATH="$PATH:$(go env GOPATH)/bin"
  ```

- O gateway 9.3.0 ou posterior e client-go 0.8.0 ou posterior; a consulta tipada (06), o gateway 9.6.0 e client-go
  0.10.0.

## Como cada lab é montado {#setup}

Cada lab é uma pasta `lab` com um módulo Go (`go mod init lab`, `go get github.com/lambda-orm/data-gateway/packages/client-go@latest`)
e quatro arquivos:

- `.env`: as variáveis do banco de dados, a conexão da fonte (`CNN_POSTGRES` ou `CNN_MARIADB`) e a API key da
  aplicação, `LAB_API_KEY=lab-local-api-key`.
- `lambdaORM.yaml`: o schema; em 01–06 as entidades `Countries` e `States` com `paths.domain: countries/domain`, em
  10–13 só uma fonte (o domínio começa vazio).
- `data-gateway.config.yaml`: o gateway serve o schema `lab` a partir de `/workspace/lab`; um usuário `lab` com o papel
  `lab.default.owner` e a chave de `LAB_API_KEY`; `http` na 9291 e `management` na 9292 (o 05 acrescenta
  `scripts: { enabled: true }`).

  ```yaml
  orm:
    schemas:
      - path: lab
        workspace: /workspace/lab
  authorization:
    users:
      lab: { roles: [lab.default.owner], keys: [{ name: lab, value: $LAB_API_KEY }] }
  authentication:
    adapter: local
    type: apikey
  transports:
    http: { port: 9291 }
    management: { port: 9292 }
  ```

- `docker-compose.yaml`: o banco de dados (sem porta publicada) e `flaviorita/data-gateway:latest`, com a configuração
  em `/config/data-gateway.config.yaml` e o `lambdaORM.yaml`, o `.env` e `orm_state` montados em `/workspace/lab`.

Os labs 01–06 preparam o schema com o `dgw` e executam a aplicação:

```sh
docker compose up -d
set -a; . ./.env; set +a
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login
dgw build -l go --out countries/domain
dgw push
wget https://raw.githubusercontent.com/lambda-orm/data-gateway-labs/main/source/countries/data.json
go run .
dgw drop --confirm default && dgw logout && docker compose down
```

Os labs 10–13 não precisam do `dgw`: a própria aplicação administra o gateway com o pacote `admin`. 10 e 11 carregam
antes o Northwind no MariaDB (`northwind-mysql.sql`, com `docker exec -i lab-mariadb mariadb …`); 12 e 13 baixam
`countries.json`. Depois `go run .` e `docker compose down`.

## 01 Basic {#basic}

[labs/go/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic): `dgw build -l go`
gera `model.go` e os repositórios; a aplicação lê `data.json` no modelo, insere os países com seus estados e consulta
os estados da Argentina que começam com C.

```go
client, err := gateway.Connect(ctx, "http://localhost:9291/lab", gateway.WithAPIKey(os.Getenv("LAB_API_KEY")))
var countries []domain.Country
json.Unmarshal(text, &countries)
client.Execute(ctx, "Countries.bulkInsert().include(p => p.states)", countries, nil)
query := "Countries.filter(p => p.iso3 == 'ARG').include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C')))"
result, err := gateway.ExecuteInto[[]domain.Country](ctx, client, query, nil, nil)
```

## 02 Queries {#queries}

[labs/go/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/02-queries): consultas como
texto com include, sort, page, map, agregados e variáveis, lidas no modelo ou num tipo do programa.

```go
type byRegion struct {
	Region string `json:"region"`
	Count  int    `json:"count"`
}
regions, err := gateway.ExecuteInto[[]byRegion](ctx, client,
	"Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))", nil, nil)
inRegion, err := client.Execute(ctx, "Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)",
	map[string]any{"region": "Oceania"}, nil)
```

## 03 Repository {#repository}

[labs/go/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository): os
repositórios do `dgw build`: inserir um país com seus estados, lê-lo, atualizá-lo, apagá-lo.

```go
countries := domain.NewCountryRepository(client)
states := domain.NewStateRepository(client)
countries.Insert(ctx, country, "p => p.states")
arg, err := countries.Query().Filter("p => p.iso3 == 'ARG'").First(ctx, nil)
arg.Name = arg.Name + "1"
countries.Update(ctx, *arg)
states.Query().Filter("p => p.countryCode == 'ARG'").DeleteAll(ctx, nil)
countries.Delete(ctx, *arg)
```

## 04 Repository query {#repository-query}

[labs/go/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/04-repository-query):
uma consulta do repositório por suas cláusulas: filter, include, map, sort; insert, first e delete com ela.

```go
countries.Query().Include("p => p.states").BulkInsert(ctx, data)
query := countries.Query().Filter("p => p.name.startsWith('A')").Map("p => { country: p.name, code: p.iso3 }").Sort("p => p.country")
fmt.Println(query.Text())
first, err := countries.Query().
	Filter("p => p.name.startsWith(letter)").
	Include("p => p.states.filter(s => s.name.startsWith('B'))").
	Sort("p => p.name").
	First(ctx, map[string]any{"letter": "B"})
deleted, err := countries.Query().DeleteAll(ctx, nil)
```

## 05 Transaction {#transaction}

[labs/go/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction): várias
escritas em um script de λORM, que o gateway executa em uma transação; um script que lança um erro depois do seu insert
não deixa nada escrito. O gateway tem `scripts: { enabled: true }`.

```go
const insertAndRename = `
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
`
committed, err := gateway.ExecuteScriptInto[[]domain.Country](ctx, client, insertAndRename, map[string]any{"country": country}, nil)
```

As transações interativas, entre chamadas, estão em [Transações](Transactions.md).

## 06 Typed query {#typed-query}

[labs/go/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query): o `dgw build`
também escreve `metamodel.go` (`QCountry`, `QState`); consultas tipadas com filter, map e sort lidas com `TypedList`,
um include com suas próprias cláusulas, um having com `query.Count()`, e `DeleteAll`. Cada consulta imprime seu texto:
seus valores são variáveis (`_v1`, `_v2`…).

```go
byLetter := gateway.Typed(countries.Repository, domain.NewQCountry).
	Filter(func(p domain.QCountry) query.Condition { return p.Name.StartsWith("A") }).
	Map(func(p domain.QCountry) query.Projection { return query.Project("country", p.Name).And("code", p.Iso3) }).
	Sort(func(p domain.QCountry) query.Expr { return p.Name })
fmt.Println(byLetter.Text(), byLetter.Values())
rows, err := gateway.TypedList[row](ctx, byLetter)
```

## 10 Fetch and read {#fetch}

[labs/go/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch): a aplicação
administra o gateway com o pacote `admin`: uma sessão com a API key, o que o λORM lê do banco de dados (`Structure`:
tabelas, colunas, chaves, relações) escrito em `mappings.json`, e as diferenças entre o banco de dados e o schema
(`fetch` como job).

```go
client, err := admin.New("http://localhost:9292")
client.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "lab"})
defer client.Logout(ctx)
structure, err := client.Structure(ctx, "lab", "", "")
job, err := client.Command(ctx, "lab", "fetch", admin.CommandRequest{}, admin.RunRequest{})
```

## 11 Pull {#pull}

[labs/go/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull): `pull` a partir
da aplicação: sua prévia (o diff do `lambdaORM.yaml`) e seu job; o gateway escreve o `lambdaORM.yaml`, mantendo seus
comentários, e um `fetch` depois não encontra diferenças.

```go
preview, err := client.Preview(ctx, "lab", "pull", admin.CommandRequest{})
job, err := client.Command(ctx, "lab", "pull", admin.CommandRequest{}, admin.RunRequest{})
```

## 12 Introspect {#introspect}

[labs/go/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect): `introspect`
a partir da aplicação: as entidades dos dados de `countries.json` no schema, e suas tabelas.

```go
request := admin.CommandRequest{Data: data, Name: "Countries"}
preview, err := client.Preview(ctx, "lab", "introspect", request)   // o diff, as linhas por entidade, as sentenças
job, err := client.Command(ctx, "lab", "introspect", request, admin.RunRequest{})
```

## 13 Incorporate {#incorporate}

[labs/go/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate):
`incorporate`: as entidades dos dados no schema, suas tabelas e os dados; depois uma consulta do cliente os lê com suas
relações.

```go
job, err := client.Command(ctx, "lab", "incorporate", admin.CommandRequest{Data: data, Name: "Countries"}, admin.RunRequest{})
gw, err := gateway.Connect(ctx, "http://localhost:9291/lab", gateway.WithAPIKey(os.Getenv("LAB_API_KEY")))
argentina, err := gw.Execute(ctx, "Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
	map[string]any{"name": "Argentina"}, nil)
```

Os labs de todos os clientes e do `dgw`: [Labs](../../labs/index.md).
