# Kotlin {#kotlin}

Kotlin uses the Java client: the same artifact, the same API, the same transports. `dgw build -l kotlin` writes the
model of a schema as Kotlin (data classes), its repositories and its metamodels, on the `Repository` of the Java client.

## The project {#project}

With Gradle (Kotlin 2.1 and Java 17 or later), `build.gradle.kts`:

```kotlin
plugins {
    kotlin("jvm") version "2.1.21"
    application
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("io.github.lambda-orm:data-gateway-client:0.11.0")
}

application {
    mainClass.set("lab.MainKt")
}
```

## Connect and query {#connect}

A `GatewayClient` is `AutoCloseable`: `use { }` closes it. Every operation of the Java client is there
([Connection](Connection.md), [Queries](Queries.md)); a result is a `JsonNode`, or a class with `::class.java`.

```kotlin
import io.github.lambdaorm.gateway.GatewayClient
import io.github.lambdaorm.gateway.GatewayOptions

fun main() {
    val options = GatewayOptions.builder().apiKey(System.getenv("LAB_API_KEY")).build()
    GatewayClient.connect("http://localhost:9291/lab", options).use { client ->
        val result = client.execute(
            "Countries.filter(p => p.iso3 == 'ARG').include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C')))",
            null, null, Array<Country>::class.java,
        )
        for (country in result) {
            println("${country.name} (${country.iso3})")
            country.states?.forEach { println("  ${it.name}") }
        }
    }
}
```

The text of a query of λORM goes well in a raw string; its variables in a `mapOf`:

```kotlin
val oceania = client.execute(
    "Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)",
    mapOf("region" to "Oceania"), null,
)
```

## dgw build -l kotlin {#build}

```sh
dgw build -l kotlin --out src/main/kotlin/countries/domain
ls src/main/kotlin/countries/domain
```

```text
CountryRepository.kt  Metamodel.kt  Model.kt  StateRepository.kt
```

| File | |
| --- | --- |
| `Model.kt` | a data class per entity, with its relations, in the package of `paths.domain` (`countries.domain`) or of `--namespace`: `Country(name = "Argentina", iso3 = "ARG", states = mutableListOf(…))`. Rewritten on each build |
| `CountryRepository.kt`, `StateRepository.kt` | a repository per entity, a `Repository<Country>` of the Java client: `CountryRepository(client)`. Yours once written |
| `Metamodel.kt` | the metamodel of each entity (`QCountry`, `QState`: its properties as expressions of their type, its relations as functions), for the typed queries (gateway ≥ 9.6) |

The flags are those of [`dgw build -l java`](Repositories.md#build): `--namespace`, `-m`, `-r`, `--view`, `--write`,
and `--jpa`.

## Repositories {#repositories}

```kotlin
GatewayClient.connect("http://localhost:9291/lab", options).use { client ->
    val countries = CountryRepository(client)
    val states = StateRepository(client)

    val country = Country(name = "Argentina", iso3 = "ARG",
        states = mutableListOf(State(id = 1, name = "Bs As"), State(id = 2, name = "Cordoba")))
    countries.insert(country, "p => p.states")

    val arg = countries.query().filter("p => p.iso3 == 'ARG'").first(null) ?: error("ARG is not there")
    arg.name = "${arg.name}1"
    countries.update(arg)

    states.query().filter("p => p.countryCode == 'ARG'").deleteAll(null)
    countries.delete(arg)
}
```

`first` answers null when there is no row: Kotlin sees it as a platform type, so say it (`?: error(…)`). A `map`
answers its own shape: read it into a class of yours with defaults (Jackson needs a constructor without arguments):

```kotlin
class Row(var country: String? = null, var code: String? = null)

val query = countries.query()
    .filter("p => p.name.startsWith('A')")
    .map("p => { country: p.name, code: p.iso3 }")
    .sort("p => p.country")
query.execute(null, Array<Row>::class.java).forEach { println("${it.code} ${it.country}") }
```

## Typed queries {#typed}

`repository.query(::QCountry)` takes the constructor of the metamodel; the clauses take Kotlin lambdas (`it` is the
entity):

```kotlin
val query = countries.query(::QCountry)
    .filter { it.name.startsWith("A") }
    .map { Projection.of("country", it.name).and("code", it.iso3) }
    .sort { it.name }
println(query.text())      // Countries.filter(p => startsWith(p.name, _v1))…
println(query.values())    // {_v1=A}

val argentina = countries.query(::QCountry)
    .filter { it.iso3.eq("ARG") }
    .include { c -> c.states().filter { it.name.startsWith("B") }.sort { it.name } }
    .first() ?: error("no Argentina")

class Total(var country: String? = null, var states: Long? = null)
val many = states.query(::QState)
    .having { Fn.count().gt(30) }
    .map { Projection.of("country", it.country().name).and("states", Fn.count()) }
    .sort { it.country().name }
    .list(Total::class.java)
```

The expressions are those of the Java client ([Repositories](Repositories.md#expressions)).

## Scripts and transactions {#transactions}

A script of λORM fits in a raw string (`"""…"""`):

```kotlin
const val INSERT_AND_RENAME = """
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
"""

val committed = client.executeScript(INSERT_AND_RENAME, mapOf("country" to country), null, Array<Country>::class.java)
try {
    client.executeScript(INSERT_AND_FAIL, mapOf("country" to Country(name = "Brazil", iso3 = "BRA")), null)
} catch (e: GatewayException) {
    println("rolled back: ${e.status()} ${e.message}")
}
```

An interactive transaction with `use`, which rolls back one not committed ([Transactions](Transactions.md)):

```kotlin
client.begin(null).use { tx ->
    tx.execute("Countries.insert()", mapOf("iso3" to "URY", "name" to "Uruguay"))
    tx.execute("States.insert()", mapOf("countryCode" to "URY", "name" to "Montevideo"))
    tx.commit()
}
```

## Administration {#admin}

`AdminClient` from Kotlin, as in the [Fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch) lab:

```kotlin
val admin = AdminClient("http://localhost:9292")
admin.login(AdminClient.apiKey(System.getenv("LAB_API_KEY")))
try {
    val structure = admin.structure("lab", null, null)
    println("tables read: " + structure.path("mappings").path(0).path("entities").joinToString(", ") { it.path("name").asText() })
    val fetch = admin.command("lab", "fetch", null)
    for (mapping in fetch.result()) {
        for (entity in mapping.path("entities")) {
            println(entity.path("name").asText() + ": " + entity.path("differences").joinToString(", ") { it.asText() })
        }
    }
} finally {
    admin.logout()
}
```

## JPA and Spring {#jpa}

The [JPA providers](Jpa.md) and the [Spring Boot starters](Spring.md) are Java libraries: they work from Kotlin as
any provider of Jakarta Persistence. `dgw build -l kotlin --jpa` writes the entity classes of the domain with the
annotations of JPA. A JPA provider needs entities it can create and extend; with Kotlin that is usually done with the
compiler plugins `kotlin("plugin.jpa")` (constructors without arguments) and `kotlin("plugin.allopen")` (open
classes), as with any other provider.

## Labs {#labs}

The [Kotlin labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) are the Java labs in Kotlin,
with Gradle: [Labs](Labs.md#kotlin).
