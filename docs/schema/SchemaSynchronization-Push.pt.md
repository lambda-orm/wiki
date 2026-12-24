# Push {#push}

Esta página explica o push, que atualiza as fontes (bancos de dados) de um stage com o esquema: como ele funciona, e como rodá-lo com `dgw push`, a partir da IDE ou de uma aplicação.
Execute-o depois de alterar o domínio ou os mapeamentos, para que os bancos de dados recebam as novas tabelas e colunas.

## Como o push funciona {#how-push-works}

O push lê os bancos de dados do stage (como faz o [fetch](SchemaSynchronization-Fetch.md)) e gera o DDL que os leva ao modelo:

- As tabelas que não existem são criadas com sua chave primária, chave única, chaves estrangeiras e índices. Um índice com `unique: true` é criado como índice único (`CREATE UNIQUE INDEX`; no MongoDB, um índice único).
- Nas tabelas existentes, as colunas que faltam são adicionadas (`ALTER TABLE … ADD`) e as colunas com outro tipo, comprimento ou nulabilidade são alteradas, com a sintaxe de cada mecanismo (no MySQL e no MariaDB a definição completa, de modo que o `AUTO_INCREMENT` é mantido; no SQL Server o tipo com sua nulabilidade).
- Uma tabela existente recebe também o que o modelo tem e ela não: a sua chave única (a menos que o banco já a tenha como um índice único), os seus índices e as suas chaves estrangeiras, comparados pelas suas colunas como faz o `fetch`. Assim, um push sobre um banco criado à mão, ou com outra ferramenta, o completa. As `constraints` de uma entidade são validações do λORM, não DDL: não interrompem o push.
- Uma coluna declarada com `previousMapping` no mapeamento de sua propriedade é renomeada (`ALTER TABLE … RENAME COLUMN`, SqlServer `sp_rename`) em vez de ser adicionada. Veja [Renomear uma coluna](SchemaDefinition-Infrastructure.md#rename-a-column-with-previousmapping).
- **O push nunca remove** nada que exista apenas no banco de dados (tabelas, colunas). O `fetch` o informa, para que possa ser removido à mão se necessário.
- Os tipos das colunas seguem os tipos das propriedades e o `dbType` do mapeamento da propriedade. Veja [Tipos de propriedade](SchemaDefinition-Domain.md#property-types).
- Cada entidade vai para a fonte escolhida pelas regras do stage; uma fonte sem condição recebe apenas as entidades que nenhuma outra fonte recebeu.
- Com `--source` ou `--entities`, o push altera só essa parte do stage, e grava em `orm_state` só as
  suas entidades; a migração é registrada com a sua fonte. As chaves estrangeiras de uma entidade para uma tabela fora
  do escopo só são criadas quando o banco de dados tem essa tabela. Veja [Algumas fontes ou entidades](SchemaSynchronization.md#some-sources-or-entities).
- **Uma alteração que pode perder dados interrompe o push**: alterar uma coluna para um tipo que não é mais amplo (`decimal` para `integer`, texto para data) ou para um texto mais curto (`string(50)` para `string(20)`). O push lista essas alterações e falha com um `DestructiveChangeError`; `--allow-destructive` as aplica. Tornar um tipo ou um comprimento mais amplo não é destrutivo. Veja [Migrações](SchemaSynchronization-Migrations.md).
- No SQLite, a chave única é um índice único, as chaves estrangeiras não são criadas e uma alteração do tipo ou da nulabilidade de uma coluna é um erro. No MongoDB, que não tem esquema, o push cria as coleções e seus índices; no MongoDB Atlas um índice vetorial é um índice de busca vetorial (veja [Vetores](../queries/JsonVectorsPoints.md#vectors)). Em uma fonte Http ou Grpc o push não faz nada. Veja [Mecanismos de banco de dados](Engines.md).

Como a comparação é feita com os bancos de dados, o push funciona da mesma forma em qualquer host ou job de CI: ele não precisa da pasta `orm_state` de um push anterior.
A pasta `orm_state` continua sendo gravada, como registro do que foi aplicado.

Renomear uma tabela não é suportado.

## dgw {#dgw}

O gateway roda o push no workspace do esquema, como um job da sua porta de
[management](../data-gateway/Admin.md#the-commands), e mostra antes as suas sentenças (a prévia). Aplicar as
mudanças:

```sh
dgw push
```

| Opção | Descrição |
|--------|-------------|
| `--stage` | Nome do stage (padrão: o stage padrão do papel). |
| `--source` | Só esta fonte do stage. |
| `--entities` | Só estas entidades (ou tabelas do banco de dados), separadas por vírgulas. |
| `--allow-destructive` | Aplica também as mudanças que podem perder dados (a ação `destructive`). |
| `--dry-run` | Mostra as sentenças e não aplica nada (veja abaixo). |
| `--yes`, `-y` | Aplica-as sem perguntar (um pipeline). |
| `--wait` | Se o esquema estiver rodando outro comando, espera que ele termine. |

Para inserir os dados com que o stage começa, rode `dgw seed` depois do push (veja
[Seed](SchemaSynchronization-Seed.md)). Na [IDE](../ide/Sources.md#push), **push…** mostra a mesma prévia.

Exemplo do DDL gerado em um banco de dados vazio:

```sql
CREATE TABLE Countries (name VARCHAR(80) NOT NULL ,iso3 VARCHAR(3) NOT NULL ,CONSTRAINT Countries_PK PRIMARY KEY (iso3));
ALTER TABLE Countries ADD CONSTRAINT Countries_UK UNIQUE (name);
CREATE TABLE States (id INTEGER NOT NULL ,name VARCHAR(80) NOT NULL ,countryCode VARCHAR(3) NOT NULL ,CONSTRAINT States_PK PRIMARY KEY (id));
ALTER TABLE States ADD CONSTRAINT States_UK UNIQUE (countryCode,name);
ALTER TABLE States ADD CONSTRAINT States_country_FK FOREIGN KEY (countryCode) REFERENCES Countries (iso3);
```

Depois de adicionar uma propriedade `phone` a `Customers` e renomear a coluna `icon` para `icon_name` (com `previousMapping: icon`), um push gera apenas essas alterações:

```sql
ALTER TABLE customers ADD phone VARCHAR(32);
ALTER TABLE categories RENAME COLUMN icon TO icon_name;
```

### Gerar o DDL sem aplicá-lo {#generate-the-ddl-without-applying-it}

Com `--dry-run`, o push mostra o DDL de cada fonte, mas não o aplica. Um banco de dados em sincronia com o modelo não
dá sentenças.

```sh
dgw push --stage default --dry-run            # the preview: the sentences of each source
dgw push --stage default --dry-run -o json    # the same, as JSON
```

O dgw não grava as sentenças em arquivos: para aplicá-las com o seu próprio processo de deploy, pegue-as do JSON. O
próprio gateway registra o que cada push aplicou, em `orm_state`.

### Arquivos em orm_state {#files-in-orm_state}

Quando o push aplica as alterações, ele as registra na pasta `orm_state`:

```sh
├── orm_state
│   ├── default-model.json
│   └── main
│       ├── U231122154351__push.sql
│       └── V231122154351__push.sql
```

- `<stage>-model.json`: o modelo do stage no último push.
- `<source>/V<yyMMddHHmmss>__push.sql`: as sentenças executadas nessa fonte. A versão é a data, de modo que os arquivos de dois desenvolvedores não colidem no git.
- `<source>/U<yyMMddHHmmss>__push.sql`: as sentenças que as desfazem (veja [Migrações](SchemaSynchronization-Migrations.md)).

Laboratórios:

- [Simples](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/01-simple)
- [Dois stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages)
- [Northwind](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/05-northwind)
- [Northwind com múltiplas fontes](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources)
- [Northwind CQRS](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/08-northwind-cqrs)

## A partir de uma aplicação {#from-an-application}

O [cliente de Node](../clients/node/index.md) tem também o management do gateway (`createAdmin`): uma prévia dá as
sentenças sem aplicá-las, e `command` as aplica:

```typescript
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'

(async () => {
	// the management port of the gateway, with a session opened with the API key
	const admin = createAdmin('http://localhost:9292')
	await admin.login(apiKey(process.env.LAB_API_KEY!))
	try {
		// the sentences, by source, without applying them
		const preview = await admin.preview('lab', 'push', { stage: 'default' })
		console.log(JSON.stringify(preview.sentences, null, 2))
		// apply them ({ stage: 'default', allowDestructive: true } also applies the changes that can lose data)
		const job = await admin.command('lab', 'push', { stage: 'default' })
		console.log(job.status)
		// only part of the stage: one source or some entities
		await admin.command('lab', 'push', { stage: 'default', source: 'sales' })
	} finally {
		await admin.logout()
	}
})()
```
