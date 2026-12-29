# Vistas y roles {#views-and-roles}

No todos deben ver los mismos datos. Una vendedora necesita los clientes de su país, un agente de IA necesita saber quién
es un cliente pero no su número fiscal, y un reporte solo necesita totales. En el Data Gateway esto se define con
**vistas** y **roles**: una sola vez, en un solo lugar, y vale para quien sea que pregunte y desde donde pregunte.

- **La vista dice qué existe**: qué entidades y propiedades, y cuáles se enmascaran.
- **El rol dice qué se puede hacer con eso**: qué se lee, qué se escribe y en qué filas.
- **El contexto dice quién pregunta**: su país, su empresa. Los roles lo usan para elegir las filas.

![El dominio se acota con la vista, después con el rol, y el contexto dice de quién son las filas](images/views-roles-layers.svg)

Cada paso solo puede quitar. Un rol nunca da algo que su vista no tiene.

## Un ejemplo {#example}

Una tienda tiene tres entidades: `Customers` (clientes), `Orders` (pedidos) y `Salaries` (sueldos). Tres usuarios
necesitan sus datos:

- **Ana**, vendedora de Argentina: trabaja con los clientes y los pedidos de su país.
- **support-bot**, un agente de IA: responde preguntas sobre cualquier cliente, sin ver sus datos personales.
- **monthly-report**, un servicio: suma las ventas, y no necesita saber quién compró.

![A qué llega cada uno de los tres usuarios de Customers, Orders y Salaries](images/views-roles-callers.svg)

Nadie llega a `Salaries`: ninguna vista la lista, así que para los tres **no existe**.

## Qué le pasa a los datos {#data}

Ana y el agente leen la misma tabla, y cada uno recibe algo distinto:

![La misma tabla de clientes: el agente recibe el email enmascarado y sin taxId; Ana recibe solo las filas de su país](images/views-roles-table.svg)

Los datos de la base no cambian, y no hay copias que mantener.

## Cómo se escribe {#yaml}

Las vistas y sus roles están en el esquema:

```yaml
# lambdaORM.yaml
infrastructure:
  views:
    - name: sales
      entities:                                      # lo que existe en esta vista: sin Salaries
        - { name: Customers }
        - { name: Orders }
      roles:
        - name: seller
          entities:                                  # lo que puede hacer este rol, y en qué filas
            - { name: Customers, readExp: 'country == context.country' }
            - { name: Orders, write: true, readExp: 'country == context.country' }

    - name: support
      pii: mask                                      # enmascara lo que el dominio marca con pii
      entities:
        - name: Customers
          properties:
            - { name: "*" }
            - { name: taxId, exclude: true }         # no existe en esta vista
        - { name: Orders }
      roles:
        - name: agent
          entities:
            - { name: "*", read: true }              # solo lee

    - name: reports
      entities:
        - name: Orders
          properties:                                # solo estas: no quién compró
            - { name: id, exclude: true }            # una clave se ve, salvo que se excluya
            - { name: country }
            - { name: total }
            - { name: status }
      roles:
        - name: reader
          entities:
            - { name: Orders, read: true }
```

`pii: mask` enmascara las propiedades que el dominio marca como datos personales. **Lo que no está marcado no se
enmascara**:

```yaml
domain:
  entities:
    - name: Customers
      properties:
        - { name: email, pii: email }                # es un dato personal
        - { name: phone, pii: phone }
```

Y el gateway dice qué rol tiene cada usuario:

```yaml
# data-gateway.config.yaml
authorization:
  users:
    ana:
      roles: [ shop.sales.seller ]                   # esquema.vista.rol
      context: { country: AR }                       # el país de sus filas
      keys: [ { name: ana, value: $ANA_KEY } ]
    support-bot:
      roles: [ shop.support.agent ]
      keys: [ { name: bot, value: $SUPPORT_BOT_KEY } ]
    monthly-report:
      roles: [ shop.reports.reader ]
      keys: [ { name: report, value: $REPORT_KEY } ]
```

## Qué recibe cada uno {#answers}

Los tres mandan **la misma consulta**, cada uno con su clave:

```typescript
Customers.map(p => [p.name, p.email])
```

**Ana** recibe dos clientes, los de Argentina:

