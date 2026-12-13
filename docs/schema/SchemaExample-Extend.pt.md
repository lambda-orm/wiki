# Extend {#extend}

Esta página mostra como reutilizar definições com a chave `extends`.

Com `extends`, um elemento do esquema herda a definição de outro. Enums, entidades, mapeamentos e mapeamentos de entidade podem ser estendidos.

## Estender uma entidade {#extend-entity}

Neste esquema, as entidades `Countries` e `States` estendem a entidade abstrata `Positions`, então ambas recebem as propriedades `latitude` e `longitude`.
Uma entidade não precisa ser abstrata para ser estendida; uma entidade abstrata é apenas uma base e não tem tabela.

![esquema](images/schema2.svg)

```yaml
domain:
  entities:
    - name: Positions
      abstract: true
      properties:
        - name: latitude
          length: 16
        - name: longitude
          length: 16
    - name: Countries
      extends: Positions
      primaryKey: ["iso3"]
      uniqueKey: ["name"]
      properties:
        - name: name
          required: true
        - name: iso3
          length: 3
          required: true
      relations:
        - name: states
          type: manyToOne
          composite: true
          from: iso3
          entity: States
          to: countryCode
    - name: States
      extends: Positions
      primaryKey: ["id"]
      uniqueKey: ["countryCode", "name"]
      properties:
        - name: id
          type: integer
          required: true
        - name: name
          required: true
        - name: countryCode
          required: true
          length: 3
      relations:
        - name: country
          from: countryCode
          entity: Countries
          to: iso3
infrastructure:          
  sources:
    - name: source1
      dialect: MySQL
      connection:
        host: localhost
        port: 3306
        user: test
        password: test
        database: test
```

## Várias bases e domain.abstracts {#several-bases-and-domainabstracts}

Desde `@lambdaorm/lib` 5.0.0, as entidades abstratas podem ir em `domain.abstracts`, e uma entidade pode estender
várias. Aqui `Areas` toma a auditoria de `Audited` e a localização de `Located`, e só diz o `target` da relação
herdada `location`:

```yaml
domain:
  abstracts:
    - name: Audited
      properties:
        - { name: createdAt, type: dateTime }
        - { name: updatedAt, type: dateTime }
    - name: Located
      properties:
        - { name: locationId, type: integer, required: true }
      relations:
        - { name: location, from: locationId, entity: Locations, to: id, weak: true }
  entities:
    - name: Locations
      primaryKey: [id]
      properties:
        - { name: id, type: integer, required: true }
        - { name: name }
    - name: Areas
      extends: [Audited, Located]
      primaryKey: [id]
      properties:
        - { name: id, type: integer, required: true }
        - { name: name }
      relations:
        - { name: location, target: areas }
```

No schema completado (`orm.state.getSchemaDomain()`), `Areas` mantém seu `extends`, as propriedades herdadas vêm
primeiro, cada propriedade e relação herdada diz de onde vem, e a relação `location` mantém o `weak` de `Located`. As
entidades abstratas ficam em `domain.abstracts` (resumido):

```yaml
domain:
  entities:
    - name: Areas
      extends: [Audited, Located]
      properties:
        - name: createdAt
          inheritedFrom: Audited
        - name: updatedAt
          inheritedFrom: Audited
        - name: locationId
          inheritedFrom: Located
        - name: id
        - name: name
      relations:
        - name: location
          entity: Locations
          weak: true
          target: areas
          inheritedFrom: Located
    # ...
  abstracts:
    - name: Audited
    - name: Located
```

As regras (chaves, constraints, índices, a ordem das bases) estão em
[Abstract e extends na entidade](SchemaDefinition.md#abstract-and-extends-in-entity).

Duas bases que dão uma propriedade ou uma relação com o mesmo nome e uma definição diferente são um erro
(`entity Customers: property note comes from two bases…`), a menos que a entidade a declare de novo; a mesma através de
duas bases (ambas estendem `Audited`) não é. As entidades abstratas de `domain.abstracts` não têm tabela: o `push` cria
apenas as tabelas das entidades.

## Estender mapeamentos {#extend-mappings}

Mapeamentos e mapeamentos de entidade são estendidos da mesma forma. Veja [Abstract e extends no mapeamento de entidade](SchemaDefinition.md#abstract-and-extends-in-entity-mapping), e o mapeamento `mongoDb`, que estende o mapeamento `default`, no [exemplo de Listener](SchemaExample-Listener.md#listener-example).

Uma entidade de um mapeamento recebe o mapeamento dos abstracts que a sua entidade estende, na mesma ordem do domínio, e
um mapeamento pode estender vários mapeamentos (`extends` é um nome ou uma lista): as entidades de cada um, em ordem; as
suas próprias prevalecem, depois as do primeiro. Um mapeamento inexistente ou um ciclo é um erro que nomeia o mapeamento.

```yaml
domain:
  abstracts:
    - name: Address
      properties: [{ name: street, length: 100 }, { name: city, length: 50 }]
    - name: Coordinates
      properties: [{ name: latitude, type: decimal }, { name: longitude, type: decimal }]
  entities:
    - name: Customers
      extends: [Address, Coordinates]
      primaryKey: [id]
      properties: [{ name: id, type: integer }, { name: name, length: 80 }]
infrastructure:
  mappings:
    - name: postal
      entities: [{ name: Address, properties: [{ name: street, mapping: addr_street }, { name: city, mapping: addr_city }] }]
    - name: geo
      entities: [{ name: Coordinates, properties: [{ name: latitude, mapping: lat }, { name: longitude, mapping: lng }] }]
    - name: crm
      extends: [postal, geo]
      entities: [{ name: Customers, mapping: customers }]
```

A tabela `customers` do mapeamento `crm` tem as colunas `addr_street`, `addr_city`, `lat`, `lng`, `id` e `name`.
O que a entidade de um mapeamento diz de uma propriedade herdada (`{ name: street, mapping: cust_street }`) prevalece; o
resto do mapeamento do abstract permanece.

### Um mapeamento com as abstratas {#a-mapping-with-the-abstracts}

As colunas das abstratas podem ser escritas uma única vez, em um mapeamento que os outros estendem. O mapeamento
`postgres` tem apenas `Audited`, então nenhuma fonte o usa; `catalog` o estende. Em `catalog`, `Brands` recebe
`created_at` e `created_by` embora `Catalog`, a abstrata entre `Brands` e `Audited`, não tenha entidade no mapeamento
(desde `@lambdaorm/base` 6.2.0). O mapeamento `documents` (um MongoDB, por exemplo) não estende `postgres`: `Quotes`
mantém `createdAt` e `createdBy`, os nomes das propriedades.

```yaml
domain:
  abstracts:
    - name: Audited
      properties: [{ name: createdAt, type: dateTime }, { name: createdBy, length: 128 }]
    - name: Catalog
      extends: Audited
      properties: [{ name: code, length: 64 }]
  entities:
    - name: Brands
      extends: Catalog
      primaryKey: [code]
      properties: [{ name: title, length: 80 }]
    - name: Quotes
      extends: Audited
      primaryKey: [id]
      properties: [{ name: id, length: 36 }]
infrastructure:
  mappings:
    - name: postgres
      entities: [{ name: Audited, properties: [{ name: createdAt, mapping: created_at }, { name: createdBy, mapping: created_by }] }]
    - name: catalog
      extends: postgres
      entities: [{ name: Brands, mapping: cat_brands }]
    - name: documents
      entities: [{ name: Quotes, mapping: quotes, properties: [{ name: id, mapping: _id }] }]
```

## Laboratórios {#labs}

- [CLI - estender o modelo](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model)
