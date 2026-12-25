# dgw: Schema und Stages {#schema}

Die Arbeit an einem Schema geht an den Port `management` des Gateways (`--admin-url`), mit einer Sitzung
([`dgw login`](index.md#sessions), oder in einer Pipeline der API-Schlüssel oder das Token, die eine für den Befehl
öffnen). Das Gateway erledigt sie: Es bearbeitet die `lambdaORM.yaml` des Workspaces, führt die Befehle von λORM auf
den Datenbanken eines Stage als Jobs aus und bewahrt ihr Ergebnis auf. Jeder braucht eine Aktion der Zugangsdaten in
diesem Schema (`config.write`, `ddl`, `stage.import`…): [Sicherheit](../../data-gateway/Security.md#permissions).

| Flag | |
| --- | --- |
| `--admin-url` | die URL von management (`DATA_GATEWAY_ADMIN_URL`, oder `adminUrl` des Profils) |
| `--schema` | die Route des Schemas (`DATA_GATEWAY_SCHEMA`); standardmäßig der Pfad von `--url`: mit `--url http://localhost:9291/lab` ist es `lab` |
| `--stage` | der Stage eines Befehls (standardmäßig der Stage `default` des Schemas) |

## Die Workspaces {#workspaces}

Ein Workspace ist der Ordner eines Schemas im Gateway: seine `lambdaORM.yaml`, seine `.env`, sein Zustand.

| Befehl | |
| --- | --- |
| `schema list` | die Workspaces des Gateways: ihre Route, ihr Zustand und ihre Version |
| `schema create <route>` | legt einen Workspace unter `orm.workspacePath` an und stellt sein Schema bereit (die Aktion `schema.admin`) |
| `schema delete <route> --confirm <route>` | verschiebt einen Workspace nach `.trash` und stellt sein Schema nicht mehr bereit; nichts wird gelöscht |

| Flag von `schema create` | |
| --- | --- |
| `--name`, `--description` | der Name und die Beschreibung des Schemas, für Menschen |
| `--template` | die Vorlage des neuen Schemas (`empty`) |
| `--copy-of <route>` | eine Kopie eines anderen Schemas |
| `--dialect`, `--connection-var` | zusammen: eine Source dieses Dialekts ([die Dialekte](#dialects)), deren Verbindung `${VAR}` ist, im Stage `default`; der Wert von `VAR` geht, wenn dgw ihn in seiner Umgebung hat, in die `.env` des Workspaces |
| `--source` | der Name dieser Source (Standard `main`) |

```sh
dgw schema list -o table
dgw schema create shop --name Shop --description "The shop"
NORTHWIND_DB=postgres://… dgw schema create northwind --dialect PostgreSQL --connection-var NORTHWIND_DB
dgw schema create shop/v2 --copy-of shop
dgw schema delete shop --confirm shop
```

### Die Dialekte {#dialects}

Die Werte von `--dialect`, der `dialect` einer Source:

| Art | Dialekte |
| --- | --- |
| Relationales SQL (Server) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`, `DB2`\*, `DB2zOS`\*, `DB2iSeries`\*, `Informix`\*, `Firebird`\*, `MaxDB`\*, `Virtuoso`\*, `CrateDB` |
| Relationales SQL in der Cloud | `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analytisch / Data Warehouse | `Greenplum`, `Exasol`\*, `Vertica`\*, `Teradata`\*, `SapHana`\*, `Netezza`\*, `Databricks`\*, `Ocient`\*, `Kylin`\* |
| Eingebettet | `SQLite` (alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`\*, `Derby`\*, `Access`\*, `Dbf`\* |
| Verteilt spaltenorientiert (CQL) | `Cassandra`\*, `ScyllaDB`\* |
| Zeitreihen, mit SQL | `TimescaleDB`, `GreptimeDB`, `DolphinDB`\* |
| Zeitreihen, über HTTP | `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream`\* |
| Dokumente, mit dem MongoDB-Protokoll | `MongoDB`, `FerretDB`, `CosmosDB`\* (seine MongoDB-API) |
| Dokumente, über HTTP | `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Key-Value | `Redis`, `Valkey`, `Etcd` |
| Textsuche | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc` |

\* In Entwicklung: siehe [den Stand jedes Dialekts](../../schema/Engines.md#dialects).

## Die lambdaORM.yaml {#file}

`dgw schema file` liest und schreibt die `lambdaORM.yaml` eines Schemas als Ganzes
([die Definition eines Schemas](../../schema/SchemaDefinition.md)):

| Befehl | |
| --- | --- |
| `schema file get [-f <file>]` | ihr Text, nach stdout oder in eine Datei; ihre Version geht nach stderr und wird für `put` gemerkt (`versions.yaml`, neben den Profilen) |
| `schema file put -f <file>` | schreibt sie, wenn das Gateway noch die gelesene Version hat (die Aktion `config.write`); `-f -` liest stdin |
| `schema file validate [-f <file>]` | die Probleme einer `lambdaORM.yaml`, mit ihrer Zeile (Exit 1, wenn es welche gibt); standardmäßig `./lambdaORM.yaml` |

`put` nimmt die Version des letzten `get` dieses Schemas, oder `--if-version <version>`; `--force` überschreibt, was
da ist. Hat sich die Datei im Gateway geändert, seit sie gelesen wurde (durch die IDE, eine andere Person, ein `pull`),
wird nichts geschrieben: dgw gibt den Diff aus (`-` was da ist, `+` die Datei) und endet mit 1.

```sh
dgw schema file get -f lambdaORM.yaml --schema northwind
vi lambdaORM.yaml
dgw schema file validate -f lambdaORM.yaml
dgw schema file put -f lambdaORM.yaml --schema northwind
```

## Ein Element der lambdaORM.yaml {#patch}

Statt der ganzen Datei ein Element über seinen Pfad: die Namen ab der Wurzel, mit Punkten
(`domain.entities.Products.properties.price`), oder als JSON-Liste, wenn ein Name einen Punkt enthält
(`'["domain","entities","Products"]'`). Der Wert ist JSON oder YAML: das Argument, `@file` oder `-`. Das Gateway ändert
nur dieses Element und behält den Rest der Datei und ihre Kommentare.

| Befehl | |
| --- | --- |
| `schema set <at> <value>` | setzt ein Element |
| `schema add <at> <value>` | fügt einer Liste einen Eintrag hinzu (eine Entität, eine Eigenschaft, eine Source…) |
| `schema remove <at>` | entfernt ein Element |
| `schema rename <at> <name>` | benennt ein Element um (eine Entität, eine Eigenschaft, eine Source…) und was darauf zeigt |
| `schema references <at>` | was ein Element nutzt: was beim Entfernen ins Leere zeigen würde |

`--expected <value>` (bei `set`, `remove`, `rename`) ist das Element, wie es gelesen wurde: Ist es jetzt ein anderes,
ändert sich nichts, und dgw endet mit 1.

```sh
dgw schema add domain.entities '{name: Products, primaryKey: [id], properties: [{name: id, type: integer}]}' --schema shop
dgw schema add domain.entities.Products.properties '{name: description, type: string, length: 200}'
dgw schema set domain.entities.Products.properties.price '{name: price, type: decimal, precision: 10}'
dgw schema set application @application.yaml
dgw schema references domain.entities.Products
dgw schema rename domain.entities.Products Items
dgw schema remove domain.entities.Items.properties.description
```

## Die Variablen {#variables}

Die Variablen eines Workspaces sind die, die sein Schema nennt (`${NORTHWIND_DB}`), und die, die seine `.env`
definiert: dgw zeigt ihre Namen, nie ihre Werte.

| Befehl | |
| --- | --- |
| `schema variables` | die Variablen: die, die sein Schema nennt, und die, die seine `.env` definiert |
| `schema variables set NAME[=value]…` | setzt Variablen der `.env`; ein `NAME` allein nimmt seinen Wert aus der Umgebung von dgw und bleibt so aus der Historie der Shell; das Schema lädt mit ihnen neu |
| `schema variables remove NAME…` | entfernt Variablen der `.env` |

```sh
dgw schema variables --schema northwind -o table
NORTHWIND_DB=postgres://… dgw schema variables set NORTHWIND_DB
dgw schema variables set LOG_LEVEL=debug
dgw schema variables remove OLD_DB
```

Wie ein Schema Variablen nutzt: [Umgebungsvariablen](../../schema/SchemaDefinition-EnvironmentVariables.md).

## Die Befehle eines Stage {#commands}

Die Befehle von λORM auf den Datenbanken eines Stage laufen im Gateway als Jobs. Was jeder tut:
[Schema-Synchronisation](../../schema/SchemaSynchronization.md).

| Befehl | Was er tut | Aktion | Vorschau |
| --- | --- | --- | --- |
| [`push`](#push) | bringt die Datenbanken des Stage auf den Stand des Schemas | `ddl` (`destructive` mit `--allow-destructive`) | ja |
| [`pull`](#pull) | bringt, was die Datenbanken haben, in die `lambdaORM.yaml` | `config.write` | ja |
| [`fetch`](#fetch) | was die Datenbanken haben und das Schema nicht, und umgekehrt | | nein |
| [`read`](#read) | was λORM von den Datenbanken liest: Tabellen, Spalten, Schlüssel, Relationen | `infrastructure.read` | nein |
| [`drop`](#drop) | löscht die Tabellen des Stage | `ddl` | ja |
| [`import`](#import-export) | importiert Daten in den Stage | `stage.import` | ja |
| [`export`](#import-export) | exportiert alle Daten des Stage | `stage.export` (`workbench.write` mit `--save`) | nein |
| [`introspect`](#introspect) | setzt die Entitäten einiger Daten in die `lambdaORM.yaml` und legt ihre Tabellen an | `config.write`, `ddl` | ja |
| [`incorporate`](#introspect) | wie `introspect`, und importiert die Daten | `config.write`, `ddl`, `stage.import` | ja |
| [`migrate`](#migrate) | die Migrationen des Stage (`--list`), oder zurück zu einer (`--to`) | `ddl` | `--to` |
| [`seed`](#seed) | importiert die Seed-Dateien des Stage | `stage.import` | ja |
| [`test`](#test) | führt die Tests der Funktionen und Skripte des Schemas aus | `config.write` | nein |
| [`jobs [id]`](#jobs) | die letzten Jobs des Schemas, oder einer mit seinem Ergebnis | | |

### Die Vorschau und die Bestätigung {#preview}

Ein Befehl, der etwas ändert, fragt das Gateway zuerst, was er tun würde: die Sätze, die er ausführen würde (und welche
Daten verlieren können), den Diff der `lambdaORM.yaml`, die Zeilen pro Entität, die Seed-Dateien, die rückgängig zu
machenden Migrationen. dgw gibt diese Vorschau nach stderr aus und fragt `Run push on the stage default of lab? [y/N]`.
Gibt es nichts zu tun, sagt es `nothing to do` und führt nichts aus.

| Flag | |
| --- | --- |
| `--yes`, `-y` | führt ohne Nachfrage aus (eine Pipeline) |
| `--dry-run` | gibt die Vorschau aus (mit `-o json`, wie das Gateway sie liefert) und führt nichts aus |
| `--wait` | führt das Schema gerade einen anderen Befehl aus, wartet es auf dessen Ende, statt zu scheitern |
| `--source` | nur diese Source des Stage (`push`, `pull`, `fetch`, `drop`) |
| `--entities a,b` | nur diese Entitäten, oder Tabellen der Datenbank (`push`, `pull`, `fetch`, `drop`) |

Ohne Terminal und ohne `--yes` endet ein Befehl mit Vorschau mit 2. Ohne `-o` (und ohne `output` im Profil oder
`DGW_OUTPUT`) sagt dgw in Worten, was der Job getan hat; mit `-o json` (`yaml`, `table`…) gibt es das Ergebnis des
Gateways aus, für ein Skript. Ein gescheiterter Job sagt, welcher Satz, wo und warum, und dgw endet mit 1.

```text
$ dgw push
push on the stage default:
-- source test
CREATE TABLE IF NOT EXISTS Countries (name VARCHAR(80) NOT NULL ,iso3 VARCHAR(3) NOT NULL ,CONSTRAINT Countries_PK PRIMARY KEY (iso3));
…
Run push on the stage default of lab? [y/N] y
✓ pushed on the stage default of lab: 5 sentences run in 47 ms
  ✓ create table Countries
  ✓ add addUk Countries_UK
  ✓ create table States
  ✓ add addUk States_UK
  ✓ add foreign key States_country_FK
```

### push {#push}

Legt die Tabellen, Indizes und Schlüssel der Datenbanken des Stage an und ändert sie, wie das Schema es sagt, und
bewahrt das Modell des Stage im Zustand des Workspaces auf. Ein Satz, der Daten verlieren kann (eine Spalte löschen,
einen Typ verkleinern), ist in der Vorschau markiert und läuft nur mit `--allow-destructive` (die Aktion
`destructive`).

```sh
dgw push
dgw push --stage prod --yes --allow-destructive
dgw push --entities Orders,OrderDetails --dry-run -o json
```

[Push](../../schema/SchemaSynchronization-Push.md).

### pull {#pull}

Bringt, was die Datenbanken des Stage haben, in die `lambdaORM.yaml`: die Entitäten in die Domäne, ihre Spalten ins
Mapping. Die Vorschau ist der Diff der Datei; das Gateway schreibt nur, was sich geändert hat, behält ihre Kommentare
und legt das Modell des Stage in seinem Zustand ab (ein `push` danach hat nichts zu tun). `--keep` behält die
Entitäten, Eigenschaften und Relationen, die die Datenbanken nicht haben.

```sh
dgw pull
dgw pull --entities customers,orders --keep
```

[Pull](../../schema/SchemaSynchronization-Pull.md).

### fetch {#fetch}

Die Unterschiede zwischen den Datenbanken des Stage und dem Schema, pro Entität. Es endet mit 1, wenn sie sich
unterscheiden, und mit 0, wenn sie gleich sind: eine Prüfung für eine Pipeline, dass eine Datenbank nicht von ihrem
Schema abgewichen ist.

```sh
dgw fetch; echo "exit code: $?"
dgw fetch --source main -o json
```

[Fetch](../../schema/SchemaSynchronization-Fetch.md).

### read {#read}

Was λORM von den Datenbanken des Stage liest: pro Tabelle ihre Spalten mit Typ und Länge, ihre Schlüssel und ihre
Relationen, als Mapping geschrieben. `--source` liest eine Source (standardmäßig alle des Stage).

```sh
dgw read -o yaml > mapping.yaml
dgw read --source main --stage prod -o yaml
```

### drop {#drop}

Löscht die Tabellen des Stage. dgw verlangt, den Namen des Stage einzugeben; `--confirm <stage>` gibt ihn an (eine
Pipeline).

```sh
dgw drop --confirm default
dgw drop --stage dev --confirm dev
```

### import und export {#import-export}

`dgw export` schreibt alle Daten des Stage nach stdout, wie `import` sie nimmt; `--save` legt sie auch in `data/` des
Workspaces ab. `dgw import -d <data>` lädt sie (JSON, `@file` oder `-`); seine Vorschau sind die Zeilen pro Entität.

```sh
dgw export > default-export.json
dgw export --stage prod --save > data.json
dgw import -d @default-export.json
dgw import -d @stage1-export.json --stage stage2 --yes
```

Zwischen zwei Stages: `dgw export --stage stage1 > data.json && dgw import -d @data.json --stage stage2`. Dasselbe über
den Datenport, ohne Sitzung: [`dgw stage export|import`](Data.md#stage).

### introspect und incorporate {#introspect}

`dgw introspect -d <data> -n <entity>` liest einige Daten (ein JSON-Objekt oder eine Liste, `@file` oder `-`), setzt
die daraus abgeleiteten Entitäten mit ihren Eigenschaften, Schlüsseln und Relationen in die `lambdaORM.yaml` und legt
ihre Tabellen an; die Daten selbst werden nicht importiert. `dgw incorporate` tut dasselbe und importiert auch die
Daten. `-n` benennt die Entität der Daten. Die Vorschau zeigt den Diff der `lambdaORM.yaml`, die Zeilen jeder Entität
und die Sätze.

```sh
dgw introspect -d @countries.json -n Countries
dgw incorporate -d @countries.json -n Countries --yes
```

[Introspect](../../schema/SchemaSynchronization-Introspect.md),
[Incorporate](../../schema/SchemaSynchronization-Incorporate.md).

### migrate {#migrate}

`dgw migrate --list` listet die Migrationen des Stage, die neueste zuerst (Version, Source, Status). `--to <version>`
geht zu dieser Version zurück: Die Vorschau zeigt die Sätze, die jede Migration rückgängig machen;
`--allow-destructive` führt auch die aus, die Daten verlieren können.

```sh
dgw migrate --list -o table
dgw migrate --to 261210120000 --yes
```

[Migrationen](../../schema/SchemaSynchronization-Migrations.md).

### seed {#seed}

Importiert die Seed-Dateien des Stage (`stages[].seed` des Schemas); die Vorschau listet die Dateien.

```sh
dgw seed --stage dev
```

[Seed](../../schema/SchemaSynchronization-Seed.md).

### test {#test}

Führt die Tests der Funktionen und Skripte des Schemas auf den Dialekten des Stage aus und sagt, welche bestanden und
welche gescheitert sind (Exit 1 bei einem Fehlschlag). `-f` nimmt nur diese Funktionen, Namespaces oder Projekte. Ein
Skript eines Projekts ist gesperrt, bis seine Tests bestehen.

```sh
dgw test
dgw test -f Crm.fullName,Crm --stage dev
dgw test -f Shop.renameCustomer --stage default
```

### jobs {#jobs}

Jeder Befehl eines Stage ist ein Job des Gateways, aufbewahrt im Zustand des Workspaces. `dgw jobs` listet die letzten
des Schemas; `dgw jobs <id>` liefert einen mit seinem Ergebnis.

```sh
dgw jobs -o table
dgw jobs 7c1e… -o yaml
```
