# Labels de triagem

As skills de engenharia falam em cinco papéis de triagem. Aqui cada label tem o nome do próprio papel.

| Papel na skill | Label no tracker | Quer dizer |
| --- | --- | --- |
| `needs-triage` | `needs-triage` | o dono precisa avaliar |
| `needs-info` | `needs-info` | espera informação de quem abriu |
| `ready-for-agent` | `ready-for-agent` | especificada por inteiro; um agente pode pegar sozinho |
| `ready-for-human` | `ready-for-human` | precisa de uma pessoa para implementar |
| `wontfix` | `wontfix` | não será feita |

A `/triage` usa também `bug` e `enhancement`, como categoria. O repositório não as guarda: crie a que faltar antes de usá-la, com `gh label create "<nome>"`.
