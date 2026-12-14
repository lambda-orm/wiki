# Typisierte Abfragen {#typed-queries}

Eine Abfrage ist ein λORM-Text, muss aber nicht als Text geschrieben werden. Über ein Data Gateway gibt es zwei Wege,
die Abfragen einer Anwendung vom Compiler prüfen zu lassen:

- die **typisierten Abfragen eines Repositorys**: mit dem Modell oder dem Metamodell einer Entität gebaut, das
  [`dgw build`](../clients/cli/index.md) für jede Sprache schreibt;
- die **benannten Abfragen** eines Projekts des Schemas: Das Gateway führt sie beim Namen aus, und `dgw build` schreibt
  für Node.js den Typ ihres Ergebnisses und eine typisierte Funktion für jede.

## Typisierte Abfragen eines Repositorys {#typed-queries-of-a-repository}

In Node.js sind die Lambdas des `query()` eines Repositorys durch das Modell von `dgw build` typisiert (`QryCountry`,
`QryState`): Der Compiler prüft jede Eigenschaft. Ein Lambda wird als sein Text gesendet, daher sind die Namen darin,
die nicht zur Entität gehören (`letter`, `minimum`), λORM-Variablen: Ihre Werte gehen in die Daten von `execute`, nie
in den Text.

```typescript
import { connect, count, desc } from '@lambdaorm/data-gateway-client-node'
import { CountryRepository } from './countries/domain/repositoryCountry'
import { StateRepository } from './countries/domain/repositoryState'

declare const letter: string
declare const minimum: number

const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const countries = new CountryRepository(client)
const states = new StateRepository(client)

const byLetter = countries.query()
	.filter(p => p.name.startsWith(letter))
	.map(p => ({ country: p.name, code: p.iso3 }))
	.sort(p => p.country)
console.log(byLetter.normalize())            // its text of λORM, as the gateway receives it
const rows: { country: string, code: string }[] = await byLetter.execute({ letter: 'A' })

const totals = await states.query()
	.having(p => count(p.id) > minimum)
	.map(p => ({ country: p.country.name, states: count(p.id) }))
	.sort(p => desc(p.states))
	.execute({ minimum: 30 })
```

In Java schreibt `dgw build -l java` das Metamodell jeder Entität neben ihre Klasse (`QProduct.java`), und
`repository.query(QProduct::new)` baut damit die Abfrage. Jeder Wert, auf den es trifft, geht als Variable in die Daten:

```java
var expensive = products.query(QProduct::new)
	.filter(p -> p.price.gt(minPrice).and(p.category().name.eq("Beverages")))
	.include(p -> p.category())
	.sort(p -> Many.of(p.category().name, p.price.desc()))
	.page(1, 20)
	.list();
// Products.filter(p => p.price > _v1 && p.category.name == _v2).include(p => p.category)…
```

