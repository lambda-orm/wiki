# Papéis {#roles}

A ideia, com um exemplo e gráficos: [Views e papéis](../data-gateway/ViewsAndRoles.md). Esta página é a referência.

Uma [view](Views.md) define **o que existe** para quem a usa. Um **papel** (role) da view define **o que ele pode
fazer** com ela:

1. **quais entidades** da view pode ler (`read`) e escrever (`write`);
2. **quais linhas**: um filtro das linhas que lê (`readExp`) e outro das que escreve (`writeExp`), com o
   [contexto](Context.md) de quem executa a consulta;
3. **quais propriedades** de cada entidade, e se cada uma é lida, escrita ou as duas coisas.

O que o papel não nomeia **não existe para o papel**, como uma entidade que não está na view. As chaves estão na
[Definição](SchemaDefinition-Infrastructure.md#role).

O mesmo domínio, visto por três papéis de três views:

![O mesmo domínio para três papéis: sales.clerk escreve Orders e só vê as linhas do seu país; support.agent vê os emails mascarados e não tem Products; reports.reader não tem Customers](images/views-roles.svg)

- **`sales.clerk`**: sua view tem todo o domínio; o papel escreve `Orders`, lê o resto e só alcança os `Customers` e
  `Orders` do seu país (`readExp: 'country == context.country'`).
- **`support.agent`**: sua view não tem `Products` e mascara o email; o papel só lê.
- **`reports.reader`**: sua view não tem `Customers`; o papel só lê.

As views e os papéis da imagem:

```yaml
infrastructure:
  views:
    - name: sales
      entities:
        - { name: "*" }                                        # todo o domínio
      roles:
        - name: clerk
          entities:
            - { name: Customers, readExp: 'country == context.country' }
            - { name: Orders, write: true, readExp: 'country == context.country' }
            - { name: Products, read: true }
    - name: support
      entities:                                                # sem Products
        - name: Customers
          properties:
            - { name: "*" }
            - { name: email, readExp: 'maskEmail(email)' }
        - { name: Orders }
      roles:
        - name: agent
          entities:
            - { name: "*", read: true }
    - name: reports
      entities:                                                # sem Customers
        - { name: Orders }
        - { name: Products }
      roles:
        - name: reader
          entities:
            - { name: "*", read: true }
```

O país está no [contexto](Context.md) do usuário. Como `clerk` não tem `writeExp`, o `readExp` também filtra o que ele
escreve: um pedido de outro país é um `AuthorizationError`.

É a divisão mais comum, não a única: uma view também pode [filtrar linhas](Views.md#entities), e um papel também pode deixar
de fora ou [mascarar propriedades](#the-properties-of-a-role).

Um esquema com mais papéis, um que estende outro e outro que só vê algumas propriedades:

```yaml
infrastructure:
  views:
    - name: crm
      entities:
        - { name: Companies, childs: true }
        - { name: Customers, childs: true }
        - { name: Locations }
      roles:
        - name: admin
          entities:
            - { name: "*", read: true, write: true }          # tudo o que há na view
        - name: auditor
          entities:
            - { name: Company*, read: true }
        - name: operator
          extends: auditor                                    # o do auditor, e além disso escreve
          entities:
            - { name: Companies, write: true }
        - name: company
          entities:
            - { name: Customers, readExp: 'companyId == context.companyId' }
            - { name: Locations, readExp: 'companyId == context.companyId' }
        - name: customer
          entities:
            - name: Companies
              readExp: 'id == context.companyId'
              properties:
                - { name: id, read: true }
                - { name: name, read: true }
            - name: Locations
              readExp: 'customerId == context.customerId'
              writeExp: 'customerId == context.customerId'
```

## Escolher a view e o papel {#choosing-the-view-and-the-role}

Uma consulta nomeia os dois, `options.view: 'view.papel'`:

```ts
await gateway.execute('Customers.map(p => [p.id, p.name])', {}, { view: 'crm.company', context: { companyId: 12 } })
// SELECT ... FROM crm_customers c WHERE c.company_id = $1      ($1 = 12)
await gateway.execute('Customers.delete()', {}, { view: 'crm.company', context: { companyId: 12 } })
// AuthorizationError: the role company of the view crm can't write Customers
```

| `options.view` | O que é usado |
| --- | --- |
| sem `view`, ou `default` | `default.owner`: o domínio inteiro, sem restrições |
| `support` (uma view sem papéis) | o domínio da view, com leitura e escrita sobre todas as suas entidades |
| `crm` (uma view com papéis) | `ViewError: the view crm requires a role (admin, auditor, operator, company, customer)` |
| `crm.company` | o domínio do papel `company` da view `crm` |
| `crm.nobody` | `SchemaError: Role: nobody not found in the view crm` |

- Uma view com papéis **exige** um papel (exceto `default`, que é `default.owner`): não há um acesso "sem papel" que
  pule a autorização. Quem precisa de tudo usa um papel como `admin` com `"*"`.
- Os nomes de views e papéis não podem ter `.`.
- `dgw schema views` (`GET /views`) dá as views e papéis que a credencial pode usar: o nome completo de cada papel
  (`crm.company`), o nome da view para uma view sem papéis.
- As transações e os scripts herdam a view e o papel; os listeners rodam com `default.owner`
  ([Views](Views.md#the-whole-api)).
- O [Data Gateway](../index.md) escolhe `view.papel` a partir da credencial ou dos claims; um cliente só pode pedir,
  em `options.view`, um dos que a sua credencial tem.

## O domínio de um papel {#the-domain-of-a-role}

Ao carregar o esquema, o λORM calcula **o domínio de cada `view.papel`**: o domínio da view restrito ao que o papel
permite. Uma consulta com `view: 'crm.company'` é compilada contra ele:

- uma entidade que o papel não lista não está presente: nomeá-la (como raiz, em um `include`, em um filtro por
  relação) é o erro de uma entidade que não está na view, com sugestões entre as do papel;
- as relações para uma entidade que o papel não lista não existem para o papel;
- uma entidade com `properties` no papel tem apenas essas: "todos os campos" (`Companies`, um `include` sem `map`) são
  essas;
- os metadados, os tipos e o código gerado são os do papel.

## As entidades de um papel {#the-entities-of-a-role}

| Chave | Descrição |
| --- | --- |
| `name` | Uma entidade **da view**, ou um padrão com `*` (`*`, `Area*`, `*Files`), comparado com as entidades da view. |
| `read` | `true`: pode ler a entidade (`select`, e como `include` ou join de outra). |
| `write` | `true`: pode escrevê-la (`insert`, `update`, `delete`, `upsert`, `merge`, `bulkInsert`, `bulkMerge`). |
| `readExp` | O filtro das linhas que lê. Implica `read: true`. |
| `writeExp` | O filtro das linhas que escreve. Implica `write: true`. |
| `properties` | As propriedades que o papel acessa, cada uma com seu `read` e seu `write` (e seu [`readExp` e `writeExp`](#readexp-and-writeexp-of-a-property)). Sem `properties`, todas as da view. |

- **`read` e `write` são independentes:** `write` não dá `read`. Um papel que escreve sem ler pode inserir, mas um
  `update`/`delete` com um filtro sobre outras propriedades, ou um `upsert`, também precisa de `read`.
- **Várias entradas para a mesma entidade** (`AreaType*` com `read` e `AreaTypes` com `write`): `read` e `write` se
  somam; `readExp`, `writeExp` e `properties` são dados pela entrada mais específica (o nome exato ganha de um padrão;
  entre padrões, o mais longo). Duas entradas igualmente específicas com expressões diferentes são um `SchemaError`.
- Um padrão que não encontra nenhuma entidade da view é um `SchemaError`: um nome mal escrito não fica como uma
  permissão silenciosa. O papel não pode dar mais do que a view.

## Os filtros das linhas: `readExp` e `writeExp` {#the-filters-of-the-rows-readexp-and-writeexp}

São condições sobre as propriedades **do domínio** da entidade (também as que a view ou o papel ocultam) e o contexto
(`context.x`). São validadas ao carregar o esquema, e usam apenas propriedades da entidade e `context` (não relações:
o filtro é uma condição sobre a linha, no `WHERE`, sem joins).

| Filtro | Aplica-se a | Como |
| --- | --- | --- |
| `readExp` | `select` e toda leitura da entidade: `include`, joins por uma relação, filtros por uma relação, subconsultas | É adicionado com `&&` ao filtro da sentença |
| `writeExp` | `update`, `delete` | É adicionado com `&&` ao filtro: apenas as linhas que o cumprem são tocadas |
| `writeExp` | os valores novos de um `update` | Uma segunda condição na sentença, com os valores do `set`: uma linha que sairia dele não é atualizada |
| `writeExp` | `insert`, `bulkInsert` | **Em memória**, sobre cada linha a inserir (depois dos `default` e `writeValue`); uma que não o cumpre é um `AuthorizationError` e nada é enviado (como `WITH CHECK` no PostgreSQL) |

- **`write` sem `writeExp`, com `readExp`:** o filtro das escritas é o `readExp`, assim um papel que só vê suas linhas
  não pode escrever as de outros por esquecer o `writeExp`. Para escrever sem filtro: `writeExp: 'true'`.
- Somam-se ao `filter` da view e do mapeamento ([Contexto](Context.md)).
- Um valor do contexto que o filtro precisa e a execução não traz é um `ContextError`, não zero linhas.
- Viajam como **parâmetros**: a sentença compilada serve a todos que usam o papel, e o plano (`dgw plan`) a mostra com os filtros
  já adicionados. O que se vê no plano é exatamente o que é enviado.
- Com um papel, um `update` **por chave** que não toca nenhuma linha é um `AuthorizationError` (`can't write that row
  of Orders (or it doesn't exist)`), não um sucesso silencioso. **Por chave** é um filtro que compara cada propriedade da chave primária com `==`, com
  um parâmetro (`p.id == id`) ou com um literal (`p.id == 2`, `p.id == "o2"`): as duas formas dão o mesmo erro. Outro
  filtro (`p.status == "new"`, `p.id != id`) não é por chave: 0 linhas, sem erro.

## As propriedades de um papel {#the-properties-of-a-role}

```yaml
- name: Companies
  readExp: 'id == context.companyId'
  properties:
    - { name: id, read: true }
    - { name: name, read: true, write: true }
    - { name: address*, read: true }                # um padrão, como nas entidades
```

- Com `properties`, o papel acessa **apenas** essas (entre as que a view tem). As demais não existem para o papel:
  nomeá-las em `map`, `filter`, `sort`, `insert` ou `update` é o erro de uma propriedade que não existe.
- Cada propriedade tem seu `read` e seu `write`; sem eles, toma os da entidade. Uma propriedade com `read` e sem
  `write`, em uma entidade que o papel escreve, é **somente leitura**: nomeá-la em um `insert`/`update` é um
  `AuthorizationError`.
- A chave primária está presente (para ler) mesmo que não seja listada, a menos que a view a exclua.
- As propriedades que o papel não vê continuam recebendo seu `default` e seu `writeValue` do domínio em um insert (por
  exemplo `createdBy: context.username`).

### `readExp` e `writeExp` de uma propriedade {#readexp-and-writeexp-of-a-property}

```yaml
- name: Customers
  read: true
  write: true
  properties:
    - { name: name }
    - { name: email, readExp: 'lower(email)', writeExp: 'id == context.customer' }
```

- **`readExp`** de uma propriedade em um papel é **a máscara desse papel**: o valor que ele lê, uma expressão da linha
  (como o `readExp` de uma propriedade na [view](Views.md#properties)). Prevalece sobre a máscara da view para esse
  papel; os outros papéis leem a da view (ou o valor). Implica `read: true`.
- **`writeExp`** de uma propriedade em um papel são **as linhas em que o papel escreve essa propriedade**: uma
  condição, como o `writeExp` da entidade, somada apenas às escritas que nomeiam a propriedade. Um `update` que
  escreve `email` leva também `id == context.customer` (sobre a linha atual e sobre os valores novos); um que só
  escreve `name`, não. Um `insert` que escreve `email` verifica a condição em memória com a linha nova. Implica
  `write: true`.
- O mesmo que com o `writeExp` da entidade: um `update` por chave que o filtro deixa sem linhas é um
  `AuthorizationError`, e um `upsert`, `merge` ou `bulkMerge` que escreve a propriedade é um `AuthorizationError` (sua
  sentença não pode aplicar o filtro).
- `readExp` com `read: false`, ou `writeExp` com `write: false`, é um erro ao carregar o schema. Adicionar
  propriedades novas ou ocultá-las continua sendo da view.

## `extends` {#extends}

```yaml
- name: auditor
  entities:
    - { name: Customers, read: true }
- name: operator
  extends: auditor
  entities:
    - { name: Customers, write: true }         # Customers: read (do auditor) + write
```

- Um papel estende outro **da mesma view**: primeiro o pai, completo; depois as entradas do filho. Para cada
  entidade, `read` e `write` se somam, e o `readExp`, o `writeExp` e as `properties` do filho, se os tiver,
  substituem os do pai.
- `read: false` / `write: false` no filho **removem** uma permissão que o pai dá.
- Um `extends` para um papel que não existe, ou um ciclo (`a → b → a`), é um `SchemaError`.

## A permissão de cada operação {#the-permission-of-each-operation}

| Operação | Permissão sobre a entidade | Filtro |
| --- | --- | --- |
| `select` (e `first`, `distinct`, agregados) | `read` | `readExp` |
| `include`, join ou filtro por uma relação para outra entidade | `read` da outra | `readExp` da outra |
| `insert`, `bulkInsert` | `write` | `writeExp` em memória, sobre as linhas |
| `update` por chave ou com um filtro | `write`; também `read` se o filtro nomeia outras propriedades além da chave, ou os valores novos usam os atuais (`p.count + 1`) | `writeExp` no filtro e sobre os valores novos |
| `delete` por chave ou com um filtro | `write`; também `read` se o filtro nomeia outras propriedades além da chave | `writeExp` no filtro |
| `upsert`, `merge`, `bulkMerge` | `read` e `write` | Com um filtro das escritas (`writeExp`, o `readExp` que o substitui, ou o `filter` da view) **não são permitidos** (`AuthorizationError`): seu update por chave sobrescreveria a linha de outro. Use `insert` e `update` |
| `bulkDelete`, `insertConditional` | `write` | O `writeExp` no filtro: `bulkDelete` exclui apenas as linhas que o papel pode escrever, e responde quantas. `insertConditional` não é permitido com um filtro das escritas: sua sentença não pode aplicá-lo |
| `include` em uma escrita (os filhos de uma composição) | `write` de cada entidade incluída | o `writeExp` de cada uma |
| Comandos de stage (`push`, `pull`, `import`, `export`, `drop`, `truncate`) | não com um papel: são de administração | — |

## Erros {#errors}

| Situação | Erro |
| --- | --- |
| Uma view com papéis, sem papel | `ViewError: the view crm requires a role (...)` |
| Um papel que não existe na view | `SchemaError: Role: x not found in the view crm` |
| Uma entidade que não está na view ou no papel | `ViewError: the entity Devices is not in the view crm` |
| Uma ação, uma linha ou uma propriedade que o papel não permite | `AuthorizationError`, com `view`, `role`, `entity`, `action` e, se for uma propriedade, `property` |
| Um valor do contexto que um filtro precisa | `ContextError: context.companyId is required by ...` |
| Um papel mal escrito (uma entidade, padrão ou propriedade que não encontra nada, uma expressão que não compila ou usa uma relação, um `extends` que não existe ou um ciclo, um `.` em um nome) | `SchemaError` ao carregar o esquema |

O gateway responde `ViewError` e `AuthorizationError` com um 403.

## Código gerado {#generated-code}

[`dgw build --view crm.customer`](../clients/cli/index.md) gera o `model.ts` e os repositórios **do papel**:
apenas suas entidades, propriedades e relações, com as propriedades somente leitura como `readonly`. Cada repositório
usa a view e o papel (`constructor (client, options = { view: 'crm.customer' })`) e tem os métodos que o papel permite:

| O papel com a entidade | O repositório estende | Métodos |
| --- | --- | --- |
| lê e escreve | `Repository` | todos (com um filtro das escritas, `upsert`, `merge` e `bulkMerge` são um `AuthorizationError`) |
| só lê | `ReadRepository` | `list`, `distinct`, `first`, `last`, `query` |
| só escreve | `WriteRepository` | `insert`, `bulkInsert`, `update`, `delete` (por sua chave) |

`dgw build --view crm --all-roles` gera o modelo e os repositórios de cada papel da view, cada um em sua pasta
(`domain/admin/`, `domain/customer/`…). Sem `--view`, ou com `--view default`, é `default.owner`: o domínio.
`--view crm` em uma view com papéis é um erro, como `options.view`.

## Desempenho {#performance}

Todas as views e papéis são calculados **ao carregar o esquema** (e ao recarregá-lo): seu domínio, suas permissões e
seus filtros, com `extends`, padrões e `childs` resolvidos. Cada `view.papel` tem sua própria compilação e seu cache,
e a sentença em cache já tem seus filtros e já está autorizada: construí-la e verificá-la acontece uma vez por
expressão e papel, não em cada execução. Um papel que pode tudo sem filtros (`default.owner`, um `admin` com `"*"`)
não é verificado, assim uma consulta sem view custa o mesmo que antes.

O filtro de um papel está em toda sentença de sua entidade: suas propriedades (`companyId`, `customerId`…) precisam de
um índice nas tabelas grandes.
