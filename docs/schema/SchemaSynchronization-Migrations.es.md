# Migraciones {#migrations}

Esta página explica cómo λORM protege los datos cuando el esquema cambia y cómo una base de datos vuelve a una versión
anterior: los cambios que pueden perder datos, el script de deshacer de cada push y el historial que usa
`dgw migrate`. [Push](SchemaSynchronization-Push.md) compara el modelo con la propia base de datos, así que no hay
archivos de migración que escribir a mano: estas herramientas sirven para aplicar un cambio con seguridad y para
deshacerlo.

## Cambios que pueden perder datos {#changes-that-can-lose-data}

`push` nunca elimina lo que solo existe en la base de datos; lo que puede perder datos es modificar una columna: un tipo
que no es más amplio (`decimal` a `integer`, texto a fecha) o un texto más corto (`string(50)` a `string(20)`, un texto
sin longitud a `string(n)`). `push` se detiene con un `DestructiveChangeError` que los lista, y los aplica solo con
`dgw push --allow-destructive` (`allowDestructive` por la API de management). Ampliar un tipo o una longitud no es
destructivo.

## Deshacer {#undo}

Junto a cada `orm_state/<source>/V<version>__push.sql`, `push` escribe `U<version>__push.sql`, su deshacer, calculado al
mismo tiempo: elimina las tablas y columnas que creó el push, deshace los renombrados y devuelve el tipo, la longitud y
la nulabilidad que tenían las columnas en la base de datos. Lo que se escribió en lo que elimina no vuelve (el archivo lo
indica).

## El historial y migrate {#the-history-and-migrate}

Con `infrastructure.migrations: {}` en el esquema, λORM añade la entidad `LambdaOrmMigrations` (versión, stage, fuente,
acción, archivo, deshacer, estado, fecha y quién), y cada `push` registra en ella, por fuente, lo que hizo y su
deshacer. Cada base de datos conoce su propia versión:

```yaml
infrastructure:
  migrations: {}
```

```sh
dgw migrate --stage dev --list                   # the versions, the newest first, applied or undone
dgw migrate --stage dev --to 261125014929        # goes back: the undo of each later version, the newest first
dgw push --stage dev                             # goes forward again
```

| Opción | Descripción |
|--------|-------------|
| `--stage` | Nombre del stage (por defecto: el stage por defecto del rol). |
| `--list` | Las migraciones del stage, la más reciente primero. |
| `--to` | La versión a la que volver, tal como la muestra `--list`. |
| `--allow-destructive` | Aplica también un deshacer que puede perder datos (reducir lo que el push amplió). |
| `--dry-run`, `--yes` | Muestra las sentencias del deshacer y no corre nada; las corre sin preguntar. |

`migrate` ejecuta el deshacer guardado en el historial, así que no necesita la carpeta `orm_state` de ese entorno y
funciona también en MongoDB; las versiones que deshace se marcan como `undone`. Sin `infrastructure.migrations`,
`migrate` lo indica; `push` sigue escribiendo los archivos `V` y `U` y deteniendo los cambios destructivos.

El gateway corre `migrations` (la lista) y `migrate` como jobs de su puerto de
[management](../data-gateway/Admin.md#the-commands); en el [IDE](../ide/Administration.md), **migrations** muestra el
historial y **go back here** corre **migrate**.
