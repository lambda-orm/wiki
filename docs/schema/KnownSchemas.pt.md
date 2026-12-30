# Produtos conhecidos {#known-schemas}

O λORM vem com os esquemas de **411 produtos conhecidos**, em 73 categorias: identidade (Keycloak), observabilidade
(Grafana), ERP (Odoo), e-learning (Moodle), e-commerce, faturamento, DevOps, IA… Com um deles você consulta os dados de um
produto que já tem instalado, relaciona-o com as suas próprias entidades e lhe dá views e papéis, sem modelar as suas
tabelas.

Cada um tem, por versão, as suas entidades com as suas relações, o mapping de cada banco de dados em que roda, e um
projeto de consultas de exemplo, todas de leitura.

## Como um produto é lido {#kinds}

O mesmo produto pode aparecer até três vezes, com entidades e consultas diferentes:

| O seu nome | É lido | Quantos |
| --- | --- | --- |
| `keycloak` | do seu **banco de dados** (PostgreSQL, MySQL, SQLite, MongoDB…: os que o produto suporta) | 212 |
| `keycloak_api` | pela sua **API REST**: um [source `Http`](HttpSource.md) | 181 |
| `gitea_mcp` | pelas ferramentas do seu **servidor MCP**: um [source `Mcp`](McpSource.md) | 18 |

Os que têm um servidor MCP: `aws_knowledge`, `clickhouse`, `directus`, `gitea`, `grafana`, `kubernetes`,
`microsoft_learn`, `mlflow`, `mongodb`, `n8n`, `netbox`, `sonarqube`, `superset`, `tempo`,
`temporal`, `twenty`, `umami` e `victoriametrics`.

Um produto pode ter várias versões (`keycloak` tem 14): contando-as, são 431 esquemas. Alguns não são de um produto, mas
um modelo genérico de um negócio (controle de acesso, uma clínica, uma frota), para começar a partir dele.

A lista inteira, com o que cada um tem, está no assistente da IDE (abaixo), por categoria e com uma busca, e na resposta
de `GET /admin/known-schemas` da administração.

## Fontes públicas {#public}

22 deles não são de um produto que se instala, mas de um serviço público com os seus próprios dados: 8 bancos de dados
(Ensembl, Rfam, RNAcentral, FlyBase, o UCSC Genome Browser…), 12 APIs (World Bank, USGS, GBIF, UniProt, openFDA,
ClinicalTrials.gov…) e 2 servidores MCP (Microsoft Learn e AWS Knowledge). O seu esquema tem a conexão que quem os mantém
publica: não há nada a preencher, e as suas consultas de exemplo rodam como estão. Não têm dados de exemplo, porque têm os
seus próprios.

São servidores compartilhados, só de leitura: limite cada consulta, mantenha poucas conexões e leia os termos de cada um.

## Adicionar um a um esquema {#adding}

**Pela IDE:** o **+** → **source** → **Conhecido**. O assistente pede a versão, as entidades e propriedades, as consultas
e a conexão, passo a passo: [Novo source](../ide/SourceWizard.md#known).

![O catálogo na IDE](../ide/images/ide-source-wizard-catalog.png)

**Pela API** da administração, os mesmos passos ([Administração](../data-gateway/Admin.md#schema-wizard)):

```sh
curl http://data-gateway:9090/admin/known-schemas -H "X-Data-Gateway-Session: $TOKEN"
curl "http://data-gateway:9090/admin/known-schemas/keycloak?version=26.4.6" -H "X-Data-Gateway-Session: $TOKEN"
```

Um exemplo completo, com uma view mascarada e um papel que só lê: [Um agente sobre o Keycloak](../ai/Keycloak.md).

## Antes de conectá-lo {#care}

- **Escolha a versão que você tem instalada.** As tabelas de um produto mudam entre versões; quando a sua não está ali,
  pegue a mais próxima e use **Comparar** no seu [source](../ide/Sources.md#compare).
- **A sua estrutura é do produto.** Não execute `push`, `drop` nem `migrate` no seu banco de dados: mudariam as suas
  tabelas.
- **Use um usuário do seu banco de dados que só leia.** As consultas de exemplo só leem, mas as entidades podem ser
  escritas por quem tem um papel que escreve.
- **Restrinja-o com views e papéis.** Um esquema tem todas as tabelas do produto, também as que guardam senhas, sessões e
  tokens: deixe-as de fora ao adicioná-lo, ou fora das [views](Views.md).
- **Escreva pela sua API**, não nas suas tabelas, quando tiver que mudar algo: o produto tem regras que o seu banco de
  dados não conhece.
