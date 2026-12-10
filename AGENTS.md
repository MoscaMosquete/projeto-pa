# AGENTS.md

> Instruções para o agente neste repositório. Mantenha curto.
> Toda mudança neste arquivo é commitada com data e motivo (ela influencia o que o agente produz).

## Projeto

Sistema web da semana acadêmica de um curso. Substitui formulário, planilha e certificado feito à mão.
Pedido da coordenação: "Queria inscrição, presença e certificado num lugar só."

Funcionalidades:
1. **Inscrição** do aluno em atividades, com controle de vagas.
2. **Presença** marcada pela coordenação.
3. **Certificado** em PDF por aluno, com as atividades de que participou e a carga horária.
4. **Tela da coordenação**: cadastrar atividades (nome, horário, vagas, carga horária), ver inscritos e presentes, emitir certificados.

## Stack

- Linguagem: TypeScript, rodando em Node.js (versão LTS atual). Use `tsx` para executar, sem etapa de build em desenvolvimento.
- Servidor web: Express, com templates EJS (HTML renderizado no servidor, sem framework de front-end).
- Banco de dados: SQLite com `better-sqlite3`, SQL escrito à mão (sem ORM). O esquema fica em `schema.sql`.
- Geração de PDF: PDFKit
- Testes: Vitest (e Supertest para testar rotas)
- Gerenciador de pacotes: npm
- Deploy: a definir na etapa de deploy (registrar a escolha e o motivo em `registro/decisoes-agente.md`)

Não adicione outras dependências sem me perguntar.

## Estrutura do projeto

```
src/
  server.ts        # inicia o servidor
  app.ts           # cria o app Express e registra as rotas
  db.ts            # conexão e funções de acesso ao banco
  routes/          # rotas, um arquivo por área (alunos, coordenacao)
  pdf.ts           # geração do certificado
  views/           # templates EJS
public/            # CSS simples
schema.sql         # tabelas do banco
tests/             # testes Vitest
package.json
tsconfig.json
```

Se precisar de uma estrutura diferente, proponha antes de criar.

## Como rodar

```bash
# instalar dependências
npm install

# criar o banco a partir do esquema (uma vez)
npm run db:init        # script a ser criado na etapa 1

# rodar em desenvolvimento (reinicia ao salvar)
npm run dev            # script a ser criado na etapa 1

# rodar os testes
npm test               # script a ser criado na etapa 1

# checar tipos
npx tsc --noEmit
```

Os scripts do `package.json` ainda não existem: crie-os na etapa 1 e me diga quais são. Se algum comando acima não funcionar como descrito, corrija o `AGENTS.md` e me avise.

## Como trabalhar neste repositório

- Faça **uma etapa por vez**. Não implemente funcionalidades que não foram pedidas.
- **Antes de editar arquivos**, explique em poucas linhas o que pretende fazer e quais arquivos vai mexer.
- Prefira **soluções simples** e código fácil de ler. Eu preciso conseguir explicar cada parte sem consultar você.
- **Pergunte antes** de adicionar uma dependência, mudar a estrutura do banco ou criar arquivos fora do que foi pedido.
- Sempre que tomar uma decisão que eu não pedi (biblioteca, estrutura de dados, convenção), **diga explicitamente** no final da resposta.
- Escreva testes para as regras de negócio, por exemplo: não permitir inscrição em atividade lotada, não permitir inscrição duplicada na mesma atividade.
- Ao terminar, diga **o que mudou, como testar e o que ficou de fora**.
- Se não tiver certeza do que foi pedido, **pergunte** em vez de adivinhar.

## Convenções

- TypeScript em modo estrito. Evite `any`; se precisar usar, explique por quê.
- Nomes de arquivos, funções e variáveis em inglês; textos da interface e mensagens de erro em português.
- Funções e rotas pequenas, com um único propósito.
- Comentários só onde o motivo não é óbvio.
- Mensagens de commit curtas, em português, descrevendo a etapa.

## Dados e segurança

- **Dados fictícios apenas.** Não use nem crie dados pessoais reais.
- Nunca escreva senhas, tokens ou chaves no código. Use variáveis de ambiente e `.env` (que está no `.gitignore`).
- Use consultas SQL parametrizadas (`?`), nunca concatenação de texto.
- Escape o conteúdo exibido nos templates (o EJS faz isso com `<%= %>`; evite `<%- %>` com dados do usuário).
- Não execute comandos destrutivos (`rm -rf`, `git reset --hard`, `git push --force`) sem eu pedir.
- Não instale pacotes globalmente nem rode scripts baixados da internet sem eu aprovar.
- Não altere `registro/`, `artigos/` nem `proposta.md`. Eles são meus.

## Fora de escopo (salvo combinação)

Login sofisticado, pagamento, notificações, painéis de estatística.