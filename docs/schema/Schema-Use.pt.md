# Uso do esquema {#schema-use}

Esta página mostra como escrever um esquema simples em YAML ou JSON, como gerar a partir dele o modelo e os repositórios com o dgw, e como o gateway o carrega para que uma aplicação o use.

## Exemplo de configuração simples {#simple-configuration-example}

O mesmo esquema, com uma entidade mapeada para a tabela `TBL_COUNTRIES` de um banco de dados MySQL, escrito em YAML e em JSON.

**Configuração em YAML:**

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

**Configuração em JSON:**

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

## Gerar o código-fonte {#build-source-code}

Quando o esquema é criado ou alterado, o modelo e os repositórios são gerados com `dgw build`: o gateway gera o código
do esquema que serve, e o dgw o grava na pasta de `--out` (veja [dgw](../clients/cli/index.md)).

```sh
dgw build --out src/domain              # Node: model.ts and a repository per entity
dgw build -l java --out src/main/java   # or go, csharp, kotlin, python, rust
```

`-m` gera só o modelo e `-r` só os repositórios; por padrão os dois são gerados. `--write` também os deixa na pasta
`src` do workspace (veja [Caminhos](SchemaDefinition-Infrastructure.md#paths)).

Para Node, o arquivo do modelo, `model.ts`, tem uma classe, uma interface de consulta e um queryable para cada entidade:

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

É gerado um arquivo de repositório para cada entidade, por exemplo `repositoryCountry.ts`, para o [cliente de Node](../clients/node/index.md). Adicione nele o seu próprio código:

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

Com `--view <name>`, o `build` gera o modelo e os repositórios dessa [view](Views.md), ou de um [papel](Roles.md) com `--view <view>.<role>`: só as suas entidades e propriedades, e repositórios que a usam.
Quando os projetos do esquema têm [consultas](SchemaDefinition-Application.md#queries), o `build` também grava `queries.ts`, com uma classe por namespace, o tipo do resultado de cada consulta e um método que a executa (veja [Consultas tipadas](../usage/TypedQueries.md)).

## Definir o esquema {#set-schema}

O [Data Gateway](../index.md) carrega o esquema a partir de um workspace: uma pasta com o seu `lambdaORM.yaml` (e o seu
`.env`, `orm_state`, projetos e dados), indicada na sua [configuração](../data-gateway/Configuration.md) e publicada em
uma rota:

```yaml
# data-gateway.config.yaml
orm:
  schemas:
    - path: countries                 # the route of the schema: http://localhost:8080/countries
      workspace: /workspace/countries # the folder of its lambdaORM.yaml
```

Uma aplicação não carrega o esquema: ela se conecta à rota do esquema com um [cliente](../clients/index.md) e executa
ali as suas consultas. Neste exemplo uma consulta é executada com o cliente de Node:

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
