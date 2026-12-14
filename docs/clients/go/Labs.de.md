# Labs {#labs}

Die [Go-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go) des Repositorys
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) bauen Schritt für Schritt eine kleine Go-Anwendung
auf dem Data Gateway mit diesem Client. Jedes README enthält jede anzulegende Datei und jeden auszuführenden Befehl.

| Lab | Was es zeigt | Datenbank |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l go`, ein Bulk-Insert mit Relationen, eine Abfrage in das Modell | PostgreSQL |
| [02 Queries](#queries) | Abfragen als Text: include, sort, page, map, Aggregate, Variablen | PostgreSQL |
| [03 Repository](#repository) | die Repositories, die `dgw build` schreibt: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | die Abfragen eines Repositorys über ihre Klauseln | PostgreSQL |
| [05 Transaction](#transaction) | mehrere Schreibvorgänge in einem Skript; ein fehlschlagendes Skript hinterlässt nichts | PostgreSQL |
| [06 Typed query](#typed-query) | das Metamodell `QCountry`, Werte als Variablen, having | PostgreSQL |
| [10 Fetch and read](#fetch) | das Paket `admin`: die Struktur einer Datenbank, `fetch` als Job | MariaDB |
| [11 Pull](#pull) | `pull` aus der Anwendung: seine Vorschau und sein Job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: die Entitäten einiger Daten im Schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: die Entitäten, ihre Tabellen und die Daten | MariaDB |

## Was sie brauchen {#requirements}

- Go 1.22 oder neuer, Docker mit compose, und [`dgw`](../cli/index.md):

  ```sh
  go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
  export PATH="$PATH:$(go env GOPATH)/bin"
  ```

- Das Gateway 9.3.0 oder neuer und client-go 0.8.0 oder neuer; die typisierte Abfrage (06) das Gateway 9.6.0 und
  client-go 0.10.0.

## Wie jedes Lab aufgebaut ist {#setup}

Jedes Lab ist ein Ordner `lab` mit einem Go-Modul (`go mod init lab`, `go get github.com/lambda-orm/data-gateway/packages/client-go@latest`)
und vier Dateien:

- `.env`: die Variablen der Datenbank, die Verbindung der Quelle (`CNN_POSTGRES` oder `CNN_MARIADB`) und der
  API-Schlüssel der Anwendung, `LAB_API_KEY=lab-local-api-key`.
- `lambdaORM.yaml`: das Schema; in 01–06 die Entitäten `Countries` und `States` mit `paths.domain: countries/domain`,
  in 10–13 nur eine Quelle (die Domäne beginnt leer).
- `data-gateway.config.yaml`: Das Gateway bedient das Schema `lab` aus `/workspace/lab`; ein Benutzer `lab` mit der
  Rolle `lab.default.owner` und dem Schlüssel aus `LAB_API_KEY`; `http` auf 9291 und `management` auf 9292 (05 ergänzt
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

- `docker-compose.yaml`: die Datenbank (ohne veröffentlichten Port) und `flaviorita/data-gateway:latest`, mit der
  Konfiguration in `/config/data-gateway.config.yaml` und `lambdaORM.yaml`, `.env` und `orm_state` in `/workspace/lab`
  eingehängt.

Die Labs 01–06 bereiten das Schema mit `dgw` vor und führen die Anwendung aus:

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

Die Labs 10–13 brauchen kein `dgw`: Die Anwendung administriert das Gateway selbst mit dem Paket `admin`. 10 und 11
laden zuerst Northwind in MariaDB (`northwind-mysql.sql`, über `docker exec -i lab-mariadb mariadb …`); 12 und 13 laden
`countries.json` herunter. Dann `go run .` und `docker compose down`.

## 01 Basic {#basic}

[labs/go/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic): `dgw build -l go`
erzeugt `model.go` und die Repositories; die Anwendung liest `data.json` in das Modell, fügt die Länder mit ihren
Staaten ein und fragt die Staaten Argentiniens ab, die mit C beginnen.

```go
client, err := gateway.Connect(ctx, "http://localhost:9291/lab", gateway.WithAPIKey(os.Getenv("LAB_API_KEY")))
var countries []domain.Country
json.Unmarshal(text, &countries)
client.Execute(ctx, "Countries.bulkInsert().include(p => p.states)", countries, nil)
query := "Countries.filter(p => p.iso3 == 'ARG').include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C')))"
result, err := gateway.ExecuteInto[[]domain.Country](ctx, client, query, nil, nil)
```

## 02 Queries {#queries}

[labs/go/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/02-queries): Abfragen als Text
mit include, sort, page, map, Aggregaten und Variablen, in das Modell oder einen Typ des Programms gelesen.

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

[labs/go/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository): die
Repositories von `dgw build`: ein Land mit seinen Staaten einfügen, lesen, aktualisieren, löschen.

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
eine Abfrage des Repositorys über ihre Klauseln: filter, include, map, sort; insert, first und delete damit.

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

[labs/go/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction): mehrere
Schreibvorgänge in einem λORM-Skript, das das Gateway in einer Transaktion ausführt; ein Skript, das nach seinem Insert
wirft, hinterlässt nichts. Das Gateway hat `scripts: { enabled: true }`.

```go
const insertAndRename = `
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
`
committed, err := gateway.ExecuteScriptInto[[]domain.Country](ctx, client, insertAndRename, map[string]any{"country": country}, nil)
```

Die interaktiven Transaktionen, über mehrere Aufrufe, stehen in [Transaktionen](Transactions.md).

## 06 Typed query {#typed-query}

[labs/go/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query): `dgw build`
schreibt auch `metamodel.go` (`QCountry`, `QState`); typisierte Abfragen mit filter, map und sort, gelesen mit
`TypedList`, ein Include mit eigenen Klauseln, ein having mit `query.Count()`, und `DeleteAll`. Jede Abfrage gibt ihren
Text aus: Ihre Werte sind Variablen (`_v1`, `_v2`…).

```go
byLetter := gateway.Typed(countries.Repository, domain.NewQCountry).
	Filter(func(p domain.QCountry) query.Condition { return p.Name.StartsWith("A") }).
	Map(func(p domain.QCountry) query.Projection { return query.Project("country", p.Name).And("code", p.Iso3) }).
	Sort(func(p domain.QCountry) query.Expr { return p.Name })
