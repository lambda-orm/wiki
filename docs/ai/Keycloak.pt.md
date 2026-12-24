# Exemplo: um agente sobre o Keycloak {#keycloak}

Este guia conecta um agente de IA aos dados de um produto que você já tem instalado, o
[Keycloak](https://www.keycloak.org), sem lhe dar a senha do banco de dados: ele só lê o que um papel permite, com os
e-mails mascarados. Tudo roda na sua máquina com Docker, com usuários inventados.

No final, o agente responde a perguntas como *"Quais usuários desabilitados ainda têm o papel `billing-admin`?"*.

## O que é iniciado {#start}

```sh
mkdir -p keycloak-agent/workspace && cd keycloak-agent
W=https://lambda-orm.github.io/wiki/ai/keycloak
curl -sO $W/docker-compose.yml
curl -sO $W/data-gateway.config.yaml
curl -sO $W/realm.json
curl -sO $W/grants.sql
curl -s $W/lambdaORM.yaml -o workspace/lambdaORM.yaml
docker compose up -d
```

| Arquivo | O que tem |
| --- | --- |
| [docker-compose.yml](keycloak/docker-compose.yml) | PostgreSQL, Keycloak e o Data Gateway |
| [realm.json](keycloak/realm.json) | o realm `demo`, com três usuários inventados |
| [lambdaORM.yaml](keycloak/lambdaORM.yaml) | o esquema: seis entidades, as suas tabelas, uma view e um papel |
| [data-gateway.config.yaml](keycloak/data-gateway.config.yaml) | o usuário do agente, `auditor`, e a sua chave |
| [grants.sql](keycloak/grants.sql) | o usuário do banco de dados, que lê seis tabelas |

O Keycloak cria as suas tabelas ao iniciar. Quando a primeira linha responder, crie o usuário do banco de dados:

```sh
docker compose logs keycloak | grep "started in"
docker compose exec -T postgres psql -U keycloak < grants.sql
```

## O que o agente pode ver {#role}

Há três barreiras, cada uma mais estreita que a anterior:

1. **O usuário do banco de dados** lê seis tabelas. As que têm senhas, sessões, tokens e segredos não estão entre elas: nem
   mesmo o gateway pode lê-las.
2. **O esquema** tem essas seis entidades e nada mais. Para o agente, `Credentials` não existe.
3. **A view e o papel** mascaram o e-mail e deixam só os usuários, grupos e papéis do realm `demo`:

```yaml
views:
  - name: identity
    entities:
      - name: Users
        properties:
          - { name: "*" }
          - { name: email, readExp: "maskEmail(email)" }
      - { name: "*" }
    roles:
      - name: auditor
        entities:
          - { name: Realms, readExp: "id == context.realm" }
          - { name: Users, readExp: "realmId == context.realm" }
          - { name: Groups, readExp: "realmId == context.realm" }
          - { name: Roles, readExp: "realmId == context.realm" }
          - { name: UserGroups, read: true }
          - { name: UserRoles, read: true }
```

`context.realm` é `demo` porque a configuração do gateway diz isso para o usuário `auditor`; o agente não pode mudá-lo. O
papel não escreve: não tem `write: true`.

Verifique antes de conectar o agente:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: auditor-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Users.map(p => [p.username, p.email, p.enabled])"}'
```

```json
[{"username":"ana","email":"a**@example.com","enabled":true},
 {"username":"bruno","email":"b****@example.com","enabled":false},
 {"username":"carla","email":"c****@example.com","enabled":true}]
```

O administrador do Keycloak, que está no realm `master`, não aparece na resposta.

## Conectar o agente {#connect}

Com o Claude Code:

```sh
claude mcp add --transport http keycloak http://localhost:8081/mcp --header "X-Api-Key: auditor-demo-key"
```

Outros clientes: [Conectar um agente](Connect.md#other-clients). Depois, pergunte:

> Quais usuários desabilitados ainda têm o papel billing-admin?

O agente lê as entidades, escreve a consulta e a executa com `orm_execute`. Esta é a consulta que responde, e o seu
resultado:

```typescript
UserRoles
  .filter(p => p.role.name == "billing-admin" && !p.user.enabled)
  .map(p => { user: p.user.username, email: p.user.email })
```

```json
[{"user":"bruno","email":"b****@example.com"}]
```

Se ele tentar mudar algo, o gateway recusa com `ForbiddenError`.

## Sobre o seu próprio Keycloak {#yours}

- **Parta do catálogo.** O λORM tem o esquema completo do Keycloak, com 101 entidades e versões da 15.0 à 26.8, e 50
  consultas de exemplo: [Produtos conhecidos](../schema/KnownSchemas.md). Escolha a sua versão e só as entidades de que
  precisa.
- **Crie um usuário do banco de dados que só leia**, tabela por tabela, como em `grants.sql`, com a sua própria senha.
- **Use uma cópia ou uma réplica** se puder, e nunca execute `push`, `drop` nem `migrate` nesse banco de dados.
- **Pense para onde vão os dados.** O que o agente lê vai para o provedor do seu modelo: os nomes e os nomes de usuário
  também são dados pessoais. Mascare-os do mesmo modo se o agente não precisar deles.
- **Para mudar algo, use a API do Keycloak**, não as suas tabelas.

## Pará-lo {#stop}

`docker compose down -v` na pasta remove os contêineres e os seus dados.

*O Keycloak é software open source sob a licença Apache 2.0. Os nomes dos produtos são dos seus donos; este guia não é feito
nem endossado pelo projeto Keycloak.*
