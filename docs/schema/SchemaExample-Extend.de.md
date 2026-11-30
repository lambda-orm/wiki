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

## Mappings erweitern {#extend-mappings}

Mappings und Entitäts-Mappings werden auf dieselbe Weise erweitert. Siehe [Abstract und extends im Entitäts-Mapping](SchemaDefinition.md#abstract-and-extends-in-entity-mapping) sowie das Mapping `mongoDb`, das das Mapping `default` erweitert, im [Listener-Beispiel](SchemaExample-Listener.md#listener-example).

## Labs {#labs}

- [CLI – extend model](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/cli/02-extend-model)
