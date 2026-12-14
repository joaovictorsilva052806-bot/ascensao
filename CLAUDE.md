# CLAUDE.md: como trabalhar no Ascension

Guia curto para quem (pessoa ou agente) mexe neste repositório. O README explica cada módulo; aqui ficam as regras e o caminho certo. O padrão para apps NOVOS feitos a partir deste está em `docs/PADRAO-APPS.md`.

## Em 30 segundos

- PWA estático: HTML, CSS e JS puros, sem build de produção e sem dependências. GitHub Pages serve a `main`.
- Rotas: `/` (app do JV, com planilha e aba Criador), `/comecar/` (multiusuário), `/convite/` (só ensina a instalar), `/x/`, `/privacidade/`, `/termos/`, `/lancamento/`. `lab37/` e `cardapio/` são outros apps que moram no mesmo repo.
- Dados só no `localStorage` do aparelho: `ascensao-*` na raiz, `asc-u-*` no `/comecar/`. Não há servidor nem login. A planilha (Apps Script `Code.gs`, `server/*.gs`) é opcional.

## Onde mexer (o erro mais comum)

`index.html` e `comecar/index.html` são **GERADOS**. Nunca edite os dois à mão.

| Quero mudar | Edite | Depois rode |
|---|---|---|
| Esqueleto, CSS base, funções centrais (`render`, `toggle`, `goTab`, `streakDays`) | `tools/base.html` | os 2 geradores |
| Um módulo (Forja, Estudo, Ouro, Portão...) | `tools/<modulo>.js` / `.css` / `.html` | os 2 geradores |
| Módulo novo | crie `tools/<novo>.*` e inclua com `rep(...)` em `tools/gen.py` (comentário de 1 linha dizendo o que é) | os 2 geradores |
| Texto só do `/comecar/` ou só da raiz | `tools/gen.py` (blocos `if ROOT` / `if not ROOT`) | os 2 geradores |

```bash
python3 tools/genroot.py   # gera index.html (raiz, chama gen.py --root)
python3 tools/gen.py       # gera comecar/index.html
```

O CI (`.github/workflows/qa-pr.yml`) falha se os gerados não baterem com `tools/*`.

Padrão de módulo: tudo roda dentro de um IIFE; o módulo **embrulha** a função que já existe (`const _g=goTab; goTab=function(t){const r=_g.apply(this,arguments); ...; return r;}`) em vez de editar o núcleo. Cada `rep()` exige que o trecho exista exatamente 1 vez: se o gerador quebrar com `AssertionError`, o âncora mudou.

## Regras que não se negociam

1. **Dados salvos são sagrados.** Só ADICIONE campos ao progresso (`prog.<novo>`). Nunca apague, renomeie ou mude o tipo de um campo que existe. Migração: backup antes (`<prefixo>-prog-pre<algo>`) e caminho de volta. Teste com save antigo (`qa/migracao.test.js`, `qa/fixtures/`).
2. **Cache do service worker sobe a cada release que muda o app**: `sw.js` (`ascensao-vNNN`) e `comecar/sw.js` (`ascensao-u-vNNN`). Antes do merge, faça fetch da `main` e use o maior número visto +4 (outras branches pegam o mesmo número). Só-teste e só-doc não sobem cache. Rede de segurança: o deploy (`tools/carimbo-cache.mjs`, chamado no `pages-min.yml`) carimba o nome do cache publicado com o hash da página; se o número manual for esquecido, o celular recebe a versão nova mesmo assim.
3. **Coleta mínima.** Nada de CPF, endereço, saúde detalhada ou senha. Envio anônimo só com opt-in. Menor de 14: nada sai do aparelho. 14 a 17: só com autorização do responsável.
4. **Reduce-motion.** Toda animação tem a versão sem movimento (`@media (prefers-reduced-motion:reduce)`); rolagem `smooth` já vira salto em `tools/rolagem.js`.
5. **Nenhum segredo no código.** Chaves ficam em GitHub Secrets ou no próprio aparelho (`#k=`). O repositório é público.
6. **Acessibilidade.** Toque de 44 px ou mais, contraste AA, janela nova via `sysPop`/`tools/dialogo.js` (nome, foco preso, Esc). Botão de saída segura recebe `data-esc`.
7. **TDAH primeiro.** Uma coisa principal por tela, vitória em 1 toque, feedback na hora, nada de culpa (quem some volta sem castigo). No máximo 1 janela antes da 1ª ação (`tools/portao.js`).
8. **Visual original.** Clima de "Sistema" HUD futurista, sem copiar nomes, personagens, arte ou textos de obra nenhuma.

