# Read {#read}

Zeigt die Mappings der Datenbanken eines Stages, wie sie sind, ohne sie mit dem Modell zu vergleichen: pro Mapping die
Tabellen mit ihren Spalten, Primär- und eindeutigen Schlüsseln, Indizes und Beziehungen. Jede Spalte hat ihren nativen
Typ in `dbType` (`varchar`, `int4`, `timestamptz`, `nvarchar`), ihre echte `length` und, wenn der Typ sie hat,
`precision` und `scale`. Um nur zu sehen, was vom Modell abweicht, verwenden Sie [fetch](Fetch.md). Siehe
[Read](../../schema/SchemaSynchronization-Fetch.md#read).

## Optionen {#options}

| Option | Kurz | Beschreibung |
| :-- | :-- | :-- |
| workspace | `-w` | Projektpfad (Standard: das aktuelle Verzeichnis). |
| stage | `-s` | Name des Stages (Standard: der erste Stage des Schemas). |
| envfile | `-e` | Liest eine Datei mit Umgebungsvariablen. |
| output | `-o` | Ausgabeformat: `json`, `beautiful`, `light` oder `yaml`. |
| sources | | Nur diese Quellen des Stages, durch Kommas getrennt. |
| entities | | Nur diese Entitäten, durch Kommas getrennt (eine Tabelle, die das Modell nicht hat, über ihren Namen). |

## Beispiel {#example}

```sh
lambdaorm read -w lab/countries -e lab/countries/.env -o yaml --entities Orders,Customers > mapping.yaml
```

Ergebnis:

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
