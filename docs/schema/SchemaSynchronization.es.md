# Sincronización {#synchronization}

Esta página resume los comandos que mantienen al día el esquema y las bases de datos de un stage.

La sincronización funciona en ambas direcciones: del esquema a las fuentes (bases de datos), y de las fuentes al archivo
del esquema (`lambdaORM.yaml`). El [Data Gateway](../index.md) corre cada operación en el workspace del esquema, con
sus conexiones, como un job de su puerto de [management](../data-gateway/Admin.md#the-commands): desde
[dgw](../clients/cli/index.md) (`dgw push`, `dgw pull`…), desde el [IDE](../ide/Administration.md) o por su API. Una
operación que cambia las bases de datos o el esquema muestra antes una vista previa y corre exactamente lo que mostró.

| Operación   | dgw                | Dirección                    | Cambia el esquema | Cambia las bases de datos |
|-------------|--------------------|------------------------------|:-----------------:|:-------------------------:|
| push        | `dgw push`         | esquema → bases de datos     | no                | sí                        |
| pull        | `dgw pull`         | bases de datos → esquema     | sí                | no                        |
| fetch       | `dgw fetch`        | compara ambos                | no                | no                        |
| read        | `dgw read`         | lee las bases de datos como están | no           | no                        |
| introspect  | `dgw introspect`   | archivo de datos → esquema → bases de datos | sí  | sí                        |
| incorporate | `dgw incorporate`  | archivo de datos → esquema → bases de datos, luego importa los datos | sí | sí |
| migrate     | `dgw migrate`      | historial → bases de datos (vuelve a una versión) | no | sí                    |
| seed        | `dgw seed`         | archivos de datos del stage → bases de datos | no  | sí                        |
| drop        | `dgw drop`         | borra las tablas del stage   | no                | sí                        |

dgw necesita la URL de management y una sesión (`dgw profile set … --admin-url …`, `dgw login`); `--stage` elige el
stage (sin él, el stage por defecto del rol). En una terminal muestra la vista previa y pregunta; `--yes` la corre sin
preguntar (un pipeline) y `--dry-run` la muestra y no corre nada.

```sh
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw login
dgw fetch --stage default || dgw push --stage default --yes
```

## Algunas fuentes o entidades {#some-sources-or-entities}

`fetch`, `push`, `drop`, `pull`, `introspect` e `incorporate` pueden trabajar sobre una parte de un stage: `--source`
toma una fuente del stage, y `--entities` algunas entidades del modelo (una tabla que el modelo no tiene, por su
nombre).

```sh
dgw push --source sales
dgw drop --entities AuditLogs --confirm default
dgw fetch --entities Orders
```

Lo que queda fuera del alcance no se lee ni se cambia, y conserva su `orm_state`. Un drop de una entidad también borra
las claves foráneas de otras tablas que apuntan a ella, sin tocar sus datos; un push de una entidad crea sus claves
foráneas a una tabla fuera del alcance solo cuando la base de datos la tiene. Una fuente que no está en el stage es un
error. `dgw read --source sales` lee una fuente.

## Push {#push}

Push actualiza las fuentes (bases de datos) con el esquema: `dgw push`.

Push compara el modelo con las propias bases de datos: crea las tablas que faltan, agrega y modifica columnas, renombra las columnas declaradas con `previousMapping` y nunca borra lo que existe solo en la base de datos. Un cambio que puede perder datos lo detiene, salvo que se indique `--allow-destructive`. `dgw push --dry-run` muestra el DDL, fuente por fuente, sin aplicarlo.

[Más información](SchemaSynchronization-Push.md)

## Pull {#pull}

Pull actualiza el esquema con la estructura de las fuentes (bases de datos): `dgw pull`. Lo escrito a mano en el esquema (relaciones, listeners, stages) se conserva. Por defecto también quita del esquema lo que las bases de datos ya no tienen; `dgw pull --keep` no quita nada.

[Más información](SchemaSynchronization-Pull.md)

## Fetch {#fetch}

Fetch muestra las diferencias entre las fuentes y el esquema, sin aplicar ningún cambio: `dgw fetch`. El resultado está vacío cuando las bases de datos están al día con el modelo, y el comando termina con código 1 cuando hay diferencias (útil en CI).
Para ver las bases de datos como están (tablas, columnas con su tipo nativo, claves, índices y relaciones), use `dgw read`. Cada mapping que devuelve dice, en `dbSchema`, el esquema de la base de datos que leyó (ver [Motores](Engines.md#stage-commands)).

[Más información](SchemaSynchronization-Fetch.md)

## Introspect {#introspect}

Introspect actualiza el esquema a partir de la estructura de un archivo de datos JSON y luego aplica los cambios a las fuentes (bases de datos): `dgw introspect`.

[Más información](SchemaSynchronization-Introspect.md)

## Incorporate {#incorporate}

Incorporate hace lo mismo que introspect y luego importa los datos del archivo a las fuentes (bases de datos): `dgw incorporate`.

[Más información](SchemaSynchronization-Incorporate.md)

## Migraciones {#migrations}

Cada push escribe su DDL y el DDL que lo deshace. Con `infrastructure.migrations`, la base de datos guarda el historial de sus migraciones, y `dgw migrate` las lista o vuelve a una versión.

[Más información](SchemaSynchronization-Migrations.md)

## Seed {#seed}

Seed inserta los datos con los que empieza un stage (`stages[].seed`): `dgw seed`, por lo general después de un `dgw push`. Solo inserta las filas que todavía no están, así que se puede volver a correr.

[Más información](SchemaSynchronization-Seed.md)
