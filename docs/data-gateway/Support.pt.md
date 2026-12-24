# Testes, versões e suporte {#support}

Esta página diz o que está testado no Data Gateway, como funcionam as suas versões, onde pedir ajuda e o que você conserva
se o projeto parar. Leia-a antes de pôr o gateway em produção.

## O que está testado {#tests}

- **O gateway**, a cada mudança no seu repositório público: os seus próprios testes, uma suíte que executa os mesmos casos
  com todos os clientes contra o gateway, e o login com um provedor de identidade (Keycloak). Os resultados estão no
  [GitHub Actions](https://github.com/lambda-orm/data-gateway/actions).
- **Os bancos de dados**: quais mecanismos estão testados, com qual versão e até onde:
  [Bancos de dados](../schema/Engines.md#tested).
- **O desempenho**, com os resultados que favorecem o gateway e os que não:
  [Desempenho](../Performance.md#measurements).
- **O que falta** também está escrito: [Ainda não disponível](Comparison.md#not-yet).

## Versões {#versions}

- Cada versão do gateway é uma tag da sua imagem Docker. **Fixe a tag em uma implantação** (`latest` muda a cada versão).
- O [registro de mudanças](CHANGELOG.md) diz o que cada versão traz, e marca como **Breaking** o que obriga você a mudar
  algo. Leia-o antes de atualizar, e teste antes a versão nova fora de produção.
- As correções saem em versões novas, muitas vezes várias por semana: as anteriores não as recebem.

## Pedir ajuda ou avisar de um problema {#issues}

Abra uma [issue](https://github.com/lambda-orm/data-gateway/issues) no repositório do Data Gateway, seja do gateway, do
λORM, da IDE, do `dgw` ou de um cliente. Veja antes se já existe uma. Ajuda dizer:

- a versão do gateway, e a do cliente ou da IDE;
- o banco de dados e a sua versão;
- a consulta, a parte do esquema que ela usa e o erro completo, **sem senhas, chaves nem dados de pessoas**: as issues são
  públicas.

O Data Gateway é mantido pelo seu autor, sem um tempo de resposta garantido.

## Um problema de segurança {#security}

**Não abra uma issue pública por uma vulnerabilidade**: ela contaria a todos antes de haver uma correção. Avise em
privado, como diz a [política de segurança](https://github.com/lambda-orm/data-gateway/blob/main/SECURITY.md) do
repositório.

## Se o projeto parar {#continuity}

- **Os seus dados continuam nos seus bancos de dados**, nas suas próprias tabelas: o gateway não guarda uma cópia.
- **O seu modelo é texto**: o esquema, as consultas e a configuração são arquivos YAML seus.
- **O que você tem instalado continua funcionando**: não precisa de uma chave de licença nem de um serviço do autor.
  Guarde uma cópia da imagem no seu próprio registro.
- **O código está disponível**: o do gateway no seu [repositório](https://github.com/lambda-orm/data-gateway), e o do
  λORM no seu [crate](https://crates.io/crates/lambdaorm). Você pode mudá-lo e construir a sua própria versão, dentro do
  que a sua [licença](../usage/License.md) permite.
