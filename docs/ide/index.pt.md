# Data Gateway IDE {#data-gateway-ide}

A IDE do Data Gateway: conecte-se aos seus gateways, percorra os esquemas, leia cada entidade como um formulário,
escreva consultas com autocompletar ou com o [assistente de consultas](QueryWizard.md), desenhe diagramas e administre
os esquemas. Como uma IDE de bancos de dados, ela se conecta a gateways, um ou vários, cada um com sua credencial; os
esquemas, os workspaces e o que neles se salva ficam nos gateways.

Use-a para explorar um esquema que você não conhece, para testar uma consulta antes que ela vá para o seu código, para
mostrar o domínio como um diagrama e, com uma credencial de administração, para alterar o esquema e aplicá-lo aos
bancos de dados.

Ela vem de duas formas, o mesmo app e a mesma versão:

- **O aplicativo de desktop**, para Linux, Windows e macOS, [baixado](Download.md) e executado na sua máquina: ele se
  conecta a partir dela.
- **A IDE web**, a imagem [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide),
  implantada junto aos gateways e usada pelo navegador ([Em um contêiner](#in-a-container)).

A versão atual é a **1.51.0** ([Download](Download.md), [o que há de
novo](https://github.com/lambda-orm/data-gateway/blob/main/packages/ide/CHANGELOG.md)). Funciona com o Data Gateway
(imagem `flaviorita/data-gateway`); o [assistente de um source novo](SourceWizard.md) e o diagrama de um stage
precisam de data-gateway ≥ 9.38.0.

![O assistente de consultas](images/ide-wizard.png)

## As páginas desta seção {#the-pages-of-this-section}

| Página | O que explica |
| --- | --- |
| [Baixar](Download.md) | o aplicativo de desktop para cada sistema, e como instalá-lo |
| [Primeiros passos](GettingStarted.md) | da primeira conexão a uma consulta, uma consulta do assistente e um diagrama, no Northwind |
| [Conexões](Connections.md) | uma conexão a um gateway, sua credencial, e sua administração: usuários, papéis, sessões, onde o estado é guardado, as ferramentas do seu MCP e seus endpoints |
| [Explorador](Explorer.md) | a árvore das conexões e seus esquemas, seu filtro, as abas |
| [Dashboards](Dashboards.md) | as conexões em um diagrama: os seus esquemas, stages e sources, e quem pode fazer o quê: as suas vistas, papéis e usuários |
| [Entidades](Entities.md) | a vista de uma entidade: propriedades, relações, chaves, restrições, suas linhas, seu diagrama e seu histórico |
| [Sources](Sources.md) | a vista de um source: a sua conexão (um formulário por dialeto, uma variável ou JSON) e **Testar**, suas tabelas, o diagrama do seu banco comparado com o modelo, push, pull e drop só sobre ele |
| [Novo source](SourceWizard.md) | o assistente que adiciona um source: de um produto conhecido, de qualquer outro banco de dados ou de uma API REST, escolhendo suas entidades e propriedades |
| [Consultas](Queries.md) | o editor de consultas, suas sugestões, dados e opções, suas ações, o resultado e quantas linhas mostra, seu plan, seu trace, resultados grandes, gravar em arquivo(s), o histórico |
| [Assistente de consultas](QueryWizard.md) | uma consulta escrita a partir de um diagrama, tabela por tabela: campos e rótulos, colunas, filtro e ordem de cada tabela, a página |
| [Diagramas](Diagrams.md) | os diagramas do domínio: salvos, editados, desfeitos, filtrados, os campos e relações de cada caixa, as descrições, exportados |
| [Aplicação](Application.md) | os projetos da application: as suas consultas, scripts, listeners, tarefas e funções, os seus formulários, testes e nomes, a ajuda dos editores |
| [Workbench](Projects.md) | projetos, pastas, consultas, scripts, diagramas e painéis salvos; onde ficam guardados, exportação e importação |
| [Testes de desempenho](PerformanceTests.md) | testes que executam consultas e scripts salvos, muitos ao mesmo tempo, com os seus limites, ao vivo e com os seus relatórios |
| [Administração](Administration.md) | os esquemas editados a partir da IDE: suas abas, YAML e formulários, stages e seus comandos, mappings, views e papéis, variáveis, código, histórico, novos esquemas |
| [Implantação](Deploying.md) | a IDE web em um contêiner, seus destinos, onde ela roda e como alcança um gateway |
| [Na sua própria aplicação](Embedding.md) | os componentes de `@lambdaorm/ui` em uma aplicação React |

## A janela {#the-window}

| Parte | Onde | O que tem |
| --- | --- | --- |
| [**A barra**](#the-bar) | em cima, sobre tudo | o menu do aplicativo, o que cria, o que se faz com a aba ativa, a busca e a ajuda |
| **O explorador** | à esquerda | as conexões e, para cada uma, sua administração e seus esquemas: application, domain, infrastructure e workbench ([Explorador](Explorer.md)) |
| **As abas** | à direita | consultas, entidades, diagramas, esquemas, conexões e preferências, lado a lado; várias conexões ao mesmo tempo |

**Informação é a primeira aba de tudo** o que se abre: o nome, a descrição e o que vale a pena saber de um esquema, uma
entidade, um source, uma consulta, um diagrama… As abas depois dela são o que ele é (sua **Consulta**, seu **Diagrama**,
suas **Propriedades**), e **Ações**, onde há alguma, é o que se pode executar sobre ele.

### A barra {#the-bar}

Uma só barra para toda a janela. Seus botões estão sempre no mesmo lugar, e agem sobre a **aba ativa**; os que não se
aplicam a ela ficam desativados. Quando não cabem, a barra ocupa uma segunda linha.

![O + da barra](images/ide-create-menu.png)

| Da esquerda para a direita | O que faz |
| --- | --- |
| **λORM Data Gateway ▾** | o menu do aplicativo: **Preferências**, **Wiki** (esta documentação, no idioma da IDE), **Atualizar** e **Sobre** |
| ◫ | mostra ou oculta o explorador |
| **+** | cria: uma conexão, um esquema e, no esquema da aba ativa, qualquer coisa da sua administração, application, domain, infrastructure e workbench. Só aparece o que a credencial pode escrever |
| **Dashboards** | os [dashboards](Dashboards.md) das conexões: **Visão geral** e **Papéis** |
| editar, salvar (Ctrl+S), salvar como…, salvar tudo, cancelar, renomear, excluir | do que a aba mostra: uma consulta, um diagrama, um elemento do esquema, um usuário… |
| desfazer, refazer | do que se está editando |
| copiar, formatar, assistente | com uma consulta |
| **Visualização** (o olho) | como se vê o que a aba mostra: uma lista como grade ou como cartões, o detalhe e a organização de um diagrama, a forma de um resultado |
| **Importar**, **Exportar** | o que a aba pode receber ou como pode ser salva: o YAML de um elemento, um texto, um diagrama como imagem, um resultado, as linhas de uma entidade, o workbench dos esquemas |
| as ferramentas de um diagrama | selecionar, mover, zoom, filtrar… ([Diagramas](Diagrams.md#in-a-diagram)) |
| **a caixa de busca** | procura no que a aba mostra: as entidades de um diagrama, as linhas de uma lista, ou o texto de uma consulta, um script ou um YAML (Enter e Shift+Enter percorrem as ocorrências) |
| **Ajuda** (?) | as páginas desta wiki sobre o que a aba mostra: como se faz na IDE, e o que é no λORM |

**Salvar tudo** salva as abas com alterações, uma de cada vez. A que falha mantém suas alterações e é nomeada; a que ainda
não tem nome o pede no final.

![O menu do aplicativo](images/ide-app-menu.png)

**Preferências** abre em uma aba:

- **Idioma:** English, Español, Português, Français, Italiano, Deutsch, Nederlands, Català, Galego, Euskara. Na
  primeira vez, o idioma do navegador.
- **Formato regional:** a cultura dos números e datas dos resultados (en-US, es-AR, pt-BR, de-DE…), com um exemplo.
- **Tema:** Sistema (claro ou escuro, como o sistema), Claro, Escuro, Dracula, Night, Nord, Solarized Light, Solarized
  Dark, Monokai, High Contrast, cada um com uma prévia das suas cores.

Elas são lembradas pelo navegador (ou pelo aplicativo de desktop).

![Preferências](images/ide-preferences.png)

![Escuro, em espanhol](images/ide-dark-es.png)

**Atualizar** diz se saiu uma versão mais nova. O aplicativo de desktop a procura como faz **Help → Check for updates**
([Baixar](Download.md#installing-it)); a IDE web não pode se atualizar sozinha, então mostra a nova versão e o comando
que baixa a sua imagem (`docker pull flaviorita/data-gateway-ide:<version>`), com o que há de novo. **Sobre** mostra a
versão, como ela roda (web, ou desktop e o seu sistema), a versão de `@lambdaorm/ui`, a licença e os links para o seu
código-fonte e para esta wiki.

Quando a IDE web é atualizada enquanto uma página está aberta, a página avisa que há uma nova versão, com
**Recarregar**: o que está salvo permanece.

## Onde ela se conecta {#where-it-connects}

A IDE se conecta à porta `management` de cada gateway ([Transportes](../data-gateway/Transports.md#management)),
com uma [sessão](Connections.md#sessions) aberta com a sua credencial. O aplicativo de desktop se conecta a partir da
sua máquina: para um gateway que não está nela, uma VPN, um túnel SSH ou um `kubectl port-forward` alcançam o seu
`management` sem publicá-lo ([Onde a IDE roda](Deploying.md#where-the-ide-runs)).

O que ela pode fazer depende das permissões da credencial: ler precisa de `read`; salvar no workspace, de
`workbench.write`; administrar, das permissões de cada seção do esquema (`config.read`, `domain.write`…) e das demais
([Administração](Administration.md), [Conexões → Papéis](Connections.md#roles)). O que a credencial não pode fazer não é mostrado, ou aparece desativado
com o motivo.

## Em um contêiner {#in-a-container}

Para uma IDE web compartilhada por uma equipe, junto aos gateways, com `management` só na rede interna deles:

```sh
docker run -p 127.0.0.1:8090:8080 -e DATA_GATEWAY_IDE_TARGETS='http://data-gateway:9090' flaviorita/data-gateway-ide
```

Veja [Implantação](Deploying.md).
