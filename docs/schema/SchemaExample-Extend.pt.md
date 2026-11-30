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

## Estender mapeamentos {#extend-mappings}

Mapeamentos e mapeamentos de entidade são estendidos da mesma forma. Veja [Abstract e extends no mapeamento de entidade](SchemaDefinition.md#abstract-and-extends-in-entity-mapping), e o mapeamento `mongoDb`, que estende o mapeamento `default`, no [exemplo de Listener](SchemaExample-Listener.md#listener-example).

## Laboratórios {#labs}

- [CLI - estender o modelo](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/cli/02-extend-model)
