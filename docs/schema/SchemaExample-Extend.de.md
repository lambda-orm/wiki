# Erweitern {#extend}

Diese Seite zeigt, wie Definitionen mit dem Schlüssel `extends` wiederverwendet werden.

Mit `extends` erbt ein Element des Schemas die Definition eines anderen. Enums, Entitäten, Mappings und Entitäts-Mappings können erweitert werden.

## Entität erweitern {#extend-entity}

In diesem Schema erweitern die Entitäten `Countries` und `States` die abstrakte Entität `Positions`, sodass beide die Eigenschaften `latitude` und `longitude` erhalten.
Eine Entität muss nicht abstrakt sein, um erweitert zu werden; eine abstrakte Entität dient nur als Basis und hat keine Tabelle.

![Schema](images/schema2.svg)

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

## Mehrere Basen und domain.abstracts {#several-bases-and-domainabstracts}

Seit `@lambdaorm/lib` 5.0.0 können die abstrakten Entitäten in `domain.abstracts` stehen, und eine Entität kann mehrere
davon erweitern. Hier übernimmt `Areas` die Auditierung von `Audited` und den Ort von `Located` und gibt nur das
`target` der geerbten Beziehung `location` an:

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

Im vervollständigten Schema (`orm.state.getSchemaDomain()`) behält `Areas` sein `extends`, die geerbten Eigenschaften
kommen zuerst, jede geerbte Eigenschaft und Beziehung sagt, woher sie kommt, und die Beziehung `location` behält das
`weak` von `Located`. Die abstrakten Entitäten bleiben in `domain.abstracts` (gekürzt):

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

Die Regeln (Schlüssel, Constraints, Indizes, die Reihenfolge der Basen) stehen in
[Abstract und extends in der Entität](SchemaDefinition.md#abstract-and-extends-in-entity).

Zwei Basen, die eine Eigenschaft oder eine Beziehung mit demselben Namen und einer anderen Definition liefern, sind ein
Fehler (`entity Customers: property note comes from two bases…`), es sei denn, die Entität gibt sie erneut an; dieselbe
über zwei Basen (beide erweitern `Audited`) ist keiner. Die abstrakten Entitäten von `domain.abstracts` haben keine
Tabelle: `push` erstellt nur die Tabellen der Entitäten.

## Mappings erweitern {#extend-mappings}

Mappings und Entitäts-Mappings werden auf dieselbe Weise erweitert. Siehe [Abstract und extends im Entitäts-Mapping](SchemaDefinition.md#abstract-and-extends-in-entity-mapping) sowie das Mapping `mongoDb`, das das Mapping `default` erweitert, im [Listener-Beispiel](SchemaExample-Listener.md#listener-example).

Eine Entität eines Mappings übernimmt das Mapping der Abstracts, die ihre Entität erweitert, in derselben Reihenfolge wie
in der Domäne, und ein Mapping kann mehrere Mappings erweitern (`extends` ist ein Name oder eine Liste): die Entitäten
jedes einzelnen, der Reihe nach; die eigenen haben Vorrang, danach die des ersten. Ein fehlendes Mapping oder ein Zyklus
ist ein Fehler, der das Mapping nennt.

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

Die Tabelle `customers` des Mappings `crm` hat die Spalten `addr_street`, `addr_city`, `lat`, `lng`, `id` und `name`.
Was die Entität eines Mappings über eine geerbte Eigenschaft angibt (`{ name: street, mapping: cust_street }`), hat
Vorrang; der Rest des Mappings des Abstracts bleibt erhalten.

### Ein Mapping mit den Abstracts {#a-mapping-with-the-abstracts}

Die Spalten der Abstracts lassen sich einmal schreiben, in einem Mapping, das die anderen erweitern. Das Mapping
`postgres` hat nur `Audited`, daher nutzt es keine Quelle; `catalog` erweitert es. In `catalog` erhält `Brands`
`created_at` und `created_by`, obwohl `Catalog`, das Abstract zwischen `Brands` und `Audited`, keine Entität im Mapping
hat (seit `@lambdaorm/base` 6.2.0). Das Mapping `documents` (zum Beispiel eine MongoDB) erweitert `postgres` nicht:
`Quotes` behält `createdAt` und `createdBy`, die Namen der Eigenschaften.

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

## Labs {#labs}

- [CLI – extend model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model)
