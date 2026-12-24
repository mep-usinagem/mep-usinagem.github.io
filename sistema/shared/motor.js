/* ===== MOTOR DE CÁLCULO: mesmas regras das fórmulas da planilha ===== */
const Motor=(()=>{
const N=180,DIAS=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const isN=v=>typeof v==='number'&&isFinite(v), n0=v=>isN(v)?v:0, up=s=>String(s??'').trim().toUpperCase();
const hojeSerial=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5+25569};
const dow=s=>(((s-2)%7)+7)%7;                       // 0=Seg ... 6=Dom
const concl=p=>up(p.status)==='CONCLUÍDO';
const horasTurno=t=>(!isN(t.ini)||!isN(t.fim))?null:(t.fim-t.ini+(t.fim<t.ini?1:0))*24-n0(t.int)/60;
const horasPedido=p=>{const pad=p.usar==='Padrão';
  return (pad&&isN(p.sp)?p.sp:n0(p.se))+(pad&&isN(p.cp)?p.cp*n0(p.qtd)/60:n0(p.ue))};
function diaTermino(acum,fila){let k=0;const v=fila-0.0001;while(k<N&&acum[k]<=v)k++;return k+1}
const util=(s,fer)=>dow(s)<5&&!fer.has(s);
function diasUteis(a,b,fer){let c=0;for(let d=a;d<=b;d++)if(util(d,fer))c++;return c}
function maisUteis(s,n,fer){while(n>0){s++;if(util(s,fer))n--}return s}
function calcular(st){
  const c=st.cfg,ref=isN(c.ref)?c.ref:hojeSerial(),fer=new Set(st.feriados.map(f=>f.d).filter(isN));
  const datas=Array.from({length:N},(_,i)=>ref+i);
  const maqs=st.maquinas.map((m,i)=>{
    const ts=m.t.filter(Boolean),sig=up(m.sigla);
    const brutas=Array(7).fill(0);let semana=0;
    for(const x of ts){const g=st.turnos.filter(t=>up(t.cod)===up(x));
      for(const t of g){const h=horasTurno(t);if(h!==null)semana+=h*t.dias.reduce((a,b)=>a+n0(b),0)}
      if(g[0]){const h=horasTurno(g[0]);if(h!==null)for(let d=0;d<7;d++)brutas[d]+=h*n0(g[0].dias[d])}}
    const ativa=m.ativa==='Sim',ef=n0(m.ef);
    const dia=datas.map(d=>{if(!ativa)return 0;let h=fer.has(d)?0:brutas[dow(d)];
      for(const e of st.excecoes)if(e.d===d&&(up(e.maq)===sig||up(e.maq)==='TODAS'))h+=n0(e.h);
      return Math.max(0,h)*ef});
    let a=0;const acum=dia.map(h=>a+=h);
    const verif=st.maquinas.filter(x=>up(x.sigla)===sig).length>1?'Sigla duplicada':!ts.length?'Sem turno':
      ts.some(x=>!st.turnos.some(t=>up(t.cod)===up(x)))?'Turno inválido':'OK';
    return {i,m,sig,ativa,semana,uteis:ativa?semana*ef:0,dia,acum,verif}});
  const achar=s=>maqs.find(x=>x.sig===up(s)&&x.sig);
  const filas={};
  const peds=st.pedidos.map(p=>{const r={p,h:null,fila:null,dias:null,fim:null,sit:'',desvio:null};if(!p.maq)return r;
    r.h=horasPedido(p);const k=up(p.maq),M=achar(p.maq);
    if(isN(p.real))r.desvio=p.real-r.h;
    if(concl(p)){r.sit='Concluído';return r}
    filas[k]=(filas[k]||0)+r.h;r.fila=filas[k];
    if(M){r.dias=diaTermino(M.acum,r.fila);if(r.dias<=N)r.fim=datas[r.dias-1]}
    r.sit=!M?'Máquina não cadastrada':!M.ativa?'Máquina inativa':r.dias>N?'Além do calendário':!isN(p.prazo)?'Sem prazo':r.fim>p.prazo?'ATRASA':'OK';
    return r});
  const carga=maqs.map(M=>{const g=peds.filter(r=>r.fila!==null&&up(r.p.maq)===M.sig);
    const fila=g.reduce((a,r)=>a+r.h,0),lim=ref+7*n0(c.hor);
    const cap=M.dia.reduce((a,h,i)=>a+(datas[i]<lim?h:0),0),dt=fila===0?null:diaTermino(M.acum,fila);
    const oc=cap?fila/cap:null;
    return {M,cap,fila,abertos:g.length,fim:dt===null?null:dt>N?'> 180 dias':datas[dt-1],oc,livre:cap-fila,
      atras:g.filter(r=>r.sit==='ATRASA').length,
      sit:!M.ativa?'Inativa':!cap?'Sem capacidade':oc>=c.limN?'Não cabe':oc>=c.limA?'Apertado':'Livre'}});
  function simular(maq,h,prazo){
    const M=achar(maq),g=peds.filter(r=>r.fila!==null&&up(r.p.maq)===up(maq)),fila=g.reduce((a,r)=>a+r.h,0),total=fila+n0(h);
    const r={M,fila,total,dias:null,fim:null,folga:null,res:'Máquina não cadastrada'};if(!M)return r;
    r.dias=diaTermino(M.acum,total);if(r.dias<=N)r.fim=datas[r.dias-1];
    if(r.fim!==null)r.folga=r.fim<=prazo?diasUteis(r.fim,prazo,fer)-1:-(diasUteis(prazo,r.fim,fer)-1);
    r.res=!M.ativa?'Máquina inativa':r.fim===null||r.fim>prazo?'NÃO CABE':r.folga<=1?'CABE NO LIMITE':'CABE';return r}
  return {ref,datas,fer,maqs,peds,carga,simular,achar,prazoPadrao:maisUteis(ref,5,fer)};
}
return {calcular,hojeSerial,horasTurno,horasPedido,dow,DIAS,N,isN,up,concl};
})();
if(typeof module!=='undefined')module.exports=Motor;
