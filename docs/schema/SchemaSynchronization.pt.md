# Sincronização {#synchronization}

Esta página resume os comandos que mantêm o esquema e os bancos de dados de um stage em sincronia.

A sincronização funciona nas duas direções: do esquema para as fontes (bancos de dados), e das fontes para o arquivo do
esquema (`lambdaORM.yaml`). O [Data Gateway](../index.md) roda cada operação no workspace do esquema, com as suas
conexões, como um job da sua porta de [management](../data-gateway/Admin.md#the-commands): a partir do
[dgw](../clients/cli/index.md) (`dgw push`, `dgw pull`…), da [IDE](../ide/Administration.md) ou pela sua API. Uma operação
que muda os bancos de dados ou o esquema mostra antes uma prévia e roda exatamente o que mostrou.

| Operação    | dgw                | Direção                      | Muda o esquema | Muda os bancos de dados |
|-------------|--------------------|------------------------------|:--------------:|:-----------------------:|
| push        | `dgw push`         | esquema → bancos de dados    | não            | sim                     |
| pull        | `dgw pull`         | bancos de dados → esquema    | sim            | não                     |
| fetch       | `dgw fetch`        | compara os dois              | não            | não                     |
| read        | `dgw read`         | lê os bancos de dados como estão | não        | não                     |
| introspect  | `dgw introspect`   | arquivo de dados → esquema → bancos de dados | sim | sim                  |
| incorporate | `dgw incorporate`  | arquivo de dados → esquema → bancos de dados, depois importa os dados | sim | sim |
| migrate     | `dgw migrate`      | histórico → bancos de dados (volta a uma versão) | não | sim                 |
| seed        | `dgw seed`         | arquivos de dados do stage → bancos de dados | não | sim                  |
| drop        | `dgw drop`         | apaga as tabelas do stage    | não            | sim                     |

O dgw precisa da URL de management e de uma sessão (`dgw profile set … --admin-url …`, `dgw login`); `--stage` escolhe
o stage (sem ele, o stage padrão do papel). Em um terminal mostra a prévia e pergunta; `--yes` a roda sem perguntar (um
pipeline) e `--dry-run` a mostra e não roda nada.

```sh
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw login
dgw fetch --stage default || dgw push --stage default --yes
```

## Algumas fontes ou entidades {#some-sources-or-entities}

`fetch`, `push`, `drop`, `pull`, `introspect` e `incorporate` podem trabalhar sobre uma parte de um stage: `--source`
pega uma fonte do stage, e `--entities` algumas entidades do modelo (uma tabela que o modelo não tem, pelo nome).

```sh
dgw push --source sales
dgw drop --entities AuditLogs --confirm default
dgw fetch --entities Orders
```

O que fica fora do escopo não é lido nem alterado, e mantém o seu `orm_state`. Um drop de uma entidade também apaga as
chaves estrangeiras de outras tabelas que apontam para ela, sem tocar nos seus dados; um push de uma entidade cria as
suas chaves estrangeiras para uma tabela fora do escopo só quando o banco de dados a tem. Uma fonte que não está no
stage é um erro. `dgw read --source sales` lê uma fonte.

## Push {#push}

O push atualiza as fontes (bancos de dados) com o esquema: `dgw push`.

O push compara o modelo com os próprios bancos de dados: cria as tabelas que faltam, adiciona e altera colunas, renomeia as colunas declaradas com `previousMapping` e nunca apaga o que existe só no banco de dados. Uma mudança que pode perder dados o interrompe, a não ser que se use `--allow-destructive`. `dgw push --dry-run` mostra o DDL, fonte por fonte, sem aplicá-lo.

[Mais informações](SchemaSynchronization-Push.md)

## Pull {#pull}

O pull atualiza o esquema com a estrutura das fontes (bancos de dados): `dgw pull`. O que foi escrito à mão no esquema (relações, listeners, stages) é mantido. Por padrão ele também remove do esquema o que os bancos de dados já não têm; `dgw pull --keep` não remove nada.

[Mais informações](SchemaSynchronization-Pull.md)

## Fetch {#fetch}

O fetch mostra as diferenças entre as fontes e o esquema, sem aplicar nenhuma mudança: `dgw fetch`. O resultado é vazio quando os bancos de dados estão em sincronia com o modelo, e o comando termina com código 1 quando há diferenças (útil em CI).
Para ver os bancos de dados como estão (tabelas, colunas com o seu tipo nativo, chaves, índices e relações), use `dgw read`. Cada mapping que ele devolve diz, em `dbSchema`, o esquema do banco de dados que leu (veja [Mecanismos](Engines.md#stage-commands)).

[Mais informações](SchemaSynchronization-Fetch.md)

## Introspect {#introspect}

O introspect atualiza o esquema a partir da estrutura de um arquivo de dados JSON e depois aplica as mudanças às fontes (bancos de dados): `dgw introspect`.

[Mais informações](SchemaSynchronization-Introspect.md)

## Incorporate {#incorporate}

O incorporate faz o mesmo que o introspect e depois importa os dados do arquivo para as fontes (bancos de dados): `dgw incorporate`.

[Mais informações](SchemaSynchronization-Incorporate.md)

## Migrações {#migrations}

Cada push escreve o seu DDL e o DDL que o desfaz. Com `infrastructure.migrations`, o banco de dados guarda o histórico das suas migrações, e `dgw migrate` as lista ou volta a uma versão.

[Mais informações](SchemaSynchronization-Migrations.md)

## Seed {#seed}

O seed insere os dados com que um stage começa (`stages[].seed`): `dgw seed`, em geral depois de um `dgw push`. Só insere as linhas que ainda não estão lá, então pode ser rodado de novo.

[Mais informações](SchemaSynchronization-Seed.md)
