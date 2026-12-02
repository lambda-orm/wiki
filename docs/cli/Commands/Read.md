# Read

Shows the mappings of the databases of a stage as they are, without comparing them with the model: per mapping, the
tables with their columns, primary and unique keys, indexes and relations. Each column has its native type in `dbType`
(`varchar`, `int4`, `timestamptz`, `nvarchar`), its real `length` and, when the type has them, `precision` and `scale`.
To see only what differs from the model, use [fetch](Fetch.md). See [Read](../../schema/SchemaSynchronization-Fetch.md#read).

## Options

| Option | Short | Description |
| :-- | :-- | :-- |
| workspace | `-w` | Project path (default: the current directory). |
| stage | `-s` | Name of the stage (default: the first stage of the schema). |
| envfile | `-e` | Reads a file of environment variables. |
| output | `-o` | Output format: `json`, `beautiful`, `light` or `yaml`. |
| sources | | Only these sources of the stage, separated by commas. |
| entities | | Only these entities, separated by commas (a table the model doesn't have, by its name). |

## Example

```sh
lambdaorm read -w lab/countries -e lab/countries/.env -o yaml --entities Orders,Customers > mapping.yaml
```

Result:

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
