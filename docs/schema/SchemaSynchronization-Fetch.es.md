# Fetch {#fetch}

Esta página explica fetch, que muestra las diferencias entre las fuentes (bases de datos) de un stage y el esquema sin aplicar ningún cambio: qué compara, el comando de la CLI `lambdaorm fetch` y el método `orm.stage.fetch()`.
Úsalo antes de un push, para ver lo que cambiaría, o en CI, para detectar una base de datos que se desvió del modelo.

## Qué compara fetch {#what-fetch-compares}

Fetch lee las bases de datos del stage y las compara con el modelo (desviaciones). El resultado tiene una entrada por mapping, con las entidades que difieren:

- tablas que faltan en la base de datos o en el modelo,
- columnas que faltan en uno de los dos lados,
- columnas con otro tipo, longitud o nulabilidad,
- una clave primaria distinta,
- las claves foráneas, la clave única y los índices, comparados por sus columnas: una base de datos hecha fuera de
  λORM, con otros nombres, está sincronizada cuando tiene las mismas claves.

Cada entidad tiene sus `differences`, en texto legible, y `diff`, las mismas diferencias como datos: una por
diferencia, con `kind` (`entity`, `column`, `primaryKey`, `uniqueKey`, `index`, `foreignKey`, `field`), `name`,
`property`, `state` (`missing in the model`, `missing in the database`, `differs`), `database` y `model` (los dos
valores, como `string(60)` y `string(80)`) y `text`. **Cuando las bases de datos están sincronizadas con el modelo,
ningún mapping tiene entidades.**

Algunas diferencias: `foreign key (customer_id) → customers missing in the database`, `unique key: (code) in the
database, (email) in the model`, `index byName (name) missing in the model`, `index byEmail: unique in the model, not
in the database`.
En MongoDB, que no tiene esquema, fetch también informa los campos de los documentos que el modelo no tiene (`field
legacyRef missing in the model`).
En SQLite lee la estructura de `sqlite_master`; en PostgreSQL lee las columnas `geography` y `vector` con su tipo, así que no muestran diferencias falsas.

Ejemplo de resultado, tras añadir la propiedad `phone` a `Customers` en el modelo, en una base de datos que tiene un índice que el modelo no tiene:
- Una vista de la base es una entidad con `view: true`. Una columna de identidad (`AUTO_INCREMENT`, `SERIAL`,
  `IDENTITY`, `GENERATED … AS IDENTITY`) es `autoIncrement`. `length` es solo el de un texto, en caracteres (un
  `nvarchar(80)` es 80).

```yaml
- name: default
  entities:
    - name: Customers
      mapping: customers
      differences:
        - column phone missing in the database
        - index byEmail (email) missing in the model
      diff:
        - { kind: column, name: phone, property: phone, state: missing in the database, text: column phone missing in the database }
        - { kind: index, name: byEmail, state: missing in the model, database: (email), text: index byEmail (email) missing in the model }
```

Resultado cuando la base de datos está sincronizada con el modelo:

```yaml
- name: default
  entities: []
```

## CLI {#cli}

```sh
lambdaorm fetch -s default -o yaml
```

| Opción | Descripción |
|--------|-------------|
| `-w`, `--workspace` | Carpeta del proyecto (por defecto: la carpeta actual). |
| `-s`, `--stage` | Nombre del stage (por defecto: el primer stage). |
| `-e`, `--envfile` | Archivo de variables de entorno que se lee. |
| `-o`, `--output` | Formato de salida: `json`, `beautiful`, `light` o `yaml`. |
| `--sources` | Solo estas fuentes del stage, separadas por comas. |
| `--entities` | Solo estas entidades, separadas por comas. |

**El comando termina con código 1 cuando hay diferencias** (y con 0 cuando las bases de datos están sincronizadas), por lo que se puede usar en CI para detectar desviaciones:

```sh
lambdaorm fetch -s default || echo "the database differs from the model"
```

Ver el [laboratorio de la CLI](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/cli/10-fetch).

## Read {#read}

`orm.stage.read()`, y `lambdaorm read` en la CLI, dan los mappings de las bases de datos tal como están, sin
compararlos con el modelo: tablas, columnas, claves, índices y relaciones. Cada propiedad tiene su tipo nativo en
`dbType` (en minúsculas, como lo nombra la base de datos: `varchar`, `int4`, `timestamptz`, `nvarchar`), su `length`
real y, cuando el tipo los tiene, `precision` y `scale` (`numeric(10,2)` da 10 y 2; la precisión de un tiempo son los
dígitos de la fracción de segundo: `timestamptz(3)` da 3, el `timestamp` de PostgreSQL 6, el `datetime` de MySQL 0).

- La clave única es la `<table>_UK` de λORM, o si no la única restricción única; cualquier otra restricción única o
  índice único es un índice con `unique: true`, con sus columnas en su orden.
- Una relación se nombra por las columnas de su clave foránea sin su sufijo de id (`customer_id` → `customer`), o por
  la entidad a la que referencia, en singular (`Customers` → `customer`); las claves foráneas que creó λORM conservan
  el nombre de su relación.
- En MongoDB da los campos de cada colección.

```yaml
- name: default
  entities:
    - name: Customers
      mapping: customers
      properties:
        - { name: id, mapping: id, type: integer, dbType: int, required: true, autoIncrement: true, primaryKey: true }
        - { name: code, mapping: code, type: string, dbType: varchar, required: true, length: 20 }
        - { name: email, mapping: email, type: string, dbType: varchar, length: 100 }
        - { name: balance, mapping: balance, type: decimal, dbType: decimal, precision: 10, scale: 4 }
        - { name: createdAt, mapping: createdAt, type: dateTime, dbType: datetime, precision: 0 }
      primaryKey: [id]
      uniqueKey: [code]
      indexes:
        - { name: byEmail, fields: [email], unique: true }
```

```sh
lambdaorm read -o yaml --entities Orders,Customers > mapping.yaml
```

Ver el [comando read](../cli/Commands/Read.md).

## Node {#node}

`orm.stage.fetch()` devuelve las diferencias, y recibe `sources` y `entities` para comparar solo una parte del stage. Para leer los mappings de las bases de datos tal como están (todas las tablas y columnas), se usa `orm.stage.read()`.

```typescript
import { Orm } from '@lambdaorm/lib'
(async () => {
	const orm = new Orm()
	try {
		await orm.init('./lambdaORM.yaml')
		const mappings = await orm.stage.fetch({ stage: 'default' })
		const differing: any[] = mappings.flatMap(p => p.entities || [])
		for (const entity of differing) {
			console.log(entity.name, entity.differences)
			// each difference as data: kind, name, property, state, database, model, text
			for (const difference of entity.diff) console.log(difference.kind, difference.state)
		}
		// only some entities (or sources: ['sales'])
		const orders = await orm.stage.fetch({ stage: 'default', entities: ['Orders'] })
		// the databases' own mappings
		const database = await orm.stage.read({ stage: 'default' })
		await orm.helper.fs.write('./mappings.yaml', orm.helper.yaml.dump(database))
	} finally {
		await orm.end()
	}
})()
```

Ver el [laboratorio de Node](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/node/10-fetch).
