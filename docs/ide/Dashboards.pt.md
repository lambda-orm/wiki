# Dashboards

As conexões da IDE vistas em conjunto: o que cada gateway serve, de onde vêm os seus dados e quem pode fazer o quê. O
botão **Dashboards** da [barra](index.md#the-bar), ao lado do **+**, tem os que existem; cada um se abre em uma aba.

Eles só leem, com a credencial de cada conexão: o que ela não pode ver não está no diagrama, ou o painel diz qual
permissão falta.

## Visão geral {#overview}

Um diagrama em quatro colunas: as **conexões**, os **esquemas** de cada uma, os seus **stages** e os **sources** de cada
stage. Um ponto verde diz que está conectada, ou que o esquema está pronto.

![A visão geral](images/ide-dashboard-overview.png)

Um clique em uma caixa destaca o seu caminho e abre o seu resumo em um painel à direita, cujos links abrem cada coisa na
sua própria aba:

| Caixa | O seu resumo |
| --- | --- |
| uma conexão | o seu endereço, a versão do gateway e há quanto tempo está em execução, o usuário e os seus papéis, onde está a sua configuração e as suas interfaces |
| um esquema | o seu estado, desde quando, os seus reinícios, as suas entidades, a vista e o papel com que você trabalha, os seus stages e os seus sources |
| um stage | a ordem dos seus sources: para cada entidade, o primeiro cuja condição é verdadeira; e as entidades sem source |
| um source | o seu motor, o que admite (transações, bloqueios, joins, sequências) e os stages onde está |

**Conexão com o banco: Verificar** pergunta ao gateway se o banco responde, e em quantos ms.

## Papéis {#roles}

As **conexões**, os seus **esquemas**, as **vistas** de cada um e os **papéis** de cada vista, com os usuários que os
têm.

![Os papéis](images/ide-dashboard-roles.png)

Um papel diz no seu painel:

- **O que pode fazer:** as entidades que lê e escreve, com as linhas e as propriedades a que se limita, o que toma do
  papel que estende e o que usa do contexto do usuário.
- **No gateway:** as suas permissões ali (`script`, `stage.import`…), como em [Papéis](Connections.md#roles).
- **Usuários:** os que o têm. Vê-los precisa de `roles`.

Uma vista diz o que exclui e quais dados pessoais mascara. **Nenhum usuário o tem** marca um papel que ninguém usa, e
**Sem vista**, um que o gateway tem para um esquema onde não está a sua vista ou o seu papel: não pode ser usado até que se adicione. O que
cada papel faz é lido do esquema: sem `config.read` só se veem os nomes.

Veja [vistas e papéis](../schema/Views.md) e a [segurança do gateway](../data-gateway/Security.md#roles).

## Mover-se pelo diagrama {#moving-around}

Os botões da barra aproximam e afastam, ajustam o diagrama à janela, mostram o seu mapa e o leem de novo. A caixa de busca encontra
uma caixa pelo seu nome. **Exportar** salva o diagrama como imagem. O painel se alarga pela sua borda esquerda.
