# LAB 37 em dois apps: desenho e passo a passo

Pedido do JV em 13/12/2026: separar o LAB 37 em dois apps, cada um com login próprio. Um para professor e administrador (JV e Dudu), outro para os alunos.

## Em 30 segundos

| | App do aluno | App do professor |
|---|---|---|
| Pasta | `lab37/` (o endereço de hoje não muda) | `lab37/prof/` (novo) |
| Quem entra | aluno | professor e administrador |
| Login | código pessoal que o professor gera (ex.: `K7Q-9XM4TZ`), digitado uma vez | e-mail + senha que a própria pessoa cria (hash com sal no servidor); o código de 6 dígitos por e-mail, válido 10 min, serve para o 1º acesso e para "esqueci a senha" |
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
- 5 erros em 15 minutos travam só aquele aluno ou aquele e-mail. No painel, pedido de código e chute de código contam no mesmo freio: pedir código novo não zera as tentativas de quem está chutando.
- E-mail de fora da equipe não dispara e-mail nem grava nada na planilha.
- Progresso nunca anda para trás: se o celular manda menos XP do que a conta tem, o servidor devolve o que tinha.
- Progresso grande cabe: vai em até 3 células (cerca de 135 mil caracteres; a célula da planilha aguenta 50 mil).
- Dado torto no progresso de um aluno vira resumo zerado só para ele. O painel da turma continua abrindo.
- Desativar um aluno fecha o acesso e mantém o progresso guardado.
- Conta de aluno só nasce com a confirmação de idade (18+, ou 14 a 17 com o responsável). Menor de 14 usa o app sem conta, e nada sai do aparelho.
- Sessão do aluno dura 180 dias; da equipe, 30.

## O servidor e a planilha (testado em `qa/lab37-servidor.test.js`)

`lab37/server/Code.gs` roda nesse teste contra uma planilha simulada que erra do lado ruim de propósito (célula sem formato de texto troca "0123" por número e data por data; escrever fora das linhas dá erro). O teste confere que tudo é gravado como texto, que a aba cresce sozinha, que uma linha apagada à mão no meio não troca o dado de ninguém, e que apagar sessões não desloca as outras.

É simulação. O arquivo ainda não rodou numa Planilha Google de verdade; o primeiro teste real está no passo 4 abaixo.

## O que não muda para quem já usa

Quem já tinha progresso no celular continua abrindo direto, sem tela de login, e pode conectar o código depois em Perfil. O formato do `ge-v1` é o mesmo; só entra o campo `conta`. Quando o login virar obrigatório, é `exigirLogin: true` em `missoes.js`.

## Publicar antes de ligar o servidor não muda nada para o aluno

Com `api` vazio em `missoes.js`, no endereço publicado as contas ficam desligadas: o app do aluno abre como sempre abriu (sem tela de código, sem cartão de conta) e o painel em `lab37/prof/` só avisa que ainda não está ligado. O modo teste liga sozinho apenas no `localhost`.

Para ver os dois apps no celular antes de ligar o servidor, abra com `?teste=1` no fim do endereço (`.../lab37/?teste=1` e `.../lab37/prof/?teste=1`). Vale só para aquela aba, os dados ficam só no aparelho e o teste usa chaves próprias (`ge-v1-teste`), sem encostar no progresso de verdade. Aluno: código `TST-ALUNO1`. Professor: `prof@teste.lab`, e o código aparece na tela.

## Para ligar de verdade (em 13/12 só a planilha existe; o resto ainda não foi feito)

Quem faz cada passo: os passos 1 a 4 são do dono da conta Google (criam arquivo e pedem autorização na conta dele). O passo 5 é uma linha de código. O passo 6 é a ordem de publicar.

1. **Planilha e servidor.** A planilha já existe na conta do JV desde 13/12: "LAB 37 Contas e logins", com as 7 abas e os cabeçalhos, vazia e sem compartilhamento (se um dia precisar refazer, basta uma planilha vazia: o servidor cria as abas sozinho). Nela, abrir Extensões > Apps Script e colar, no lugar do que estiver em `Código.gs`, a saída de `node lab37/server/juntar.js` (núcleo e casca num arquivo só, com `@OnlyCurrentDoc` na primeira linha).
   **Chrome com duas contas Google:** Extensões > Apps Script dá "Página não encontrada". Aí o projeto é avulso: abrir `script.google.com/u/N/home` na conta dona da planilha (N = posição dela no Chrome), Novo projeto, colar a saída de `node lab37/server/juntar.js avulso` e criar também a propriedade `PLANILHA` com o id da planilha. Nesse modo a palavra da anotação não pode aparecer nem em comentário (o `juntar.js avulso` já tira), e o Google pede acesso às planilhas da conta, não só a esta; o código só abre a da propriedade. Foi assim que o servidor real foi montado em 15/12.
