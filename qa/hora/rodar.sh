#!/usr/bin/env bash
# Teste de hora em hora do Ascension. Roda no Actions: .github/workflows/qa-ascension-hora.yml
#   bash qa/hora/rodar.sh <URL publicada com / no fim> <pasta do site montado igual ao Pages> [rodada]
# 1) Site no ar: responde, e o index.html e o comecar/index.html publicados são BYTE A BYTE os do main
#    minificado (mesma receita do pages-min.yml). Pega Pages fora do ar ou que não publicou.
# 2) 6 testes da qa/hora/lista.txt (rodízio, 1 volta a cada 4 dias) contra ESSA MESMA cópia, servida em localhost
#    (os testes foram feitos para localhost; servido assim, o que se testa é exatamente o que está no ar).
#    Cada teste que falha roda de novo 1x; só conta como falha real se falhar 2 vezes.
# Nunca toca em dado real: qa/hora/bloqueio.js impede o navegador de alcançar planilha, Form e Apps Script.
# Saída: $OUT/falhas.md; código 1 se houver falha real.
set -u
cd "$(dirname "$0")/../.."
URL="$1"; SITE="$2"; RODADA="${3:-0}"; OUT="${OUT:-/tmp/qa-hora}"; mkdir -p "$OUT"; : > "$OUT/falhas.md"
FAL=0
# 1) site no ar = main
IDADE=$(( $(date +%s) - $(git log -1 --format=%ct) ))
for f in index.html comecar/index.html; do
  CODE=$(curl -s -o "$OUT/pub.html" -w "%{http_code}" "${URL}${f}?t=$(date +%s)")
  if [ "$CODE" != "200" ]; then echo "- **site fora do ar**: ${URL}${f} respondeu $CODE" >> "$OUT/falhas.md"; FAL=1; continue; fi
  if cmp -s "$OUT/pub.html" "$SITE/$f"; then echo "no ar = main: $f"
  elif [ "$IDADE" -gt 1800 ]; then echo "- **deploy atrasado**: ${f} no ar difere do main de $((IDADE/60)) min atrás (Pages não publicou?)" >> "$OUT/falhas.md"; FAL=1
  else echo "main novo ($((IDADE/60)) min), deploy ainda chegando: $f"; fi
done
# 2) rodízio, contra a cópia em localhost:8000
( cd "$SITE" && exec python3 -m http.server 8000 --bind 127.0.0.1 ) >/dev/null 2>&1 & SRV=$!
for i in $(seq 1 20); do curl -s -o /dev/null http://127.0.0.1:8000/ && break; sleep 0.5; done
export NODE_OPTIONS="--require $(pwd)/qa/hora/bloqueio.js"; unset QA_URL
mapfile -t L < qa/hora/lista.txt; N=${#L[@]}
for i in 0 1 2 3 4 5; do
  T="${L[$(( (RODADA*6 + i) % N ))]}"
  if timeout 300 node "qa/$T.test.js" > "$OUT/$T.log" 2>&1; then echo "PASS $T"; continue; fi
  if timeout 300 node "qa/$T.test.js" > "$OUT/$T.2.log" 2>&1; then echo "PASS $T (2ª tentativa)"; continue; fi
  echo "FAIL $T"; FAL=1
  echo "- **$T**: $(grep -m1 -E '^FAIL|Error' "$OUT/$T.2.log" | cut -c1-200)" >> "$OUT/falhas.md"
done
kill $SRV 2>/dev/null
exit $FAL
