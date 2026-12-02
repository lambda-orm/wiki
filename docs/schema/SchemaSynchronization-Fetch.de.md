# Fetch {#fetch}

Diese Seite erklärt fetch, das die Unterschiede zwischen den Quellen (Datenbanken) eines Stages und dem Schema anzeigt, ohne Änderungen anzuwenden: was verglichen wird, den CLI-Befehl `lambdaorm fetch` und die Methode `orm.stage.fetch()`.
Verwenden Sie es vor einem Push, um zu sehen, was er ändern würde, oder in CI, um eine Datenbank zu erkennen, die vom Modell abgewichen ist.

## Was fetch vergleicht {#what-fetch-compares}

Fetch liest die Datenbanken des Stages und vergleicht sie mit dem Modell (Drift). Das Ergebnis enthält einen Eintrag pro Mapping mit den Entitäten, die sich unterscheiden:

- Tabellen, die in der Datenbank oder im Modell fehlen,
- Spalten, die auf einer Seite fehlen,
- Spalten mit anderem Typ, anderer Länge oder anderer Nullbarkeit,
- ein abweichender Primärschlüssel,
- Fremdschlüssel, der eindeutige Schlüssel und Indizes, nach ihren Spalten verglichen: eine außerhalb von λORM
  erstellte Datenbank mit anderen Namen stimmt überein, wenn sie dieselben Schlüssel hat.

Jede Entität hat ihre `differences` in lesbarem Text und `diff`, dieselben Unterschiede als Daten: einer pro
Unterschied, mit `kind` (`entity`, `column`, `primaryKey`, `uniqueKey`, `index`, `foreignKey`, `field`), `name`,
`property`, `state` (`missing in the model`, `missing in the database`, `differs`), `database` und `model` (beide Werte,
etwa `string(60)` und `string(80)`) und `text`. **Wenn die Datenbanken mit dem Modell übereinstimmen, enthält kein
Mapping Entitäten.**

Einige Unterschiede: `foreign key (customer_id) → customers missing in the database`, `unique key: (code) in the
database, (email) in the model`, `index byName (name) missing in the model`, `index byEmail: unique in the model, not
in the database`.
Auf MongoDB, das schemalos ist, meldet fetch auch die Felder der Dokumente, die das Modell nicht hat (`field legacyRef
missing in the model`).
Auf SQLite liest es die Struktur aus `sqlite_master`; auf PostgreSQL liest es Spalten vom Typ `geography` und `vector` mit ihrem Typ, sodass sie keinen falschen Unterschied ergeben.

Beispiel für ein Ergebnis, nachdem die Eigenschaft `phone` im Modell zu `Customers` hinzugefügt wurde, auf einer Datenbank mit einem Index, den das Modell nicht hat:
- Eine View der Datenbank ist eine Entität mit `view: true`. Eine Identitätsspalte (`AUTO_INCREMENT`, `SERIAL`,
  `IDENTITY`, `GENERATED … AS IDENTITY`) ist `autoIncrement`. `length` gibt es nur bei Texten, in Zeichen (ein
  `nvarchar(80)` ist 80).

```yaml
- name: default
  entities:
    - name: Customers
      mapping: customers
      differences:
        - column phone missing in the database
        - index byEmail (email) missing in the model
      diff:
        - { kind: column, name: phone, property: phone, state: missing in the database, text: column phone missing in the database }
        - { kind: index, name: byEmail, state: missing in the model, database: (email), text: index byEmail (email) missing in the model }
```

Ergebnis, wenn die Datenbank mit dem Modell übereinstimmt:

```yaml
- name: default
  entities: []
```

## CLI {#cli}

```sh
lambdaorm fetch -s default -o yaml
```

| Option | Beschreibung |
|--------|-------------|
| `-w`, `--workspace` | Ordner des Projekts (Standard: der aktuelle Ordner). |
| `-s`, `--stage` | Name des Stages (Standard: der erste Stage). |
| `-e`, `--envfile` | Zu lesende Datei mit Umgebungsvariablen. |
| `-o`, `--output` | Ausgabeformat: `json`, `beautiful`, `light` oder `yaml`. |
| `--sources` | Nur diese Quellen des Stages, durch Kommas getrennt. |
| `--entities` | Nur diese Entitäten, durch Kommas getrennt. |

