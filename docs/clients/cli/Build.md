# dgw build {#build}

`dgw build` writes the code of the domain of a schema for the client of a language: the model (a class or a struct per
entity, with its relations, the values of the enums as constants), a repository per entity on the `Repository` of the
client, and the metamodels of the [typed queries](../../usage/TypedQueries.md). The gateway generates it from the
schema it serves (the action `sourceCode.write`, on `management`, with a [session](index.md#sessions)); dgw writes the
files only inside `--out`.

```sh
dgw build -l java --out src/main/java/countries/domain
```

| Flag | |
| --- | --- |
| `-l`, `--language` | `node` (default), `java`, `kotlin`, `csharp`, `python`, `go`, `rust` |
| `-O`, `--out <folder>` | the folder of this machine to write the code in |
| `--write` | also leave it in the workspace of the gateway (under `src/<language>/<paths.domain>`) |
| `-m`, `--model` | only the model |
| `-r`, `--repositories` | only the repositories (both when neither is given) |
| `--namespace` | the package (Go, Java, Kotlin) or namespace (C#) of the code; by default, the one of `paths.domain` of the schema (`countries/domain`: `domain` in Go, `countries.domain` in Java and Kotlin, `Countries.Domain` in C#) |
| `--jpa` | Java and Kotlin: the classes with the annotations of JPA, for the providers `data-gateway-jpa-3.1` and `-3.2` |
| `--view <view.role>` | the domain of that role of a view: only the entities and properties it sees |
| `--all-roles` | with `--view <view>`, each role of the view in its folder |
| `--schema`, `--admin-url` | the schema and the gateway ([the connection](index.md#flags)) |

One of `--out` or `--write` is required. Without `-o`, dgw prints what was made as JSON: the language, the folder of
the code in the workspace (`base`) and its files (`path`, `bytes`, and with `--write`, `written`: created, updated or
kept).

## By language {#languages}

| `-l` | What it writes | Client |
| --- | --- | --- |
| `node` | `model.ts` (the classes of the entities and their `Queryable`, to write the queries as lambdas), `queries.ts`, a repository per entity | [Node.js](../node/index.md) |
| `java` | a class per entity (`Country.java`: its properties and relations, with getters and setters), its repository (`CountryRepository`, a `Repository<Country>`) and its metamodel (`QCountry.java`) | [Java](../java/index.md) |
| `java --jpa` | the entity classes with the annotations of JPA (`@Entity(name = "Countries")`, `@Id`, `@GeneratedValue`, `@OneToMany`, `@ManyToOne`); no repositories: the `EntityManager`, or Spring Data, is the repository | [Java](../java/index.md) |
| `kotlin` | `Model.kt` (a data class per entity), a repository per entity (`CountryRepository(client)`) and `Metamodel.kt`; `--jpa` as in Java | [Java](../java/index.md) (from Kotlin) |
| `csharp` | `Model.cs` (a class per entity), a repository per entity (`new CountryRepository(client)`, a `Repository<Country>`) and `Metamodel.cs` (`QCountry`, `QState`) | [C#](../csharp/index.md) |
| `python` | `model.py` (a dataclass per entity with `from_json` and `to_json`, and the metamodel of each entity, `Countries`, `States`), a repository per entity (`CountryRepository(client)`) and `__init__.py` | [Python](../python/index.md) |
| `go` | `model.go` (a struct per entity), a repository per entity (`NewCountryRepository(client)`, on `Repository[Country]`) and `metamodel.go` (`QCountry`, `QState`) | [Go](../go/index.md) |
| `rust` | `model.rs` (a struct per entity with serde, and the metamodel of each entity, `Countries`, `States`), a repository per entity (`CountryRepository::new(&client)`, on `Repository<Country>`) and `mod.rs` | [Rust](../rust/index.md) |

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

The labs of each client start with a `dgw build`: [Labs](../../labs/index.md).

## Rebuilding {#rebuild}

The model is generated: build it again after each change of the schema. A repository is a starting point, yours to
add methods to. With `--write`, the gateway keeps a repository that is already in the workspace and rewrites only the
model. With `--out`, dgw writes every file it gets, the repositories too: once you have changed them, rebuild only the
model with `-m`.

```sh
dgw build -l go --out countries/domain            # the first time: model and repositories
dgw build -l go -m --out countries/domain         # after a change of the schema: only the model
```

## By role {#roles}

A view of the schema can have roles (`view.role`) that see different entities and properties
([Views](../../schema/Views.md)). `--view shop.seller` builds the domain of that role; `--view shop --all-roles` builds
each role of the view `shop` in its own folder.

```sh
dgw build -m --out ./src/domain --view shop.seller
dgw build -l csharp --view shop --all-roles --out Shop/Domain
```

## In a pipeline {#ci}

`dgw build` needs a session or a credential with `sourceCode.write` on management. A check that the generated code is
up to date with the schema:

```sh
dgw build -l java -m --out src/main/java/countries/domain
git diff --exit-code src/main/java/countries/domain
```
