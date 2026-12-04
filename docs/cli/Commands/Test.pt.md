# Test {#test}

Executa os testes das funções e dos scripts dos projetos e guarda os seus resultados: uma função ou um script fica
bloqueado até que os seus testes passem. Veja [Aplicação: testes](../../schema/SchemaDefinition-Application.md#tests).

## Opções {#options}

| Opção | Abreviação | Descrição |
| :-- | :-- | :-- |
| workspace | `-w` | Caminho do projeto (padrão: o diretório atual). |
| stage | `-s` | O stage cujas fontes (uma de cada dialeto) testam as funções de dialeto. |
| functions | `-f` | Funções ou scripts pelo nome da sua signature (`Crm.fullName`), namespaces ou projetos (`Crm`), separados por vírgulas; todos quando não é informado. |
| output | `-o` | `json`: o resultado de cada teste. |
| envfile | `-e` | Lê um arquivo de variáveis de ambiente. |

O código de saída é 1 quando um teste falha. Os testes de um script são executados no stage (`-s`), em uma transação
que sempre faz rollback; a sua linha diz `script`.

## Exemplo {#example}

```sh
lambdaorm test -s default
```

```text
passed  Crm.shout  3xpr
FAILED  Crm.wrong  3xpr
        two: expected 3, got 2
passed  Crm.shout  SQLjs
passed  Crm.rename  script
3 passed, 1 failed
```
