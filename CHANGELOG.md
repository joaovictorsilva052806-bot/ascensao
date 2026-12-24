# Changelog do Ascension

Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versões: [SemVer](https://semver.org/lang/pt-BR/) (`MAIOR.MENOR.CORREÇÃO`).
Regra de ouro de toda versão: o progresso salvo no aparelho nunca é apagado nem renomeado.

## Abertura mais leve no celular (16/12/2026)

### Corrigido
- A abertura (a Torre) conta os 2 s a partir do 1º quadro. Antes contava do fim do carregamento e, no celular lento, o app pronto ficava coberto até 2 s a mais.
- Logo depois de abrir, o app refazia a tela inteira (um 2º render) só para atualizar a linha do Sistema; agora refaz só essa linha e a régua dos painéis. A tela fica igual.
## Hoje enxuta para quem está começando (16/12/2026)

### Mudado
- A 1ª tela (antes de perguntar a idade) e a prévia do link do `/comecar/` não prometem mais "tarefas que pagam (18+)": agora falam do jogo ("Suba de nível na vida real", "Missões, XP e chefões na sua rotina"). Imagem da prévia (`comecar/og.jpg`) nova, sem dinheiro. O que paga continua igual, só para 18+ atrás da trava de idade.
- Até jogar em 3 dias diferentes, a aba Hoje mostra só o cartão do herói, a barra do Sistema (1ª vitória), Tarefas de hoje e Comece por aqui. Desafios relâmpago, chefão, Corpo de hoje, Treino do Sistema, Como você está e o resto ficam atrás da linha "Mais coisas de hoje (N)" no fim da aba (e continuam nas próprias abas). Do 3º dia jogado em diante, Hoje volta inteira. Nada salvo muda: abrir ou fechar a linha vale só para a sessão.
## Planilha por mês e chave automática (16/12/2026)

### Corrigido
- O progresso não cabe mais numa célula só: o `Code.gs` grava o histórico na aba `log`, uma linha por mês, em pedaços de até 40.000 letras. Antes a célula A2 (limite de 50.000) estourava em uns 5 meses de uso e o salvamento parava. A planilha antiga continua sendo lida e passa para o formato novo no primeiro salvamento. O placar é gravado de uma vez (antes, uma escrita por dia).

### Adicionado
- Chave automática: ninguém digita segredo. O app cria uma chave aleatória e o servidor guarda a primeira que recebe. Outro aparelho entra pelo botão "Ligar outro aparelho" em Mais.

## Planilha com chave (16/12/2026)

### Adicionado
- Chave opcional da planilha: com a propriedade `ASC_SYNC_CHAVE` no Apps Script (`Code.gs`), só quem manda a chave lê ou grava o progresso e a config. O app guarda a chave no aparelho (`ascensao-sync-k`, campo novo) quando o endereço colado termina em `?sk=...` ou o link traz `&sk=...`. Sem a propriedade, tudo funciona como antes.

### Corrigido
- Resposta `{ok:false}` da planilha não conta mais como "Salvo na planilha"; se a planilha pede a chave, o app avisa em vez de dizer "Sincronizado".
## Planilha junta em vez de trocar (16/12/2026)

### Corrigido
- Quando outro aparelho salvou na planilha depois, abrir o app não troca mais o progresso deste aparelho inteiro: as tarefas feitas offline aqui (dia inteiro ou tarefa a mais no mesmo dia) continuam e sobem para a planilha. Antes de juntar, o app guarda a cópia `ascensao-prog-antes-sync`.
- A pergunta "A planilha tem N dias de progresso que este aparelho não tem" agora também conta o dia em que os dois aparelhos fizeram tarefas diferentes (antes só dias inteiros, e a tarefa do outro aparelho sumia calada). Com OK, junta tudo.
## Amizade só com o seu sim (16/12/2026)

### Corrigido
- Abrir um link de convite (`?amigo=`) já com o ranking ligado não vira mais amizade sozinho. O cartão "X te chamou" pede "Aceitar amizade de X" ou "Agora não"; sem o toque, nenhum pedido sai do aparelho. Colar o convite em "Entrar numa Guilda" continua valendo como sim. Campo novo no aparelho: `asc-amigo-ok` (nada antigo muda).

## Backup checado (14/12/2026)

### Adicionado
- Com a planilha ligada, o app guarda quando a planilha confirmou que tem o progresso (`ascensao-sync-ok`, campo novo). Se passar de 3 dias sem confirmação, aparece um aviso discreto (toast, no máximo 1 por dia, sem janela) pedindo para abrir o app com internet. Quem já usava começa a contar a partir desta versão, sem alarme falso. Nada muda no progresso salvo. Cache `ascensao-v858` / `ascensao-u-v854`.

## App abre na hora (14/12/2026)

### Alterado
- Abrir o app (raiz e `/comecar/`) não espera mais a internet: a página já guardada abre na hora e a versão nova baixa por trás, valendo na próxima abertura. Antes, toda abertura ia primeiro à rede e, com internet fraca, levava até 3,5 s para aparecer. Páginas sem cópia guardada (1ª visita, `/privacidade/`) seguem vindo da rede. Só o service worker muda, nada no save. Cache `ascensao-v854` / `ascensao-u-v850`.

## QA agendado 4 vezes por dia (14/12/2026)

### Alterado
- O teste agendado do Ascension roda às 7h17, 12h17, 17h17 e 22h17 (Brasília) em vez de 17 vezes por dia. O rodízio passa por toda a `qa/hora/lista.txt` a cada 4 dias. Menos issue para triar; o QA de todo PR continua igual. Nada muda no app.

## Cache com carimbo automático no deploy (14/12/2026)

### Adicionado
- `tools/carimbo-cache.mjs`: o deploy minificado carimba o nome do cache dos service workers com o hash da página publicada (`ascensao-vNNN-<hash>`). Se uma release esquecer de subir o número manual, o celular recebe a versão nova mesmo assim; sem mudança na página, o carimbo fica igual e ninguém baixa nada à toa. O QA de hora em hora monta a cópia com a mesma receita. Nada muda no app nem no save.
## Lembrete na hora certa em qualquer fuso (13/12/2026)
### Corrigido
- Mais > Lembretes na agenda e o Aviso diário do Sistema (Android): o link do Google Agenda usava o fuso de São Paulo fixo. Em Manaus, Rio Branco, Noronha ou fora do Brasil o aviso caía 1 a 2 h fora da hora escolhida. Agora vai o fuso do aparelho. Nada muda no save. Cache `ascensao-v996` / `ascensao-u-v1000`.
## Agenda do celular aceita qualquer título (13/12/2026)
- Arquivos de agenda (.ics) do iPhone/PC: "Adicionar todos à agenda", o 📅 da tarefa e o Aviso diário. A barra "\" num título passava crua (ex.: "C:\notas" virava quebra de linha na agenda) e as linhas longas (descrição com o link do app) passavam do limite de 75 bytes da norma, que uma agenda mais rígida pode recusar ou cortar. Agora a barra é escapada e as linhas são dobradas sem partir acento nem emoji. Nada muda no save. Cache `ascensao-v1000` / `ascensao-u-v1004`.
## Luta da Torre pelo teclado sem sair da janela (13/12/2026)
- Arena/Torre: com teclado ou leitor de tela, o Tab saía da luta depois do 2º botão e andava pela página escondida atrás (barra de abas, Foco, o próprio "Lutar"). Agora Tab e Shift+Tab ficam presos na luta até ela fechar, como nas outras janelas. Nada muda no save. Cache `ascensao-v1004` / `ascensao-u-v1008`.

## Fé sobre o medo não perde o texto (13/12/2026)
- Fé sobre o medo (aba Foco): o que você escreve fica guardado no aparelho enquanto digita e ao trocar de app, e volta ao abrir o app de novo no mesmo dia; o Enter no medo do dia leva aos agradecimentos. O +10 XP continua só no "Salvar o dia". Cache `ascensao-v1028`.
## Acabamento de Hoje e Torre (13/12/2026)

### Alterado
- Hoje: as linhas dobráveis (Desafios relâmpago, Quadro de missões, Forja, Quebrar correntes...) agora têm ícone e título na mesma linha, a mesma altura e o mesmo recuo; topo da Hoje com pílulas, aviso e campo rápido alinhados.
- Torre do Véu: o Guardião virou o destaque (retrato grande com moldura na cor do rank), cabeçalho numa linha e "Lutar" como ação principal. Só CSS (`tools/v18-*.css`), nada muda no save. Cache `ascensao-v850`.

### Corrigido
- Torre do Véu: o nome do Guardião e a linha de status não cortam mais com "…" em tela estreita (320 px) ou com fonte larga; quebram em 2 linhas só quando não cabem. Cache `ascensao-v980`.
## Pix e caixinha no placar, sem valores na planilha (11/12/2026)

### Adicionado
- Pix e caixinha: um atalho do iPhone registra "entrou um Pix" ou "a caixinha tem X" na Ponte Google; o app soma no placar de metas (+50 XP por Pix) e mostra a caixinha. Corrigido: o progresso subia para a planilha com os valores em reais; agora sobe só a % da meta (`moneyPct`), e os valores ficam no aparelho. Code.gs também descarta valores, por garantia. Cache `ascensao-v846`.
## Spotify no modo Foco (11/12/2026)

### Adicionado
- Spotify no Foco: cole o link de uma playlist em Mais > Spotify no Foco; ela abre no app do Spotify quando o foco começa e pelo botão 🎵 da sala de foco. Sem conta de desenvolvedor e sem chave. Cache `ascensao-v842`.
## Planilha Ascension Tarefas ida e volta (11/12/2026)

### Adicionado
- Planilha ida e volta: marcar no app uma tarefa que veio da aba "Tarefas" (Duet) grava "feito" e a hora nas colunas F e G da planilha, pela Ponte Google. Desmarcar limpa. Sem internet, fica na fila e vai depois. Cache `ascensao-v838`.
## Google Agenda vira tarefas de hoje (11/12/2026)

### Adicionado
- Google Agenda: os compromissos de hoje da agenda "Ascension" chegam em Hoje pela Ponte Google (até 8, sem duplicar; treino vira Corpo 30 XP). `criarTreino()` na ponte cria o Treino seg/qua/sex às 19h. A agenda principal (com clientes) nunca é lida. Cache `ascensao-v834`.
## Saúde do iPhone pelo app Atalhos (11/12/2026)

### Adicionado
- Saúde do iPhone: um atalho do app Atalhos lê passos, sono e treino do Apple Saúde e manda para a Ponte Google (Apps Script grátis na conta do JV). O app vira isso em missões de Corpo (passos 20 XP, sono 20 XP, treino 30 XP; metade da meta = meia missão) e não guarda os números. Metas em Mais > Saúde do iPhone. Cache `ascensao-v830`.

## Levar o progresso em arquivo (11/12/2026)

### Adicionado
- Configurações > Backup: "Salvar em arquivo" baixa o progresso e as tarefas num .json; "Abrir arquivo" restaura em outro aparelho ou endereço, com a mesma confirmação e cópia de segurança do backup por texto. Caches `ascensao-v826` / `ascensao-u-v838`.

## Tarefas do Duet por planilha (11/12/2026)

### Adicionado
- Configurações > Backup > "Tarefas do Duet": o app lê a aba "Tarefas" de uma planilha publicada em CSV (só docs.google.com, sem servidor nem chave) e põe até 3 tarefas de hoje em Hoje, sem duplicar. O link fica só no aparelho; "Desligar" apaga. Caches `ascensao-v822` / `ascensao-u-v834`.

## Aplicar ajustes e acessibilidade (11/12/2026)

### Adicionado
- Configurações > Backup: "Aplicar ajustes" muda só tarefas, metas, prioridades, meta de dinheiro e Pix a partir de um texto curto, com pré-visualização, "Desfazer ajustes" e "Copiar modelo para IA". Não toca em XP nem progresso; Pix repetido não duplica.

### Corrigido
- Barra do Corpo anuncia no máximo 100; Esc fecha a janela do foco em dupla; barra da configuração rápida vira progressbar. Caches `ascensao-v818` / `ascensao-u-v830`.
## Corpo de hoje v2: anel de água, ritmo e meta de passos Auto (07/12/2026)

### Adicionado
- Água vira um anel azul (dourado na meta) com os litros no centro; passos numa barra dourada. Borda dourada quando as duas metas saem. Ícones em SVG, sem emoji no card.
- Ritmo do dia ao lado do anel: "No ritmo", "Atrasado N ml" (com "1 garrafa agora e você volta ao ritmo") ou "Meta batida", pelo horário de acordar e dormir do perfil (sem perfil: 7h a 21h).
- Meta de água que se ajusta sozinha: treino da Forja feito hoje +500 ml, chip "Dia quente +500 ml" (só hoje), teto 4,5 L. A meta do dia é calculada, não gravada.
- "Faltam 770 passos ≈ 8 min de caminhada"; faltando 1.500 ou mais, vira atalho para a caminhada de 20 min da Forja.
- Faixa da semana (S T Q Q S S D) com um pontinho de água e um de passos por dia e "N de 7 com os dois · 5 de 7 = +20 XP".
- Garrafa própria (300, 500, 600, 750 ou 1000 ml): segure o botão da garrafa ou toque no anel.
- Nota "+250 ml · 1,5 L hoje" com Desfazer por 4 s; linha "Última leitura: Saúde, às 14h02".
- Atalho v2 com a hora (`|h=HH:mm`); o v1 continua valendo.
- Meta de passos "Auto": percentil 60 dos últimos 9 dias com dado (múltiplo de 250, entre 5 e 10 mil; com menos de 5 dias, 7.000), recalculada 1 vez por dia.
- Dados: só adiciona `garrafa`, `passosAuto`, `autoMeta`, `dias[d].quente`, `dias[d].hSaude` e `dias[d].bateu` na chave do Corpo (fora da planilha). Spec do ARES (#22, v2 e adesão nº 2). Caches `ascensao-v808` / `ascensao-u-v820`. Teste: `node qa/corpo.test.js`.
## Forja: temporadas de 4 semanas (07/12/2026)

### Adicionado
- A cada 4 segundas desde 07/12/2026 (04/01, 01/02, 01/03/2027...), na 1ª abertura da temporada nova, o card da Forja mostra "Nova temporada da Forja": treinos feitos x planejados nas últimas 4 semanas, níveis subidos e 1 quest nova de um rodízio (tela fora antes de deitar → caminhada pós-almoço → ombro em W na porta → alongar peitoral), já colocada em Hoje. 1 tela, 1 botão ("Bora"), 1x por temporada; nunca por cima de treino aberto.
- Só adiciona `prog.forja.temp = {k, d, q, ok}`. Caches `ascensao-v812` / `ascensao-u-v824`. Teste: `node qa/forja-temporada.test.js`. Spec do ARES (#22, ajuste de adesão nº 3, parte 1).
## Menor de 14: o app não busca o ranking sozinho ao abrir (07/12/2026)

### Corrigido
- Para quem tem até 13 anos, abrir o app (e o lembrete de fundo a cada 15 min) não baixa mais a lista do ranking da planilha do Google: o celular da criança não fala com nenhum servidor sem ela tocar em nada. A lista só carrega se ela mesma abrir Progresso. Adulto e 14-17 seguem iguais. Caches `ascensao-v828` / `ascensao-u-v840`. Teste: `node qa/menor14-sem-rede.test.js`.
## Sem bronca depois do Feito (08/12/2026)

### Corrigido
- O cartão "🔧 Ajuste sugerido" ("ficou para trás N vezes") não aparece mais para a principal que você acabou de fazer hoje. Antes ele ficava no topo da aba Hoje logo depois do Feito, ao lado de "Missão diária completa". Se faltar de novo amanhã, ele volta. Nada salvo muda. Caches `ascensao-v840` / `ascensao-u-v852`. Teste: `node qa/ajuste-feito-hoje.test.js`.
## Abas legíveis com rede lenta (07/12/2026)

### Corrigido
- Na 1ª visita com internet lenta, a fonte das abas chegava depois da medida e os rótulos ficavam em 9px (o certo é 11,5px) até trocar de aba. Agora a barra mede de novo quando a fonte termina de carregar. Nada salvo muda. Caches `ascensao-v844` / `ascensao-u-v856`. Teste: `node qa/abas-fonte-atrasada.test.js`.
## Reduzir movimento na Torre (08/12/2026)

### Corrigido
- Com "reduzir movimento" ligado, o ícone do aviso "golpe pesado" na luta da Torre não pulsa mais (a regra parada perdia para a do pulso). Caches `ascensao-v860` / `ascensao-u-v872`. Teste: `node qa/reduce-torre-golpe.test.js`.
## Céu vivo: estrelas só à noite (08/12/2026)

### Corrigido
- De dia e no entardecer as estrelas do céu vivo acendiam até 25% (a cintilação rodava em toda hora). Agora só aparecem na aurora e à noite, e de dia não sobra animação rodando à toa. Caches `ascensao-v888` / `ascensao-u-v900`. Teste: `node qa/ceu-dia-sem-estrelas.test.js`.
## Entrada do Guardião pelo teclado (08/12/2026)

### Corrigido
- Durante a cena de entrada do Guardião, Enter, Espaço ou Esc só pulam a cena. Antes, a tecla atacava por baixo, sem o jogador ver o dado. Caches `ascensao-v904` / `ascensao-u-v916`. Teste: `node qa/guardiao-teclado.test.js`.
## Valor do Pix digitado certo (12/12/2026)

### Corrigido
- Placar de dinheiro e meta do onboarding: "350.50" (teclado do iPhone em inglês) entrava como R$ 35.050; agora vira R$ 350,50. "R$ 350" também é aceito, e Enter no campo registra. Cache `ascensao-v952` / `ascensao-u-v964`.
## Mais: Ponte, Saúde e Spotify fáceis de tocar (12/12/2026)
- "Abrir sozinho quando o foco começar" (Spotify) agora marca tocando a linha inteira (antes, caixa de 13 px), e os campos da Ponte, das metas de Saúde e do link do Spotify têm 44 px de altura. Cache `ascensao-v928` / `ascensao-u-v940`.
## Desfazer restauração do backup (12/12/2026)
- Mais > Backup do progresso: depois de "Restaurar backup" ou "Abrir arquivo", aparece "Desfazer restauração", que devolve o progresso e as tarefas de antes (antes só o progresso tinha cópia, sem botão). No /comecar/ a cópia do "Aplicar ajustes" agora fica na chave do próprio app. Cache `ascensao-v948` / `ascensao-u-v960`.
## Placar de dinheiro com centavos (12/12/2026)
- Placar de dinheiro, aviso "Entrou R$ ..." e caixinha mostram os centavos: antes R$ 350,50 aparecia como "R$ 351". Valor inteiro segue sem ",00". Cache `ascensao-v964`.
## Metas de Saúde no jeito brasileiro (13/12/2026)
- Mais > Saúde do iPhone: "10.000" passos virava meta de 10 passos (XP de passos sem andar) e "7,5" h de sono virava 75 h (missão impossível). Agora aceita "10.000" e "7,5", recusa valor fora da faixa sem mudar nada e diz qual campo corrigir. Meta absurda já salva volta ao padrão na tela.

## Backup: "Abrir arquivo" pelo teclado (13/12/2026)
- Mais > Backup do progresso: "Abrir arquivo" agora é alcançado pelo Tab e lido pelo leitor de tela (antes o campo ficava escondido e só abria com dedo ou mouse). Enter/Espaço abrem o seletor; anel de foco no botão. Cache `ascensao-v976` / `ascensao-u-v980`.
## Pix e caixinha no placar, sem valores na planilha (11/12/2026)

### Adicionado
- Pix e caixinha: um atalho do iPhone registra "entrou um Pix" ou "a caixinha tem X" na Ponte Google; o app soma no placar de metas (+50 XP por Pix) e mostra a caixinha. Corrigido: o progresso subia para a planilha com os valores em reais; agora sobe só a % da meta (`moneyPct`), e os valores ficam no aparelho. Code.gs também descarta valores, por garantia. Cache `ascensao-v846`.
## Spotify no modo Foco (11/12/2026)

### Adicionado
- Spotify no Foco: cole o link de uma playlist em Mais > Spotify no Foco; ela abre no app do Spotify quando o foco começa e pelo botão 🎵 da sala de foco. Sem conta de desenvolvedor e sem chave. Cache `ascensao-v842`.
## Planilha Ascension Tarefas ida e volta (11/12/2026)

### Adicionado
- Planilha ida e volta: marcar no app uma tarefa que veio da aba "Tarefas" (Duet) grava "feito" e a hora nas colunas F e G da planilha, pela Ponte Google. Desmarcar limpa. Sem internet, fica na fila e vai depois. Cache `ascensao-v838`.
## Google Agenda vira tarefas de hoje (11/12/2026)

### Adicionado
- Google Agenda: os compromissos de hoje da agenda "Ascension" chegam em Hoje pela Ponte Google (até 8, sem duplicar; treino vira Corpo 30 XP). `criarTreino()` na ponte cria o Treino seg/qua/sex às 19h. A agenda principal (com clientes) nunca é lida. Cache `ascensao-v834`.
## Saúde do iPhone pelo app Atalhos (11/12/2026)

### Adicionado
- Saúde do iPhone: um atalho do app Atalhos lê passos, sono e treino do Apple Saúde e manda para a Ponte Google (Apps Script grátis na conta do JV). O app vira isso em missões de Corpo (passos 20 XP, sono 20 XP, treino 30 XP; metade da meta = meia missão) e não guarda os números. Metas em Mais > Saúde do iPhone. Cache `ascensao-v830`.

## Levar o progresso em arquivo (11/12/2026)

### Adicionado
- Configurações > Backup: "Salvar em arquivo" baixa o progresso e as tarefas num .json; "Abrir arquivo" restaura em outro aparelho ou endereço, com a mesma confirmação e cópia de segurança do backup por texto. Caches `ascensao-v826` / `ascensao-u-v838`.

## Tarefas do Duet por planilha (11/12/2026)

### Adicionado
- Configurações > Backup > "Tarefas do Duet": o app lê a aba "Tarefas" de uma planilha publicada em CSV (só docs.google.com, sem servidor nem chave) e põe até 3 tarefas de hoje em Hoje, sem duplicar. O link fica só no aparelho; "Desligar" apaga. Caches `ascensao-v822` / `ascensao-u-v834`.

## Aplicar ajustes e acessibilidade (11/12/2026)

### Adicionado
- Configurações > Backup: "Aplicar ajustes" muda só tarefas, metas, prioridades, meta de dinheiro e Pix a partir de um texto curto, com pré-visualização, "Desfazer ajustes" e "Copiar modelo para IA". Não toca em XP nem progresso; Pix repetido não duplica.

### Corrigido
- Barra do Corpo anuncia no máximo 100; Esc fecha a janela do foco em dupla; barra da configuração rápida vira progressbar. Caches `ascensao-v818` / `ascensao-u-v830`.

## Forja: semanas seguidas com coringa e bônus "Voltou" (07/12/2026)

### Adicionado
- O card da Forja mostra "🔥 N semanas seguidas" (semanas de segunda a domingo com treinos ≥ dias marcados; a semana atual só conta ao fechar) e "esta semana: x de 3".
- Coringa: 1 a cada 4 semanas completas (máx. 1 guardado). Semana com algum treino abaixo da meta gasta o coringa e a contagem continua. Semana vazia recomeça com "Semana 1 começa hoje", sem vermelho e sem perder XP ou nível.
- Bônus "Voltou": o 1º treino (completo ou Dia ruim) depois de faltar num dia marcado dá +15 XP (`forja:volta:<dia>`), no máximo 1x por semana.
- Só adiciona `prog.forja.wk = {n, cor, usado}` (recalculado do histórico). A conquista "Aço" também abre com 4 semanas no contador. Caches `ascensao-v804` / `ascensao-u-v816`. Teste: `node qa/forja-semanas.test.js`. Spec do ARES (#22, ajuste de adesão nº 1).

## Estudo: baralhos prontos e simulado (06/12/2026, esperando a revisão da ATENA e o "pode publicar" do JV)

### Adicionado
- Seção "📦 Baralhos prontos e simulados" no Estudo (aba Foco), com 5 baralhos de revisão: saneamento (água e esgoto), patologia das construções, estruturas de concreto especiais, liderança e comportamento organizacional, e Libras. São 94 cards e 60 questões comentadas, com as fontes (normas, leis e livros).
- "+ cards" põe o baralho na revisão espaçada que já existe (1-3-7-14-30 dias), sem duplicar. Simulado de 10 questões sorteadas, com a resposta comentada na hora; o que a pessoa errar vira card para revisar no mesmo dia.
- Conteúdo em `estudo-baralhos.json` (raiz), fora do código; só baixa quando a seção abre.
- Só adiciona `prog.st.qz` (melhor e último placar de cada simulado). Cada resposta conta como card revisado: mesmo XP (`st:c:<dia>`) e mesmo teto de 10 por dia. Caches `ascensao-v752` / `ascensao-u-v764`. Teste: `node qa/estudo-baralhos.test.js`.

## Desempenho máximo: abertura mais leve e offline completo (06/12/2026)

### Melhorado
- Abertura com 1 ano de histórico: trabalho de script de 173 para 88 ms e tempo total de 534 para 392 ms (mediana de 5, celular 390x844); trocas de aba ~16% mais rápidas. Antes, a lista do histórico era recopiada ~200 vezes por abertura (~630 mil cópias); agora entra 1 vez por tarefa.
- `entries()` reaproveita a lista só enquanto o histórico está idêntico (mesmos registros, q/xp/bonus/kind/stat) e só até o fim da tarefa; `weekStart` e a regra de atributo por título guardam a resposta; cada contador de conquista roda 1x por varredura; segredo já achado não refaz as contas.
- Offline: as 6 fontes do app (Inter, HUD, Chakra 500/600/700, JetBrains Mono) entram no cache do service worker, então a 1ª abertura sem internet já sai com a letra certa.
- Ícones e telas de abertura do iPhone ~47% menores (5,8 para 3,1 MB), sem mudar nenhum pixel (compressão sem perda).
- Nada muda na tela nem nos dados salvos. Caches `ascensao-v732` / `ascensao-u-v744`. Teste: `node qa/desempenho.test.js`.

## Raízes: a árvore que sobe de nível com você (03/12/2026, "pode publicar" do JV)

### Adicionado
- Painel 🌱 Raízes em Progresso: o jogador planta uma muda de verdade (quintal, vaso ou ação autorizada), registra com apelido e foto, e ela vira a Árvore-Gêmea. Evolui só com foto nova: Semente → Broto (D7) → Muda (D30) → Árvore Jovem (D90); a janela abre 3 dias antes.
- Recompensas: +40 XP na Semente, +15/+25/+40 por estágio (chave `ach:rz:*`, não conta sequência) e +50 Ouro 1 vez na 1ª árvore (`rz:1`, pelo teto do dia). Até 3 árvores vivas; "Minha muda morreu" vai para a Saudade sem perder nada e libera Replantar.
- Em Hoje: anúncio único da missão e lembrete quando uma árvore pede foto. Botão Compartilhar (texto + link do convite, sem foto).
- Texto sempre "Você plantou": o app não compra árvore nem compensa carbono. Plantar em área pública exige autorização da prefeitura (aviso fixo). Até 13 anos: confirma que plantou com um adulto.
- Só adiciona `prog.rz` (sem foto, sem local). A foto vira miniatura ≤320 px, sem EXIF, e fica em `*-rz-foto`, só no aparelho. Caches `ascensao-v453` / `ascensao-u-v465`. Teste: `node qa/raizes.test.js`.

## 1.2.0: Provas Lendárias (29/11/2026, esperando o "pode publicar" do JV)

### Adicionado
- 15 Provas Lendárias na aba Lendárias, em 3 trilhas: Traço (desenho, conteúdo do ORION), Saber (estudo, do ATLAS) e Corpo (físico e hábito, do ARES). Custo zero; a prova nunca mostra rosto, corpo, documento ou endereço; o app não recebe foto nem arquivo, só marca o check.
- 14 a 17 anos passam a ver a aba Lendárias, mas só com as Provas: nada de tasks que pagam, Carteira, Pix, saque ou link. Até 13 anos e "sem idade" no /comecar/ continuam sem a aba. 18+ vê as Provas dentro das Tasks Lendárias, que não mudaram.
- Ouro 1 vez por prova, pelo nível (1/5 = 30, 2/5 = 50, 3/5 = 80, 4/5 = 100, 5/5 = 150), igual nas 3 trilhas (410 por trilha). Se o teto de 200 do dia não comporta o valor, a prova fica concluída e o Ouro entra inteiro no dia seguinte.
- Desenho abre em ordem, 1 por dia. Provas por dias: 1 check-in por dia, "Desfazer hoje", e a rodada que vence recomeça sem culpa no próximo toque. Corrente Inquebrável: 5 dias de ação em cada uma das 3 semanas (2 folgas por semana). "Senti dor, parei" conta o dia e manda procurar um profissional de saúde se a dor continuar. Aviso fixo de água e lugar movimentado. Sem ranking e sem dado de saúde.
- Só adiciona `prog.pv`. Tela de novidades da 1.2 sem nada de dinheiro. Caches `ascensao-v236` / `ascensao-u-v248`.

## Cache novo para quem pegou a versão do "+XP" (27/11/2026, dentro da 1.0)

### Corrigido
- O "+XP" separado (#180) e a Missão Criador (#179) saíram com o mesmo nome de cache (`ascensao-v105`). Quem abriu o app entre os dois ficaria sem a Missão. Caches `ascensao-v106` / `ascensao-u-v118`.

## Missão Criador, fase 1 no painel Criador (27/11/2026, dentro da 1.0)

### Adicionado
- Painel Criador: uma missão por semana sobre um problema real da cidade, em 5 etapas (Observar, Medir, Gargalo, Propor, Testar), no máximo 1 por dia. Tema pela semana do ano (10 temas), troca 1x por semana.
- XP 20/20/30/40/60 (170 na semana). Ouro pelo teto do dia: +60 na semana completa, +20 ao voltar ao mesmo problema com número novo. 4 semanas: título "Arquiteto do Mundo"; 10: moldura "Planta Baixa".
- Só adiciona `prog.cm`. A foto nunca entra no progresso nem vai para a planilha: fica em `ascensao-cm-foto`, no aparelho, e vira miniatura por 8 semanas. Texto com telefone, e-mail, @, CEP ou endereço é recusado. Caches `ascensao-v105` / `ascensao-u-v117`.

## Desafio Forja 30 com a caminhada e a dor da Forja (27/11/2026, dentro da 1.0)

### Corrigido
- Com o Desafio ativo, o card mostrava 2 botões de caminhada e o treino mostrava 2 "Senti dor, parei". Agora a Forja é dona dos dois e o Desafio só conta o dia.
- "Senti dor, parei" da Forja (treino ou caminhada) conta o dia no Desafio. A caminhada da Forja conta no Desafio com 20 min; antes disso, o 1º toque em "Terminei" avisa quanto falta.
- Caminhada do Desafio que já estava em andamento continua no timer antigo. Nada novo é salvo. Caches `ascensao-v99` / `ascensao-u-v111`.

## Forja: uma janela por vez e toque de 44 px (27/11/2026, dentro da 1.0)

### Corrigido
- No 1º treino de um jogador novo, a Galeria de classes não abre mais por cima do treino nem junto com o "Sequência iniciada": espera o Forja fechar e os avisos passarem (#135). Trocar de classe pela pílula continua na hora.
- "⚠ Quando parar" com área de toque de 44 px (#136).
- Nada novo é salvo. Caches `ascensao-v97` / `ascensao-u-v109`.

## Uma moeda só (27/11/2026, dentro da 1.0)

### Mudou
- As moedas do Baú de recompensas (10 XP = 1 moeda) viraram **Ouro**, 1 para 1, uma vez por aparelho. O Baú e a Loja usam o mesmo saldo.
- Backup do progresso antes (`*-prog-preouro`). Só adiciona `prog.ouroX.mig`; `prog.rpg.spent` e as recompensas ficam iguais. Caminho de volta: Mais > Ajustes > "Voltar o Baú para moedas". Caches `ascensao-v95` / `ascensao-u-v107`.

## Ouro, Loja e Desafio Forja 30 (27/11/2026, dentro da 1.0)

### Novo
- **Ouro** (pontuação de jogo, sem valor em dinheiro): dia com as principais feitas +10, semana sem quebrar a sequência +50, chefão +30. Teto de 200 por dia, nunca negativo, cada ganho uma vez só.
- **Loja do Ouro** (pílula 🪙 em Hoje e painel em Progresso): 3 molduras, 2 fundos de cartão, 2 títulos raros e escudo de sequência (150, até o máximo de 2). Compra em 2 toques. Texto fixo: "Ouro não vale dinheiro e não pode ser sacado."
- **Desafio Forja 30** (regras do ARES): 20 de 30 dias; vale treino do Forja/Dia ruim com 10 min de timer ou caminhada de 20 min; força até 4x por semana; 2 folgas por semana; "Senti dor, parei" conta o dia. Cumpriu: +100 e « Forjado em 30 ». Subiu 1 nível no mês: +50 e « Acima de Ontem ». Até 13 anos não vê.
- **Hall da Fama**: o do aparelho sempre; o da turma (só amigos, regras do Mural) depois de republicar o `server/mural.gs`.
- Grava só `prog.ouro`, `prog.ouroX` e `prog.f30`. Caches `ascensao-v94` / `ascensao-u-v106`.

## Estudo (26/11/2026, dentro da 1.0)

### Novo
- Estudo na aba Foco: Hoje com 3 tarefas, bloco de 25 min com pausa, prazos com alerta, flashcards com revisão espaçada, horas complementares e respeito ao horário do treino e do sono.
- Grava `prog.st` e os flashcards numa chave própria do aparelho. Caches `ascensao-v83` / `ascensao-u-v95`.

## Forja (26/11/2026, dentro da 1.0)

### Novo
- **Forja**: treino em casa, sem equipamento, que evolui sozinho. Card "🔥 Forja" em Hoje (seg/qua/sex, editável em 1 toque), Treino A/B, escada de 5 níveis por movimento e dupla progressão (8 a 12 repetições; core 20 a 45 s).
- **Dia ruim** (10 min): 1 série de cada, +20 XP e conta para a sequência.
- XP: treino +40 (1 por dia), subir de nível +30 (uma vez por nível), 3 treinos na semana +25. Segredo novo: "Aço".
- Aviso "Quando parar" antes do 1º treino e sempre no rodapé. Quests opcionais dos 4 pilares.
- Grava só `prog.forja`. Nenhum dado de corpo ou saúde é coletado. Caches `ascensao-v74` / `ascensao-u-v86`.
## [Não lançado]

### Novo
- Estudo na aba Foco: Hoje com 3 tarefas, bloco de 25 min com pausa, prazos com alerta, flashcards com revisão espaçada, horas complementares e respeito ao horário do treino e do sono.

## [1.0.0] - 2026-11-26 (lançamento, aguardando o ok do JV)

A primeira versão pública. Tudo o que os testadores ajudaram a construir no beta, com nome oficial **Ascension**.

### Para jogar
- Onboarding em modo jogo: perfil rápido e missões montadas na hora.
- Classes da vida real ou de fantasia, com sugestão do Sistema em 1 toque.
- Missões com XP e versão mínima, ranks de E a S e níveis.
- Missão ativa: ▶ abre o timer e a ferramenta certa.
- Check-in diário, sequência com escudo, marcos e "Dia perfeito".
- Chefão da semana, masmorra e baú de recompensas.
- Desafios relâmpago com contagem pelo sensor de movimento.
- Quebrar correntes.
- Temporadas ("Nova temporada" sem perder o histórico).
- Lição de 1 toque do Sistema.
- Segredos: conquistas ocultas, Terminal do Sistema e Modo Zen.

### Com os amigos (opcional)
- Convite pessoal, amigos, parabéns e cutucadas.
- Liga da semana (Ferro a Mítica) e ranking do dia.
- Esquadrão cooperativo com a anomalia da semana.
- Desafio em dupla.
- Mural da turma (14+), só para amigos confirmados, com fotos que somem em 7 dias.

### Segurança e privacidade
- Sem conta e sem senha: os dados ficam no aparelho.
- Recursos que enviam dados só com opt-in. Até 13 anos, nada sai do aparelho. De 14 a 17 anos, o Mural só com autorização do responsável.
- Mural conferido no servidor (token, amizade, limites e denúncias).
- Política de Privacidade e Termos de Uso (`/privacidade/` e `/termos/`).
- CSP em todas as páginas.

### Novo nesta versão
- Página de lançamento (`/lancamento/`).
- Tela "Novidades" da 1.0.
- Ícones em todos os tamanhos e manifest pronto para instalar e para as lojas.

### Em breve
- Atributos (8) com nível próprio e radar no card.
- Modo Sistema com Foco em dupla.
- Telas holográficas.

## [0.x] - beta (19 a 25/11/2026)
- App pessoal virou RPG da vida real, com o Sistema assistente e o beta anônimo (`/comecar/`).
- Sincronizar em um toque, editar tarefas no app, kit de IA pessoal.
- Perfis amplos (idade, escola/ENEM) e ranking seguro para menores.
- Aviso diário do Sistema, modo Criador (só no aparelho do JV).
- Correções do QA noturno e proteções contra ataques.
