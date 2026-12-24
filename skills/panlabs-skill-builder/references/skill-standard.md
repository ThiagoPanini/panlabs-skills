# Padrão de skill

Toda skill tem o mesmo frontmatter, as mesmas seções e os mesmos diretórios, para que se leia qualquer uma do mesmo jeito. Este arquivo diz cada regra, o porquê dela e quem a cobra:

- **Gate:** o programa `scripts/check-skills.sh`, na raiz do acervo, dá vermelho e diz o conserto.
- **Revisão:** nenhum programa vê. Confere quem escreve e quem revisa.

Num projeto sem o gate, tudo se confere por revisão. No acervo, a redação exata das regras do gate sai de `scripts/check-skills.sh --list`; se ela divergir deste texto, vale a do gate.

## Frontmatter

O gate cobra a forma: só estes campos, nesta ordem, com um valor por linha. A revisão cobra o conteúdo. O molde já traz os campos na ordem e as constantes preenchidas.

| Campo | O que escrever |
| --- | --- |
| `name` | O nome do diretório da skill: a-z, 0-9 e hífen, até 64 caracteres. |
| `disable-model-invocation` | `false`; `true` só em skill que se chama pelo nome. É um campo do Claude Code. Outros agentes o ignoram e podem disparar a skill pela descrição, então a descrição precisa ser verdadeira também neles. |
| `license` | Constante: `MIT`. |
| `compatibility` | Uma frase com os requisitos de runtime, ou dizendo que não há. Até 500 caracteres. |
| `description` | O que a skill faz e quando usá-la. Até 1024 caracteres. É o único texto que o agente vê antes de decidir o disparo. |
| `metadata.version` | Texto `X.Y.Z`, entre aspas. Começa em `"1.0.0"` e sobe a critério do dono. |
| `metadata.author` | Constante: `paninit_itau`. |
| `metadata.visibility` | Constante: `public`. |
| `metadata.scope` | Constante: `global`. |
| `metadata.display_name` | O nome legível, com cada palavra em maiúscula. |
| `metadata.keywords` | Lista na própria linha, em minúsculas: `[exemplo, padrao]`. |
| `metadata.language` | Constante: `pt-BR`. |

Ponha a frase entre aspas duplas quando ela tiver `: ` ou ` #`. Sem aspas, o YAML lê o primeiro como outro campo e corta a frase no segundo.

## Regras

### 1. O título é o nome legível

O `#` do `SKILL.md` é igual a `metadata.display_name`, e é o único. Assim o nome numa listagem e o nome no documento são o mesmo.

Cobrança: gate.

### 2. As seções são fixas

`Purpose`, `When to Use`, `Quick Start`, `Instructions`, `Examples`, `Best Practices` e `Resources`: todas obrigatórias, nessa ordem, com esses títulos em inglês e com conteúdo. Não entra outro `##`. Quem usa a skill acha o início e os passos sem ler o arquivo inteiro. Os `###` são livres, salvo nas duas seções da regra 3.

Quando uma seção não tem muito a dizer, escreva uma frase verdadeira. O conteúdo é em português; código, nomes de arquivo e mensagens de programa são em inglês.

Cobrança: gate para os títulos, a ordem e a presença de conteúdo; revisão para o idioma.

### 3. Passos e exemplos são numerados

Em `Instructions`, todo `###` tem a forma `### 1. Nome do passo`. Em `Examples`, `### Example 1 - Título`. As duas numerações seguem em sequência, para que um passo ou um exemplo se cite pelo número.

Cobrança: gate.

### 4. `Resources` é o índice dos arquivos de apoio

Cada arquivo de `references/` aparece ali pelo caminho a partir da raiz da skill, com a condição em que deve ser lido. É a condição que faz o agente abrir o arquivo certo na hora certa: «leia quando o banco for PostgreSQL» funciona; «mais detalhes» não.

Todo link relativo e todo caminho citado em qualquer texto da skill levam a um arquivo de dentro dela, porque quem instala recebe só a pasta. Um arquivo que só o repositório tem não conta, com uma exceção, para a skill que trabalha no próprio acervo: os comandos do gate, `scripts/check-skills.sh` e `scripts/check-skills.proof.sh`, e o protocolo de entrega, `docs/delivery.md`. Caminho inventado vai em cerca de código ou com um `<espaço a preencher>`.

Cobrança: gate para a citação em `Resources`, os links e os caminhos no markdown, em JSON e nas linhas de comentário de shell, Python e JavaScript; revisão para os caminhos no resto do código, como docstring e CSS, e para a condição de leitura.

### 5. A raiz é sempre igual

A pasta da skill contém `SKILL.md`, `references/`, `assets/` e, só quando há código, `scripts/`. Um arquivo de licença na raiz é permitido. Dentro dos três diretórios, a organização é livre.

Cobrança: gate para o que pode estar na raiz; revisão para não haver `scripts/` sem código.

### 6. Cada diretório guarda uma coisa

- `references/`: markdown de apoio, que o agente lê.
- `assets/`: o que é copiado ou lido como dado.
- `scripts/`: os executáveis e o código que eles importam.

Um modelo em markdown que a skill copia é asset, e não referência: ninguém o lê para aprender.

Cobrança: revisão.

### 7. O nome é escolha do dono

Nenhum prefixo é obrigatório. Prefira um nome que diga a tarefa, porque é o que se digita para chamar a skill.

Cobrança: gate só para a forma do campo `name`; revisão para a escolha.

### 8. O peso tem limite, e não há orçamento de tokens

O `SKILL.md` entra inteiro no contexto a cada disparo, então o detalhe que só alguns casos usam vai para `references/`. O gate limita o tamanho do pacote e o comprimento do `SKILL.md`, e cobra que toda cerca de código feche: uma cerca aberta engole o resto do arquivo. Sem o gate, fique abaixo das 500 linhas que a especificação aberta de Agent Skills aconselha.

Cobrança: gate.

### 9. Script se chama do mesmo jeito em qualquer máquina

Chame-o com o interpretador explícito e o caminho relativo à raiz da skill, como em `python3 scripts/<arquivo>.py`: a permissão de execução pode se perder na instalação. O script nunca pergunta nada, porque um agente não responde a prompt. Ele responde a `--help` e, no erro, diz o conserto.

Cobrança: revisão.

### 10. A leitura tem um nível

O `SKILL.md` aponta para as referências, e uma referência não aponta para outra. Numa cadeia, o agente lê o começo e perde o fim.

Cobrança: revisão.

### 11. Só entra o que serve a quem usa

Teste, eval e ferramenta de instalação ou de empacotamento ficam fora da pasta da skill: tudo o que está ali é entregue a quem instala.

Cobrança: revisão.

### 12. Código de terceiros leva a licença ao lado

O arquivo de licença fica no mesmo diretório do código vendorizado. Sem ele, quem instala recebe código que não sabe se pode usar.

Cobrança: revisão.
