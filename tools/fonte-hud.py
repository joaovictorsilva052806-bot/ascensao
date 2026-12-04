# Orbitron (OFL) -> "Ascension HUD": til (~) de verdade no Ã/Õ/ã/õ; no original o acento é meia onda e lê como crase (MISSÀO)
# Uso: python3 tools/fonte-hud.py orbitron.woff2 fonts/hud.woff2  (orbitron.woff2 = latin do Google Fonts v35; precisa de fonttools+brotli).
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
import sys
src,dst=sys.argv[1],sys.argv[2]
f=TTFont(src)
# linha-guia em ziguezague (baixo, alto, baixo, alto) com espessura vertical 76 e pontas retas curtas, no estilo reto do Orbitron
# onda com curvas (pontos fora da curva nos picos): fica arredondada como as letras do Orbitron
lo,hi,t=690,810,40
xs=[-185,-105,105,185]
ys=[lo+8,hi+55,lo-55,hi-8]
top=[(x,y+t) for x,y in zip(xs,ys)]
bot=[(x,y-t) for x,y in zip(xs,ys)][::-1]
pen=TTGlyphPen(None)
pen.moveTo(top[0]);pen.qCurveTo(*top[1:])
pen.lineTo(bot[0]);pen.qCurveTo(*bot[1:])
pen.closePath()
g=pen.glyph()
f['glyf']['tildecomb']=g
g.recalcBounds(f['glyf'])
f['hmtx']['tildecomb']=(0,g.xMin)
if 'tildecomb' in f['gvar'].variations: del f['gvar'].variations['tildecomb']
# HVAR guarda variação de avanço; avanço é 0, sem mudança
for c in ['Atilde','atilde','Otilde','otilde','Ntilde','ntilde']:
    gl=f['glyf'][c]
    if gl.isComposite(): gl.recalcBounds(f['glyf'])
# nome reservado (RFN "Orbitron"): a versão modificada tem outro nome
for r in f['name'].names:
    if r.nameID in (1,16,21): r.string='Ascension HUD'
    elif r.nameID==4: r.string='Ascension HUD Regular'
    elif r.nameID in (6,): r.string='AscensionHUD-Regular'
    elif r.nameID==3: r.string='AscensionHUD-mod-1'
    elif r.nameID>255 and 'Orbitron' in r.toUnicode(): r.string=r.toUnicode().replace('Orbitron','AscensionHUD')
f.flavor='woff2'
f.save(dst)
