# dgw build {#build}

`dgw build` escreve o código do domínio de um schema para o cliente de uma linguagem: o modelo (uma classe ou um struct
por entidade, com suas relações, os valores dos enums como constantes), um repositório por entidade sobre o
`Repository` do cliente, e os metamodelos das [consultas tipadas](../../usage/TypedQueries.md). Quem o gera é o
gateway, a partir do schema que serve (a ação `sourceCode.write`, em `management`, com uma
[sessão](index.md#sessions)); o dgw escreve os arquivos só dentro de `--out`.

```sh
dgw build -l java --out src/main/java/countries/domain
```

| Flag | |
| --- | --- |
| `-l`, `--language` | `node` (padrão), `java`, `kotlin`, `csharp`, `python`, `go`, `rust` |
| `-O`, `--out <folder>` | a pasta desta máquina onde escrever o código |
| `--write` | deixá-lo também no workspace do gateway (sob `src/<language>/<paths.domain>`) |
| `-m`, `--model` | só o modelo |
| `-r`, `--repositories` | só os repositórios (os dois quando nenhum é dado) |
| `--namespace` | o pacote (Go, Java, Kotlin) ou namespace (C#) do código; por padrão, o de `paths.domain` do schema (`countries/domain`: `domain` em Go, `countries.domain` em Java e Kotlin, `Countries.Domain` em C#) |
| `--jpa` | Java e Kotlin: as classes com as anotações de JPA, para os provedores `data-gateway-jpa-3.1` e `-3.2` |
| `--view <view.role>` | o domínio desse papel de uma view: só as entidades e propriedades que ele vê |
| `--all-roles` | com `--view <view>`, cada papel da view na sua pasta |
| `--schema`, `--admin-url` | o schema e o gateway ([a conexão](index.md#flags)) |

Um de `--out` ou `--write` é obrigatório. Sem `-o`, o dgw imprime o que foi feito como JSON: a linguagem, a pasta do
código no workspace (`base`) e seus arquivos (`path`, `bytes`, e com `--write`, `written`: criado, atualizado ou
mantido).

## Por linguagem {#languages}

| `-l` | O que escreve | Cliente |
| --- | --- | --- |
| `node` | `model.ts` (as classes das entidades e seu `Queryable`, para escrever as consultas como lambdas), `queries.ts`, um repositório por entidade | [Node.js](../node/index.md) |
| `java` | uma classe por entidade (`Country.java`: suas propriedades e relações, com getters e setters), seu repositório (`CountryRepository`, um `Repository<Country>`) e seu metamodelo (`QCountry.java`) | [Java](../java/index.md) |
| `java --jpa` | as classes de entidade com as anotações de JPA (`@Entity(name = "Countries")`, `@Id`, `@GeneratedValue`, `@OneToMany`, `@ManyToOne`); sem repositórios: o `EntityManager`, ou o Spring Data, é o repositório | [Java](../java/index.md) |
| `kotlin` | `Model.kt` (uma data class por entidade), um repositório por entidade (`CountryRepository(client)`) e `Metamodel.kt`; `--jpa` como em Java | [Java](../java/index.md) (a partir do Kotlin) |
| `csharp` | `Model.cs` (uma classe por entidade), um repositório por entidade (`new CountryRepository(client)`, um `Repository<Country>`) e `Metamodel.cs` (`QCountry`, `QState`) | [C#](../csharp/index.md) |
| `python` | `model.py` (uma dataclass por entidade com `from_json` e `to_json`, e o metamodelo de cada entidade, `Countries`, `States`), um repositório por entidade (`CountryRepository(client)`) e `__init__.py` | [Python](../python/index.md) |
| `go` | `model.go` (um struct por entidade), um repositório por entidade (`NewCountryRepository(client)`, sobre `Repository[Country]`) e `metamodel.go` (`QCountry`, `QState`) | [Go](../go/index.md) |
| `rust` | `model.rs` (um struct por entidade com serde, e o metamodelo de cada entidade, `Countries`, `States`), um repositório por entidade (`CountryRepository::new(&client)`, sobre `Repository<Country>`) e `mod.rs` | [Rust](../rust/index.md) |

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

Os labs de cada cliente começam com um `dgw build`: [Labs](../../labs/index.md).

## Gerar de novo {#rebuild}

O modelo é gerado: gere-o de novo depois de cada mudança do schema. Um repositório é um ponto de partida, seu para
acrescentar métodos. Com `--write`, o gateway mantém um repositório que já está no workspace e reescreve só o modelo.
Com `--out`, o dgw escreve todos os arquivos que recebe, os repositórios também: depois de mudá-los, gere de novo só o
modelo com `-m`.

```sh
dgw build -l go --out countries/domain            # the first time: model and repositories
dgw build -l go -m --out countries/domain         # after a change of the schema: only the model
```

## Por papel {#roles}

Uma view do schema pode ter papéis (`view.role`) que veem entidades e propriedades diferentes
([Views](../../schema/Views.md)). `--view shop.seller` gera o domínio desse papel; `--view shop --all-roles` gera cada
papel da view `shop` na sua própria pasta.

```sh
dgw build -m --out ./src/domain --view shop.seller
dgw build -l csharp --view shop --all-roles --out Shop/Domain
```

## Em um pipeline {#ci}

`dgw build` precisa de uma sessão ou de uma credencial com `sourceCode.write` em management. Uma verificação de que o
código gerado está em dia com o schema:

```sh
dgw build -l java -m --out src/main/java/countries/domain
git diff --exit-code src/main/java/countries/domain
```
