/* ===== EXCEL: preenche e lê a planilha original, mantendo as fórmulas dela ===== */
const Excel=(()=>{
const LIM={turnos:10,maquinas:30,excecoes:200,pedidos:300,feriados:40,tipos:20};
const esc=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const des=s=>s.replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(+d)).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
const CEL=/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
async function caminhos(zip){const wb=await zip.file('xl/workbook.xml').async('string'),rl=await zip.file('xl/_rels/workbook.xml.rels').async('string');
  const at=(s,k)=>(s.match(new RegExp('(?:^|\\s)'+k+'="([^"]*)"'))||[])[1],alvo={},o={};
  for(const m of rl.matchAll(/<Relationship\s([^>]*)>/g))alvo[at(m[1],'Id')]=at(m[1],'Target');
  for(const m of wb.matchAll(/<sheet\s([^>]*)>/g)){const t=alvo[at(m[1],'r:id')]||'';o[des(at(m[1],'name'))]=t.startsWith('/')?t.slice(1):'xl/'+t}
  return o}
const F=['ini','fim','int'];
function mapas(st){const o={Config:{},Turnos:{},'Máquinas':{},'Exceções':{},Pedidos:{},'Cabe ou não':{},Listas:{}};
  const pôr=(aba,cols,ini,max,lista,fn)=>{for(let i=0;i<max;i++){const v=lista[i]?fn(lista[i]):[];cols.forEach((c,j)=>o[aba][c+(ini+i)]=v[j]??null)}};
  const c=st.cfg;if(c.ref!==null)o.Config.B5=c.ref;Object.assign(o.Config,{B6:c.limA,B7:c.limN,B8:c.hor,B9:c.dias});
  pôr('Config',['A','B'],14,LIM.feriados,st.feriados,f=>[f.d,f.desc]);
  pôr('Turnos',[...'ABCDEFGHIJKL'],5,LIM.turnos,st.turnos,t=>[t.cod,t.desc,t.ini,t.fim,t.int,...t.dias]);
  pôr('Máquinas',[...'ABCDEFGHIJKL'],5,LIM.maquinas,st.maquinas,m=>[m.n,m.sigla,m.nome,m.tipo,m.cnc,m.fab,m.ativa,m.t[0],m.t[1],m.t[2],m.ef,m.obs]);
  pôr('Exceções',[...'ABCDE'],5,LIM.excecoes,st.excecoes,e=>[e.d,e.maq,e.h,e.tipo,e.obs]);
  pôr('Pedidos',[...'ABCDEFGHIJKLMN'],5,LIM.pedidos,st.pedidos,p=>[p.op,p.ent,p.cli,p.peca,p.qtd,p.maq,p.se,p.ue,p.sp,p.cp,p.usar,p.prazo,p.status,p.real]);
  pôr('Listas',['A'],5,LIM.tipos,st.tipos,t=>[t]);
  if(st.sim.maq)o['Cabe ou não'].B5=st.sim.maq;if(st.sim.h!==null)o['Cabe ou não'].B6=st.sim.h;if(st.sim.prazo)o['Cabe ou não'].B7=st.sim.prazo;
  return o}
async function gerar(JSZip,modelo,st,tipo){const zip=await JSZip.loadAsync(modelo),cam=await caminhos(zip),mp=mapas(st);
  for(const aba in mp){const m=mp[aba],usados=new Set();let x=await zip.file(cam[aba]).async('string');
    x=x.replace(CEL,(t,at)=>{const r=(at.match(/(?:^|\s)r="([^"]+)"/)||[])[1];if(!(r in m))return t;usados.add(r);
      const s=(at.match(/(?:^|\s)s="(\d+)"/)||[])[1],b=`<c r="${r}"${s?` s="${s}"`:''}`,v=m[r];
      if(v===null||v==='')return b+'/>';
      return typeof v==='number'?`${b}><v>${v}</v></c>`:`${b} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`});
    const falta=Object.keys(m).filter(k=>!usados.has(k)&&m[k]!==null&&m[k]!=='');if(falta.length)throw Error('Células não encontradas em '+aba+': '+falta.slice(0,3));
    zip.file(cam[aba],x)}
  return zip.generateAsync({type:tipo||'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
async function ler(JSZip,dados){let zip;try{zip=await JSZip.loadAsync(dados)}catch(e){throw Error('O arquivo não é uma planilha .xlsx válida.')}
  if(!zip.file('xl/workbook.xml'))throw Error('O arquivo não é uma planilha .xlsx válida.');
  const cam=await caminhos(zip);for(const a of ['Config','Turnos','Máquinas','Exceções','Pedidos'])if(!cam[a]||!zip.file(cam[a]))throw Error('Esta planilha não é a de Carga Máquina: falta a aba "'+a+'".');
  const ssf=zip.file('xl/sharedStrings.xml'),txt=s=>[...s.replace(/<rPh[\s\S]*?<\/rPh>/g,'').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m=>des(m[1])).join('');
  const ss=ssf?[...(await ssf.async('string')).matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map(m=>txt(m[1]||'')):[];
  const avisos=[],aba=async n=>{const o={},f={};if(!cam[n]||!zip.file(cam[n]))return{v:()=>null,f:()=>''};
    for(const m of (await zip.file(cam[n]).async('string')).matchAll(CEL)){if(!m[2])continue;const r=(m[1].match(/(?:^|\s)r="([^"]+)"/)||[])[1],t=(m[1].match(/(?:^|\s)t="([^"]+)"/)||[])[1],v=(m[2].match(/<v[^>]*>([\s\S]*?)<\/v>/)||[])[1],fx=(m[2].match(/<f[^>]*>([\s\S]*?)<\/f>/)||[])[1];
      if(fx)f[r]=fx;o[r]=t==='s'?ss[+v]:t==='inlineStr'?txt(m[2]):v===undefined||t==='e'?null:t==='str'?des(v):+v}
    return{v:r=>{const x=o[r];return x===undefined||x===''?null:x},f:r=>f[r]||''}};
  const T=x=>x===null?'':String(x).trim();
  const num=(a,n,r)=>{let x=a.v(r);if(typeof x==='string'&&/^\s*-?\d+([.,]\d+)?\s*$/.test(x))x=+x.replace(',','.');if(x!==null&&typeof x!=='number'){avisos.push(`${n} ${r}: "${x}" não é número ou data válida e ficou em branco`);return null}return x};
  const linhas=(a,cols,ini,max)=>{const o=[];for(let i=ini;i<ini+max;i++)if([...cols].some(c=>a.v(c+i)!==null))o.push(i);return o};
  const C=await aba('Config'),U=await aba('Turnos'),M=await aba('Máquinas'),E=await aba('Exceções'),P=await aba('Pedidos'),S=await aba('Cabe ou não'),L=await aba('Listas');
  const dt=x=>x===null?null:Math.floor(x),ou=(x,d)=>x===null?d:x;
  const st={v:1,demo:false,cfg:{ref:/TODAY/i.test(C.f('B5'))?null:dt(num(C,'Config','B5')),limA:ou(num(C,'Config','B6'),.85),limN:ou(num(C,'Config','B7'),1),hor:ou(num(C,'Config','B8'),1),dias:ou(num(C,'Config','B9'),5)},
    feriados:linhas(C,'AB',14,LIM.feriados).map(i=>({d:dt(num(C,'Config','A'+i)),desc:T(C.v('B'+i))})),
    turnos:linhas(U,'ABCD',5,LIM.turnos).map(i=>({cod:T(U.v('A'+i)),desc:T(U.v('B'+i)),ini:num(U,'Turnos','C'+i),fim:num(U,'Turnos','D'+i),int:num(U,'Turnos','E'+i),dias:[...'FGHIJKL'].map(c=>num(U,'Turnos',c+i)||0)})),
    maquinas:linhas(M,'BC',5,LIM.maquinas).map(i=>({n:M.v('A'+i),sigla:T(M.v('B'+i)),nome:T(M.v('C'+i)),tipo:T(M.v('D'+i)),cnc:T(M.v('E'+i)),fab:T(M.v('F'+i)),ativa:T(M.v('G'+i)),t:[...'HIJ'].map(c=>T(M.v(c+i))),ef:num(M,'Máquinas','K'+i),obs:T(M.v('L'+i))})),
    excecoes:linhas(E,'ABC',5,LIM.excecoes).map(i=>({d:dt(num(E,'Exceções','A'+i)),maq:T(E.v('B'+i)),h:num(E,'Exceções','C'+i),tipo:T(E.v('D'+i)),obs:T(E.v('E'+i))})),
    pedidos:linhas(P,'ACDEFGHIJL',5,LIM.pedidos).map(i=>{const q=c=>num(P,'Pedidos',c+i),t=c=>T(P.v(c+i));return{op:t('A'),ent:dt(q('B')),cli:t('C'),peca:t('D'),qtd:q('E'),maq:t('F'),se:q('G'),ue:q('H'),sp:q('I'),cp:q('J'),usar:t('K')||'Estimado',prazo:dt(q('L')),status:t('M')||'Aguardando',real:q('N')}}),
    tipos:linhas(L,'A',5,LIM.tipos).map(i=>T(L.v('A'+i))),
    sim:{maq:T(S.v('B5')),h:num(S,'Cabe ou não','B6'),prazo:S.f('B7')?null:dt(num(S,'Cabe ou não','B7'))}};
  return {st,avisos}}
return {gerar,ler,LIM};
})();
if(typeof module!=='undefined')module.exports=Excel;
