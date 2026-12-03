# Sincronização {#synchronization}

Esta página resume os comandos que mantêm o esquema e os bancos de dados de um stage sincronizados.

A sincronização funciona nas duas direções: do esquema para as fontes (bancos de dados) e das fontes para o arquivo do esquema.
Cada operação está disponível como um comando da CLI ([@lambdaorm/cli](https://www.npmjs.com/package/@lambdaorm/cli)) e como um método de `orm.stage` em [@lambdaorm/lib](https://www.npmjs.com/package/@lambdaorm/lib).

| Operação    | Direção                      | Altera o esquema   | Altera os bancos de dados |
|-------------|------------------------------|:------------------:|:---------------------:|
| push        | esquema → bancos de dados    | não                | sim                   |
| pull        | bancos de dados → esquema    | sim                | não                   |
| fetch       | compara os dois              | não                | não                   |
| read        | lê os bancos de dados como estão | não             | não                   |
| introspect  | arquivo de dados → esquema → bancos de dados | sim | sim               |
| incorporate | arquivo de dados → esquema → bancos de dados, depois importa os dados | sim | sim |
| migrate     | histórico → bancos de dados (volta a uma versão) | não | sim             |
| seed        | arquivos de dados do stage → bancos de dados | não | sim                 |

## Algumas fontes ou entidades {#some-sources-or-entities}

`read`, `fetch`, `push`, `drop`, `truncate` e `pull` podem trabalhar sobre uma parte do stage: `sources` toma algumas
fontes do stage, e `entities` algumas entidades do modelo (uma tabela que o modelo não tem, pelo seu nome).

```typescript
await orm.stage.push({ stage: 'default', sources: ['sales'] }).execute()
await orm.stage.drop({ stage: 'default', entities: ['AuditLogs'] }).execute()
const differences = await orm.stage.fetch({ stage: 'default', entities: ['Orders'] })
```

O que fica fora do escopo não é lido nem alterado, e mantém o seu `orm_state`. Um drop de uma entidade também remove as
chaves estrangeiras de outras tabelas que apontam para ela, sem tocar nos seus dados; um push de uma entidade cria as
suas chaves estrangeiras para uma tabela fora do escopo só quando o banco de dados a tem. Uma fonte que não está no
stage é um erro. Na CLI, `lambdaorm read` e `lambdaorm fetch` recebem `--sources` e `--entities` (listas separadas por
vírgulas).

## Push {#push}

O push atualiza as fontes (bancos de dados) com o esquema, por meio do comando `lambdaorm push`.

O push compara o modelo com os próprios bancos de dados: cria as tabelas que faltam, adiciona e altera colunas, renomeia as colunas declaradas com `previousMapping` e nunca remove o que existe apenas no banco de dados. Uma alteração que pode perder dados o interrompe, a menos que `--allow-destructive` seja informado. `lambdaorm push -o <dir>` grava o DDL como um script por fonte (`<stage>.<source>.sql`) sem aplicá-lo.

[Mais informações](SchemaSynchronization-Push.md)

## Pull {#pull}

O pull atualiza o esquema com a estrutura das fontes (bancos de dados), por meio do comando `lambdaorm pull`. O que foi escrito à mão no esquema (relações, listeners, stages) é mantido. Por padrão também remove do esquema o que os bancos de dados já não têm; `lambdaorm pull --keep` não remove nada.

[Mais informações](SchemaSynchronization-Pull.md)

## Fetch {#fetch}

O fetch mostra as diferenças entre as fontes e o esquema, sem aplicar nenhuma alteração, por meio do comando `lambdaorm fetch`. O resultado é vazio quando os bancos de dados estão sincronizados com o modelo, e o comando termina com código 1 quando há diferenças (útil em CI).
Para ver os bancos de dados como estão (tabelas, colunas com o seu tipo nativo, chaves, índices e relações), use `lambdaorm read` ou `orm.stage.read()`. Cada mapping que ele dá diz, em `dbSchema`, o esquema do banco de dados que leu (veja [Mecanismos](Engines.md#stage-commands)).

[Mais informações](SchemaSynchronization-Fetch.md)

## Introspect {#introspect}

O introspect atualiza o esquema a partir da estrutura de um arquivo de dados JSON e depois envia as alterações para as fontes (bancos de dados), por meio do comando `lambdaorm introspect`.

[Mais informações](SchemaSynchronization-Introspect.md)

## Incorporate {#incorporate}

O incorporate faz o mesmo que o introspect e depois importa os dados do arquivo para as fontes (bancos de dados), por meio do comando `lambdaorm incorporate`.

[Mais informações](SchemaSynchronization-Incorporate.md)

## Migrações {#migrations}

Cada push grava seu DDL e o DDL que o desfaz. Com `infrastructure.migrations`, o banco de dados mantém o histórico de suas migrações, e `lambdaorm migrate` as lista ou volta a uma versão.

[Mais informações](SchemaSynchronization-Migrations.md)

## Seed {#seed}

O seed insere os dados com os quais um stage começa (`stages[].seed`), por meio do comando `lambdaorm seed` ou `lambdaorm push --seed`. Ele insere apenas as linhas que ainda não existem, então pode ser executado novamente.

[Mais informações](SchemaSynchronization-Seed.md)
