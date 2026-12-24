# Nenhuma doutrina de teste para as skills

As skills não têm suíte, workbench nem evals no repositório, e o padrão não exige teste de nenhuma. A suíte da `panlabs-presentation-builder` chegou a ter mais linhas do que a skill e levava de 19 a 27 minutos, e quase todo commit na skill obrigava a mexer nela. Para um acervo pessoal, em que nenhuma skill é crítica, manter a régua custava mais do que o erro que ela pegava. O gate continua, com os autotestes dele, porque julga a forma de toda skill em segundos.

O custo aceito: uma regressão no código de uma skill só aparece em uso.

## Como recuperar as suítes

As duas estão no histórico da `main`:

| Skill | Commit |
| --- | --- |
| `panlabs-presentation-builder` | `2cd12c2` |
| `panlabs-aws-diagrams` | `0b0427c^`, o pai do commit que a removeu |

Cada suíte aponta para os caminhos que a skill tinha naquele dia. Para rodá-la como era, abra a árvore inteira daquele commit ao lado do clone:

```bash
git worktree add --detach ../old-presentation-suite 2cd12c2
git worktree add --detach ../old-aws-suite '0b0427c^'
```

A entrada é o `tests/run.sh` de cada uma, sob o diretório `workbench/`. Para trazer só a suíte à árvore de hoje, e então adaptar os caminhos dela:

```bash
git restore --source=2cd12c2 -- workbench/panlabs-presentation-builder
git restore --source='0b0427c^' -- workbench/panlabs-aws-diagrams
```
