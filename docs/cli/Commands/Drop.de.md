# Drop {#drop}

Entfernt alle Datenbankobjekte eines Stages, nicht jedoch die Datenbank selbst. Mit `-o` werden die Anweisungen ausgegeben, statt sie auszuführen.

Es plant anhand dessen, was die Datenbanken vom Modell und von `orm_state` haben, wie [push](Push.md): Es entfernt nur
die Tabellen, Fremdschlüssel und Indizes, die die Datenbanken haben, die Fremdschlüssel unter den Namen, die die
Datenbank ihnen gibt. So sind die Anweisungen von `-o` die, die ausgeführt werden, auch wenn die Datenbank außerhalb
von λORM geändert wurde oder `orm_state` fehlt (ein anderer Host, ein CI-Job). Um nur einige Quellen oder Entitäten zu
entfernen, verwenden Sie `orm.stage.drop({ stage, sources, entities })` der Bibliothek (siehe [Einige Quellen oder Entitäten](../../schema/SchemaSynchronization.md#some-sources-or-entities)).

## Optionen {#options}

| Option | Kurz | Beschreibung |
| :-- | :-- | :-- |
| workspace | `-w` | Projektpfad (Standard: das aktuelle Verzeichnis). |
| stage | `-s` | Name des Stages (Standard: der erste Stage des Schemas). |
| envfile | `-e` | Liest eine Datei mit Umgebungsvariablen. |
| output | `-o` | Erzeugt die Anweisungen, wendet sie aber nicht an. |
| force | `-f` | Schlägt eine Anweisung fehl, wird mit den nächsten Anweisungen fortgefahren. |

## Beispiel {#example}

```sh
lambdaorm drop -w lab/countries -e lab/countries/.env
```
