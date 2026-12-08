# Padrão de Apps (a base que nasceu do Ascension)

Todo app novo do time (LAB 37, cardápios, os próximos) começa daqui. O Ascension levou 400+ PRs para chegar neste padrão; este documento é o atalho. Esqueleto pronto para copiar: [`docs/modelo-app/`](modelo-app/) (testado por `qa/modelo-app.test.js`, 31/31).

## 1. Como começar um app novo (10 min)

1. Copie `docs/modelo-app/` para a pasta do app (ex.: `meuapp/`).
2. Troque: `<title>`, `manifest.webmanifest` (nome, cores), o prefixo `P="modelo-"` (único por app: todos dividem o mesmo `localStorage` do domínio), o nome do cache em `sw.js` e o ícone (PNG 180, 192 e 512 para iPhone e Android).
3. Copie `qa/modelo-app.test.js` para `qa/<app>.test.js`, troque o caminho e o prefixo, e inclua o nome na lista `ESSENCIAIS` de `qa/rodar.sh` (o CI roda em todo PR).
4. Libere na CSP só o que o app usa de fora (planilha, fontes).

## 2. Regras de dados (inegociáveis)

- Coletar o mínimo. Nada de CPF, endereço, saúde detalhada ou senha. Envio anônimo só com opt-in.
- Menor de 14: nada sai do aparelho. 14 a 17: só com autorização do responsável.
- Progresso com campo de versão (`v`). Migração só ADICIONA campos; grava backup com nome fixo antes (`<prefixo>prog-pre-vN`); nunca apaga nem renomeia.
- Texto do usuário entra sempre como texto (`textContent`), nunca como HTML.
- Nenhum segredo no repositório (é público). Chaves em GitHub Secrets ou no aparelho.
- "Memória cheia" no `localStorage` é tratada com aviso, não com erro mudo.

## 3. Experiência para cérebro com TDAH

O que funciona nos apps de hábito que deram certo, e como vira regra aqui:

| Aprendizado | Evidência | Regra no app |
|---|---|---|
| Sequência que exige pouco segura mais gente | Duolingo separou a sequência da meta diária (1 lição basta): +3,3% de retenção no dia 14 e +19% de novatos com sequência ([Duolingo](https://blog.duolingo.com/improving-the-streak)) | 1 tarefa feita já conta o dia (`streakDays` no Ascension) |
| Comportamento = motivação × facilidade × gatilho | Modelo de Fogg ([behaviormodel.org](https://behaviormodel.org/)) | Próxima ação no topo, 1 toque, tarefa de 2 a 10 min |
| Hábito leva semanas, e falhar 1 dia não quebra a formação | Lally et al., 2010: mediana de 66 dias; um dia perdido não afetou o processo ([doi:10.1002/ejsp.674](https://doi.org/10.1002/ejsp.674)) | Volta sem culpa: quem some não perde nada e recebe 1 tarefa fácil |
| Feedback tem de ser imediato e consistente | Crítica de UX do Finch: quando uma ação não dá animação, a pessoa não sabe se registrou ([Pratt IxD](https://ixd.prattsi.org/2025/09/design-critique-finch-ios-app-2/)) | Toda ação dá retorno em menos de 100 ms (visual + `aria-live`) |
| Cadastro longo e tela poluída afastam | Mesma crítica: onboarding com tudo de uma vez e home disputada por loja e promoções | Onboarding em passos; no máximo 1 janela antes da 1ª ação; 1 coisa principal por tela |
| Recompensa variável prende, mas vicia se abusar | Princípio de recompensa variável usado com moderação | Baú e segredos raros; nunca dinheiro, sorteio ou compra |

Checklist de tela:
- [ ] O que fazer agora está visível sem rolar?
- [ ] A vitória sai em 1 toque? Desfazer também?
- [ ] Texto com até 2 linhas por bloco, verbo no começo?
- [ ] Nada culpa a pessoa ("você falhou", contador vermelho de dívida)?
- [ ] Toque de 44 px, contraste AA, foco visível?

## 4. Movimento e transições

- Tokens num lugar só: `--ease:cubic-bezier(.2,.8,.2,1)`, 150 ms para resposta de toque, 300 a 450 ms para entrada de painel.
- Anime `transform` e `opacity` (nunca `width`/`top`): não trava em celular simples.
- Nada de rolagem lateral durante animação (deslize vertical, não horizontal).
- Toda animação tem a versão parada em `@media (prefers-reduced-motion:reduce)`; rolagem `smooth` vira salto.
- A troca de tela é SÍNCRONA: a animação nunca atrasa o conteúdo nem um teste.

## 5. Acessibilidade

- `lang="pt-BR"`, 1 `h1` por tela, `main` como marco.
- Botão de verdade (`<button>`) para toda ação; estado em `aria-pressed`/`aria-expanded`.
- Janela: `<dialog>` com `showModal()` (foco preso), Esc fecha, foco volta para quem abriu, saída segura com `data-esc`.
- Aviso que some sozinho vai num `role="status" aria-live="polite"`.

## 6. Offline e atualização

- Service worker rede-primeiro com teto de 3,5 s (internet fraca abre do cache).
- Nome do cache sobe a cada versão; o `activate` apaga só os caches do próprio app (prefixo).
- Atualização automática nunca recarrega a página com texto digitado.

## 7. Qualidade (o que o CI cobra)

- `.github/workflows/qa-pr.yml` roda em todo PR: gerados em dia + `bash qa/rodar.sh --essenciais`.
- Toda mudança de comportamento traz teste que falha antes e passa depois.
- Celular (390x844) e desktop (1280x800); com e sem reduce-motion; console sem erro.
- Linha em `qa/RELATORIO.md` com data real e placar.

## 8. Aplicar nos apps que já existem

Conferido em 07/12/2026: `lab37/` ganhou reduce-motion no #430 e `cardapio/maria-maria/` voltou a ter toque de 44 px e contraste no #429. Todos os apps vizinhos (LAB 37, convite do Dudu e os 9 cardápios) têm CSP desde 07/12, vigiada por `qa/csp-vizinhos.test.js` no CI: app novo em `cardapio/<nome>/` entra no teste sozinho. Próximo passo de cada um: passar no checklist acima e ganhar o próprio teste no `qa/rodar.sh`.
