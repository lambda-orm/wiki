# Licencia {#license}

El Data Gateway es **source-available**: su código es público, y se puede usar, cambiar y compartir gratis, también en
una empresa y en producción. Lo único que su licencia reserva al autor es ofrecerlo a otros **como servicio**. Esta
página explica qué significa eso en la práctica.

Esta página es un resumen, no asesoramiento legal: lo que vale es el texto de cada licencia.

## Qué licencia tiene cada parte {#which-license}

| Componente | Licencia |
|---|---|
| El Data Gateway (`flaviorita/data-gateway`) y su motor, λORM | [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2) |
| El Data Gateway IDE (web y de escritorio) y `@lambdaorm/ui` | Elastic License 2.0 |
| Los clientes: Node.js, Java (y su proveedor JPA), C#, Python, Go, Rust | [Apache License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-node/LICENSE) |
| La línea de comandos `dgw` | Elastic License 2.0 |
| Esta wiki | [MIT](https://github.com/lambda-orm/wiki/blob/main/LICENSE) |

Tus aplicaciones pueden incluir los clientes, también si las vendes: el código de tu aplicación que llama a la gateway
es tuyo, con la licencia que elijas. El cliente incluido conserva la suya, y va acompañado de una copia de ella.

Los clientes son open source: la Apache License 2.0 permite además cambiarlos y ofrecerlos como parte de un servicio. El
resto de esta página trata de lo que está bajo la Elastic License 2.0. El cliente de Node.js tiene una dependencia con esa
licencia, `@lambdaorm/base` (los tipos de λORM).

## Qué permite la Elastic License 2.0 {#allowed}

- **Usarlo gratis**, para cualquier fin: proyectos personales, estudio, dentro de una empresa, en producción.
- **Usarlo en productos comerciales**: una aplicación que vendes, o un SaaS tuyo, puede usar el Data Gateway para
  llegar a sus datos, siempre que lo que reciben tus clientes sea tu producto y no la gateway en sí (ver abajo).
- **Cambiarlo**: leer el código, corregirlo, adaptarlo, construir tu propia imagen.
- **Redistribuirlo**, cambiado o no, gratis o no: con una copia de la licencia, y marcando lo que cambiaste.
- **Desplegarlo para otros**: una consultora o un integrador puede instalarlo y operarlo para un cliente, en la
  infraestructura del cliente o como parte de una solución propia.

## Qué no permite {#not-allowed}

- **Ofrecerlo a terceros como servicio alojado o gestionado** (hosted o managed) que dé a sus usuarios acceso a una
  parte sustancial de sus funciones: por ejemplo, un "Data Gateway como servicio", donde los clientes se registran,
  configuran sus schemas y sus fuentes y las consultan a través de la gateway que tú operas. Da igual que ese servicio
  sea pago o gratuito.
- **Quitar u ocultar** la licencia, el copyright u otros avisos del autor.
- **Mover, desactivar o eludir** funciones de clave de licencia, si el software las tuviera (hoy no tiene ninguna).

## Ejemplos {#examples}

| Caso | ¿Permitido? |
|---|---|
| Una empresa corre la gateway en su Kubernetes para sus propias aplicaciones y equipos | Sí |
| El SaaS de una startup usa la gateway detrás de su API; sus clientes usan el SaaS, no la gateway | Sí |
| Una consultora despliega la gateway y el IDE para un cliente | Sí |
| Alguien hace un fork, lo cambia y lo publica con su licencia | Sí |
| Una nube ofrece "Data Gateway gestionado": los clientes crean instancias y conectan sus bases de datos | No, sin un acuerdo con el autor |
| Una plataforma expone a sus clientes el REST, el MCP o el IDE de la gateway como producto propio | No, sin un acuerdo con el autor |

## Ofrecerlo como servicio {#commercial}

Para ofrecer el Data Gateway como servicio alojado o gestionado, o para cualquier uso que la licencia no cubra,
escribir al autor, **Flavio Lionel Rita**, en [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions).

## Versiones anteriores {#earlier-versions}

La licencia vale para las versiones publicadas desde diciembre de 2026. Las publicadas antes conservan la licencia con
la que se publicaron (la PolyForm Noncommercial License 1.0.0, y antes MIT), como dicen su propio `LICENSE` y los
metadatos de su paquete. Las versiones de los clientes y de `dgw` publicadas con MIT siguen siendo MIT, y
las de los clientes publicadas con la Elastic License 2.0 la conservan.
