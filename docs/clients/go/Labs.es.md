# Labs {#labs}

Los [labs de Go](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go) del repositorio
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) construyen, paso a paso, una pequeña aplicación de Go
sobre el Data Gateway con este cliente. Cada README tiene cada archivo a crear y cada comando a ejecutar.

| Lab | Qué muestra | Base de datos |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l go`, un bulk insert con relaciones, una consulta en el modelo | PostgreSQL |
| [02 Queries](#queries) | consultas como texto: include, sort, page, map, agregados, variables | PostgreSQL |
| [03 Repository](#repository) | los repositorios que escribe `dgw build`: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | las consultas de un repositorio por sus cláusulas | PostgreSQL |
| [05 Transaction](#transaction) | varias escrituras en un script; un script que falla no deja nada | PostgreSQL |
| [06 Typed query](#typed-query) | el metamodelo `QCountry`, valores como variables, having | PostgreSQL |
| [10 Fetch and read](#fetch) | el paquete `admin`: la estructura de una base de datos, `fetch` como job | MariaDB |
| [11 Pull](#pull) | `pull` desde la aplicación: su vista previa y su job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: las entidades de unos datos en el esquema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: las entidades, sus tablas y los datos | MariaDB |

## Qué necesitan {#requirements}

- Go 1.22 o posterior, Docker con compose, y [`dgw`](../cli/index.md):

  ```sh
  go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
  export PATH="$PATH:$(go env GOPATH)/bin"
  ```

- El gateway 9.3.0 o posterior y client-go 0.8.0 o posterior; la consulta tipada (06), el gateway 9.6.0 y client-go
  0.10.0.

## Cómo se arma cada lab {#setup}

Cada lab es una carpeta `lab` con un módulo de Go (`go mod init lab`, `go get github.com/lambda-orm/data-gateway/packages/client-go@latest`)
y cuatro archivos:

- `.env`: las variables de la base de datos, la conexión de la fuente (`CNN_POSTGRES` o `CNN_MARIADB`) y la API key de
  la aplicación, `LAB_API_KEY=lab-local-api-key`.
- `lambdaORM.yaml`: el esquema; en 01–06 las entidades `Countries` y `States` con `paths.domain: countries/domain`, en
  10–13 solo una fuente (el dominio empieza vacío).
- `data-gateway.config.yaml`: el gateway sirve el esquema `lab` desde `/workspace/lab`; un usuario `lab` con el rol
  `lab.default.owner` y la clave de `LAB_API_KEY`; `http` en 9291 y `management` en 9292 (05 añade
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

- `docker-compose.yaml`: la base de datos (sin puerto publicado) y `flaviorita/data-gateway:latest`, con la
  configuración en `/config/data-gateway.config.yaml` y el `lambdaORM.yaml`, el `.env` y `orm_state` montados en
  `/workspace/lab`.

Los labs 01–06 preparan el esquema con `dgw` y ejecutan la aplicación:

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

Los labs 10–13 no necesitan `dgw`: la propia aplicación administra el gateway con el paquete `admin`. 10 y 11 cargan
primero Northwind en MariaDB (`northwind-mysql.sql`, con `docker exec -i lab-mariadb mariadb …`); 12 y 13 descargan
`countries.json`. Luego `go run .` y `docker compose down`.

## 01 Basic {#basic}

[labs/go/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic): `dgw build -l go`
genera `model.go` y los repositorios; la aplicación lee `data.json` en el modelo, inserta los países con sus estados
y consulta los estados de Argentina que empiezan con C.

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
texto con include, sort, page, map, agregados y variables, leídas en el modelo o en un tipo del programa.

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

[labs/go/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository): los
repositorios de `dgw build`: insertar un país con sus estados, leerlo, actualizarlo, borrarlo.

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
una consulta del repositorio por sus cláusulas: filter, include, map, sort; insert, first y delete con ella.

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

[labs/go/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction): varias
escrituras en un script de λORM, que el gateway ejecuta en una transacción; un script que lanza un error después de su
insert no deja nada escrito. El gateway tiene `scripts: { enabled: true }`.

```go
const insertAndRename = `
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
`
committed, err := gateway.ExecuteScriptInto[[]domain.Country](ctx, client, insertAndRename, map[string]any{"country": country}, nil)
```

Las transacciones interactivas, entre llamadas, están en [Transacciones](Transactions.md).

## 06 Typed query {#typed-query}

[labs/go/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query): `dgw build`
escribe también `metamodel.go` (`QCountry`, `QState`); consultas tipadas con filter, map y sort leídas con
`TypedList`, un include con sus propias cláusulas, un having con `query.Count()`, y `DeleteAll`. Cada consulta imprime
su texto: sus valores son variables (`_v1`, `_v2`…).

```go
byLetter := gateway.Typed(countries.Repository, domain.NewQCountry).
	Filter(func(p domain.QCountry) query.Condition { return p.Name.StartsWith("A") }).
	Map(func(p domain.QCountry) query.Projection { return query.Project("country", p.Name).And("code", p.Iso3) }).
	Sort(func(p domain.QCountry) query.Expr { return p.Name })
fmt.Println(byLetter.Text(), byLetter.Values())
rows, err := gateway.TypedList[row](ctx, byLetter)
```

## 10 Fetch and read {#fetch}

[labs/go/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch): la aplicación
administra el gateway con el paquete `admin`: una sesión con la API key, lo que λORM lee de la base de datos
(`Structure`: tablas, columnas, claves, relaciones) escrito en `mappings.json`, y las diferencias entre la base de datos
y el esquema (`fetch` como job).

```go
client, err := admin.New("http://localhost:9292")
client.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "lab"})
defer client.Logout(ctx)
structure, err := client.Structure(ctx, "lab", "", "")
job, err := client.Command(ctx, "lab", "fetch", admin.CommandRequest{}, admin.RunRequest{})
```

## 11 Pull {#pull}

[labs/go/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull): `pull` desde la
aplicación: su vista previa (el diff del `lambdaORM.yaml`) y su job; el gateway escribe el `lambdaORM.yaml`,
conservando sus comentarios, y un `fetch` posterior no encuentra diferencias.

```go
preview, err := client.Preview(ctx, "lab", "pull", admin.CommandRequest{})
job, err := client.Command(ctx, "lab", "pull", admin.CommandRequest{}, admin.RunRequest{})
```

## 12 Introspect {#introspect}

[labs/go/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect): `introspect`
desde la aplicación: las entidades de los datos de `countries.json` en el esquema, y sus tablas.

```go
request := admin.CommandRequest{Data: data, Name: "Countries"}
preview, err := client.Preview(ctx, "lab", "introspect", request)   // el diff, las filas por entidad, las sentencias
job, err := client.Command(ctx, "lab", "introspect", request, admin.RunRequest{})
```

## 13 Incorporate {#incorporate}

[labs/go/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate):
`incorporate`: las entidades de los datos en el esquema, sus tablas y los datos; luego una consulta del cliente los lee
con sus relaciones.

```go
job, err := client.Command(ctx, "lab", "incorporate", admin.CommandRequest{Data: data, Name: "Countries"}, admin.RunRequest{})
gw, err := gateway.Connect(ctx, "http://localhost:9291/lab", gateway.WithAPIKey(os.Getenv("LAB_API_KEY")))
argentina, err := gw.Execute(ctx, "Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
	map[string]any{"name": "Argentina"}, nil)
```

Los labs de todos los clientes y de `dgw`: [Labs](../../labs/index.md).
