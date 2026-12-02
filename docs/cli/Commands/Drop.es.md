# Drop {#drop}

Elimina todos los objetos de base de datos de un stage, pero no la base de datos en sí. Con `-o`, imprime las sentencias en lugar de ejecutarlas.

Planifica a partir de lo que las bases de datos tienen del modelo y de `orm_state`, como hace [push](Push.md): elimina
solo las tablas, claves foráneas e índices que las bases de datos tienen, las claves foráneas por los nombres que les da
la base de datos. Así, las sentencias de `-o` son las que se ejecutan, aunque la base de datos se haya cambiado fuera de
λORM o falte `orm_state` (otro host, un job de CI). Para eliminar solo algunas fuentes o entidades, se usa
`orm.stage.drop({ stage, sources, entities })` de la librería (ver [Algunas fuentes o entidades](../../schema/SchemaSynchronization.md#some-sources-or-entities)).

## Opciones {#options}

| Opción | Corta | Descripción |
| :-- | :-- | :-- |
| workspace | `-w` | Ruta del proyecto (por defecto: el directorio actual). |
| stage | `-s` | Nombre del stage (por defecto: el primer stage del esquema). |
| envfile | `-e` | Lee un archivo de variables de entorno. |
| output | `-o` | Genera las sentencias pero no las aplica. |
| force | `-f` | Si una sentencia falla, continúa con las siguientes. |

## Ejemplo {#example}

```sh
lambdaorm drop -w lab/countries -e lab/countries/.env
```
