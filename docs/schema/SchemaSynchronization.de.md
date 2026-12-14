# Synchronisierung {#synchronization}

Diese Seite fasst die Befehle zusammen, die das Schema und die Datenbanken eines Stage im Gleichschritt halten.

Die Synchronisierung funktioniert in beide Richtungen: vom Schema zu den Quellen (Datenbanken) und von den Quellen zur
Schemadatei (`lambdaORM.yaml`). Das [Data Gateway](../index.md) führt jede Operation im Workspace des Schemas aus, mit
seinen Verbindungen, als Job seines [Management](../data-gateway/Admin.md#the-commands)-Ports: aus
[dgw](../clients/cli/index.md) (`dgw push`, `dgw pull`…), aus der [IDE](../ide/Administration.md) oder über seine API. Eine
Operation, die die Datenbanken oder das Schema ändert, zeigt zuerst eine Vorschau und führt genau das aus, was sie
gezeigt hat.

| Operation   | dgw                | Richtung                     | Ändert das Schema | Ändert die Datenbanken |
|-------------|--------------------|------------------------------|:-----------------:|:----------------------:|
| push        | `dgw push`         | Schema → Datenbanken         | nein              | ja                     |
| pull        | `dgw pull`         | Datenbanken → Schema         | ja                | nein                   |
| fetch       | `dgw fetch`        | vergleicht beide             | nein              | nein                   |
| read        | `dgw read`         | liest die Datenbanken, wie sie sind | nein       | nein                   |
| introspect  | `dgw introspect`   | Datendatei → Schema → Datenbanken | ja           | ja                     |
| incorporate | `dgw incorporate`  | Datendatei → Schema → Datenbanken, dann Import der Daten | ja | ja         |
| migrate     | `dgw migrate`      | Historie → Datenbanken (zurück zu einer Version) | nein | ja                 |
| seed        | `dgw seed`         | Datendateien des Stage → Datenbanken | nein      | ja                     |
| drop        | `dgw drop`         | löscht die Tabellen des Stage | nein             | ja                     |

dgw braucht die URL von Management und eine Sitzung (`dgw profile set … --admin-url …`, `dgw login`); `--stage` wählt
den Stage (ohne ihn den Standard-Stage der Rolle). In einem Terminal zeigt es die Vorschau und fragt; `--yes` führt sie
ohne Nachfrage aus (eine Pipeline), `--dry-run` zeigt sie und führt nichts aus.

```sh
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw login
dgw fetch --stage default || dgw push --stage default --yes
```

## Einige Quellen oder Entitäten {#some-sources-or-entities}

`fetch`, `push`, `drop`, `pull`, `introspect` und `incorporate` können auf einem Teil eines Stage arbeiten: `--source`
nimmt eine Quelle des Stage, `--entities` einige Entitäten des Modells (eine Tabelle, die das Modell nicht hat, über
ihren Namen).

```sh
dgw push --source sales
dgw drop --entities AuditLogs --confirm default
dgw fetch --entities Orders
```

Was außerhalb des Bereichs liegt, wird weder gelesen noch geändert und behält seinen `orm_state`. Ein Drop einer
Entität löscht auch die Fremdschlüssel anderer Tabellen, die auf sie zeigen, ohne deren Daten anzufassen; ein Push
einer Entität legt ihre Fremdschlüssel zu einer Tabelle außerhalb des Bereichs nur an, wenn die Datenbank sie hat. Eine
Quelle, die nicht im Stage ist, ist ein Fehler. `dgw read --source sales` liest eine Quelle.

## Push {#push}

Push aktualisiert die Quellen (Datenbanken) mit dem Schema: `dgw push`.

Push vergleicht das Modell mit den Datenbanken selbst: Es legt fehlende Tabellen an, fügt Spalten hinzu und ändert sie, benennt die mit `previousMapping` deklarierten Spalten um und löscht nie, was nur in der Datenbank existiert. Eine Änderung, die Daten verlieren kann, hält es an, außer mit `--allow-destructive`. `dgw push --dry-run` zeigt die DDL, Quelle für Quelle, ohne sie anzuwenden.

[Mehr Informationen](SchemaSynchronization-Push.md)

## Pull {#pull}

Pull aktualisiert das Schema mit der Struktur der Quellen (Datenbanken): `dgw pull`. Was im Schema von Hand geschrieben wurde (Beziehungen, Listener, Stages), bleibt erhalten. Standardmäßig entfernt es außerdem aus dem Schema, was die Datenbanken nicht mehr haben; `dgw pull --keep` entfernt nichts.

[Mehr Informationen](SchemaSynchronization-Pull.md)

## Fetch {#fetch}

Fetch zeigt die Unterschiede zwischen den Quellen und dem Schema, ohne eine Änderung anzuwenden: `dgw fetch`. Das Ergebnis ist leer, wenn die Datenbanken mit dem Modell übereinstimmen, und der Befehl endet mit Code 1, wenn es Unterschiede gibt (nützlich in CI).
Um die Datenbanken so zu sehen, wie sie sind (Tabellen, Spalten mit ihrem nativen Typ, Schlüssel, Indizes und Beziehungen), verwenden Sie `dgw read`. Jedes Mapping, das es liefert, nennt in `dbSchema` das Schema der Datenbank, die es gelesen hat (siehe [Engines](Engines.md#stage-commands)).

[Mehr Informationen](SchemaSynchronization-Fetch.md)

## Introspect {#introspect}

Introspect aktualisiert das Schema aus der Struktur einer JSON-Datendatei und überträgt die Änderungen dann auf die Quellen (Datenbanken): `dgw introspect`.

[Mehr Informationen](SchemaSynchronization-Introspect.md)

## Incorporate {#incorporate}

Incorporate tut dasselbe wie introspect und importiert danach die Daten der Datei in die Quellen (Datenbanken): `dgw incorporate`.

[Mehr Informationen](SchemaSynchronization-Incorporate.md)

## Migrationen {#migrations}

Jeder Push schreibt seine DDL und die DDL, die ihn rückgängig macht. Mit `infrastructure.migrations` führt die Datenbank die Historie ihrer Migrationen, und `dgw migrate` listet sie auf oder kehrt zu einer Version zurück.

[Mehr Informationen](SchemaSynchronization-Migrations.md)

## Seed {#seed}

Seed fügt die Daten ein, mit denen ein Stage beginnt (`stages[].seed`): `dgw seed`, meist nach einem `dgw push`. Es fügt nur die Zeilen ein, die noch nicht da sind, daher kann es erneut ausgeführt werden.

[Mehr Informationen](SchemaSynchronization-Seed.md)
