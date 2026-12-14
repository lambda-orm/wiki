# dgw build {#build}

`dgw build` schreibt den Code der Domäne eines Schemas für den Client einer Sprache: das Modell (eine Klasse oder ein
Struct pro Entität, mit ihren Relationen, die Werte der Enums als Konstanten), ein Repository pro Entität auf dem
`Repository` des Clients und die Metamodelle der [typisierten Abfragen](../../usage/TypedQueries.md). Das Gateway
erzeugt ihn aus dem Schema, das es bereitstellt (die Aktion `sourceCode.write`, auf `management`, mit einer
[Sitzung](index.md#sessions)); dgw schreibt die Dateien nur innerhalb von `--out`.

```sh
dgw build -l java --out src/main/java/countries/domain
```

| Flag | |
| --- | --- |
| `-l`, `--language` | `node` (Standard), `java`, `kotlin`, `csharp`, `python`, `go`, `rust` |
| `-O`, `--out <folder>` | der Ordner dieser Maschine, in den der Code geschrieben wird |
| `--write` | ihn auch im Workspace des Gateways ablegen (unter `src/<language>/<paths.domain>`) |
| `-m`, `--model` | nur das Modell |
| `-r`, `--repositories` | nur die Repositories (beides, wenn keins angegeben ist) |
| `--namespace` | das Paket (Go, Java, Kotlin) oder der Namespace (C#) des Codes; standardmäßig der von `paths.domain` des Schemas (`countries/domain`: `domain` in Go, `countries.domain` in Java und Kotlin, `Countries.Domain` in C#) |
| `--jpa` | Java und Kotlin: die Klassen mit den Annotationen von JPA, für die Provider `data-gateway-jpa-3.1` und `-3.2` |
| `--view <view.role>` | die Domäne dieser Rolle einer View: nur die Entitäten und Eigenschaften, die sie sieht |
| `--all-roles` | mit `--view <view>` jede Rolle der View in ihrem Ordner |
| `--schema`, `--admin-url` | das Schema und das Gateway ([die Verbindung](index.md#flags)) |

Eines von `--out` oder `--write` ist Pflicht. Ohne `-o` gibt dgw als JSON aus, was erzeugt wurde: die Sprache, den
Ordner des Codes im Workspace (`base`) und seine Dateien (`path`, `bytes` und mit `--write` `written`: angelegt,
aktualisiert oder behalten).

## Nach Sprache {#languages}

| `-l` | Was es schreibt | Client |
| --- | --- | --- |
| `node` | `model.ts` (die Klassen der Entitäten und ihr `Queryable`, um die Abfragen als Lambdas zu schreiben), `queries.ts`, ein Repository pro Entität | [Node.js](../node/index.md) |
| `java` | eine Klasse pro Entität (`Country.java`: ihre Eigenschaften und Relationen, mit Gettern und Settern), ihr Repository (`CountryRepository`, ein `Repository<Country>`) und ihr Metamodell (`QCountry.java`) | [Java](../java/index.md) |
| `java --jpa` | die Entitätsklassen mit den Annotationen von JPA (`@Entity(name = "Countries")`, `@Id`, `@GeneratedValue`, `@OneToMany`, `@ManyToOne`); keine Repositories: der `EntityManager`, oder Spring Data, ist das Repository | [Java](../java/index.md) |
| `kotlin` | `Model.kt` (eine Data Class pro Entität), ein Repository pro Entität (`CountryRepository(client)`) und `Metamodel.kt`; `--jpa` wie in Java | [Java](../java/index.md) (aus Kotlin) |
| `csharp` | `Model.cs` (eine Klasse pro Entität), ein Repository pro Entität (`new CountryRepository(client)`, ein `Repository<Country>`) und `Metamodel.cs` (`QCountry`, `QState`) | [C#](../csharp/index.md) |
| `python` | `model.py` (eine Dataclass pro Entität mit `from_json` und `to_json`, und das Metamodell jeder Entität, `Countries`, `States`), ein Repository pro Entität (`CountryRepository(client)`) und `__init__.py` | [Python](../python/index.md) |
| `go` | `model.go` (ein Struct pro Entität), ein Repository pro Entität (`NewCountryRepository(client)`, auf `Repository[Country]`) und `metamodel.go` (`QCountry`, `QState`) | [Go](../go/index.md) |
| `rust` | `model.rs` (ein Struct pro Entität mit serde, und das Metamodell jeder Entität, `Countries`, `States`), ein Repository pro Entität (`CountryRepository::new(&client)`, auf `Repository<Country>`) und `mod.rs` | [Rust](../rust/index.md) |

```sh
dgw build --out src/countries/domain                                 # node
dgw build -l java --out src/main/java/countries/domain
dgw build -l java --namespace com.acme.shop --out src/main/java/com/acme/shop
dgw build -l java --jpa --out src/main/java/countries/domain
dgw build -l kotlin --out src/main/kotlin/countries/domain
dgw build -l csharp --out Countries/Domain
dgw build -l python --out domain
dgw build -l go --out countries/domain
dgw build -l rust --out src/domain
```

Die Labs jedes Clients beginnen mit einem `dgw build`: [Labs](../../labs/index.md).

## Neu erzeugen {#rebuild}

Das Modell ist generiert: Erzeuge es nach jeder Änderung des Schemas neu. Ein Repository ist ein Ausgangspunkt, dem du
eigene Methoden hinzufügst. Mit `--write` behält das Gateway ein Repository, das schon im Workspace liegt, und schreibt
nur das Modell neu. Mit `--out` schreibt dgw jede Datei, die es bekommt, auch die Repositories: Hast du sie geändert,
erzeuge nur das Modell neu, mit `-m`.

```sh
dgw build -l go --out countries/domain            # the first time: model and repositories
dgw build -l go -m --out countries/domain         # after a change of the schema: only the model
```

## Pro Rolle {#roles}

Eine View des Schemas kann Rollen haben (`view.role`), die verschiedene Entitäten und Eigenschaften sehen
([Views](../../schema/Views.md)). `--view shop.seller` erzeugt die Domäne dieser Rolle; `--view shop --all-roles`
erzeugt jede Rolle der View `shop` in einem eigenen Ordner.

```sh
dgw build -m --out ./src/domain --view shop.seller
dgw build -l csharp --view shop --all-roles --out Shop/Domain
```

## In einer Pipeline {#ci}

`dgw build` braucht eine Sitzung oder Zugangsdaten mit `sourceCode.write` auf management. Eine Prüfung, dass der
generierte Code zum Schema passt:

```sh
dgw build -l java -m --out src/main/java/countries/domain
git diff --exit-code src/main/java/countries/domain
```
