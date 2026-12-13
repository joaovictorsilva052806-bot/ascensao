# LAB 37 em dois apps: desenho e passo a passo

Pedido do JV em 13/12/2026: separar o LAB 37 em dois apps, cada um com login próprio. Um para professor e administrador (JV e Dudu), outro para os alunos.

## Em 30 segundos

| | App do aluno | App do professor |
|---|---|---|
| Pasta | `lab37/` (o endereço de hoje não muda) | `lab37/prof/` (novo) |
| Quem entra | aluno | professor e administrador |
| Login | código pessoal que o professor gera (ex.: `K7Q-9XM4TZ`), digitado uma vez | e-mail + código de 6 dígitos que chega no e-mail, vale 10 min |
| O que faz | treino de sempre + conta, progresso salvo e ranking real da turma | vê a turma e onde cada aluno trava, cria aluno, gera código, desativa. Admin também muda os ajustes do app e a equipe |
| Guarda no aparelho | progresso (`ge-v1`, igual a antes) e a sessão (`lab37-sessao`) | só a sessão do professor (`lab37-prof-sessao`) |

Ninguém cria senha. Isso segue a regra 3 do repositório (coleta mínima, nada de senha).

## Como as peças se ligam

```
 celular do aluno                      celular do professor / admin
 lab37/index.html                      lab37/prof/index.html + prof.js
        \                                   /
         \________ lab37/api.js ___________/        (o mesmo cliente nos dois)
                        |
        CONFIG.api vazio?  -> MODO TESTE: lab37/nucleo.js roda no navegador, dados só no aparelho
        CONFIG.api cheio?  -> Google Apps Script (lab37/server/Code.gs + nucleo.js colado como nucleo.gs)
                                   |
                           Planilha Google do dono (abas: alunos, progresso, sessoes, equipe, codigos, falhas, config)
```

`lab37/nucleo.js` é a única fonte das regras de conta. O servidor real e o modo teste rodam o mesmo arquivo, então o que o teste aprova é o que vai para o ar.

## Papéis

- **Aluno:** lê e grava só o próprio progresso. Do resto da turma recebe só primeiro nome, missões e ofensiva (ranking).
- **Professor:** vê a turma inteira, cria aluno, gera código novo, desativa e reativa, e edita os planos e preços (decisão do JV em 13/12).
- **Administrador:** tudo do professor, mais os ajustes que o aluno vê (nome e recado do professor, WhatsApp, grupo, meta da Guilda) e quem é da equipe. Ninguém tira o próprio acesso de admin.

## Regras que o servidor garante (testadas em `qa/lab37-contas.test.js`)

- Código de aluno, código de e-mail e token de sessão ficam guardados só como hash com sal. O código do aluno aparece uma vez, na hora em que o professor gera.
- 5 erros em 15 minutos travam só aquele aluno ou aquele e-mail.
- Progresso nunca anda para trás: se o celular manda menos XP do que a conta tem, o servidor devolve o que tinha.
- Desativar um aluno fecha o acesso e mantém o progresso guardado.
- Conta de aluno só nasce com a confirmação de idade (18+, ou 14 a 17 com o responsável). Menor de 14 usa o app sem conta, e nada sai do aparelho.
- Sessão do aluno dura 180 dias; da equipe, 30.

## O que não muda para quem já usa

Quem já tinha progresso no celular continua abrindo direto, sem tela de login, e pode conectar o código depois em Perfil. O formato do `ge-v1` é o mesmo; só entra o campo `conta`. Quando o login virar obrigatório, é `exigirLogin: true` em `missoes.js`.

## Para ligar de verdade (nada disto foi feito)

1. **Planilha e servidor.** Criar uma Planilha Google vazia, abrir Extensões > Apps Script, colar `lab37/server/Code.gs` e, num segundo arquivo `nucleo.gs`, o conteúdo de `lab37/nucleo.js`.
2. **Donos.** Em Configurações do projeto > Propriedades do script, criar `ADMINS` com os e-mails do JV e do Dudu separados por vírgula. O sal (`SAL`) nasce sozinho no primeiro uso.
3. **Implantar.** Implantar > Nova implantação > App da Web, executar como "eu", acesso "qualquer pessoa". Copiar o endereço que termina em `/exec`.
4. **Apontar os apps.** Colar esse endereço em `api:` no `lab37/missoes.js`.
5. **Publicar.** Merge deste PR (o GitHub Pages serve a `main`).

## Endereços com domínio próprio (depois que o JV confirmar qual é)

Recomendado: dois subdomínios, um por app, por exemplo `lab37.DOMINIO` para o aluno e `prof.lab37.DOMINIO` para o professor. Origens separadas isolam de vez o painel (sessão, cache e armazenamento não se enxergam). Isso pede o LAB 37 em repositório próprio (o GitHub Pages aceita um domínio por repositório) e um registro CNAME por subdomínio na zona atual. Não troca nameserver e não mexe em e-mail. Enquanto isso, os dois apps funcionam como estão, em pastas do mesmo endereço.

## Trocas que eu fiz, e o que rever quando crescer

- **Apps Script + Planilha em vez de um serviço de login pronto (Firebase, Supabase):** custo zero, sem conta nova, mesma pilha do Ascension. Em troca: resposta de 1 a 3 segundos, cerca de 20 mil chamadas e 100 e-mails por dia, e a planilha fica lenta acima de alguns milhares de linhas. Serve bem para dezenas de alunos. Passando de umas centenas de alunos ativos, migrar o servidor; os apps só trocam o endereço em `api`.
- **Código pessoal em vez de e-mail para o aluno:** não coleta e-mail de aluno e funciona para quem tem 14 a 17. Em troca, quem tem o código entra; por isso o professor pode gerar outro a qualquer hora, o que derruba o antigo.
- **Mesma origem por enquanto:** mais simples de publicar hoje. O painel tem CSP própria e não carrega nada de fora. A separação por subdomínio fecha o resto.
- **Planos e preços** nascem do `missoes.js` e passam a valer os do painel assim que alguém salva lá.
- **Banco de missões continua em `missoes.js`.** Editar missão pelo painel fica para uma próxima versão.
- **Sem cache offline no painel:** ele precisa de internet de qualquer jeito.
