#!/usr/bin/env bash
# Teste de hora em hora do Ascension contra a PÁGINA PUBLICADA (github.io). Roda no Actions: .github/workflows/qa-ascension-hora.yml
#   bash qa/hora/rodar.sh <URL base com / no fim> [rodada]
# 1) Deploy vivo: a página no ar abre e o sw.js publicado é o do main (pega Pages que não subiu).
# 2) 6 testes da lista qa/hora/lista.txt (rodízio pela rodada: passa pela lista toda ~1x por dia).
#    Fora da lista: testes que bloqueiam todo host que não é localhost (no site real bloqueariam o próprio app).
#    Cada teste que falha roda de novo 1x; só conta como falha real se falhar 2 vezes.
# Nunca toca em dado real: qa/hora/bloqueio.js impede o navegador de alcançar planilha, Form e Apps Script.
# Saída: resultado em $OUT/falhas.md; código 1 se houver falha real.
set -u
cd "$(dirname "$0")/../.."
URL="$1"; RODADA="${2:-0}"; OUT="${OUT:-/tmp/qa-hora}"; mkdir -p "$OUT"; : > "$OUT/falhas.md"
export QA_URL="$URL" NODE_OPTIONS="--require $(pwd)/qa/hora/bloqueio.js"
FAL=0
# 1) deploy vivo
CODE=$(curl -s -o "$OUT/sw-pub.js" -w "%{http_code}" "${URL}sw.js?t=$(date +%s)")
VPUB=$(grep -o 'ascensao-v[0-9]*' "$OUT/sw-pub.js" | head -1); VMAIN=$(grep -o 'ascensao-v[0-9]*' sw.js | head -1)
IDADE=$(( $(date +%s) - $(git log -1 --format=%ct) ))
if [ "$CODE" != "200" ]; then echo "- **site fora do ar**: ${URL}sw.js respondeu $CODE" >> "$OUT/falhas.md"; FAL=1
elif [ "$VPUB" != "$VMAIN" ] && [ "$IDADE" -gt 1800 ]; then echo "- **deploy atrasado**: no ar $VPUB, no main $VMAIN há $((IDADE/60)) min (Pages não publicou?)" >> "$OUT/falhas.md"; FAL=1
else echo "deploy ok: $VPUB"; fi
# 2) rodízio
mapfile -t L < qa/hora/lista.txt; N=${#L[@]}
for i in 0 1 2 3 4 5; do
  T="${L[$(( (RODADA*6 + i) % N ))]}"
  # parte dos testes usa a base SEM barra no fim (BASE+'/comecar/'): "//" vira 404 no github.io
  if grep -q "QA_URL||'http://localhost:8000'" "qa/$T.test.js"; then export QA_URL="${URL%/}"; else export QA_URL="$URL"; fi
  if timeout 300 node "qa/$T.test.js" > "$OUT/$T.log" 2>&1; then echo "PASS $T"; continue; fi
  if timeout 300 node "qa/$T.test.js" > "$OUT/$T.2.log" 2>&1; then echo "PASS $T (2ª tentativa)"; continue; fi
  echo "FAIL $T"; FAL=1
  echo "- **$T**: $(grep -m1 -E '^FAIL|Error' "$OUT/$T.2.log" | cut -c1-200)" >> "$OUT/falhas.md"
done
exit $FAL
