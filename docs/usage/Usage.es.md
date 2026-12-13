# Uso {#usage}

Estas páginas muestran distintas formas de usar λORM con el mismo dominio de ejemplo (Northwind) sobre distintas
infraestructuras: una sola fuente, varias fuentes, CQRS con varios stages y un cliente de Node.js conectado a un
[Data Gateway](../data-gateway/index.md).

Para que los esquemas sean breves, se omiten las propiedades, claves, índices y relaciones de las entidades, así como
los mappings. Los esquemas completos están en los [labs](../labs/index.md).

- [Una sola fuente](SingleSource.md)
- [Varias fuentes](MultipleSources.md)
- [CQRS](Cqrs.md)
- [CQRS con Kafka](CqrsKafka.md)
- [Cliente de Node.js](../clients/Node.md)

## Comprobar las conexiones {#checking-the-connections}

`orm.checkConnections()` abre y libera una conexión de cada fuente, así una base de datos caída, credenciales erróneas o una variable de entorno sin definir aparecen al arrancar, y no en la primera consulta. No lanza errores: responde, por cada fuente, si la conexión se abrió, en cuántos milisegundos y por qué no.

```typescript
await orm.init('./lambdaORM.yaml')
const checks = await orm.checkConnections({ timeout: 5000 })
// [ { source: 'Catalog', ok: true, ms: 12 }, { source: 'Crm', ok: false, ms: 5001, error: 'no answer in 5000 ms' } ]
for (const check of checks.filter(p => !p.ok)) console.error(check.source, check.error)
```

| Opción | Descripción | Por defecto |
| --- | --- | --- |
| `stage` | Las fuentes de este stage. |  |
| `sources` | Estas fuentes. |  |
| `timeout` | Milisegundos que espera cada conexión. | 10000 |

Sin `stage` ni `sources`, comprueba todas las fuentes que tienen conexión. Desde `@lambdaorm/lib` 6.1.0; `checkConnections`, `onDataChange` y `outbox` forman parte de la interfaz `IOrm`.

## Consideraciones {#considerations}

- Tanto con `@lambdaorm/lib` como con `@lambdaorm/data-gateway-client-node`, las consultas se pueden escribir como
  expresiones lambda o como cadenas.
- Las consultas se escriben contra el modelo del dominio y no dependen de la infraestructura. Un proyecto puede empezar
  con una infraestructura sencilla y cambiarla más adelante sin tocar el código.
- Los entornos de desarrollo, pruebas y producción pueden tener infraestructuras (stages) distintas con el mismo código.
- Desde `@lambdaorm/lib` 5.0.0, una lectura omite las propiedades cuyo valor es `null`, `""` o `[]`: una fila de los
  resultados de arriba tiene solo las propiedades con valor. `includeNull` e `includeEmpty` las conservan (ver
  [Valores nulos y vacíos](../queries/Select.md#null-and-empty-values)).

Muchos otros casos de uso se pueden resolver configurando el esquema y escribiendo consultas. Se pueden explorar los
[labs](../labs/index.md) y el resto de esta documentación.