2. **Donos.** No Apps Script, em Configurações do projeto > Propriedades do script, criar a propriedade `ADMINS` com os e-mails do JV e do Dudu separados por vírgula. Esses e-mails ficam só ali, nunca no repositório. O sal (`SAL`) nasce sozinho no primeiro uso.
3. **Implantar.** Implantar > Nova implantação > tipo "App da Web", executar como "Eu", acesso "Qualquer pessoa". O Google pede duas autorizações na conta do dono: ver e alterar a planilha em que o script está (só ela, por causa do `@OnlyCurrentDoc`), e enviar e-mail em nome dele (é o e-mail do código de 6 dígitos). Se a tela pedir qualquer coisa além dessas duas, parar e não autorizar. Copiar o endereço que termina em `/exec`.
4. **Primeiro teste real, 5 minutos, sem aluno de verdade.** Abrir o endereço `/exec` no navegador: tem de aparecer `{"ok":true,"app":"LAB 37"}`. O `@OnlyCurrentDoc` só foi testado em simulação: se o primeiro pedido de verdade voltar com erro de permissão na planilha, tirar essa primeira linha, salvar, implantar uma nova versão e autorizar de novo (aí o Google pede acesso às planilhas da conta). Depois, com o passo 5 feito numa cópia local ou no rascunho, entrar no painel com um e-mail de dono, criar um aluno chamado "Teste", entrar no app do aluno com o código dele, fazer uma missão e conferir no painel. Na planilha têm de aparecer as abas `alunos`, `progresso`, `sessoes`, `equipe`, `codigos`, `falhas` e `config`, sem nenhum código legível. No fim, desativar o aluno "Teste".
5. **Apontar os apps.** Colar o endereço `/exec` em `api:` no `lab37/missoes.js`. Esse endereço não é segredo (qualquer app publicado mostra o dele).
6. **Publicar.** Merge do PR (o GitHub Pages serve a `main`). Pode vir antes ou depois dos passos 1 a 5, pelo motivo da seção acima.

**Para voltar atrás:** esvaziar `api:` desliga as contas na hora e o app do aluno volta a abrir como antes; o progresso de cada celular continua no celular. Arquivar a implantação no Apps Script corta o servidor.

**Cuidados com a planilha:** não compartilhar a planilha (ela guarda primeiro nome, turma e progresso de aluno). Dá para olhar à vontade; para tirar um aluno, usar "Desativar" no painel em vez de apagar a linha.

## Endereço com domínio próprio: bellardi.com.br (confirmado pelo JV em 13/12; nada de DNS foi mexido)

Ordem que não perde o progresso de ninguém:

1. **Ligar as contas primeiro.** O progresso de quem não tem conta mora só no celular, preso ao endereço atual. Trocar de endereço antes disso zera esses celulares. Com a conta ligada, o aluno entra com o código no endereço novo e o progresso volta do servidor.
2. **LAB 37 em repositório próprio.** O GitHub Pages aceita um domínio por repositório, e este repositório também serve o Ascension: pôr o domínio aqui mudaria o endereço do Ascension e apagaria o progresso dele nos celulares. Criar o repositório é decisão do JV.
3. **Um registro no DNS, feito pelo JV:** `CNAME lab37` apontando para `joaovictorsilva052806-bot.github.io`. Só acrescenta um registro: não troca nameserver e não encosta nos registros de e-mail.
4. **Domínio e HTTPS** nas configurações do Pages do repositório novo. Endereços finais: `lab37.bellardi.com.br` (aluno) e `lab37.bellardi.com.br/prof/` (professor e admin).
5. **Aviso no endereço antigo** por algumas semanas, mandando para o novo.

Um subdomínio só para o painel (`prof.lab37...`) isolaria de vez sessão, cache e armazenamento, mas pede um segundo repositório. Fica para quando houver motivo: o painel já tem CSP própria e sessão separada.

## Trocas que eu fiz, e o que rever quando crescer

- **Apps Script + Planilha em vez de um serviço de login pronto (Firebase, Supabase):** custo zero, sem conta nova, mesma pilha do Ascension. Em troca: resposta de 1 a 3 segundos, cerca de 20 mil chamadas e 100 e-mails por dia, e a planilha fica lenta acima de alguns milhares de linhas. Serve bem para dezenas de alunos. Passando de umas centenas de alunos ativos, migrar o servidor; os apps só trocam o endereço em `api`.
- **Código pessoal em vez de e-mail para o aluno:** não coleta e-mail de aluno e funciona para quem tem 14 a 17. Em troca, quem tem o código entra; por isso o professor pode gerar outro a qualquer hora, o que derruba o antigo.
- **Mesma origem por enquanto:** mais simples de publicar hoje. O painel tem CSP própria e não carrega nada de fora. A separação por subdomínio fecha o resto.
- **Planos e preços** nascem do `missoes.js` e passam a valer os do painel assim que alguém salva lá.
- **Banco de missões continua em `missoes.js`.** Editar missão pelo painel fica para uma próxima versão.
- **Sem cache offline no painel:** ele precisa de internet de qualquer jeito.
- **Freio do painel pode ser usado para atrapalhar:** quem souber o e-mail de um professor consegue travar o pedido de código dele por 15 minutos de cada vez (e fazer chegar até 5 e-mails de código). Não entra em nada com isso, e a sessão já aberta do professor continua valendo por 30 dias. Se virar incômodo, o próximo passo é login com a conta Google.
- **O aluno pode mentir o próprio progresso:** o treino roda no celular dele, então XP e missões são o que o celular diz. Serve para acompanhar a turma, não para prova valendo nota.
