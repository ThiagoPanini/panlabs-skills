# A cópia global vem da `main`, e não da pasta local

O dono usa as skills em todos os projetos a partir de uma cópia global, instalada pelo `npx skills` com a `main` do GitHub como fonte. Um symlink para o clone local seria imediato e dispensaria o comando, mas poria em uso, em outro projeto, o trabalho pela metade de qualquer branch.

O preço é um passo a mais: a cópia só se alinha quando alguém roda o comando, na máquina do dono, depois do merge. Nenhum hook nem checagem faz isso, porque a esteira não enxerga essa máquina. Por isso alinhar a cópia faz parte da definição de pronto de toda entrega que toca `skills/`.