```json
[
  { "name": "Elena Paz",  "email": "elena.paz@mail.com" },
  { "name": "Bruno Sosa", "email": "bruno@mail.com" }
]
```

**support-bot** recibe los tres, con el email enmascarado:

```json
[
  { "name": "Elena Paz",  "email": "e********@mail.com" },
  { "name": "Bruno Sosa", "email": "b****@mail.com" },
  { "name": "Carla Lima", "email": "c****@mail.com" }
]
```

**monthly-report** recibe un error, porque en su vista no hay clientes:

```text
ViewError: the entity Customers is not in the view reports.reader
```

## Por qué no se puede saltar {#why-it-holds}

Los límites no se revisan al final, sobre la respuesta. Son parte de la consulta que recibe la base:

![La clave de Ana da su usuario, su rol y su país, y la consulta de la base ya lleva el filtro de su rol](images/views-roles-request.svg)

Estos son intentos de ir más allá, con la respuesta del gateway:

| Intento | Respuesta |
| --- | --- |
| El agente pide `taxId` | Un error: para él, esa propiedad no existe |
| Cualquiera pide `Salaries` | `ViewError`: la entidad no está en la vista |
| El agente escribe un pedido | `ForbiddenError`: no tiene el permiso `write` |
| Ana cambia, o crea, un pedido de Brasil | `AuthorizationError`: esa fila está fuera de su rol |
| Ana manda otro país en el contexto de su consulta | Se ignora: el contexto es el de su usuario |
| El agente pide la vista `default.owner` | No la obtiene: sigue viendo la suya |
| El agente busca un cliente por su email real | Nada: solo puede filtrar por lo que ve, el email enmascarado |

Es igual por REST, WebSocket y MCP.

## ¿En la vista o en el rol? {#view-or-role}

Los dos pueden quitar entidades y propiedades, filtrar filas y enmascarar. Una regla simple:

| Si el límite… | Va en | Ejemplo |
| --- | --- | --- |
| vale para todos los que usan la vista | la **vista** | nadie de soporte ve `taxId` |
| cambia de uno a otro | un **rol** | el agente solo lee; un supervisor también escribe |
| depende de quién pregunta | un **rol**, con el contexto | cada vendedor, las filas de su país |

Si dos grupos ven cosas distintas, haz dos vistas. Si ven lo mismo y pueden hacer cosas distintas, haz una vista con dos
roles.

## Para un agente de IA {#ai-agents}

Todo lo que un agente lee llega también al proveedor de su modelo. Antes de darle una clave:

1. **Haz una vista para él**, solo con las entidades y propiedades de su tarea.
2. **Quita los datos personales y sensibles que no necesita** (`exclude: true`).
3. **Enmascara lo que solo necesita reconocer**: márcalo con `pii` en el dominio, y escribe `pii: mask` en la vista.
4. **Dale un rol que solo lee**, salvo que su tarea sea escribir.
5. **Pruébalo con su clave**: pide algo que no debe ver, y comprueba que no puede.

!!! warning "Tres cosas fáciles de pasar por alto"
    - **El rol `default.owner` no tiene límites**: lee y escribe todo el dominio. No es para un agente.
    - **El texto libre no se enmascara solo**: una nota o un comentario puede tener nombres y teléfonos. Si el agente no lo
      necesita, quítalo.
    - **Una clave se ve aunque no la listes, y `pii` no la enmascara.** Si es un dato personal, como un número de documento,
      exclúyela por su nombre (`exclude: true`), y también las claves que apuntan a ella (`customerId`). λORM las sigue
      usando por dentro para traer las relaciones, pero no las devuelve. Desde el gateway 9.50.0.

## Para seguir {#more}

- [Vistas](../schema/Views.md) y [Roles](../schema/Roles.md): todas sus opciones.
- [Contexto y filtros de filas](../schema/Context.md): quién da el contexto y dónde se usa.
- [Roles y usuarios de los agentes](../ai/Roles.md): los que el gateway ya trae.
- [Seguridad con IA](../ai/Security.md): qué llega al modelo, y las instrucciones escondidas en los datos.
- [Administración](../ide/Administration.md#views-and-roles): cómo editarlos en el IDE, sin escribir YAML.
