# Drop {#drop}

Remove todos os objetos de banco de dados de um stage, mas não o próprio banco de dados. Com `-o`, imprime as instruções em vez de executá-las.

Planeja a partir do que os bancos de dados têm do modelo e do `orm_state`, como faz o [push](Push.md): remove só as
tabelas, chaves estrangeiras e índices que os bancos de dados têm, as chaves estrangeiras pelos nomes que o banco de
dados lhes dá. Assim, as instruções de `-o` são as que são executadas, mesmo quando o banco de dados foi alterado fora
do λORM ou falta o `orm_state` (outro host, um job de CI). Para remover só algumas fontes ou entidades, use
`orm.stage.drop({ stage, sources, entities })` da biblioteca (veja [Algumas fontes ou entidades](../../schema/SchemaSynchronization.md#some-sources-or-entities)).

## Opções {#options}

| Opção | Abreviação | Descrição |
| :-- | :-- | :-- |
| workspace | `-w` | Caminho do projeto (padrão: o diretório atual). |
| stage | `-s` | Nome do stage (padrão: o primeiro stage do esquema). |
| envfile | `-e` | Lê um arquivo de variáveis de ambiente. |
| output | `-o` | Gera as instruções, mas não as aplica. |
| force | `-f` | Se uma instrução falhar, continua com as instruções seguintes. |

## Exemplo {#example}

```sh
lambdaorm drop -w lab/countries -e lab/countries/.env
```
