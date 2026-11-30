---
paths:
  - "workbench/**/tests/**"
---

# Ao escrever sob `workbench/<skill>/tests/`

Esta suíte é a **checagem de invocação da skill, rodada por quem a mantém**: nenhum servidor a roda, e `.github/workflows/skills.yml` não sabe que ela existe. Ela aponta **para dentro** de `skills/<skill>/`, nunca o inverso — instalar a skill não instala o workbench.

## A forma do andaime

O `workbench/` da `panlabs-aws-diagrams` saiu no #235, e o da `panlabs-presentation-builder` antiga no #273, junto com a skill que testava. O da skill nova renasceu no #274 nesta forma, sem copiar de árvore aposentada, e é o único vivo: as quatro asserções moram em `workbench/panlabs-presentation-builder/tests/proof_driver.cjs`. A suíte que nascer para outra skill escreve o andaime de novo, na mesma forma.

- **A ordem das camadas é a do registro, não a da dependência.** Um `passo` novo entra no **fim** da camada a que pertence, e uma camada nova entra depois da última — registro append-only, nunca no meio. Como a ordem não diz quem depende de quem, o cabeçalho de `run.sh` declara cada camada e de que ela depende, e a camada nova acrescenta lá a sua linha. Uma camada vermelha para a suíte: quando o vermelho pode ser de uma camada que roda depois, o cabeçalho diz como rodá-la à mão.
- **Toda régua nasce com a prova ao lado.** `check-<x>` mede e `check-<x>.proof` planta o defeito, com quatro asserções — plantado, vermelho, mensagem que nomeia o conserto, verde contra o corpus real. As quatro asserções moram escritas uma vez num driver que cada prova importa: importe, não copie. O cabeçalho de cada `check-*` diz o que mede e o que deliberadamente não mede.
- **O vermelho nomeia o próprio conserto, no imperativo.** `exit 1` não nomeia nada, e um vermelho que não diz o que fazer é um vermelho que se aprende a ignorar.
- **O vizinho mais próximo é o `check-*` irmão da mesma camada.** Abra um, clone a forma, e não leia os outros.
- **Na checagem de render, régua nova é dois arquivos (#275).** A régua mora na skill, em `skills/panlabs-presentation-builder/rulers/<nome>.cjs`, e o cabeçalho de `check.cjs` diz o que ela exporta. A prova mora aqui, em `workbench/panlabs-presentation-builder/tests/rulers/<nome>.proof.cjs`, e chama o `proveRuler` do mesmo driver: plantado, acusado na saída certa, nomeado, limpo no deck de fumaça. A camada 2 de `run.sh` lista as duas pastas, então nada compartilhado é editado. Clone a prova de `remote-request` ou de `script-error`.

## Antes de dizer que está verde

- Rode `run.sh` inteiro, **contra o resultado do rebase**. Ele espera a vez sozinho, porque dois renders headless ao mesmo tempo travam esta máquina. Cada execução segura um `flock` em `/tmp/panlabs-presentation-builder.render.lock` da primeira à última linha, e a segunda execução avisa que está esperando. Rode a suíte só por ele, nunca os passos à mão ao lado de uma suíte rodando.
- O que a suíte gera — `output/`, `renders/`, manifesto — é derivado: em conflito, regenere com o gerador; nunca `--ours`, nunca `--theirs`.
