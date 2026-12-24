#!/usr/bin/env bash
# Roda os testes do Ascension com o servidor local na :8000 e mostra o placar.
#   bash qa/rodar.sh                 suíte inteira (~230 arquivos, ~60 min com 3 em paralelo)
#   bash qa/rodar.sh --essenciais    só os essenciais (~2 min; é o que o CI roda em todo PR)
#   bash qa/rodar.sh portao-dia ouro  só os testes citados (nome sem .test.js)
# Variáveis: P = quantos em paralelo (padrão 3; mais que isso dá vermelho falso por carga).
# Nunca rode duas suítes ao mesmo tempo: os testes usam a porta 8000 fixa.
set -u
cd "$(dirname "$0")/.."
ESSENCIAIS="sem-marcas-conflito modulos-vivos seguranca rotas migracao sw-instala-leve sw-abre-na-hora carimbo-cache backup-checado primeira-vitoria portao-dia dialogo reduce-entrada ids-unicos modelo-app lab37-contas lab37-servidor lab37-dois-apps lab37-autorizacao lab37-convite-login lab37-robos ascension-robos convite-sim planilha-junta-node planilha-junta code-gs-chave planilha-chave lab37-senha lab37-senha-tela lab37-aulas lab37-aulas-tela lab37-nivel-fala planilha-por-mes hoje-enxuta abertura-leve lab37-arvore lab37-arvore-tela csp-vizinhos religar"
P="${P:-3}"
if [ "${1:-}" = "--essenciais" ]; then LISTA="$ESSENCIAIS"
elif [ $# -gt 0 ]; then LISTA="$*"
else LISTA=$(ls qa/*.test.js | sed 's#qa/##;s#\.test\.js##' | grep -v '^push-send$'); fi
SUBIU=""
if ! curl -s -o /dev/null http://127.0.0.1:8000/; then
  python3 -m http.server 8000 --bind 127.0.0.1 >/dev/null 2>&1 & SUBIU=$!
  for i in $(seq 1 20); do curl -s -o /dev/null http://127.0.0.1:8000/ && break; sleep 0.5; done
fi
LOG=$(mktemp -d)
echo "$LISTA" | tr ' ' '\n' | grep -v '^$' | xargs -P "$P" -I{} sh -c 'timeout 900 node qa/{}.test.js >"'"$LOG"'/{}.log" 2>&1 && echo "PASS {}" || echo "FAIL {} · $(grep -m1 FAIL "'"$LOG"'/{}.log" | cut -c1-160)"' | sort | tee "$LOG/placar.txt"
[ -n "$SUBIU" ] && kill "$SUBIU" 2>/dev/null
git checkout -- 'qa/shots-*.png' 2>/dev/null || true   # testes regravam os prints; não commitar
F=$(grep -c '^FAIL' "$LOG/placar.txt"); T=$(wc -l < "$LOG/placar.txt")
echo; echo "Placar: $((T-F))/$T arquivos verdes (logs em $LOG)"
[ "$F" -eq 0 ]
