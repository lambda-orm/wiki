# Test {#test}

Executa os testes das funções dos projetos e guarda os seus resultados: uma função fica bloqueada até que os seus testes
passem. Veja [Aplicação: testes](../../schema/SchemaDefinition-Application.md#tests).

## Opções {#options}

| Opção | Abreviação | Descrição |
| :-- | :-- | :-- |
| workspace | `-w` | Caminho do projeto (padrão: o diretório atual). |
| stage | `-s` | O stage cujas fontes (uma de cada dialeto) testam as funções de dialeto. |
| functions | `-f` | Funções (`Crm.fullName`) ou projetos (`Crm`), separados por vírgulas; todas quando não é informado. |
| output | `-o` | `json`: o resultado de cada teste. |
| envfile | `-e` | Lê um arquivo de variáveis de ambiente. |

O código de saída é 1 quando um teste falha.

## Exemplo {#example}

```sh
lambdaorm test -s default
```

```text
passed  Crm.shout  3xpr
FAILED  Crm.wrong  3xpr
        two: expected 3, got 2
passed  Crm.shout  SQLjs
2 passed, 1 failed
```
