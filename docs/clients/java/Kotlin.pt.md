# Kotlin {#kotlin}

O Kotlin usa o cliente Java: o mesmo artefato, a mesma API, os mesmos transportes. `dgw build -l kotlin` escreve o
modelo de um schema em Kotlin (data classes), seus repositórios e seus metamodelos, sobre o `Repository` do cliente
Java.

## O projeto {#project}

Com Gradle (Kotlin 2.1 e Java 17 ou posterior), `build.gradle.kts`:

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

## Conectar e consultar {#connect}

Um `GatewayClient` é `AutoCloseable`: `use { }` o fecha. Todas as operações do cliente Java estão lá
([Conexão](Connection.md), [Consultas](Queries.md)); um resultado é um `JsonNode`, ou uma classe com `::class.java`.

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

O texto de uma consulta do λORM cabe bem numa string; suas variáveis num `mapOf`:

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

| Arquivo | |
| --- | --- |
| `Model.kt` | uma data class por entidade, com suas relações, no pacote de `paths.domain` (`countries.domain`) ou de `--namespace`: `Country(name = "Argentina", iso3 = "ARG", states = mutableListOf(…))`. Reescrito a cada build |
| `CountryRepository.kt`, `StateRepository.kt` | um repositório por entidade, um `Repository<Country>` do cliente Java: `CountryRepository(client)`. Seu depois de escrito |
| `Metamodel.kt` | o metamodelo de cada entidade (`QCountry`, `QState`: suas propriedades como expressões do seu tipo, suas relações como funções), para as consultas tipadas (gateway ≥ 9.6) |

As flags são as de [`dgw build -l java`](Repositories.md#build): `--namespace`, `-m`, `-r`, `--view`, `--write`, e
`--jpa`.

## Repositórios {#repositories}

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

`first` responde null quando não há linha: o Kotlin o vê como um tipo de plataforma, então diga (`?: error(…)`). Um
`map` responde sua própria forma: leia-a numa classe sua com valores padrão (o Jackson precisa de um construtor sem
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

`repository.query(::QCountry)` recebe o construtor do metamodelo; as cláusulas recebem lambdas de Kotlin (`it` é a
entidade):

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

As expressões são as do cliente Java ([Repositórios](Repositories.md#expressions)).

## Scripts e transações {#transactions}

Um script do λORM cabe numa raw string (`"""…"""`):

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

Uma transação interativa com `use`, que desfaz uma não confirmada ([Transações](Transactions.md)):

```kotlin
client.begin(null).use { tx ->
    tx.execute("Countries.insert()", mapOf("iso3" to "URY", "name" to "Uruguay"))
    tx.execute("States.insert()", mapOf("countryCode" to "URY", "name" to "Montevideo"))
    tx.commit()
}
```

## Administração {#admin}

`AdminClient` a partir de Kotlin, como no lab [Fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin/10-fetch):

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

## JPA e Spring {#jpa}

Os [provedores JPA](Jpa.md) e os [starters do Spring Boot](Spring.md) são bibliotecas Java: funcionam a partir de
Kotlin como qualquer provedor de Jakarta Persistence. `dgw build -l kotlin --jpa` escreve as classes de entidades do
domínio com as anotações de JPA. Um provedor JPA precisa de entidades que possa criar e estender; com Kotlin isso
normalmente se faz com os plugins do compilador `kotlin("plugin.jpa")` (construtores sem argumentos) e
`kotlin("plugin.allopen")` (classes abertas), como com qualquer outro provedor.

## Labs {#labs}

Os [labs de Kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) são os labs de Java em
Kotlin, com Gradle: [Labs](Labs.md#kotlin).
