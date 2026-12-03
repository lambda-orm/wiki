# Synchronisierung {#synchronization}

Diese Seite fasst die Befehle zusammen, die das Schema und die Datenbanken eines Stages synchron halten.

Die Synchronisierung funktioniert in beide Richtungen: vom Schema zu den Quellen (Datenbanken) und von den Quellen zur Schema-Datei.
Jede Operation ist als Befehl der CLI ([@lambdaorm/cli](https://www.npmjs.com/package/@lambdaorm/cli)) und als Methode von `orm.stage` in [@lambdaorm/lib](https://www.npmjs.com/package/@lambdaorm/lib) verfügbar.

| Operation   | Richtung                     | Ändert das Schema | Ändert die Datenbanken |
|-------------|------------------------------|:------------------:|:---------------------:|
| push        | Schema → Datenbanken         | nein               | ja                    |
| pull        | Datenbanken → Schema         | ja                 | nein                  |
| fetch       | vergleicht beide             | nein               | nein                  |
| read        | liest die Datenbanken, wie sie sind | nein        | nein                  |
| introspect  | Datendatei → Schema → Datenbanken | ja            | ja                    |
| incorporate | Datendatei → Schema → Datenbanken, anschließend Import der Daten | ja | ja |
| migrate     | Historie → Datenbanken (kehrt zu einer Version zurück) | nein | ja         |
| seed        | Datendateien des Stages → Datenbanken | nein      | ja                    |

## Einige Quellen oder Entitäten {#some-sources-or-entities}

`read`, `fetch`, `push`, `drop`, `truncate` und `pull` können auf einem Teil eines Stages arbeiten: `sources` nimmt
einige Quellen des Stages, `entities` einige Entitäten des Modells (eine Tabelle, die das Modell nicht hat, über ihren
Namen).

```typescript
await orm.stage.push({ stage: 'default', sources: ['sales'] }).execute()
await orm.stage.drop({ stage: 'default', entities: ['AuditLogs'] }).execute()
const differences = await orm.stage.fetch({ stage: 'default', entities: ['Orders'] })
```

Was außerhalb des Umfangs liegt, wird weder gelesen noch geändert und behält sein `orm_state`. Ein Drop einer Entität
entfernt auch die Fremdschlüssel anderer Tabellen, die auf sie zeigen, ohne deren Daten anzutasten; ein Push einer
Entität legt ihre Fremdschlüssel zu einer Tabelle außerhalb des Umfangs nur an, wenn die Datenbank sie hat. Eine
Quelle, die nicht im Stage ist, ist ein Fehler. In der CLI nehmen `lambdaorm read` und `lambdaorm fetch` die Optionen
`--sources` und `--entities` (durch Kommas getrennte Listen).

## Push {#push}

Push aktualisiert die Quellen (Datenbanken) anhand des Schemas, mit dem Befehl `lambdaorm push`.

Push vergleicht das Modell mit den Datenbanken selbst: Es erstellt fehlende Tabellen, fügt Spalten hinzu und ändert sie, benennt die mit `previousMapping` deklarierten Spalten um und löscht niemals etwas, was nur in der Datenbank existiert. Eine Änderung, die Daten verlieren kann, stoppt es, sofern nicht `--allow-destructive` angegeben wird. `lambdaorm push -o <dir>` schreibt die DDL als ein Skript pro Quelle (`<stage>.<source>.sql`), ohne sie anzuwenden.

[Weitere Informationen](SchemaSynchronization-Push.md)

## Pull {#pull}

Pull aktualisiert das Schema mit der Struktur der Quellen (Datenbanken), mit dem Befehl `lambdaorm pull`. Was im Schema von Hand geschrieben wurde (Beziehungen, Listener, Stages), bleibt erhalten. Standardmäßig entfernt es aus dem Schema auch, was die Datenbanken nicht mehr haben; `lambdaorm pull --keep` entfernt nichts.

[Weitere Informationen](SchemaSynchronization-Pull.md)

## Fetch {#fetch}

Fetch zeigt die Unterschiede zwischen den Quellen und dem Schema an, ohne Änderungen anzuwenden, mit dem Befehl `lambdaorm fetch`. Das Ergebnis ist leer, wenn die Datenbanken mit dem Modell übereinstimmen, und der Befehl endet mit dem Code 1, wenn es Unterschiede gibt (nützlich in CI).
Um die Datenbanken so zu sehen, wie sie sind (Tabellen, Spalten mit ihrem nativen Typ, Schlüssel, Indizes und Beziehungen), verwenden Sie `lambdaorm read` oder `orm.stage.read()`. Jedes Mapping, das es liefert, nennt in `dbSchema` das Schema der Datenbank, die es gelesen hat (siehe [Engines](Engines.md#stage-commands)).

[Weitere Informationen](SchemaSynchronization-Fetch.md)

## Introspect {#introspect}

Introspect aktualisiert das Schema anhand der Struktur einer JSON-Datendatei und überträgt die Änderungen anschließend auf die Quellen (Datenbanken), mit dem Befehl `lambdaorm introspect`.

[Weitere Informationen](SchemaSynchronization-Introspect.md)

## Incorporate {#incorporate}

Incorporate tut dasselbe wie introspect und importiert anschließend die Daten der Datei in die Quellen (Datenbanken), mit dem Befehl `lambdaorm incorporate`.

[Weitere Informationen](SchemaSynchronization-Incorporate.md)

## Migrationen {#migrations}

Jeder Push schreibt seine DDL und die DDL, die sie rückgängig macht. Mit `infrastructure.migrations` speichert die Datenbank die Historie ihrer Migrationen, und `lambdaorm migrate` listet sie auf oder kehrt zu einer Version zurück.

[Weitere Informationen](SchemaSynchronization-Migrations.md)

## Seed {#seed}

Seed fügt die Daten ein, mit denen ein Stage beginnt (`stages[].seed`), mit dem Befehl `lambdaorm seed` oder `lambdaorm push --seed`. Es fügt nur die Zeilen ein, die noch nicht vorhanden sind, sodass es erneut ausgeführt werden kann.

[Weitere Informationen](SchemaSynchronization-Seed.md)
