# Fetch {#fetch}

Zeigt die Abweichungen zwischen den Datenbanken eines Stages und dem Modell: pro Mapping die Entitäten, die sich unterscheiden (auf einer
Seite fehlend, abweichende Spalten, Typen, Längen, Nullbarkeit oder Primärschlüssel), jeweils mit ihren `differences`. Die Liste der Entitäten ist
leer, wenn die Datenbanken mit dem Modell übereinstimmen. Fremdschlüssel, der eindeutige Schlüssel und Indizes werden
nach ihren Spalten verglichen, und jede Entität hat auch `diff`, ihre Unterschiede als Daten (`kind`, `name`,
`property`, `state`, `database`, `model`, `text`). Siehe [Fetch](../../schema/SchemaSynchronization-Fetch.md). Um die
Datenbanken so zu sehen, wie sie sind, ohne Vergleich, verwenden Sie [read](Read.md).

Der Befehl **endet mit Exit-Code 1, wenn es Unterschiede gibt**, und kann daher in CI eingesetzt werden.

## Optionen {#options}

| Option | Kurz | Beschreibung |
| :-- | :-- | :-- |
| workspace | `-w` | Projektpfad (Standard: das aktuelle Verzeichnis). |
| stage | `-s` | Name des Stages (Standard: der erste Stage des Schemas). |
| envfile | `-e` | Liest eine Datei mit Umgebungsvariablen. |
| output | `-o` | Ausgabeformat: `json`, `beautiful`, `light` oder `yaml`. |
| sources | | Nur diese Quellen des Stages, durch Kommas getrennt. |
| entities | | Nur diese Entitäten, durch Kommas getrennt. |

## Beispiel {#example}

```sh
lambdaorm fetch -w lab/countries -e lab/countries/.env -o beautiful || echo "the database differs from the model"
```

Ergebnis:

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

Bei Übereinstimmung:

```json
[
  {
    "name": "default",
    "entities": []
  }
]
```
