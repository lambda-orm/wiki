# dgw build {#build}

`dgw build` escribe el código del dominio de un schema para el cliente de un lenguaje: el modelo (una clase o un
struct por entidad, con sus relaciones, los valores de los enums como constantes), un repositorio por entidad sobre el
`Repository` del cliente, y los metamodelos de las [consultas tipadas](../../usage/TypedQueries.md). Lo genera el
gateway a partir del schema que sirve (la acción `sourceCode.write`, en `management`, con una
[sesión](index.md#sessions)); dgw escribe los archivos solo dentro de `--out`.

```sh
dgw build -l java --out src/main/java/countries/domain
```

| Flag | |
| --- | --- |
| `-l`, `--language` | `node` (por defecto), `java`, `kotlin`, `csharp`, `python`, `go`, `rust` |
| `-O`, `--out <folder>` | la carpeta de esta máquina donde escribir el código |
| `--write` | dejarlo también en el workspace del gateway (bajo `src/<language>/<paths.domain>`) |
| `-m`, `--model` | solo el modelo |
| `-r`, `--repositories` | solo los repositorios (los dos cuando no se da ninguno) |
| `--namespace` | el paquete (Go, Java, Kotlin) o namespace (C#) del código; por defecto, el de `paths.domain` del schema (`countries/domain`: `domain` en Go, `countries.domain` en Java y Kotlin, `Countries.Domain` en C#) |
| `--jpa` | Java y Kotlin: las clases con las anotaciones de JPA, para los proveedores `data-gateway-jpa-3.1` y `-3.2` |
| `--view <view.role>` | el dominio de ese rol de una vista: solo las entidades y propiedades que ve |
| `--all-roles` | con `--view <view>`, cada rol de la vista en su carpeta |
| `--schema`, `--admin-url` | el schema y el gateway ([la conexión](index.md#flags)) |

Uno de `--out` o `--write` es obligatorio. Sin `-o`, dgw imprime lo que se hizo como JSON: el lenguaje, la carpeta del
código en el workspace (`base`) y sus archivos (`path`, `bytes`, y con `--write`, `written`: creado, actualizado o
conservado).

## Por lenguaje {#languages}

| `-l` | Qué escribe | Cliente |
| --- | --- | --- |
| `node` | `model.ts` (las clases de las entidades y su `Queryable`, para escribir las consultas como lambdas), `queries.ts`, un repositorio por entidad | [Node.js](../node/index.md) |
| `java` | una clase por entidad (`Country.java`: sus propiedades y relaciones, con getters y setters), su repositorio (`CountryRepository`, un `Repository<Country>`) y su metamodelo (`QCountry.java`) | [Java](../java/index.md) |
| `java --jpa` | las clases de entidad con las anotaciones de JPA (`@Entity(name = "Countries")`, `@Id`, `@GeneratedValue`, `@OneToMany`, `@ManyToOne`); sin repositorios: el `EntityManager`, o Spring Data, es el repositorio | [Java](../java/index.md) |
| `kotlin` | `Model.kt` (una data class por entidad), un repositorio por entidad (`CountryRepository(client)`) y `Metamodel.kt`; `--jpa` como en Java | [Java](../java/index.md) (desde Kotlin) |
| `csharp` | `Model.cs` (una clase por entidad), un repositorio por entidad (`new CountryRepository(client)`, un `Repository<Country>`) y `Metamodel.cs` (`QCountry`, `QState`) | [C#](../csharp/index.md) |
| `python` | `model.py` (una dataclass por entidad con `from_json` y `to_json`, y el metamodelo de cada entidad, `Countries`, `States`), un repositorio por entidad (`CountryRepository(client)`) y `__init__.py` | [Python](../python/index.md) |
| `go` | `model.go` (un struct por entidad), un repositorio por entidad (`NewCountryRepository(client)`, sobre `Repository[Country]`) y `metamodel.go` (`QCountry`, `QState`) | [Go](../go/index.md) |
| `rust` | `model.rs` (un struct por entidad con serde, y el metamodelo de cada entidad, `Countries`, `States`), un repositorio por entidad (`CountryRepository::new(&client)`, sobre `Repository<Country>`) y `mod.rs` | [Rust](../rust/index.md) |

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

Los labs de cada cliente empiezan con un `dgw build`: [Labs](../../labs/index.md).

## Volver a generar {#rebuild}

El modelo es generado: vuelve a generarlo después de cada cambio del schema. Un repositorio es un punto de partida,
tuyo para agregarle métodos. Con `--write`, el gateway conserva un repositorio que ya está en el workspace y reescribe
solo el modelo. Con `--out`, dgw escribe todos los archivos que recibe, los repositorios también: una vez que los
cambiaste, vuelve a generar solo el modelo con `-m`.

```sh
dgw build -l go --out countries/domain            # the first time: model and repositories
dgw build -l go -m --out countries/domain         # after a change of the schema: only the model
```

## Por rol {#roles}

Una vista del schema puede tener roles (`view.role`) que ven distintas entidades y propiedades
([Vistas](../../schema/Views.md)). `--view shop.seller` genera el dominio de ese rol; `--view shop --all-roles` genera
cada rol de la vista `shop` en su propia carpeta.

```sh
dgw build -m --out ./src/domain --view shop.seller
dgw build -l csharp --view shop --all-roles --out Shop/Domain
```

## En un pipeline {#ci}

`dgw build` necesita una sesión o una credencial con `sourceCode.write` en management. Una comprobación de que el
código generado está al día con el schema:

```sh
dgw build -l java -m --out src/main/java/countries/domain
git diff --exit-code src/main/java/countries/domain
```
