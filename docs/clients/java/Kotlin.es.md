# Kotlin {#kotlin}

Kotlin usa el cliente Java: el mismo artefacto, la misma API, los mismos transportes. `dgw build -l kotlin` escribe el
modelo de un esquema en Kotlin (data classes), sus repositorios y sus metamodelos, sobre el `Repository` del cliente
Java.

## El proyecto {#project}

Con Gradle (Kotlin 2.1 y Java 17 o posterior), `build.gradle.kts`:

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

## Conectar y consultar {#connect}

Un `GatewayClient` es `AutoCloseable`: `use { }` lo cierra. Están todas las operaciones del cliente Java
([Conexión](Connection.md), [Consultas](Queries.md)); un resultado es un `JsonNode`, o una clase con `::class.java`.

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

El texto de una consulta de λORM va bien en un string; sus variables en un `mapOf`:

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

| Archivo | |
| --- | --- |
| `Model.kt` | una data class por entidad, con sus relaciones, en el paquete de `paths.domain` (`countries.domain`) o de `--namespace`: `Country(name = "Argentina", iso3 = "ARG", states = mutableListOf(…))`. Se reescribe en cada build |
| `CountryRepository.kt`, `StateRepository.kt` | un repositorio por entidad, un `Repository<Country>` del cliente Java: `CountryRepository(client)`. Tuyo una vez escrito |
| `Metamodel.kt` | el metamodelo de cada entidad (`QCountry`, `QState`: sus propiedades como expresiones de su tipo, sus relaciones como funciones), para las consultas tipadas (gateway ≥ 9.6) |

Los flags son los de [`dgw build -l java`](Repositories.md#build): `--namespace`, `-m`, `-r`, `--view`, `--write`, y
`--jpa`.

## Repositorios {#repositories}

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

`first` responde null cuando no hay fila: Kotlin lo ve como un tipo de plataforma, así que dilo (`?: error(…)`). Un
`map` responde su propia forma: léela en una clase tuya con valores por defecto (Jackson necesita un constructor sin
argumentos):

```kotlin
class Row(var country: String? = null, var code: String? = null)

val query = countries.query()
    .filter("p => p.name.startsWith('A')")
    .map("p => { country: p.name, code: p.iso3 }")
    .sort("p => p.country")
query.execute(null, Array<Row>::class.java).forEach { println("${it.code} ${it.country}") }
```

## Consultas tipadas {#typed}

`repository.query(::QCountry)` toma el constructor del metamodelo; las cláusulas toman lambdas de Kotlin (`it` es la
entidad):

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

Las expresiones son las del cliente Java ([Repositorios](Repositories.md#expressions)).

## Scripts y transacciones {#transactions}

Un script de λORM cabe en un raw string (`"""…"""`):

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

Una transacción interactiva con `use`, que deshace una no confirmada ([Transacciones](Transactions.md)):

```kotlin
client.begin(null).use { tx ->
    tx.execute("Countries.insert()", mapOf("iso3" to "URY", "name" to "Uruguay"))
    tx.execute("States.insert()", mapOf("countryCode" to "URY", "name" to "Montevideo"))
    tx.commit()
}
```

## Administración {#admin}

`AdminClient` desde Kotlin, como en el lab [Fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch):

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

## JPA y Spring {#jpa}

Los [proveedores JPA](Jpa.md) y los [starters de Spring Boot](Spring.md) son bibliotecas Java: funcionan desde Kotlin
como cualquier proveedor de Jakarta Persistence. `dgw build -l kotlin --jpa` escribe las clases de entidades del
dominio con las anotaciones de JPA. Un proveedor JPA necesita entidades que pueda crear y extender; con Kotlin eso se
hace normalmente con los plugins del compilador `kotlin("plugin.jpa")` (constructores sin argumentos) y
`kotlin("plugin.allopen")` (clases abiertas), como con cualquier otro proveedor.

## Labs {#labs}

Los [labs de Kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) son los labs de Java en
Kotlin, con Gradle: [Labs](Labs.md#kotlin).
