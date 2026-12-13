# Seed {#seed}

Esta página explica o seed: os dados com que um stage começa (catálogos, um primeiro usuário, dados de teste),
declarados no esquema e aplicados sem duplicá-los. Use-o para preparar um banco de dados novo, um ambiente de
desenvolvimento ou um teste.

```yaml
infrastructure:
  stages:
    - name: dev
      sources: [{ name: db }]
      seed: [data/seed/base.json, data/seed/dev.json]   # relative to the schema, applied in order
```

- **Formato:** cada arquivo é como os do `stage export` (`{ entities: [{ entity, rows }] }`). Os stages podem
  compartilhar arquivos (`base.json`) e adicionar os seus próprios.
- **Idempotente:** de cada entidade, insere apenas as linhas cuja chave (a primária, ou a única quando as linhas não
  trazem a primária, como com uma chave autoincremental) ainda não está no banco de dados. **Uma linha que já está lá
  não é tocada**, de modo que o que alguém alterou no banco de dados permanece. Linhas sem a sua chave são um erro.
- **Quando:** apenas quando é pedido, nunca por conta própria (para que ninguém o aplique em produção por acidente):

```sh
dgw seed --stage dev                        # the rows that are not there yet
dgw push --stage dev --yes && dgw seed --stage dev --yes   # after creating or updating the tables
```

```typescript
await admin.command('lab', 'seed', { stage: 'dev' })   // createAdmin of the Node client
```

- **O que responde:** por arquivo e entidade, as linhas inseridas e as que já estavam lá. Com
  [observabilidade](Observability.md), deixa um evento `schema.change` do tipo `stage.seed`.

O gateway roda o seed como um job da sua porta de [management](../data-gateway/Admin.md#the-commands), com uma prévia
dos arquivos que importa (`stage.import`).
