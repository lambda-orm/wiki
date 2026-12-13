# Uso {#usage}

Estas páginas mostram diferentes formas de usar o λORM com o mesmo domínio de exemplo (Northwind) em diferentes
infraestruturas: uma única fonte, várias fontes, CQRS com vários stages e um cliente Node.js conectado a um
[Data Gateway](../data-gateway/index.md).

Para manter os esquemas curtos, as propriedades, chaves, índices e relações das entidades, assim como os mapeamentos,
foram omitidos. Os esquemas completos estão nos [labs](../labs/index.md).

- [Fonte única](SingleSource.md)
- [Várias fontes](MultipleSources.md)
- [CQRS](Cqrs.md)
- [CQRS com Kafka](CqrsKafka.md)
- [Cliente Node.js](../clients/Node.md)

## Verificar as conexões {#checking-the-connections}

`orm.checkConnections()` abre e libera uma conexão de cada fonte, assim um banco de dados fora do ar, credenciais erradas ou uma variável de ambiente não definida aparecem ao iniciar, e não na primeira consulta. Não lança erros: responde, para cada fonte, se a conexão abriu, em quantos milissegundos e por que não.

```typescript
await orm.init('./lambdaORM.yaml')
const checks = await orm.checkConnections({ timeout: 5000 })
// [ { source: 'Catalog', ok: true, ms: 12 }, { source: 'Crm', ok: false, ms: 5001, error: 'no answer in 5000 ms' } ]
for (const check of checks.filter(p => !p.ok)) console.error(check.source, check.error)
```

| Opção | Descrição | Padrão |
| --- | --- | --- |
| `stage` | As fontes deste stage. |  |
| `sources` | Estas fontes. |  |
| `timeout` | Milissegundos que espera cada conexão. | 10000 |

Sem `stage` nem `sources`, verifica todas as fontes que têm conexão. Desde `@lambdaorm/lib` 6.1.0; `checkConnections`, `onDataChange` e `outbox` fazem parte da interface `IOrm`.

## Considerações {#considerations}

- Tanto com `@lambdaorm/lib` quanto com `@lambdaorm/data-gateway-client-node`, as consultas podem ser escritas como
  expressões lambda ou como strings.
- As consultas são escritas sobre o modelo do domínio e não dependem da infraestrutura. Um projeto pode começar com uma
  infraestrutura simples e alterá-la depois sem mexer no código.
- Os ambientes de desenvolvimento, teste e produção podem ter infraestruturas diferentes (stages) com o mesmo código.
- Desde `@lambdaorm/lib` 5.0.0, uma leitura omite as propriedades cujo valor é `null`, `""` ou `[]`: uma linha dos
  resultados acima tem apenas as propriedades com valor. `includeNull` e `includeEmpty` as mantêm (veja
  [Valores nulos e vazios](../queries/Select.md#null-and-empty-values)).

Muitos outros casos de uso podem ser resolvidos configurando o esquema e escrevendo consultas. Explore os
[labs](../labs/index.md) e o restante desta documentação.