fmt.Println(byLetter.Text(), byLetter.Values())
rows, err := gateway.TypedList[row](ctx, byLetter)
```

## 10 Fetch and read {#fetch}

[labs/go/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch): Die Anwendung
administriert das Gateway mit dem Paket `admin`: eine Sitzung mit dem API-Schlüssel, was λORM aus der Datenbank liest
(`Structure`: Tabellen, Spalten, Schlüssel, Relationen), in `mappings.json` geschrieben, und die Unterschiede zwischen
Datenbank und Schema (`fetch` als Job).

```go
client, err := admin.New("http://localhost:9292")
client.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "lab"})
defer client.Logout(ctx)
structure, err := client.Structure(ctx, "lab", "", "")
job, err := client.Command(ctx, "lab", "fetch", admin.CommandRequest{}, admin.RunRequest{})
```

## 11 Pull {#pull}

[labs/go/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull): `pull` aus der
Anwendung: seine Vorschau (der Diff der `lambdaORM.yaml`) und sein Job; das Gateway schreibt die `lambdaORM.yaml` und
behält ihre Kommentare, und ein `fetch` danach findet keine Unterschiede.

```go
preview, err := client.Preview(ctx, "lab", "pull", admin.CommandRequest{})
job, err := client.Command(ctx, "lab", "pull", admin.CommandRequest{}, admin.RunRequest{})
```

## 12 Introspect {#introspect}

[labs/go/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect): `introspect`
aus der Anwendung: die Entitäten der Daten von `countries.json` im Schema, und ihre Tabellen.

```go
request := admin.CommandRequest{Data: data, Name: "Countries"}
preview, err := client.Preview(ctx, "lab", "introspect", request)   // der Diff, die Zeilen pro Entität, die Anweisungen
job, err := client.Command(ctx, "lab", "introspect", request, admin.RunRequest{})
```

## 13 Incorporate {#incorporate}

[labs/go/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate):
`incorporate`: die Entitäten der Daten im Schema, ihre Tabellen und die Daten; dann liest eine Abfrage des Clients sie
mit ihren Relationen.

```go
job, err := client.Command(ctx, "lab", "incorporate", admin.CommandRequest{Data: data, Name: "Countries"}, admin.RunRequest{})
gw, err := gateway.Connect(ctx, "http://localhost:9291/lab", gateway.WithAPIKey(os.Getenv("LAB_API_KEY")))
argentina, err := gw.Execute(ctx, "Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
	map[string]any{"name": "Argentina"}, nil)
```

Die Labs aller Clients und von `dgw`: [Labs](../../labs/index.md).
