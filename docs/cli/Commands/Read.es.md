# Read {#read}

Muestra los mappings de las bases de datos de un stage tal como están, sin compararlos con el modelo: por mapping, las
tablas con sus columnas, claves primaria y única, índices y relaciones. Cada columna tiene su tipo nativo en `dbType`
(`varchar`, `int4`, `timestamptz`, `nvarchar`), su `length` real y, cuando el tipo los tiene, `precision` y `scale`.
Para ver solo lo que difiere del modelo, se usa [fetch](Fetch.md). Ver [Read](../../schema/SchemaSynchronization-Fetch.md#read).

## Opciones {#options}

| Opción | Corta | Descripción |
| :-- | :-- | :-- |
| workspace | `-w` | Ruta del proyecto (por defecto: el directorio actual). |
| stage | `-s` | Nombre del stage (por defecto: el primer stage del esquema). |
| envfile | `-e` | Lee un archivo de variables de entorno. |
| output | `-o` | Formato de salida: `json`, `beautiful`, `light` o `yaml`. |
| sources | | Solo estas fuentes del stage, separadas por comas. |
| entities | | Solo estas entidades, separadas por comas (una tabla que el modelo no tiene, por su nombre). |

## Ejemplo {#example}

```sh
lambdaorm read -w lab/countries -e lab/countries/.env -o yaml --entities Orders,Customers > mapping.yaml
```

Resultado:

```yaml
- name: default
  entities:
    - name: Customers
      mapping: customers
      properties:
        - { name: id, mapping: id, type: integer, dbType: int, required: true, autoIncrement: true, primaryKey: true }
        - { name: code, mapping: code, type: string, dbType: varchar, required: true, length: 20 }
        - { name: balance, mapping: balance, type: decimal, dbType: decimal, precision: 10, scale: 4 }
      primaryKey: [id]
      uniqueKey: [code]
    - name: Orders
      ...
```
