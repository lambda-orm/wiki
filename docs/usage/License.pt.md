# Licença {#license}

O Data Gateway é **source-available**: o seu código é público, e pode ser usado, alterado e partilhado gratuitamente,
também numa empresa e em produção. A única coisa que a sua licença reserva ao autor é oferecê-lo a outros **como
serviço**. Esta página explica o que isso significa na prática.

Esta página é um resumo, não aconselhamento jurídico: o que vale é o texto de cada licença.

## Que licença tem cada parte {#which-license}

| Componente | Licença |
|---|---|
| O Data Gateway (`flaviorita/data-gateway`) e o seu motor, λORM | [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2) |
| O Data Gateway IDE (web e desktop) e `@lambdaorm/ui` | Elastic License 2.0 |
| Os clientes: Node.js, Java (e o seu provedor JPA), C#, Python, Go, Rust | [Apache License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-node/LICENSE) |
| A linha de comando `dgw` | Elastic License 2.0 |
| Esta wiki | [MIT](https://github.com/lambda-orm/wiki/blob/main/LICENSE) |

As suas aplicações podem incluir os clientes, também se as vender: o código da sua aplicação que chama o gateway é seu,
sob a licença que escolher. O cliente incluído mantém a sua própria licença, e uma cópia dela acompanha-o.

Os clientes são open source: a Apache License 2.0 permite também alterá-los e oferecê-los como parte de um serviço. O resto
desta página trata do que está sob a Elastic License 2.0. O cliente de Node.js tem uma dependência com essa licença,
`@lambdaorm/base` (os tipos do λORM).

## O que a Elastic License 2.0 permite {#allowed}

- **Usá-lo gratuitamente**, para qualquer fim: projetos pessoais, estudo, dentro de uma empresa, em produção.
- **Usá-lo em produtos comerciais**: uma aplicação que vende, ou um SaaS seu, pode usar o Data Gateway para chegar aos
  seus dados, desde que o que os seus clientes recebem seja o seu produto e não o gateway em si (ver abaixo).
- **Alterá-lo**: ler o código, corrigi-lo, adaptá-lo, construir a sua própria imagem.
- **Redistribuí-lo**, alterado ou não, gratuitamente ou não: com uma cópia da licença, e assinalando o que alterou.
- **Implantá-lo para outros**: uma consultora ou um integrador pode instalá-lo e operá-lo para um cliente, na
  infraestrutura do cliente ou como parte de uma solução própria.

## O que não permite {#not-allowed}

- **Oferecê-lo a terceiros como serviço hospedado ou gerenciado** (hosted ou managed) que dê aos seus utilizadores
  acesso a uma parte substancial das suas funções: por exemplo, um "Data Gateway como serviço", onde os clientes se
  registam, configuram os seus schemas e fontes e consultam-nas através do gateway que você opera. Não importa se esse
  serviço é pago ou gratuito.
- **Remover ou ocultar** a licença, o copyright ou outros avisos do autor.
- **Mover, desativar ou contornar** funções de chave de licença, se o software as tiver (hoje não tem nenhuma).

## Exemplos {#examples}

| Caso | Permitido? |
|---|---|
| Uma empresa executa o gateway no seu Kubernetes para as suas próprias aplicações e equipas | Sim |
| O SaaS de uma startup usa o gateway por trás da sua API; os seus clientes usam o SaaS, não o gateway | Sim |
| Uma consultora implanta o gateway e o IDE para um cliente | Sim |
| Alguém faz um fork, altera-o e publica-o com a sua licença | Sim |
| Uma nuvem oferece "Data Gateway gerenciado": os clientes criam instâncias e ligam as suas bases de dados | Não, sem um acordo com o autor |
| Uma plataforma expõe aos seus clientes o REST, o MCP ou o IDE do gateway como produto próprio | Não, sem um acordo com o autor |

## Oferecê-lo como serviço {#commercial}

Para oferecer o Data Gateway como serviço hospedado ou gerenciado, ou para qualquer uso que a licença não cubra,
escreva ao autor, **Flavio Lionel Rita**, no [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions).

## Versões anteriores {#earlier-versions}

A licença vale para as versões publicadas a partir de dezembro de 2026. As publicadas antes mantêm a licença com que
foram publicadas (a PolyForm Noncommercial License 1.0.0, e antes MIT), como indicam o seu próprio `LICENSE` e os
metadados do seu pacote. As versões dos clientes e do `dgw` publicadas com MIT continuam sob MIT, e as dos
clientes publicadas com a Elastic License 2.0 mantêm-na.
