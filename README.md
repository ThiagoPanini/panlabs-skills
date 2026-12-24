# skills

Acervo de [agent skills](https://agentskills.io) de Thiago Panini. Uma skill é uma pasta de instruções, com material de apoio e às vezes código, que um agente de IA carrega quando a tarefa pede. As deste acervo são escritas em português e seguem um padrão único.

## Ver o que há

O instalador é o [`npx skills`](https://skills.sh), que só precisa de Node.js. Para listar as skills, com o que cada uma faz e quando ela dispara, sem instalar nada:

```bash
npx skills add ThiagoPanini/skills --list
```

## Instalar

No projeto atual, uma skill escolhida pelo nome:

```bash
npx skills add ThiagoPanini/skills --skill <nome-da-skill>
```

Para todas, use `--skill '*'`. Para que valham em qualquer projeto da máquina, acrescente `-g`. O comando pergunta para quais agentes instalar; `-a claude-code`, por exemplo, já responde.

O que uma skill exige da máquina, como Python ou Node.js, está no campo `compatibility` do `SKILL.md` dela.

## Atualizar e remover

```bash
npx skills update <nome-da-skill>
npx skills remove <nome-da-skill>
```

As skills não são publicadas em versões do repositório: a `main` é sempre a vigente.

## Dentro do repositório

- `skills/`: o acervo, uma pasta por skill.
- `scripts/`: o gate, o programa que verifica se toda skill segue o padrão.
- [`AGENTS.md`](AGENTS.md): as instruções para quem trabalha aqui, agente ou pessoa.
- [`docs/delivery.md`](docs/delivery.md): como uma mudança chega à `main`.
- [`docs/adr/`](docs/adr/): as decisões, com o porquê de cada uma.
- [`GLOSSARY.md`](GLOSSARY.md): o vocabulário.

Issues e pull requests são só de colaboradores.

## Licença

[MIT](LICENSE). Fontes, ícones e código de terceiros que vêm dentro de uma skill seguem a licença que está ao lado deles.