**Der Befehl endet mit dem Code 1, wenn es Unterschiede gibt** (und mit 0, wenn die Datenbanken übereinstimmen), sodass er in CI zur Erkennung von Drift verwendet werden kann:

```sh
lambdaorm fetch -s default || echo "the database differs from the model"
```

Siehe das [CLI-Lab](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/cli/10-fetch).

## Read {#read}

`orm.stage.read()` und in der CLI `lambdaorm read` liefern die Mappings der Datenbanken, wie sie sind, ohne sie mit dem
Modell zu vergleichen: Tabellen, Spalten, Schlüssel, Indizes und Beziehungen. Jede Eigenschaft hat ihren nativen Typ in
`dbType` (kleingeschrieben, wie die Datenbank ihn nennt: `varchar`, `int4`, `timestamptz`, `nvarchar`), ihre echte
`length` und, wenn der Typ sie hat, `precision` und `scale` (`numeric(10,2)` ergibt 10 und 2; die Präzision einer Zeit
sind die Stellen des Sekundenbruchteils: `timestamptz(3)` ergibt 3, `timestamp` von PostgreSQL 6, `datetime` von
MySQL 0).

- Der eindeutige Schlüssel ist λORMs `<table>_UK` oder sonst die einzige Unique-Constraint; jede andere
  Unique-Constraint oder jeder eindeutige Index ist ein Index mit `unique: true`, mit seinen Spalten in ihrer
  Reihenfolge.
- Eine Beziehung wird nach den Spalten ihres Fremdschlüssels ohne ihr Id-Suffix benannt (`customer_id` → `customer`)
  oder nach der referenzierten Entität im Singular (`Customers` → `customer`); die Fremdschlüssel, die λORM angelegt
  hat, behalten den Namen ihrer Beziehung.
- Auf MongoDB liefert es die Felder jeder Collection.

```yaml
- name: default
  entities:
    - name: Customers
      mapping: customers
      properties:
        - { name: id, mapping: id, type: integer, dbType: int, required: true, autoIncrement: true, primaryKey: true }
        - { name: code, mapping: code, type: string, dbType: varchar, required: true, length: 20 }
        - { name: email, mapping: email, type: string, dbType: varchar, length: 100 }
        - { name: balance, mapping: balance, type: decimal, dbType: decimal, precision: 10, scale: 4 }
        - { name: createdAt, mapping: createdAt, type: dateTime, dbType: datetime, precision: 0 }
      primaryKey: [id]
      uniqueKey: [code]
      indexes:
        - { name: byEmail, fields: [email], unique: true }
```

```sh
lambdaorm read -o yaml --entities Orders,Customers > mapping.yaml
```

Siehe den [Befehl read](../cli/Commands/Read.md).

## Node {#node}

`orm.stage.fetch()` gibt die Unterschiede zurück und nimmt `sources` und `entities`, um nur einen Teil des Stages zu vergleichen. Um die Mappings der Datenbanken so zu lesen, wie sie sind (jede Tabelle und Spalte), verwenden Sie `orm.stage.read()`.

```typescript
import { Orm } from '@lambdaorm/lib'
(async () => {
	const orm = new Orm()
	try {
		await orm.init('./lambdaORM.yaml')
		const mappings = await orm.stage.fetch({ stage: 'default' })
		const differing: any[] = mappings.flatMap(p => p.entities || [])
		for (const entity of differing) {
			console.log(entity.name, entity.differences)
			// each difference as data: kind, name, property, state, database, model, text
			for (const difference of entity.diff) console.log(difference.kind, difference.state)
		}
		// only some entities (or sources: ['sales'])
		const orders = await orm.stage.fetch({ stage: 'default', entities: ['Orders'] })
		// the databases' own mappings
		const database = await orm.stage.read({ stage: 'default' })
		await orm.helper.fs.write('./mappings.yaml', orm.helper.yaml.dump(database))
	} finally {
		await orm.end()
	}
})()
```

Siehe das [Node-Lab](https://github.com/lambda-orm/lambdaorm-labs/tree/main/labs/node/10-fetch).