## Testes

Playwright em Node, um arquivo por assunto em `qa/<assunto>.test.js`, servidor local na porta 8000.

```bash
bash qa/rodar.sh --essenciais     # ~2 min, o mesmo do CI
bash qa/rodar.sh portao-dia ouro  # só os citados
bash qa/rodar.sh                  # suíte inteira (~230 arquivos, ~60 min; rode em segundo plano)
```

Todo PR que muda comportamento traz um teste que **falha no código antigo e passa no novo** (diga no PR quantos falhavam antes). Formato de teste: comentário no topo com o problema e o "antes", `ok(nome, condição, detalhe)`, placar `N/M PASS`, `process.exit(1)` se algo falhar, console sem erro (o aviso `navigator.vibrate` é benigno).

Pegadinhas que já custaram horas:
- O JS do app está num IIFE: `page.evaluate` não enxerga `prog`/`cfg`. Teste pela tela e pelo `localStorage`.
- Seed: grave `<prefixo>-cfg` (com `version:3`), `<prefixo>-prog` e `<prefixo>-season`="2", senão o "Novo despertar" zera o save.
- Com `navigator.webdriver` o app esconde janelas do dia 1 e do portão. Para ver o que um usuário real vê: `--disable-blink-features=AutomationControlled` e sem `asc-d1-qa`/`asc-gate-qa`.
- Janelas `.sysmodal`: feche pelo botão, nunca removendo do DOM (a fila trava). `#tlModal` tem "Aceito" que LIGA o envio: clique "Agora não".
- Nunca rode duas suítes ao mesmo tempo (vermelho falso por carga). Testes regravam `qa/shots-*.png`: não commite (`qa/rodar.sh` já desfaz).
- Service worker só registra em https ou em `localhost` (não em `127.0.0.1`): para testar offline, abra por `localhost` (ver `qa/modelo-app.test.js`).

## Fluxo de mudança

1. Branch a partir da `main` atualizada.
2. Mude `tools/*`, rode os geradores, suba o cache se mudou o app.
3. Teste novo + `bash qa/rodar.sh --essenciais` + os testes da área.
4. Uma linha em `qa/RELATORIO.md` (data real, o que mudou, placar, cache) e, se o usuário vê, no `CHANGELOG.md`.
5. PR em pt-BR: o que muda, por quê, print se for visual, placar dos testes. Uma correção por PR; vários PRs prontos viram 1 "trem".

## Mapa rápido

- Núcleo: `tools/base.html` (render, toggle, penalties, streakDays, goTab, sync com planilha).
- Onboarding: `tools/onb.*`, `tools/quick.*`, `tools/textos1.js`. Perfil vira quests em `buildCfg` (`tools/onb.js`).
- Janelas e a11y: `tools/dialogo.js`, `tools/marcos.js` (landmarks e h1 por aba), `tools/rolagem.js`.
- Ritmo do dia: `tools/portao.js` (1 janela antes de agir), `tools/streak.js`, `tools/volta.*` (volta sem culpa), `tools/lemb.*` (lembrete).
- Economia: XP no `prog.log`, Ouro em `tools/ouro.*` (fechado: não se compra nem vira dinheiro).
- Acabamento visual por último: `tools/visual.css`.
- Deploy minificado: `.github/workflows/pages-min.yml` + `tools/minify.mjs` (só na cópia publicada).
