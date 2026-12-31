# Primeros pasos {#getting-started}

De nada a una consulta, una consulta escrita por el asistente y un diagrama, sobre Northwind. Unos 10 minutos, con
Docker y un navegador (o la [aplicación de escritorio](Download.md)).

## 1. Un gateway con Northwind {#1-a-gateway-with-northwind}

Sigue los pasos 1 a 4 de los [Primeros pasos](../data-gateway/GettingStarted.md) del Data Gateway: su compose arranca
Postgres, un gateway con Northwind y el IDE web, crea las tablas e importa los datos. El gateway tiene su puerto
`management`, el puerto del IDE, en 9090, al que solo llega el IDE dentro del compose.

Con la [aplicación de escritorio](Download.md) en lugar del IDE web, publica ese puerto solo en tu máquina, en el
servicio `data-gateway` del compose:

```yaml
    ports:
      - "127.0.0.1:9090:9090"   # management, para el IDE de escritorio
```

## 2. La conexión {#2-the-connection}

Abre el IDE: el web en `http://localhost:8090`, o la aplicación de escritorio. La primera vez se abre en una **Nueva
conexión**:

| Campo | Valor |
| --- | --- |
| **Nombre** | `northwind` |
| **Protocolo** | `REST · http` |
| **Dirección del management** | `data-gateway:9090` en el IDE web (como lo alcanza el IDE dentro del compose); `localhost:9090` en la aplicación de escritorio |
| **Autenticación** | **API key**, **Header** `X-Api-Key`, **Clave** `reader-demo-key` |
| **Recordar la clave en este navegador** | marcado, para que no la vuelva a pedir |

La dirección es el primer paso, **Gateway**, y la clave el segundo, **Acceso**: **Probar** dice quién es la clave y la versión del gateway. **Siguiente** lleva al resumen, donde
**Agregar la conexión** la guarda. Una clave que administra el gateway tiene [más pasos](Connections.md#a-new-connection).

![Nueva conexión](images/ide-new-connection.png)

Se abre la página de la conexión. **Quién soy acá** muestra lo que puede hacer `reader`: `read`, nada más. Con él lees y
consultas; lo que guardas queda en tu navegador ([Workbench](Projects.md#where-it-is-saved)).

## 3. El explorador {#3-the-explorer}

A la izquierda, la conexión y su esquema (`/`, el único de este gateway). Un clic en él abre su **Información**: lo que
tiene, y la view, el rol y el stage con los que trabajas. Despliega **domain → Entidades**: las entidades de Northwind.
Un clic en `Orders` abre su vista: sus propiedades, sus relaciones, sus claves, sus filas y su diagrama
([Entidades](Entities.md)).

![La vista de Orders](images/ide-entity-properties.png)

## 4. Una consulta {#4-a-query}

El botón **Consultar** de `Orders` abre una pestaña de consulta con `Orders.page(1, 10)`. Reemplázala por:

```ts
Customers
	.filter(p => p.country == 'Germany')
	.map(p => ({ id: p.id, name: p.name, city: p.city, country: p.country }))
	.sort(p => p.name)
	.page(1, 10)
```

El editor sugiere mientras escribes: después de `Customers.` las cláusulas, después de `p.` los campos y las
relaciones. **run** (Ctrl+Enter) la ejecuta; **table** muestra las filas como una tabla.

![Una consulta y su resultado](images/ide-query.png)

## 5. Una consulta del asistente {#5-a-query-of-the-wizard}

El **+** de la barra → **Nueva consulta**, un nombre y **Crear**; luego **asistente**, en la barra:

1. **partir de** `Orders`;
2. el **+** de `Orders`: marca `Customers` y `Orders.details`, **agregar (2)**; el **+** de `Orders.details`: `Products`;
3. un clic en la caja de `Orders` abre su formulario: desmarca **todos los campos** (solo queda su clave, `id`) y marca
   `orderDate`; **filtro:** `p.customer.country == 'Germany'`; **+ agregar un orden:** `orderDate`, **descendente**;
   **página** `1`, **filas por página** `20`;
4. un clic en `Customers`: desmarca **todos los campos** y marca `name` y `country`; en `Products`: lo mismo, y marca
   `name`. Deja las líneas (`Orders.details`) con todos sus campos;
5. **crear la consulta**, luego **run**.

Cada pedido llega con su cliente y sus líneas, cada línea con su producto. La página
[Asistente de consultas](QueryWizard.md) explica cada paso (sus imágenes son de los mismos pasos en el laboratorio
TPC-H).

![El asistente](images/ide-wizard.png)

## 6. Guárdala {#6-save-it}

**Guardar** (Ctrl+S) la conserva. La consulta de `Orders`, que todavía no tiene nombre, lo pide, con una descripción y una
carpeta. Antes se crea una carpeta con el **+** → **Nueva carpeta**. La consulta guardada conserva su asistente: su botón
**asistente** lo abre como quedó.

![Guardar la consulta](images/ide-save-query.png)

## 7. Un diagrama {#7-a-diagram}

El **+** → **Nuevo diagrama**: un nombre, marca `Orders` y **Agregar sus vecinas** (su cliente y sus líneas), **Crear**.
Las cajas se acomodan solas; arrástralas y **Guardar** las conserva donde quedaron ([Diagramas](Diagrams.md)).

![Un diagrama](images/ide-diagram.png)

## Siguiente {#next}

- La administración de la conexión: sus usuarios, roles y sesiones, las tools de su MCP y sus endpoints
  ([Conexiones](Connections.md#administration)).
- Un source desde una base de datos que ya tienes, o desde un producto que λORM conoce
  ([Source nuevo](SourceWizard.md)).
- Administrar los esquemas desde el IDE necesita una credencial con los permisos de sus secciones (`config.read`,
  `domain.write`…) ([Administración](Administration.md)).
- Un IDE web para un equipo, junto a los gateways ([Despliegue](Deploying.md)).
