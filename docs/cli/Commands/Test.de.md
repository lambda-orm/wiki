# Test {#test}

Führt die Tests der Funktionen der Projekte aus und speichert ihre Ergebnisse: Eine Funktion ist gesperrt, bis ihre
Tests bestanden sind. Siehe [Application: Tests](../../schema/SchemaDefinition-Application.md#tests).

## Optionen {#options}

| Option | Kurz | Beschreibung |
| :-- | :-- | :-- |
| workspace | `-w` | Projektpfad (Standard: das aktuelle Verzeichnis). |
| stage | `-s` | Der Stage, dessen Quellen (eine pro Dialekt) die Dialektfunktionen testen. |
| functions | `-f` | Funktionen (`Crm.fullName`) oder Projekte (`Crm`), durch Kommas getrennt; alle, wenn nicht angegeben. |
| output | `-o` | `json`: das Ergebnis jedes Tests. |
| envfile | `-e` | Liest eine Datei mit Umgebungsvariablen. |

Der Befehl endet mit Exit-Code 1, wenn ein Test fehlschlägt.

## Beispiel {#example}

```sh
lambdaorm test -s default
```

```text
passed  Crm.shout  3xpr
FAILED  Crm.wrong  3xpr
        two: expected 3, got 2
passed  Crm.shout  SQLjs
2 passed, 1 failed
```
