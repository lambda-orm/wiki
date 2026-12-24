# Push {#push}

Diese Seite erklärt push, das die Quellen (Datenbanken) eines Stages anhand des Schemas aktualisiert: wie es funktioniert und wie man es mit `dgw push`, aus der IDE oder aus einer Anwendung ausführt.
Führen Sie es aus, nachdem Sie die Domäne oder die Mappings geändert haben, damit die Datenbanken die neuen Tabellen und Spalten erhalten.

## Wie push funktioniert {#how-push-works}

Push liest die Datenbanken des Stages (wie [fetch](SchemaSynchronization-Fetch.md)) und generiert die DDL, die sie auf den Stand des Modells bringt:

- Nicht existierende Tabellen werden mit ihrem Primärschlüssel, Unique Key, ihren Fremdschlüsseln und Indizes erstellt. Ein Index mit `unique: true` wird als eindeutiger Index erstellt (`CREATE UNIQUE INDEX`; auf MongoDB ein eindeutiger Index).
- In bestehenden Tabellen werden fehlende Spalten hinzugefügt (`ALTER TABLE … ADD`) und Spalten mit anderem Typ, anderer Länge oder anderer Nullbarkeit geändert, mit der Syntax der jeweiligen Engine (auf MySQL und MariaDB die vollständige Definition, sodass `AUTO_INCREMENT` erhalten bleibt; auf SQL Server der Typ mit seiner Nullbarkeit).
- Eine bestehende Tabelle erhält auch, was das Modell hat und ihr fehlt: ihren eindeutigen Schlüssel (außer die Datenbank hat ihn schon als eindeutigen Index), ihre Indizes und ihre Fremdschlüssel, verglichen über ihre Spalten wie bei `fetch`. So vervollständigt ein push eine Datenbank, die von Hand oder mit einem anderen Werkzeug erstellt wurde. Die `constraints` einer Entität sind Validierungen von λORM, keine DDL: Sie halten push nicht auf.
- Eine Spalte, die im Mapping ihrer Eigenschaft mit `previousMapping` deklariert ist, wird umbenannt (`ALTER TABLE … RENAME COLUMN`, bei SqlServer `sp_rename`), anstatt hinzugefügt zu werden. Siehe [Eine Spalte umbenennen](SchemaDefinition-Infrastructure.md#rename-a-column-with-previousmapping).
- **Push löscht niemals** etwas, das nur in der Datenbank existiert (Tabellen, Spalten). `fetch` meldet es, sodass es bei Bedarf von Hand entfernt werden kann.
- Die Spaltentypen folgen den Eigenschaftstypen und dem `dbType` im Mapping der Eigenschaft. Siehe [Eigenschaftstypen](SchemaDefinition-Domain.md#property-types).
- Jede Entität geht an die durch die Regeln des Stages gewählte Quelle; eine Quelle ohne Bedingung erhält nur die Entitäten, die keine andere Quelle übernommen hat.
- Mit `--source` oder `--entities` ändert push nur diesen Teil des Stages und schreibt in
  `orm_state` nur dessen Entitäten; die Migration wird mit ihrer Quelle protokolliert. Die Fremdschlüssel einer Entität
  zu einer Tabelle außerhalb des Umfangs werden nur erstellt, wenn die Datenbank diese Tabelle hat. Siehe [Einige Quellen oder Entitäten](SchemaSynchronization.md#some-sources-or-entities).
- **Eine Änderung, die Daten verlieren kann, stoppt push**: das Ändern einer Spalte auf einen Typ, der nicht breiter ist (`decimal` zu `integer`, Text zu Datum), oder auf einen kürzeren Text (`string(50)` zu `string(20)`). Push listet diese Änderungen auf und schlägt mit einem `DestructiveChangeError` fehl; `--allow-destructive` wendet sie an. Einen Typ oder eine Länge zu verbreitern ist nicht destruktiv. Siehe [Migrationen](SchemaSynchronization-Migrations.md).
- Auf SQLite ist der Unique Key ein eindeutiger Index, Fremdschlüssel werden nicht erstellt, und eine Änderung des Typs oder der Nullbarkeit einer Spalte ist ein Fehler. Auf MongoDB, das schemalos ist, erstellt push die Collections und ihre Indizes; auf MongoDB Atlas ist ein Vektorindex ein Vector-Search-Index (siehe [Vektoren](../queries/JsonVectorsPoints.md#vectors)). Auf einer Http- oder Grpc-Quelle tut push nichts. Siehe [Datenbank-Engines](Engines.md).

Da der Vergleich mit den Datenbanken erfolgt, funktioniert push auf jedem Host und in jedem CI-Job gleich: Es benötigt nicht den Ordner `orm_state` eines vorherigen Push.
Der Ordner `orm_state` wird trotzdem geschrieben, als Protokoll dessen, was angewendet wurde.

Das Umbenennen einer Tabelle wird nicht unterstützt.

## dgw {#dgw}

Das Gateway führt push im Workspace des Schemas aus, als Job seines
[Management](../data-gateway/Admin.md#the-commands)-Ports, und zeigt vorher seine Anweisungen (die Vorschau).
Änderungen anwenden:

```sh
dgw push
```

| Option | Beschreibung |
|--------|-------------|
| `--stage` | Name des Stages (Standard: der Standard-Stage der Rolle). |
| `--source` | Nur diese Quelle des Stages. |
| `--entities` | Nur diese Entitäten (oder Tabellen der Datenbank), durch Kommas getrennt. |
| `--allow-destructive` | Wendet auch die Änderungen an, die Daten verlieren können (die Aktion `destructive`). |
| `--dry-run` | Zeigt die Anweisungen und wendet nichts an (siehe unten). |
| `--yes`, `-y` | Wendet sie ohne Nachfrage an (eine Pipeline). |
| `--wait` | Wenn das Schema einen anderen Befehl ausführt, wartet es, bis er endet. |

Um die Daten einzufügen, mit denen der Stage beginnt, führen Sie nach dem Push `dgw seed` aus (siehe
[Seed](SchemaSynchronization-Seed.md)). In der [IDE](../ide/Sources.md#push) zeigt **push…** dieselbe Vorschau.

Beispiel der generierten DDL auf einer leeren Datenbank:

```sql
CREATE TABLE Countries (name VARCHAR(80) NOT NULL ,iso3 VARCHAR(3) NOT NULL ,CONSTRAINT Countries_PK PRIMARY KEY (iso3));
ALTER TABLE Countries ADD CONSTRAINT Countries_UK UNIQUE (name);
CREATE TABLE States (id INTEGER NOT NULL ,name VARCHAR(80) NOT NULL ,countryCode VARCHAR(3) NOT NULL ,CONSTRAINT States_PK PRIMARY KEY (id));
ALTER TABLE States ADD CONSTRAINT States_UK UNIQUE (countryCode,name);
ALTER TABLE States ADD CONSTRAINT States_country_FK FOREIGN KEY (countryCode) REFERENCES Countries (iso3);
```

Nachdem die Eigenschaft `phone` zu `Customers` hinzugefügt und die Spalte `icon` in `icon_name` umbenannt wurde (mit `previousMapping: icon`), generiert ein Push nur diese Änderungen:

```sql
ALTER TABLE customers ADD phone VARCHAR(32);
ALTER TABLE categories RENAME COLUMN icon TO icon_name;
```

### Die DDL generieren, ohne sie anzuwenden {#generate-the-ddl-without-applying-it}

Mit `--dry-run` zeigt push die DDL jeder Quelle, wendet sie aber nicht an. Eine mit dem Modell übereinstimmende
Datenbank ergibt keine Anweisungen.

```sh
dgw push --stage default --dry-run            # the preview: the sentences of each source
dgw push --stage default --dry-run -o json    # the same, as JSON
```

dgw schreibt die Anweisungen nicht in Dateien: Um sie mit Ihrem eigenen Deployment-Prozess anzuwenden, nehmen Sie sie
aus dem JSON. Das Gateway selbst protokolliert in `orm_state`, was jeder Push angewendet hat.

### Dateien in orm_state {#files-in-orm_state}

Wenn push die Änderungen anwendet, protokolliert es sie im Ordner `orm_state`:

```sh
├── orm_state
│   ├── default-model.json
│   └── main
│       ├── U231122154351__push.sql
│       └── V231122154351__push.sql
```

- `<stage>-model.json`: das Modell des Stages beim letzten Push.
- `<source>/V<yyMMddHHmmss>__push.sql`: die auf dieser Quelle ausgeführten Anweisungen. Die Version ist das Datum, sodass die Dateien zweier Entwickler in git nicht kollidieren.
- `<source>/U<yyMMddHHmmss>__push.sql`: die Anweisungen, die sie rückgängig machen (siehe [Migrationen](SchemaSynchronization-Migrations.md)).

Labs:

- [Einfach](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple)
- [Zwei Stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages)
- [Northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind)
- [Northwind mit mehreren Datenquellen](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources)
- [Northwind CQRS](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs)

## Aus einer Anwendung {#from-an-application}

Der [Node-Client](../clients/node/index.md) hat auch das Management des Gateways (`createAdmin`): Eine Vorschau liefert die
Anweisungen, ohne sie anzuwenden, und `command` wendet sie an:

```typescript
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'

(async () => {
	// the management port of the gateway, with a session opened with the API key
	const admin = createAdmin('http://localhost:9292')
	await admin.login(apiKey(process.env.LAB_API_KEY!))
	try {
		// the sentences, by source, without applying them
		const preview = await admin.preview('lab', 'push', { stage: 'default' })
		console.log(JSON.stringify(preview.sentences, null, 2))
		// apply them ({ stage: 'default', allowDestructive: true } also applies the changes that can lose data)
		const job = await admin.command('lab', 'push', { stage: 'default' })
		console.log(job.status)
		// only part of the stage: one source or some entities
		await admin.command('lab', 'push', { stage: 'default', source: 'sales' })
	} finally {
		await admin.logout()
	}
})()
```
