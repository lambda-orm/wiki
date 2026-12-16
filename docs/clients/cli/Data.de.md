# dgw: Datenbefehle {#data}

Die Befehle, die Abfragen ausführen und das Schema lesen, gehen an den Datenport des Gateways (`--url`, siehe
[die Verbindung](index.md#connection)), mit dem API-Schlüssel, dem Token oder dem Benutzer des Profils oder der
Umgebung. Sie brauchen keine Sitzung von management.

| Befehl | |
| --- | --- |
| [`execute <query>`](#execute) (`exec`, `x`) | führt eine Abfrage von λORM aus: ihre Zeilen, oder was ein Schreibvorgang antwortet |
| [`stream <query>`](#stream) (`st`) | liest eine Abfrage im Streaming, ihre Zeilen, während das Gateway sie liest |
| [`query <name>`](#named) (`q`), [`queries`](#named) | führt eine Abfrage der Projekte des Schemas nach ihrem Namen aus; die, die die Zugangsdaten nutzen dürfen |
| [`script <script>`](#script) | führt ein Skript von λORM in einer Transaktion aus |
| [`plan`, `metadata`, `model`, `parameters`, `constraints`](#describe) | was eine Abfrage ausführen, lesen, zurückgeben, brauchen und prüfen würde, ohne sie auszuführen |
| [`schema get\|version\|domain\|entities\|enums\|sources\|mappings\|stages\|views\|search\|describe\|typings`](#schema) | das Schema, wie das Gateway es geladen hat |
| [`stage exists\|export\|import <stage>`](#stage) | die Daten eines Stage |
| [`version`, `health`, `ping`, `schemas`, `whoami`](#gateway) | das Gateway |

`dgw <command> --help` hat die Flags und Beispiele jedes Befehls.

## Die Abfrage und ihre Daten {#input}

Die Abfrage, oder das Skript, ist das Argument: ihr Text, der Inhalt einer Datei (`@query.txt`) oder stdin (`-`).
Stdin kann pro Befehl nur einmal gelesen werden.

Ihre Daten sind `--data` (`-d`): ein JSON als Text, `@data.json` oder `-`. `--var name=value` (`-v`), so oft wie
nötig wiederholt, fügt eine Variable darüber hinzu: Der Wert wird als JSON gelesen, wenn er gültiges JSON ist (`50`,
`true`, `null`, `[1,2]`, `{"a":1}`, `"50"`), sonst als Text (`Germany`, `1997-01-01`). Mit `--var` muss `--data` ein
Objekt sein; ohne beides sind die Daten `{}`.

```sh
dgw x 'Categories.insert()' -d '{"name":"Snacks","description":"Chips and nuts"}'
dgw x @report.query -d @params.json -o yaml
jq -c . categories.json | dgw x 'Categories.bulkInsert()' -d -
dgw x 'Orders.filter(p => between(p.orderDate, from, to))' --var from=1997-01-01 --var to=1997-12-31
dgw x 'Products.filter(p => p.id in ids)' --var 'ids=[1,2,3]'
```

Die Optionen einer Abfrage, für `execute`, `stream`, `query`, `script` und `plan`:

| Flag | |
| --- | --- |
| `--view` | die View von λORM, in der sie läuft ([Views](../../schema/Views.md)) |
| `--context name=value` | ein Wert des Kontexts der Anfrage (wiederholbar; der Wert gelesen wie bei `--var`): [der Kontext](../../data-gateway/Security.md#context) |
| `--include-null` | die Eigenschaften behalten, deren Wert null ist |
| `--include-empty` | die Eigenschaften behalten, deren Wert `""` oder `[]` ist |
| `--stage` | der Stage (ein globales Flag; standardmäßig der des Profils oder des Gateways) |

```sh
dgw x 'Orders.page(1,10)' --stage insights --view shop.seller --context tenant=acme --include-null
```

## execute {#execute}

`dgw execute <query>` (`exec`, `x`) führt eine Abfrage von λORM aus ([die Abfragesprache](../../queries/Query-Language.md)):
Ein Lesevorgang liefert seine Zeilen, ein Schreibvorgang seine Antwort (die IDs eines Inserts, die Anzahl eines Updates
oder Deletes…).

```sh
dgw execute 'Products.filter(p => p.price > min).map(p => [p.name, p.price]).sort(p => desc(p.price))' --var min=50 -o table
dgw x 'Countries.bulkInsert().include(p => p.states)' -d @data.json > /dev/null
dgw x 'Orders.filter(p => p.id == id).include(p => [p.customer.map(p => p.name), p.details])' --var id=1 -o yaml
dgw x 'Categories.update(p => ({ description: d })).filter(p => p.name == n)' --var n=Snacks --var d='Chips'
dgw x 'Products.map(p => count(p.id))' -o raw
```

Ein Fehler geht nach stderr, mit seinem Code zuerst, und dgw endet mit 1 ([Scripting](Scripting.md#errors)):

```text
dgw: not_found (NotFoundError, 404): …
  Prodcts doesn't exist; did you mean Products?
```

## stream {#stream}

`dgw stream <query>` (`st`) liest eine Abfrage im Streaming (REST und WebSocket): Das Gateway liest die Zeilen in
Batches, und dgw schreibt sie, sobald sie kommen, ohne das ganze Ergebnis im Speicher. Mit `-o ndjson` (Standard) oder
`raw` eine Zeile pro Ausgabezeile; `json`, `yaml` und `table` warten auf alle. Nur Lesevorgänge: Ein Schreibvorgang
ist ein Fehler. Ein Fehler nach den ersten Zeilen kommt nach ihnen, mit seinem Exit-Code.

| Flag | |
| --- | --- |
| `--batch-size` | die Zeilen jedes Batches, 1 bis 10 000 (der Standard des Gateways, wenn nicht angegeben) |
| `--max-rows` | die meisten Zeilen, die die Abfrage liefern darf: mehr ist ein Fehler (das `maxRows` der Rolle, wenn kleiner) |
| `--limit` | nach so vielen Zeilen aufhören: Das Gateway hört auf zu lesen |
| `-d`, `--var`, `--view`, `--context`, `--include-null`, `--include-empty` | wie bei `execute` |

```sh
dgw stream 'Orders.include(p => p.details)' --batch-size 500 > orders.ndjson
dgw stream 'Products.map(p => [p.name, p.price])' -o raw | while IFS=$'\t' read -r name price; do echo "$name: $price"; done
dgw st 'Customers.map(p => p.id)' --limit 10
```

## Benannte Abfragen {#named}

Die Projekte eines Schemas benennen ihre Abfragen; `dgw query <name>` (`q`) führt eine nach ihrem Namen aus,
`[<namespace>.]<query>`, mit ihren Daten wie bei `execute`. Nur die Elemente mit `type: query` laufen so.
`dgw queries` listet die, die die Zugangsdaten nutzen dürfen, mit ihren Parametern (REST und WebSocket).

```sh
dgw queries -o table
dgw query Northwind.customersOf --var country=Germany
dgw q Northwind.customersOf -d '{"country":"Germany"}' -o ndjson | jq -r .name
```

Die Projekte der Anwendung: [Administration](../../data-gateway/Admin.md#projects).

## script {#script}

`dgw script <script>` führt ein Skript von λORM in einer Transaktion aus: mehrere Abfragen, mit Variablen, Bedingungen
und Schleifen; scheitert eine, werden alle zurückgerollt. Das Gateway braucht `scripts.enabled`, und die Zugangsdaten
die Aktion eines Skripts. Seine Daten sind wie bei `execute`.

```sh
dgw script @load.3xpr -d @rows.json
```

```js
// load.3xpr
for (row in rows) {
  orm.execute("Categories.insert()", row);
}
```

In einem Skript führt `orm.execute(query, data)` eine Abfrage aus und `orm.executeQuery(name, data, options)` eine
benannte Abfrage der Projekte. Ein Skript eines Projekts ist gesperrt, bis seine Tests bestehen (`dgw test`,
[Schema und Stages](Schema.md#test)). Die Grenzen sind die der Konfiguration des Gateways, `scripts: { enabled,
maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }`: Die Flags `--script-timeout` und `--max-iterations` von
dgw werden gesendet, aber das Gateway behält seine eigenen Grenzen. Mehr: [Skripte](../../usage/Script.md).

dgw hat keine interaktiven Transaktionen (ein `begin`, mehrere Befehle, ein `commit`): Ein Skript ist der Weg, mehrere
Schreibvorgänge in einer Transaktion von der Kommandozeile aus auszuführen. Die Clients haben sie:
[Transaktionen](../../usage/Transaction.md).

## Was eine Abfrage tun würde {#describe}

Ohne die Abfrage auszuführen:

| Befehl | |
| --- | --- |
| `plan <query>` | die Sätze, die sie ausführen würde, auf welcher Source und mit welchem Dialekt (nimmt `--view`, `--context`, `--stage`) |
| `metadata <query>` | was sie liest und zurückgibt |
| `model <query>` | die Eigenschaften, die sie zurückgibt, mit ihren Typen |
| `parameters <query>` | die Variablen, die sie braucht, mit ihren Typen |
| `constraints <query>` | die Constraints, die ein Schreibvorgang prüft |

```sh
dgw plan 'Orders.filter(p => p.customerId == id).include(p => p.customer.map(p => p.name))' -o yaml
dgw plan 'Orders.bulkInsert().include(p => p.details)' --stage cqrs
dgw parameters 'Orders.filter(p => p.id == id)'
dgw model 'Orders.map(p => [p.id, p.orderDate])' -o table
dgw constraints 'Orders.bulkInsert().include(p => p.details)'
```

Mit mehreren Sources zeigt `plan`, welche Datenbank jeden Teil einer Abfrage ausführt:
[Metadata](../../queries/Metadata.md), [Abfragen über Sources hinweg](../../queries/CrossSource.md).

## Das Schema {#schema}

Das Schema, wie das Gateway es geladen hat, über den Datenport mit den Zugangsdaten gelesen (was die View der
Zugangsdaten sieht):

| Befehl | |
| --- | --- |
| `schema get` | das ganze Schema |
| `schema version` | die Version des Schemas |
| `schema domain` | die Domäne: ihre Entitäten und Enums |
| `schema entities [entity]` | die Entitäten, oder eine |
| `schema enums [enum]` | die Enums, oder eines |
| `schema sources [source]` | die Sources und ihre Dialekte, oder eine |
| `schema mappings [mapping [entity]]` | die Mappings, eines, oder eine Entität eines Mappings |
| `schema stages [stage]` | die Stages und ihre Sources, oder einer |
| `schema views` | die Views, die die Zugangsdaten nutzen dürfen |
| `schema search <text>` | Entitäten, Eigenschaften und Relationen, deren Name den Text enthält |
| `schema describe <entity>…` | einige Entitäten, je zwei Zeilen |
| `schema typings` | die TypeScript-Deklarationen der Domäne, als Text (REST und WebSocket) |

```sh
dgw schema entities -o table
dgw schema entities Products -o yaml
dgw schema mappings default Products
dgw schema search price
dgw schema describe Orders Customers
dgw schema typings > model.d.ts
```

Die anderen `schema`-Befehle (`list`, `create`, `delete`, `file`, `set`, `add`, `remove`, `rename`, `references`,
`variables`) ändern den Workspace, in management: [Schema und Stages](Schema.md#workspaces).

## Die Daten eines Stage {#stage}

Über den Datenport, mit den Zugangsdaten (die Aktionen `stage.export`, `stage.import`):

| Befehl | |
| --- | --- |
| `stage exists <stage>` | ob der Stage seinen Zustand hat: gibt `true` oder `false` aus und endet mit 1 bei false |
| `stage export <stage>` | die Daten des Stage, wie `import` sie nimmt |
| `stage import <stage> -d <data>` | lädt Daten (wie `export` sie liefert) in den Stage |

```sh
dgw stage exists default > /dev/null || dgw stage import default -d @seed.json
dgw stage export default --compact > northwind.json
dgw stage import insights -d @northwind.json
```

`dgw export` und `dgw import` tun dasselbe als Jobs von management, mit Vorschau und `--save`:
[Schema und Stages](Schema.md#import-export).

## Das Gateway {#gateway}

| Befehl | |
| --- | --- |
| `version [--client]` | die Versionen von dgw, seines Go-Clients und des Gateways; `--client`, ohne Verbindung |
| `health` | ob das Gateway und sein Schema in Ordnung sind (endet mit 1, wenn nicht) |
| `ping` | ob das Gateway antwortet, ohne das Schema zu prüfen |
| `schemas` | die Schemas des Gateways und ihr Zustand, auf der URL seiner Wurzel (REST und WebSocket) |
| `whoami` | wer die Zugangsdaten sind und was sie dürfen ([Sitzungen](index.md#sessions)) |

```sh
until dgw ping > /dev/null 2>&1; do sleep 1; done   # wait for the gateway
dgw health
dgw schemas --url http://localhost:8080 -o table
dgw whoami -o yaml
```

## subscribe und listen {#subscribe}

Nur über WebSocket (`ws://`, `wss://`): ein JSON pro Zeile, bis Ctrl-C oder `--count`
([Datenänderungen](../../data-gateway/Changes.md)).

| Befehl | |
| --- | --- |
| `subscribe --entity <e> \| --query <q> \| --name <n> [--count n]` | die Schreibvorgänge einer Entität (jeder: seine Aktion, die Schlüssel, die ihre View sieht, die Anzahl), oder das Ergebnis einer Abfrage, auch einer benannten (ihr Ergebnis jetzt und erneut, wenn es sich ändert); die Abfrage nimmt `-d` und `--var` |
| `listen <event>... [--count n]` | die Benachrichtigungen des Gateways: `schema.statusChanged`, jede Änderung des Zustands des Schemas |

```sh
dgw subscribe --url ws://localhost:8083/northwind --entity Orders
dgw subscribe --url ws://localhost:8083/northwind --query 'Products.filter(p => p.stock < 5).map(p => p.name)' --count 2
dgw listen schema.statusChanged --url ws://localhost:8083/northwind --count 1
```

## files {#files}

Die Eigenschaften, die den Schlüssel einer Datei in einem Storage (S3, Azure Blob) speichern: Das Gateway signiert
kurzlebige URLs, und die Bytes gehen zwischen dgw und dem Storage, nie durch das Gateway
([Dateien](../../data-gateway/Rest.md#files)). REST und WebSocket.

| Befehl | |
| --- | --- |
| `files list` | die Eigenschaften mit Dateien, die die Anmeldedaten sehen |
| `files upload <entity> <property> <file> [--type <mime>] [--sign-only]` | lädt die Datei in den Storage der Eigenschaft hoch und gibt ihren Schlüssel aus, um ihn mit einem Update in der Eigenschaft zu speichern; `--sign-only`, nur die signierte URL (`key`, `url`, `method`, `headers`) |
| `files url <entity> <property> <key>` | eine signierte URL, um die Datei des Schlüssels zu lesen, den eine Zeile speichert |

```sh
key=$(dgw files upload Products photo ./chai.png -o raw | head -1)   # raw: zuerst der Schlüssel
dgw x 'Products.update(p => ({ photo: key })).filter(p => p.id == 1)' --var key="$key"
curl -sf "$(dgw files url Products photo "$key" -o raw | head -1)" -o chai.png
```

## Noch nicht verfügbar {#not-yet}

dgw hat diese Befehle, aber das Data Gateway bietet sie noch nicht an: Es beantwortet sie mit 501, und dgw endet mit 1.

| Befehl | |
| --- | --- |
| `queued <query> --topic <topic> [--chunk <rows>]` | stellt eine Abfrage in ein Topic, damit das Gateway sie im Hintergrund ausführt |
| `approval <id> [--wait] [--interval 2s]`, und `--wait` von `execute`, `query`, `script` | der Zustand eines Schreibvorgangs, der auf die Freigabe einer Person wartet; `--wait` fragt, bis entschieden ist |
| `listen queue.completed\|queue.failed` | die Benachrichtigungen der Queue |
