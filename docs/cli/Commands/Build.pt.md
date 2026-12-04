# Build {#build}

Gera o código-fonte do domínio para a linguagem de desenvolvimento: o modelo (`model.ts`, com as entidades e as
enumerações) e um repositório por entidade (`repository<Entity>.ts`). Veja [Repositórios](../../usage/Repository.md).

Um arquivo de repositório só é gerado se ainda não existir, de modo que o código personalizado adicionado a ele é
mantido; o modelo é regenerado todas as vezes.

## Opções {#options}

| Opção | Abreviação | Descrição |
| :-- | :-- | :-- |
| workspace | `-w` | Caminho do projeto. |
| language | `-l` | Linguagem de desenvolvimento: `node` (o padrão e a única, usa `@lambdaorm/lib`). `client-node` foi removido no @lambdaorm/cli 3.0.0. |
| model | `-m` | Gera o modelo. |
| repositories | `-r` | Gera os repositórios. |
| all | `-a` | Gera o modelo e os repositórios (o padrão quando nenhuma das opções `-m`, `-r`, `-a` é informada). |
| src-path | | Caminho relativo do código-fonte no workspace (`--src-path`). |
| data-path | | Caminho relativo da pasta de dados no workspace (`--data-path`). |
| domain-path | | Caminho relativo do domínio dentro do caminho do código-fonte (`--domain-path`). |
| view | | Gera o modelo e os repositórios de uma [view](../../schema/Views.md) ou de um [papel](../../schema/Roles.md) (`--view crm.customer`): apenas as suas entidades e propriedades; os seus repositórios a usam e têm os métodos que o papel permite. |
| all-roles | | Com `--view` de uma view com papéis: o modelo e os repositórios de cada papel, cada um na sua pasta (`domain/<papel>/`). |

Com [consultas](../../schema/SchemaDefinition-Application.md#queries) ou
[scripts](../../schema/SchemaDefinition-Application.md#scripts) nos projetos do schema, o modelo também escreve
`queries.ts`: uma classe por namespace das suas signatures (`CrmQueries`, `Queries` para as globais), o tipo do
resultado de cada consulta e um método tipado que a executa; um script tem um método com os seus parâmetros e o tipo do
seu resultado ([Consultas tipadas](../../usage/TypedQueries.md)). Antes do @lambdaorm/cli 5.0.0 a classe era por
projeto.

Também prepara o projeto: cria `package.json` e `tsconfig.json` se não existirem, e instala `typescript`, a biblioteca
(`@lambdaorm/lib`) e o driver do dialeto de cada fonte (`mysql2`, `pg`, `tedious`, …) quando faltam. O caminho do
código-fonte é por padrão `src` e o do domínio `domain` (ou os de `infrastructure.paths` do esquema, se definidos).

Desde o @lambdaorm/cli 3.0.0, `build` só gera código para a biblioteca: `-l client-node` (o código para
`@lambdaorm/client`, que foi removido) não existe mais. Uma aplicação que consulta um Data Gateway usa o seu
[cliente Node](../../data-gateway/ClientNode.md).

## Exemplos {#examples}

```sh
lambdaorm build -w lab/countries
```

O modelo e os repositórios de um papel, e de cada papel de uma view (`src/domain/<papel>/`):

```sh
lambdaorm build -w lab/crm --view crm.customer
lambdaorm build -w lab/crm --view crm --all-roles
```
