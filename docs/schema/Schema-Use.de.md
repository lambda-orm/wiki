# Verwendung des Schemas {#schema-use}

Diese Seite zeigt, wie Sie ein einfaches Schema in YAML oder JSON schreiben, wie Sie daraus mit dgw das Modell und die Repositories generieren und wie das Gateway es lädt, damit eine Anwendung es verwenden kann.

## Einfaches Konfigurationsbeispiel {#simple-configuration-example}

Dasselbe Schema, mit einer Entität, die auf die Tabelle `TBL_COUNTRIES` einer MySQL-Datenbank abgebildet wird, in YAML und in JSON geschrieben.

**Konfiguration in YAML:**

```yaml
domain:
  entities:
    - name: Countries
      primaryKey: ["iso3"]
      uniqueKey: ["name"]
      properties:
        - name: name
          required: true
        - name: iso3
          length: 3
          required: true
infrastructure:
  mappings:
    - name: mapping1
      entities:
        - name: Countries
          mapping: TBL_COUNTRIES
          properties:
            - name: iso3
              mapping: ISO3
            - name: name
              mapping: NAME
  sources:
    - name: source1
      dialect: MySQL
      mapping: mapping1
      connection: ${CNN_MYSQL}
```

**Konfiguration in JSON:**

```json
{
  "domain": {
    "entities": [
      {
        "name": "Countries",
        "primaryKey": ["iso3"],
        "uniqueKey": ["name"],
        "properties": [
          { "name": "iso3", "required": true, "type": "string", "length": 3 },
          { "name": "name", "required": true, "type": "string" }
        ]
      }
    ]
  },
  "infrastructure": {
    "mappings": [
      {
        "name": "mapping1",
        "entities": [
          {
            "name": "Countries",
            "mapping": "TBL_COUNTRIES",
            "properties": [
              { "name": "iso3", "mapping": "ISO3" },
              { "name": "name", "mapping": "NAME" }
            ]
          }
        ]
      }
    ],
    "sources": [
      {
        "name": "source1",
        "mapping": "mapping1",
        "dialect": "MySQL",
        "connection": "${CNN_MYSQL}"
      }
    ]
  }
}
```

## Quellcode generieren {#build-source-code}

Wenn das Schema erstellt oder geändert wird, werden das Modell und die Repositories mit `dgw build` generiert: Das
Gateway erzeugt den Code des Schemas, das es bereitstellt, und dgw schreibt ihn in den Ordner von `--out` (siehe
[dgw](../clients/cli/index.md)).

```sh
dgw build --out src/domain              # Node: model.ts and a repository per entity
dgw build -l java --out src/main/java   # or go, csharp, kotlin, python, rust
```

`-m` generiert nur das Modell und `-r` nur die Repositories; standardmäßig werden beide generiert. `--write` legt sie
außerdem im Ordner `src` des Workspace ab (siehe [Pfade](SchemaDefinition-Infrastructure.md#paths)).

Für Node enthält die Modelldatei `model.ts` für jede Entität eine Klasse, ein Abfrage-Interface und ein Queryable:

```typescript
export class Country {
	iso3?: string
	name?: string
}
export interface QryCountry {
	iso3: string
	name: string
}
export let Countries: Queryable<QryCountry>
```

Für jede Entität wird eine Repository-Datei generiert, zum Beispiel `repositoryCountry.ts`, für den [Node-Client](../clients/node/index.md). Fügen Sie dort Ihren eigenen Code hinzu:

```typescript
import { Repository, DataGatewayClient, RepositoryOptions } from '@lambdaorm/data-gateway-client-node'
import { Country, QryCountry } from './model'
export class CountryRepository extends Repository<Country, QryCountry> {
	constructor (client: DataGatewayClient, options: RepositoryOptions = {}) {
		super('Countries', client, options)
	}
	// Add your code here
}
```

Mit `--view <name>` generiert `build` das Modell und die Repositories dieser [View](Views.md) oder mit `--view <view>.<role>` die einer [Rolle](Roles.md): nur ihre Entitäten und Eigenschaften und Repositories, die sie verwenden.
Wenn die Projekte des Schemas [Abfragen](SchemaDefinition-Application.md#queries) haben, schreibt `build` außerdem `queries.ts` mit einer Klasse pro Namespace, dem Typ des Ergebnisses jeder Abfrage und einer Methode, die sie ausführt (siehe [Typisierte Abfragen](../usage/TypedQueries.md)).

## Schema festlegen {#set-schema}

Das [Data Gateway](../index.md) lädt das Schema aus einem Workspace: einem Ordner mit seiner `lambdaORM.yaml` (und
seiner `.env`, `orm_state`, Projekten und Daten), der in seiner [Konfiguration](../data-gateway/Configuration.md)
genannt und unter einer Route veröffentlicht wird:

```yaml
# data-gateway.config.yaml
orm:
  schemas:
    - path: countries                 # the route of the schema: http://localhost:8080/countries
      workspace: /workspace/countries # the folder of its lambdaORM.yaml
```

Eine Anwendung lädt das Schema nicht: Sie verbindet sich mit einem [Client](../clients/index.md) mit der Route des
Schemas und führt dort ihre Abfragen aus. In diesem Beispiel wird eine Abfrage mit dem Node-Client ausgeführt:

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'
(async () => {
	const gateway = await connect('http://localhost:8080/countries', { apiKey: process.env.GATEWAY_KEY })
	try {
		const countries = await gateway.execute(`Countries.map(p=>{name:p.name,code:p.iso3})
                                                  .sort(p=> desc(p.name))
                                                  .page(1,10)`)
		console.log(countries)
	} catch (error) {
		console.log(error)
	} finally {
		await gateway.close()
	}
})()
```
