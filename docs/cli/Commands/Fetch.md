# Fetch

Shows the drift between the databases of a stage and the model: per mapping, the entities that differ (missing on one
side, different columns, types, lengths, nullability or primary key), each with its `differences`. The entities are
empty when the databases are in step with the model. Foreign keys, the unique key and indexes are compared by their
columns, and each entity also has `diff`, its differences as data (`kind`, `name`, `property`, `state`, `database`,
`model`, `text`). See [Fetch](../../schema/SchemaSynchronization-Fetch.md). To see the databases as they are, without
comparing them, use [read](Read.md).

It **exits with code 1 when there are differences**, so it can be used in CI.

## Options

| Option | Short | Description |
| :-- | :-- | :-- |
| workspace | `-w` | Project path (default: the current directory). |
| stage | `-s` | Name of the stage (default: the first stage of the schema). |
| envfile | `-e` | Reads a file of environment variables. |
| output | `-o` | Output format: `json`, `beautiful`, `light` or `yaml`. |
| sources | | Only these sources of the stage, separated by commas. |
| entities | | Only these entities, separated by commas. |

## Example

```sh
lambdaorm fetch -w lab/countries -e lab/countries/.env -o beautiful || echo "the database differs from the model"
```

Result:

```json
[
  {
    "name": "default",
    "entities": [
      {
        "name": "Countries",
        "mapping": "Countries",
        "differences": ["column phone missing in the database"],
        "properties": [ ... ]
      }
    ]
  }
]
```

In step:

```json
[
  {
    "name": "default",
    "entities": []
  }
]
```
