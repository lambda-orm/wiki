# Kotlin {#kotlin}

Kotlin nutzt den Java-Client: dasselbe Artefakt, dieselbe API, dieselben Transporte. `dgw build -l kotlin` schreibt
das Modell eines Schemas in Kotlin (Data Classes), seine Repositories und seine Metamodelle, auf dem `Repository` des
Java-Clients.

## Das Projekt {#project}

Mit Gradle (Kotlin 2.1 und Java 17 oder neuer), `build.gradle.kts`:

```kotlin
plugins {
    kotlin("jvm") version "2.1.21"
    application
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("io.github.lambda-orm:data-gateway-client:0.12.0")
}

application {
    mainClass.set("lab.MainKt")
}
```

## Verbinden und abfragen {#connect}

Ein `GatewayClient` ist `AutoCloseable`: `use { }` schließt ihn. Jede Operation des Java-Clients ist da
([Verbindung](Connection.md), [Abfragen](Queries.md)); ein Ergebnis ist ein `JsonNode`, oder eine Klasse mit
`::class.java`.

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

Der Text einer Abfrage von λORM passt gut in einen String; ihre Variablen in ein `mapOf`:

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

| Datei | |
| --- | --- |
| `Model.kt` | eine Data Class pro Entität, mit ihren Relationen, im Paket von `paths.domain` (`countries.domain`) oder von `--namespace`: `Country(name = "Argentina", iso3 = "ARG", states = mutableListOf(…))`. Bei jedem Build neu geschrieben |
| `CountryRepository.kt`, `StateRepository.kt` | ein Repository pro Entität, ein `Repository<Country>` des Java-Clients: `CountryRepository(client)`. Einmal geschrieben gehört es Ihnen |
| `Metamodel.kt` | das Metamodell jeder Entität (`QCountry`, `QState`: ihre Eigenschaften als Ausdrücke ihres Typs, ihre Relationen als Funktionen), für die typisierten Abfragen (Gateway ≥ 9.6) |

Die Flags sind die von [`dgw build -l java`](Repositories.md#build): `--namespace`, `-m`, `-r`, `--view`, `--write`
und `--jpa`.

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

`first` antwortet null, wenn es keine Zeile gibt: Kotlin sieht es als Plattformtyp, also sagen Sie es (`?: error(…)`).
Ein `map` antwortet seine eigene Form: lesen Sie sie in eine eigene Klasse mit Defaults (Jackson braucht einen
Konstruktor ohne Argumente):

```kotlin
class Row(var country: String? = null, var code: String? = null)

val query = countries.query()
    .filter("p => p.name.startsWith('A')")
    .map("p => { country: p.name, code: p.iso3 }")
    .sort("p => p.country")
query.execute(null, Array<Row>::class.java).forEach { println("${it.code} ${it.country}") }
```

## Typisierte Abfragen {#typed}

`repository.query(::QCountry)` nimmt den Konstruktor des Metamodells; die Klauseln nehmen Kotlin-Lambdas (`it` ist die
Entität):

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

Die Ausdrücke sind die des Java-Clients ([Repositories](Repositories.md#expressions)).

## Skripte und Transaktionen {#transactions}

Ein Skript von λORM passt in einen Raw String (`"""…"""`):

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

Eine interaktive Transaktion mit `use`, das eine nicht committete zurückrollt ([Transaktionen](Transactions.md)):

```kotlin
client.begin(null).use { tx ->
    tx.execute("Countries.insert()", mapOf("iso3" to "URY", "name" to "Uruguay"))
    tx.execute("States.insert()", mapOf("countryCode" to "URY", "name" to "Montevideo"))
    tx.commit()
}
```

## Administration {#admin}

`AdminClient` aus Kotlin, wie im Lab [Fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch):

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

## JPA und Spring {#jpa}

Die [JPA-Provider](Jpa.md) und die [Spring-Boot-Starter](Spring.md) sind Java-Bibliotheken: sie funktionieren aus
Kotlin wie jeder Provider von Jakarta Persistence. `dgw build -l kotlin --jpa` schreibt die Entitätsklassen der Domäne
mit den Annotationen von JPA. Ein JPA-Provider braucht Entitäten, die er erzeugen und erweitern kann; in Kotlin
geschieht das meist mit den Compiler-Plugins `kotlin("plugin.jpa")` (Konstruktoren ohne Argumente) und
`kotlin("plugin.allopen")` (offene Klassen), wie bei jedem anderen Provider.

## Labs {#labs}

Die [Kotlin-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) sind die Java-Labs in Kotlin,
mit Gradle: [Labs](Labs.md#kotlin).
