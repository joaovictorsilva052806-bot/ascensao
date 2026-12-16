// Planilha Google falsa para testar o Code.gs em Node (16/12/2026). Imita getRange("A1") e getRange(linha,col,nl,nc),
// o limite de 50.000 letras por célula e o erro de intervalo fora da aba (até inserir colunas ou linhas).
function fakeSS(init){let writes=0;const abas={};
  const aba=n=>{if(abas[n])return abas[n].api;const g={rows:[],maxR:1000,maxC:26};const at=(r,c)=>(g.rows[r-1]||[])[c-1];
    const put=(r,c,v)=>{if(typeof v==='string'&&v.length>50000)throw new Error('célula acima de 50000 letras');(g.rows[r-1]=g.rows[r-1]||[])[c-1]=v;writes++;};
    const rg=(r,c,nr,nc)=>{nr=nr||1;nc=nc||1;if(r<1||c<1||r+nr-1>g.maxR||c+nc-1>g.maxC)throw new Error('intervalo fora da aba');
      const R={getValue:()=>{const v=at(r,c);return v==null?'':v;},setValue:v=>{put(r,c,v);return R;},
        getValues:()=>Array.from({length:nr},(_,i)=>Array.from({length:nc},(_,j)=>{const v=at(r+i,c+j);return v==null?'':v;})),
        setValues:vs=>{if(vs.length!==nr||vs.some(x=>x.length!==nc))throw new Error('tamanho errado');vs.forEach((x,i)=>x.forEach((v,j)=>put(r+i,c+j,v)));return R;},
        setNumberFormat:()=>R,clearContent:()=>{for(let i=0;i<nr;i++)for(let j=0;j<nc;j++)if(g.rows[r-1+i])g.rows[r-1+i][c-1+j]=undefined;return R;}};return R;};
    const lastC=()=>g.rows.reduce((a,x)=>{if(!x)return a;let k=x.length;while(k>0&&(x[k-1]==null||x[k-1]===''))k--;return Math.max(a,k);},0);
    const lastR=()=>{let k=g.rows.length;while(k>0&&!(g.rows[k-1]||[]).some(v=>v!=null&&v!==''))k--;return k;};
    const api={getRange:(a,b,c,d)=>{if(typeof a==='string'){const m=/^([A-Z])(\d+)$/.exec(a);return rg(+m[2],m[1].charCodeAt(0)-64);}return rg(a,b,c,d);},
      getLastColumn:lastC,getLastRow:lastR,getMaxColumns:()=>g.maxC,getMaxRows:()=>g.maxR,
      insertColumnsAfter:(_,n)=>{g.maxC+=n;},insertRowsAfter:(_,n)=>{g.maxR+=n;},clear:()=>{g.rows=[];},clearContents:()=>{g.rows=[];},appendRow:x=>{g.rows[lastR()]=x.slice();writes++;},_g:g};
    abas[n]={g,api};return api;};
  Object.keys(init||{}).forEach(n=>{aba(n);abas[n].g.rows=init[n].map(x=>x.slice());});
  return {ss:{getSheetByName:aba,insertSheet:aba},abas,writes:()=>writes,cells:n=>(abas[n]?abas[n].g.rows:[]).flat().filter(v=>v!=null&&v!=='')};}
module.exports={fakeSS};
