# Registro de [seu nome]

> Copie este arquivo para `registro/[seunome].md`.
> Regra de ouro: a seção **ANTES** de cada etapa é commitada **antes** de pedir qualquer coisa ao agente. A seção **DEPOIS** vai em outro commit. A data dos commits é a prova.
> Não reconstrua o registro de memória no fim. Não coloque senha, token nem dado pessoal real.

---

## Ambiente (preencher uma vez; atualizar com data se mudar)

| Item | Valor |
|---|---|
| Agente e versão | OpenCode 2.5.1 |
| Interface | desktop |
| Modelo | DeepSeek V4.1 Flash Free |
| Provedor / como acesso | OpenCode Zen |
| Sistema operacional | Windows |
| Teto de gasto | R$ 0 |
| Data | [2026-12-10] |


---

## Etapa: Código Inicial

### ANTES (commit 1)

- **Tempo que espero gastar:** 10min
- **O que vou delegar ao agente:** Fazer a estrutura inicial do projeto
- **O que vou fazer eu mesmo:** O que falhar pela IA
- **Onde acho que vai dar problema:** A maior parte
- **Critério de aceitação:** Ter a estrutura pronta
- **Pedido que pretendo fazer ao agente:** Pedir o planejamento e então que faça a estrutura do projeto

### DEPOIS (commit 2)

- **Tempo real:** 15 min
- **Uso do modelo:** cerca de 40k tokens(limite de 200k)
- **O que o agente fez e eu aceitei:** Toda a estrutura inicial do banco de dados e instalação inicial de bibliotecas, conforme instruído e aceito com o planejamento.
- **O que eu refiz ou pedi para refazer, e por quê:** Surpreendentemente, nada
- **Quanto do diff eu li de fato:** Parte, como eram arquivos novos, eu olhei por cima
- **O que eu não entendi no resultado:** Nada 
- **Consigo explicar em voz alta o que o código novo faz, sem consultar o agente?** Sim, quase tudo, é o básico de express
- **Onde travei e o que precisei aprender:** Nada.
- **O que me surpreendeu:** Funcionar sem erros por enquanto.
- **Previsão x realidade:** Esperava ser menos funcional.
- **Decisões que o agente tomou sem avisar:** Nada por enquanto.


## Etapa: Primeiro Front-end

### ANTES (commit 1)

- **Tempo que espero gastar:** 10min
- **O que vou delegar ao agente:** Fazer as rotas e as telas do front-end para poder acessar os dados do banco, além de login inicial para coordenação.
- **O que vou fazer eu mesmo:** O que falhar pela IA
- **Onde acho que vai dar problema:** A maior parte
- **Critério de aceitação:** Ter as rotas e um html inicial.
- **Pedido que pretendo fazer ao agente:** Pedir o planejamento e então que faça a as rotas e telas

### DEPOIS

- **Tempo real:** 10 min
- **Uso do modelo:** 60k 
- **O que o agente fez e eu aceitei:** Planejou as telas e as rotas e implementou a lista de atividades, a inscrição do aluno, "Minhas inscrições", o painel da coordenação, o cadastro/edição/exclusão de atividades, a marcação de presença em lote, a proteção por senha da coordenação, o CSS e 34 testes automatizados.
- **O que eu refiz ou pedi para refazer, e por quê:** Nada solicitado no chat.
- **Quanto do diff eu li de fato:** Cerca de 50%
- **O que eu não entendi no resultado:** Tudo o que li, novamente por experiência prévia com express
- **Consigo explicar em voz alta o que o código novo faz, sem consultar o agente?** Sim
- **Onde travei e o que precisei aprender:** Tive que verificar como era feito o login da coordenação, pois a IA reinvidicou que qualquer login era aceito, mas havia um predefinido.
- **O que me surpreendeu:** Novamente a eficiência.
- **Previsão x realidade:** Foi aproximadamente o que eu previa após a última alteração
- **Decisões que o agente tomou sem avisar:**
  - Criou `src/validation.ts` para centralizar as validações.
  - Usou Basic auth com usuário fixo `coordenacao`; sem `COORDINATION_PASSWORD`, a coordenação responde 503.
  - Datas exibidas como `dd/mm/aaaa hh:mm`, sem conversão de fuso.
  - Checou duplicidade antes de lotação.
  - A presença em lote zera todas as inscrições da atividade e marca só as enviadas; IDs de outra atividade são ignorados.
  - Bloqueou excluir atividade com inscrições e reduzir vagas abaixo do número de inscritos.

## Etapa: Certificado em PDF

### ANTES (commit 1)

- **Tempo que espero gastar:** 25 min
- **O que vou delegar ao agente:** Planejar e implementar a geração do PDF, a rota, os links nas telas e os testes.
- **O que vou fazer eu mesmo:** Conferir o PDF no navegador e ajustar o texto final.
- **Onde acho que vai dar problema:** Paginação com muitas atividades, acentos no PDF e teste do arquivo binário.
- **Critério de aceitação:** Aluno com presença baixa um PDF válido, com nome, matrícula, atividades, carga total e data; aluno sem presença recebe erro claro.
- **Pedido que pretendo fazer ao agente:** "Implemente a etapa do certificado em PDF conforme o plano aprovado."

### DEPOIS (commit 2)

- **Tempo real:** [preencher]
- **Uso do modelo:** [preencher]
- **O que o agente fez e eu aceitei:** [preencher após revisão] Implementou o gerador do PDF (`src/pdf.ts`), a rota `/certificados/:id/certificado.pdf`, as duas consultas novas no banco, os links nas telas do aluno e da coordenação, os formatadores compartilhados, a quebra de página e os testes. Resultado: 45 testes passando, `tsc --noEmit` sem erros e um PDF de exemplo de 2.231 bytes, com cabeçalho `%PDF-` e nome de arquivo sanitizado.
- **O que eu refiz ou pedi para refazer, e por quê:** Nada solicitado no chat.
- **Quanto do diff eu li de fato:** [preencher]
- **O que eu não entendi no resultado:** [preencher]
- **Consigo explicar em voz alta o que o código novo faz, sem consultar o agente?** [preencher]
- **Onde travei e o que precisei aprender:** [preencher]
- **O que me surpreendeu:** [preencher]
- **Previsão x realidade:** [preencher]
- **Decisões que o agente tomou sem avisar:**
  - Gerou o PDF inteiro em memória e enviou com `response.send`, em vez de streaming, para simplificar o envio e os testes.
  - Usou o ID do aluno na rota, e não a matrícula, porque a matrícula é texto livre e pode conter `/`.
  - Sanitizou o nome do arquivo, removendo acentos e caracteres especiais.
  - Extraiu `formatDateTime`, `formatDate`, `formatLocalDate` e `formatWorkload` para `src/format.ts`.
  - Removeu o `console.log` que imprimia a senha e recriou o `.env.example` (ambos aprovados antes).
  - Adicionou quebra de página automática e um teste com 40 atividades.
  - Não implementou código de verificação, assinatura digital, armazenamento do PDF nem emissão em lote.

## Lista contínua: coisas que só entendi depois de pronto

| Data | O que eu não entendia | Como descobri |
|---|---|---|
| | | |

## Explicação sem o agente (pelo menos uma vez)

- **Parte do sistema:** 
- **Data:** 
- **O que consegui explicar:** 
- **Lacunas:** 

## Notas para o artigo

(O que quero lembrar de contar. Só vale o que tem registro acima.)