Die anderen Clients haben dasselbe, mit dem Metamodell, das `dgw build` für sie schreibt:
`products.Query(p => new QProduct(p))` in [C#](../clients/csharp/index.md), `gateway.Typed(repository, domain.NewQProduct)`
in [Go](../clients/go/index.md), das Metamodell mit den Operatoren der Sprache in [Python](../clients/python/index.md) und das Modul
`typed` in [Rust](../clients/rust/index.md). Die Ausdrücke sind nur die von λORM: Vergleiche, `and`, `or`, `not`, `in`,
`between`, die Funktionen für Texte, Zahlen und Datumswerte und die Aggregate. Die Metamodelle brauchen das Gateway 9.6
oder neuer.

## Benannte Abfragen {#named-queries}

Eine Abfrage kann ein Element eines [Projekts](../schema/SchemaDefinition-Application.md#queries) des Schemas sein, mit
einem Namen. Ein Client (oder ein KI-Agent) verwendet dann eine kuratierte Abfrage, statt eine eigene zu schreiben, und
sieht ihren Text nie:

```yaml
# projects/iot.yaml
name: Iot
content:
  - name: deviceWithType
    type: query
    description: a device with its type and category
    signature: Iot.deviceWithType(code:string)
    body: 'Devices.filter(p => p.code == code).include(p => p.deviceType.include(t => t.category))'
```

Sie werden beim Laden des Schemas geprüft: Der Name muss ein Bezeichner sein, einmalig in der Anwendung, und die
Abfrage muss kompilieren. Die `signature` gibt den [Namen](../schema/SchemaDefinition-Application.md#names) an, unter dem
sie aufgerufen wird (`Iot.deviceWithType`), und ihre Parameter, die die der Abfrage sein müssen und deren Typen
erhalten. Ohne Namespace oder ohne Signatur ist die Abfrage global: `deviceWithType`.

Das Gateway stellt sie beim Namen bereit ([benannte Abfragen](../data-gateway/Rest.md#named-queries)):

```sh
dgw queries                                  # the ones the credential can use, with their parameters and model
dgw query Iot.deviceWithType -v code=d1
curl -s -X POST http://localhost:9291/lab/queries/Iot.deviceWithType -H "Content-Type: application/json" \
  -H "X-Api-Key: $LAB_API_KEY" -d '{ "data": { "code": "d1" } }'
```

In den Clients `queries()` und `query(name, data, options)`.

### Ihre Typen in Node.js {#their-types-in-nodejs}

`dgw build` (die Sprache `node`) schreibt `queries.ts` neben `model.ts`: den Typ des Ergebnisses jeder Abfrage und eine
Klasse pro Namespace, deren Methoden sie auf der Verbindung zum Gateway ausführen. Die Datei wird bei jedem Build neu
geschrieben; mit `--view` sind die Typen die, die die [View](../schema/Views.md) (oder ihre [Rolle](../schema/Roles.md))
sieht.

```ts
/** a device with its type and category */
export interface IotDeviceWithType {
  code: string
  brand: string | null          // not required: it may have no value
  status: Status                // the enum of model.ts
  deviceType: {                 // an include of one row: it may be missing
    code: string
    category: { code: string; name: string } | null
  } | null
}
export interface IotDeviceWithTypeParams { code?: string }
/** The queries of the namespace Iot, with the type of their result */
export class IotQueries {
  constructor (client: DataGatewayClient, options?: QueryOptions)
  deviceWithType (params?: IotDeviceWithTypeParams): Promise<IotDeviceWithType[]>   // client.query("Iot.deviceWithType", …)
}
```

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'
import { IotQueries } from './domain/queries'

const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const queries = new IotQueries(client, { stage: 'default' })
const devices = await queries.deviceWithType({ code: 'd1' })   // IotDeviceWithType[]
```

Es gibt eine Klasse pro Namespace (`IotQueries`); die globalen Abfragen sind in `Queries`, und ihre Typen haben kein
Präfix (`DeviceWithType`). Wie die Typen gebildet werden:

- Eine Eigenschaft, die `required` oder Teil des Primärschlüssels ist, ist nie `null`; jedes andere Feld, auch
  berechnete, kann `null` sein.
- Eine Eigenschaft mit einer Enumeration der Domäne hat den Enum-Typ aus `model.ts`.
- Ein Include einer Zeile kann `null` sein; ein Include einer Liste ist ein Array, nie `null`.
- `json` ist `any` und `vector` ist `number[]`.

## Woher die Typen kommen {#where-the-types-come-from}

Die Typen kommen aus dem Modell einer Abfrage: für jedes Feld sein `name` und sein `type`, ob es immer einen Wert hat
(`required`), sein `enum` und die Felder der Includes in `children` (der Typ einer Liste endet auf `[]`). Jeder Client
liefert es mit `model(query)` und seine Parameter mit `parameters(query)`, und `dgw model` und `dgw parameters` geben sie
aus. Siehe [Abfrage-Metadaten](../queries/Metadata.md).

## Labs {#labs}

`06-typed-query` jedes Clients: die Abfragen eines Repositorys mit dem Modell oder dem Metamodell geschrieben, vom
Compiler geprüft, mit Includes mit eigenen Klauseln, Aggregaten mit having und Löschvorgängen. Zum Beispiel
[node/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query),
[java/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query) und
[python/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query).
