# Proposta: Será que dá mesmo em uma semana?

**Grupo:** Vinícius Faller de Oliveira
**Data desta proposta:** [2026-12-09]
**Disciplina:** Programação Agêntica, IFSul Campus Passo Fundo

> Esta proposta é commitada antes de qualquer código. A versão combinada na conversa com o professor vale como hipótese original.

## 1. Pergunta

Dá para conceber e desenvolver um produto em uma semana com um agente? O que acontece na semana seguinte, quando é preciso corrigir, mudar e entender o que foi construído?

## 2. Hipótese 

Espero conseguir fazer algo funcional, mas não tudo, porque eu já tive bastante experiência trabalhando com IAs, no meu trabalho mesmo.
O motivo é principalmente a falta de tempo, pois tenho apenas uma semana para entregar!

*Se a hipótese mudar no caminho, escrevam a nova embaixo da antiga, com data e motivo.*

## 3. Cenário

**A pessoa:** a coordenação do curso (fictícia), que organiza a semana acadêmica com formulário, planilha e certificado feito à mão.

**O pedido, nas palavras dela:**
> "Queria inscrição, presença e certificado num lugar só."

## 4. O que vou construir

Um sistema web simples para a semana acadêmica.

**Mínimo para contar como entregue:**
- o aluno se inscreve em atividades com vagas limitadas;
- a coordenação marca a presença;
- o certificado em PDF é gerado e baixado;
- tudo está no ar (deploy).

**Fica de fora, salvo combinação:** login sofisticado, pagamento, notificações, painéis de estatística.

**Stack prevista:** [framework full-stack], [SQLite ou Postgres], [biblioteca de PDF], [serviço de deploy].
**Dados:** alunos e atividades fictícios. Nenhum dado pessoal real.

## 5. Como vou observar

Registro em `registro/[nome].md`.

- **Antes de cada etapa** (inscrição, presença, certificado, tela da coordenação, deploy), em commit próprio: previsão de tempo, o que pretendo delegar ao agente e onde acho que vai dar problema.
- **Depois de cada etapa**, em outro commit: tempo real, gasto, o que o agente fez e eu aceitei, o que refiz, o que não entendi, o que me surpreendeu.
- **Lista contínua** "coisas que só entendi depois de pronto".
- **Antes de cada commit de etapa**, cada pessoa consegue explicar em voz alta o que o código novo faz, sem consultar o agente.
- Gastos em `registro/gastos.md`.

## 6. Ambiente

- **Agente:** OpenCode 2.5.1, interface desktop
- **Modelo e provedor:** DeepSeek Flash v4.1 Free
- **Versões:** não atualizado no meio do trabalho; 
- **`AGENTS.md`:** curto (stack, como rodar, como testar, convenções), versionado.
- **Teto de gasto:** R$ 0. Sem gastos!

## 7. Onde aperta

- **Aceitar tudo sem ler** para chegar rápido. Medir isso: quanto aceitei sem ler?

## 8. Cuidados

- Sem senha, token ou chave de API no repositório (`.env` no `.gitignore`).
- Sem dado pessoal real enviado ao modelo.
- Código e skills de terceiros só em ambiente descartável.
- Gasto registrado e dentro do teto.