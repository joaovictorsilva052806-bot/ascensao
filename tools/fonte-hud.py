# Orbitron (OFL) -> "Ascension HUD": til (~) de verdade no Ã/Õ/ã/õ; no original o acento é meia onda e lê como crase (MISSÀO)
# Uso: python3 tools/fonte-hud.py orbitron.woff2 fonts/hud.woff2  (orbitron.woff2 = latin do Google Fonts v35; precisa de fonttools+brotli).
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
import sys
# zero sem o risco diagonal (lia "Ø": 25:ØØ no Foco, ROLOU 1Ø no baú): contorno de fora do zero + miolo do "O" (1 buraco só), com a variação de peso de cada parte
def zero_sem_risco(f):
    from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
    gt=f['glyf'];z=gt['zero'];o=gt['O']
    if z.numberOfContours!=3: return
    zv=f['gvar'].variations['zero'];ov=f['gvar'].variations['O']  # ler antes de mexer no glifo (gvar é lido sob demanda)
    zc,ze,zf=z.getCoordinates(gt);oc,oe,of=o.getCoordinates(gt)
    n0=ze[0]+1;i0=oe[0]+1;dx=3
    z.coordinates=GlyphCoordinates(list(zc[:n0])+[(x+dx,y) for x,y in oc[i0:]])
    z.flags=bytearray(list(zf[:n0])+list(of[i0:]))
    z.endPtsOfContours=[ze[0],ze[0]+len(oc)-i0]
    z.numberOfContours=2
    z.recalcBounds(gt)
    assert len(zv)==len(ov)==1 and zv[0].axes==ov[0].axes
    zv[0].coordinates=list(zv[0].coordinates[:n0])+list(ov[0].coordinates[i0:len(oc)])+list(zv[0].coordinates[-4:])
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
zero_sem_risco(f)
# nome reservado (RFN "Orbitron"): a versão modificada tem outro nome
for r in f['name'].names:
    if r.nameID in (1,16,21): r.string='Ascension HUD'
    elif r.nameID==4: r.string='Ascension HUD Regular'
    elif r.nameID in (6,): r.string='AscensionHUD-Regular'
    elif r.nameID==3: r.string='AscensionHUD-mod-1'
    elif r.nameID>255 and 'Orbitron' in r.toUnicode(): r.string=r.toUnicode().replace('Orbitron','AscensionHUD')
f.flavor='woff2'
f.save(dst)
