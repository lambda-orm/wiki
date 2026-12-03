# Sincronización {#synchronization}

Esta página resume los comandos que mantienen sincronizados el esquema y las bases de datos de un stage.

La sincronización funciona en ambos sentidos: del esquema a las fuentes (bases de datos), y de las fuentes al archivo del esquema.
Cada operación está disponible como comando de la CLI ([@lambdaorm/cli](https://www.npmjs.com/package/@lambdaorm/cli)) y como método de `orm.stage` en [@lambdaorm/lib](https://www.npmjs.com/package/@lambdaorm/lib).

| Operación   | Sentido                      | Modifica el esquema | Modifica las bases de datos |
|-------------|------------------------------|:------------------:|:---------------------:|
| push        | esquema → bases de datos     | no                 | sí                    |
| pull        | bases de datos → esquema     | sí                 | no                    |
| fetch       | compara ambos                | no                 | no                    |
| read        | lee las bases de datos como están | no            | no                    |
| introspect  | archivo de datos → esquema → bases de datos | sí  | sí                    |
| incorporate | archivo de datos → esquema → bases de datos, y luego importa los datos | sí | sí |
| migrate     | historial → bases de datos (vuelve a una versión) | no | sí                  |
| seed        | archivos de datos del stage → bases de datos | no   | sí                    |

## Algunas fuentes o entidades {#some-sources-or-entities}

`read`, `fetch`, `push`, `drop`, `truncate` y `pull` pueden trabajar sobre una parte del stage: `sources` toma algunas
fuentes del stage, y `entities` algunas entidades del modelo (una tabla que el modelo no tiene, por su nombre).

```typescript
await orm.stage.push({ stage: 'default', sources: ['sales'] }).execute()
await orm.stage.drop({ stage: 'default', entities: ['AuditLogs'] }).execute()
const differences = await orm.stage.fetch({ stage: 'default', entities: ['Orders'] })
```

Lo que queda fuera del alcance no se lee ni se cambia, y conserva su `orm_state`. Un drop de una entidad también
elimina las claves foráneas de otras tablas que apuntan a ella, sin tocar sus datos; un push de una entidad crea sus
claves foráneas hacia una tabla fuera del alcance solo cuando la base de datos la tiene. Una fuente que no está en el
stage es un error. En la CLI, `lambdaorm read` y `lambdaorm fetch` reciben `--sources` y `--entities` (listas separadas
por comas).

## Push {#push}

Push actualiza las fuentes (bases de datos) con el esquema, mediante el comando `lambdaorm push`.

Push compara el modelo con las propias bases de datos: crea las tablas que faltan, añade y modifica columnas, renombra las columnas declaradas con `previousMapping` y nunca elimina lo que solo existe en la base de datos. Un cambio que puede perder datos lo detiene, salvo que se indique `--allow-destructive`. `lambdaorm push -o <dir>` escribe el DDL como un script por fuente (`<stage>.<source>.sql`) sin aplicarlo.

[Más información](SchemaSynchronization-Push.md)

## Pull {#pull}

Pull actualiza el esquema con la estructura de las fuentes (bases de datos), mediante el comando `lambdaorm pull`. Lo que se escribió a mano en el esquema (relaciones, listeners, stages) se conserva. Por defecto también quita del esquema lo que las bases de datos ya no tienen; `lambdaorm pull --keep` no quita nada.

[Más información](SchemaSynchronization-Pull.md)

## Fetch {#fetch}

Fetch muestra las diferencias entre las fuentes y el esquema, sin aplicar ningún cambio, mediante el comando `lambdaorm fetch`. El resultado está vacío cuando las bases de datos están sincronizadas con el modelo, y el comando termina con código 1 cuando hay diferencias (útil en CI).
Para ver las bases de datos como están (tablas, columnas con su tipo nativo, claves, índices y relaciones), se usa `lambdaorm read` u `orm.stage.read()`. Cada mapping que da dice, en `dbSchema`, el esquema de la base de datos que leyó (ver [Motores](Engines.md#stage-commands)).

[Más información](SchemaSynchronization-Fetch.md)

## Introspect {#introspect}

Introspect actualiza el esquema a partir de la estructura de un archivo de datos JSON y luego aplica los cambios a las fuentes (bases de datos), mediante el comando `lambdaorm introspect`.

[Más información](SchemaSynchronization-Introspect.md)

## Incorporate {#incorporate}

Incorporate hace lo mismo que introspect y luego importa los datos del archivo en las fuentes (bases de datos), mediante el comando `lambdaorm incorporate`.

[Más información](SchemaSynchronization-Incorporate.md)

## Migraciones {#migrations}

Cada push escribe su DDL y el DDL que lo deshace. Con `infrastructure.migrations`, la base de datos guarda el historial de sus migraciones, y `lambdaorm migrate` las lista o vuelve a una versión.

[Más información](SchemaSynchronization-Migrations.md)

## Seed {#seed}

Seed inserta los datos con los que empieza un stage (`stages[].seed`), mediante el comando `lambdaorm seed` o `lambdaorm push --seed`. Solo inserta las filas que todavía no están, así que se puede volver a ejecutar.

[Más información](SchemaSynchronization-Seed.md)
