# Uso del esquema {#schema-use}

Esta página muestra cómo escribir un esquema sencillo en YAML o JSON, cómo generar a partir de él el modelo y los repositorios con dgw, y cómo lo carga el gateway para que una aplicación lo use.

## Ejemplo de configuración sencilla {#simple-configuration-example}

El mismo esquema, con una entidad mapeada a la tabla `TBL_COUNTRIES` de una base de datos MySQL, escrito en YAML y en JSON.

**Configuración en YAML:**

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

**Configuración en JSON:**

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

## Generar el código fuente {#build-source-code}

Cuando se crea o cambia el esquema, el modelo y los repositorios se generan con `dgw build`: el gateway genera el código
del esquema que sirve, y dgw lo escribe en la carpeta de `--out` (ver [dgw](../clients/cli/index.md)).

```sh
dgw build --out src/domain              # Node: model.ts and a repository per entity
dgw build -l java --out src/main/java   # or go, csharp, kotlin, python, rust
```

`-m` genera solo el modelo y `-r` solo los repositorios; por defecto se generan ambos. `--write` los deja además en la
carpeta `src` del workspace (ver [Rutas](SchemaDefinition-Infrastructure.md#paths)).

Para Node, el archivo del modelo, `model.ts`, tiene una clase, una interfaz de consulta y un queryable por cada entidad:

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

Se genera un archivo de repositorio por cada entidad, por ejemplo `repositoryCountry.ts`, para el [cliente de Node](../clients/node/index.md). Agregue en él su propio código:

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

Con `--view <name>`, `build` genera el modelo y los repositorios de esa [vista](Views.md), o de un [rol](Roles.md) con `--view <view>.<role>`: solo sus entidades y propiedades, y repositorios que la usan.
Cuando los proyectos del esquema tienen [consultas](SchemaDefinition-Application.md#queries), `build` también escribe `queries.ts`, con una clase por namespace, el tipo del resultado de cada consulta y un método que la ejecuta (ver [Consultas tipadas](../usage/TypedQueries.md)).

## Establecer el esquema {#set-schema}

El [Data Gateway](../index.md) carga el esquema desde un workspace: una carpeta con su `lambdaORM.yaml` (y su `.env`,
`orm_state`, proyectos y datos), nombrada en su [configuración](../data-gateway/Configuration.md) y publicada en una
ruta:

```yaml
# data-gateway.config.yaml
orm:
  schemas:
    - path: countries                 # the route of the schema: http://localhost:8080/countries
      workspace: /workspace/countries # the folder of its lambdaORM.yaml
```

Una aplicación no carga el esquema: se conecta a la ruta del esquema con un [cliente](../clients/index.md) y ejecuta
allí sus consultas. En este ejemplo se ejecuta una consulta con el cliente de Node:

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
