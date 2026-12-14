# ¿Gateway u ORM?

Dos formas de que un conjunto de servicios llegue a sus datos: cada servicio con un ORM de su lenguaje (Prisma,
Hibernate, EF Core, SQLAlchemy, GORM…) y su propio pool, o todos a través del Data Gateway. Esta página dice qué da cada
uno, qué cambia cuando una lectura de varios niveles se consume en streaming y dónde están los límites. Los productos se
comparan uno por uno en [Comparación](Comparison.md).

## Lo que da el gateway {#advantages}

- **Un solo acceso a los datos para todos los lenguajes.** Con un ORM por servicio, cada lenguaje tiene su mapeo, sus
  reglas y sus errores. Con el gateway, el dominio, sus relaciones y sus consultas se definen una vez, y cada servicio
  usa la misma consulta desde Node.js, Go, Rust, C#, Java, Python o [`dgw`](../clients/cli/index.md), por REST,
  WebSocket o MCP.
- **La seguridad en un solo lugar.** Los servicios tienen una key o un token del gateway, no las credenciales de la
  base. Las vistas, sus roles y los filtros por fila (`readExp`, `writeExp`) los controla el gateway en cada transporte
  ([Seguridad](Security.md)), así que un servicio nuevo no puede saltárselos por error. Las métricas, las trazas y los
  logs de todos los accesos salen de un solo componente ([Operación](Operations.md)).
- **Un pool en lugar de uno por servicio.** Diez servicios con pools de 10 son 100 conexiones a la base; un gateway
  tiene un pool, dimensionado una vez. Importa más con muchas réplicas o con funciones serverless.
- **Rendimiento que no depende de quién escribe la consulta.** Una consulta por relación y nunca una por fila, las
  lecturas de un nivel en paralelo, cada hijo de un include de uno leído una vez por consulta, streaming por lotes
  ([Rendimiento](../Performance.md)): todos los clientes los tienen sin hacer nada. Con un ORM por servicio, cada equipo
  tiene que saber evitar el N+1 de su ORM.
- **Consumidores que no tendrían ORM.** Un frontend, un script, un pipeline o un agente de IA por [MCP](Mcp.md) leen
  los datos con sus permisos, sin un backend escrito a mano en el medio.
- **Las mismas funciones para todos los servicios.** Los [cambios de datos](Changes.md), los archivos, las consultas
  con nombre y la sincronización del esquema están para todos a la vez.

## Lo que da el ORM en el servicio {#orm-advantages}

- **Sin salto de red ni serialización.** Un ORM da objetos en la memoria del servicio. A través del gateway cada
  lectura viaja como JSON: en una consulta chica son milisegundos, en una grande pesa (escribir 520 MB de JSON lleva
  unos 4 s en el [lab TPC-H](../Performance.md#tpc-h)).
- **Un componente menos.** El gateway necesita réplicas, despliegue y monitoreo; si se cae, todos los servicios quedan
  sin datos.
- **Transacciones con lógica en el medio.** Un ORM abre una transacción, lee, decide en código, escribe y confirma. A
  través del gateway una transacción vive dentro de una petición (un script, un lote de sentencias).
- **El ecosistema.** Seguimiento de cambios, lazy loading, migraciones maduras y las herramientas de cada plataforma.
  Los clientes del gateway generan el código del dominio y tienen consultas tipadas, pero el ecosistema de un ORM
  maduro es más grande.

## Delegar el trabajo: lecturas de varios niveles en streaming {#streaming}

Una lectura de varios niveles (clientes con su nación y sus órdenes, cada orden con sus líneas y su parte) consumida en
streaming pasa el trabajo pesado al gateway:

- **Las lecturas:** una sentencia por relación y nivel, en paralelo en las conexiones del pool.
- **El árbol:** los hijos unidos a sus padres en memoria; una parte compartida por miles de líneas se lee una vez,
  también entre lotes.
- **La respuesta:** las filas decodificadas y escritas como JSON, lote a lote (NDJSON por REST, `query.stream` por
  WebSocket, los streams de los clientes).

El servicio recibe las filas ya armadas, un lote por vez, y procesa cada lote cuando llega. No necesita ORM ni pool, y
su memoria no crece con el tamaño del resultado: puede ser un servicio chico y barato.

El streaming además baja la memoria del gateway. La misma lectura de 50 000 clientes en el lab TPC-H (SF1, PostgreSQL),
entera y en streaming:

| | Entera (JSON) | Streaming (NDJSON) |
| --- | ---: | ---: |
| Primeras filas | 8,6 s | **0,24 s** |
| Todas las filas | 9,2 s | 7,2 s |
| Memoria pico del gateway | ~2,9 GB | **~0,6 GB** |

En streaming el gateway tiene un lote con sus includes, no el resultado entero.

### Escalar el gateway {#scaling}

Las consultas no guardan estado entre peticiones: REST, WebSocket y MCP sin estado no necesitan afinidad de sesión
([Kubernetes](Operations.md#kubernetes)). El gateway escala con réplicas detrás de un balanceador, por ejemplo con un
autoescalado por CPU, mientras los servicios quedan chicos todo el tiempo.

El trabajo no desaparece, se mueve. El ahorro viene de:

- **La concentración:** un componente afinado, con su caché y sus lecturas en paralelo, en lugar de N servicios que lo
  hacen cada uno a su manera.
- **La elasticidad:** solo el gateway crece en los picos.
- **Compartir:** el pool y la caché de una lectura sirven a todos los consumidores.

### Los límites {#limits}

- **La base no escala con el gateway.** Más réplicas no hacen más rápida a la base, y cada réplica tiene su pool: 10
  réplicas con `max: 10` son 100 conexiones, y esa suma tiene que quedar por debajo de lo que la base soporta. El límite
  real suele ser la base.
- **Un stream ocupa una conexión mientras dura.** En PostgreSQL un stream lee con un cursor, que mantiene una conexión
  hasta el último lote. Un consumidor lento la ocupa más tiempo, y muchos streams lentos a la vez pueden agotar el pool:
  dimensiónalo pensando en ellos.
- **La memoria acotada es la de PostgreSQL.** En los demás motores la lectura se trae entera antes del primer lote
  ([Memoria acotada por diseño](../Performance.md#memory-bounded-by-design)); el servicio igual recibe lotes.
- **El cliente no es gratis.** El servicio todavía recibe y parsea JSON. Con NDJSON parsea una línea por fila y descarta
  lo que ya procesó: liviano y acotado, pero no cero. Por la red viaja más que con el protocolo binario de la base.

## Cuál, cuándo {#which}

| Caso | Conviene |
| --- | --- |
| Varios servicios, en varios lenguajes, sobre los mismos datos | Gateway |
| Reglas de acceso por fila o por rol que tienen que valer para todos | Gateway |
| Frontends, scripts o agentes de IA que necesitan datos con permisos | Gateway |
| Muchas réplicas o funciones serverless que agotan las conexiones de la base | Gateway |
| Lecturas de varios niveles consumidas por servicios chicos | Gateway, en streaming |
| Un monolito, o un servicio con lógica transaccional compleja, en un lenguaje | ORM |
| Procesos masivos (ETL, exportaciones de millones de filas) dentro del mismo servicio | ORM, o el gateway en streaming |
| Consultas muy frecuentes donde cada milisegundo cuenta | ORM |

También se combinan: el servicio dueño de un dominio, con su lógica transaccional, usa su ORM; las lecturas de los
demás servicios, los frontends, los reportes, las integraciones y los agentes por MCP pasan por el gateway.
