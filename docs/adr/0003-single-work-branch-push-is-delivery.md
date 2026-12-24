# Uma branch de trabalho só, e o push é a entrega

Todo trabalho é empurrado para `feature/improving-skills`, e o push é o último ato de quem implementa: a esteira roda o gate, abre o PR e o mergeia por squash na `main`, sem aprovação humana no diff. O controle do dono fica na spec e nos tickets, antes do código, e ele abre mão de revisar o diff no fim.

A alternativa era uma branch e um PR por ticket. Ela obriga a inventar nomes, a coordenar sessões paralelas e a cuidar de cada PR até o merge, e foi essa cerimônia que passou a pesar mais do que as skills. Com um nome fixo, a dinâmica é a mesma para uma sessão ou para várias, e o git resolve a disputa: quem chega depois faz rebase.

## Consequências

- Trabalho pela metade não se empurra, porque chega à `main`.
- Dois trabalhos empurrados quase juntos podem cair no mesmo commit de squash.
- Um gate vermelho na branch de trabalho para a entrega de todas as sessões até alguém consertar.
- Force-push é proibido na branch de trabalho: apagaria o commit de outra sessão.
