# Extend {#extend}

Esta página muestra cómo reutilizar definiciones con la clave `extends`.

Con `extends`, un elemento del esquema hereda la definición de otro. Se pueden extender enums, entidades, mappings y mappings de entidad.

## Extender una entidad {#extend-entity}

En este esquema, las entidades `Countries` y `States` extienden la entidad abstracta `Positions`, así que ambas obtienen las propiedades `latitude` y `longitude`.
No hace falta que una entidad sea abstracta para poder extenderla; una entidad abstracta es solo una base y no tiene tabla.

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

## Varias bases y domain.abstracts {#several-bases-and-domainabstracts}

Desde `@lambdaorm/lib` 5.0.0, las entidades abstractas pueden ir en `domain.abstracts`, y una entidad puede extender
varias. Aquí `Areas` toma la auditoría de `Audited` y la ubicación de `Located`, y solo dice el `target` de la relación
heredada `location`:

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

En el schema completado (`orm.state.getSchemaDomain()`), `Areas` conserva su `extends`, las propiedades heredadas van
primero, cada propiedad y relación heredada dice de dónde viene, y la relación `location` conserva el `weak` de
`Located`. Las entidades abstractas quedan en `domain.abstracts` (resumido):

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

Las reglas (claves, constraints, índices, el orden de las bases) están en
[Abstract y extends en la entidad](SchemaDefinition.md#abstract-and-extends-in-entity).

Dos bases que dan una propiedad o una relación con el mismo nombre y una definición distinta son un error
(`entity Customers: property note comes from two bases…`), salvo que la entidad la vuelva a declarar; la misma a través de
dos bases (ambas extienden `Audited`) no lo es. Las entidades abstractas de `domain.abstracts` no tienen tabla: `push`
crea solo las tablas de las entidades.

## Extender mappings {#extend-mappings}

Los mappings y los mappings de entidad se extienden de la misma forma. Ver [Abstract y extends en el mapping de entidad](SchemaDefinition.md#abstract-and-extends-in-entity-mapping), y el mapping `mongoDb`, que extiende el mapping `default`, en el [ejemplo de Listener](SchemaExample-Listener.md#listener-example).

Una entidad de un mapping toma el mapping de los abstracts que extiende su entidad, en el mismo orden que el dominio, y un
mapping puede extender varios mappings (`extends` es un nombre o una lista): las entidades de cada uno, en orden; ganan
las propias, luego las del primero. Un mapping que falta o un ciclo es un error que nombra el mapping.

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

La tabla `customers` del mapping `crm` tiene las columnas `addr_street`, `addr_city`, `lat`, `lng`, `id` y `name`.
Lo que la entidad de un mapping dice de una propiedad heredada (`{ name: street, mapping: cust_street }`) gana; el resto
del mapping del abstract se mantiene.

### Un mapping con las abstractas {#a-mapping-with-the-abstracts}

Las columnas de las abstractas se pueden escribir una sola vez, en un mapping que los demás extienden. El mapping
`postgres` tiene solo `Audited`, así que ninguna fuente lo usa; `catalog` lo extiende. En `catalog`, `Brands` toma
`created_at` y `created_by` aunque `Catalog`, la abstracta entre `Brands` y `Audited`, no tenga entidad en el mapping
(desde `@lambdaorm/base` 6.2.0). El mapping `documents` (un MongoDB, por ejemplo) no extiende `postgres`: `Quotes`
conserva `createdAt` y `createdBy`, los nombres de las propiedades.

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

## Laboratorios {#labs}

- [CLI - extend model](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/02-extend-model)
