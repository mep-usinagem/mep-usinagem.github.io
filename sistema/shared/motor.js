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
/* Horas já trabalhadas num pedido em aberto. f vem do servidor: {t: trechos [início, fim ou null], q: peças entregues}.
   Só entra o que foi feito antes do dia "ref", porque a capacidade desse dia conta inteira. "Horas reais" digitadas num pedido em aberto valem como já feitas; fica o maior dos dois. */
function horasFeitas(p,f,ref){const d=new Date((ref-25569)*864e5),z=new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()).getTime();let t=0;
  for(const [a,b] of f?.t||[])t+=Math.max(0,Math.min(b??z,z)-a)/36e5;return Math.max(0,n0(p.real),t)}
/* O que ainda ocupa a máquina. Se houve entrega parcial, nunca menos que a parte das peças que faltam. */
function horasFalta(p,f,h,feitas){const q=n0(f?.q),n=n0(p.qtd);return Math.max(0,h-feitas,q>0&&q<n?h*(1-q/n):0)}
function diaTermino(acum,fila){let k=0;const v=fila-0.0001;while(k<N&&acum[k]<=v)k++;return k+1}
const util=(s,fer)=>dow(s)<5&&!fer.has(s);
function diasUteis(a,b,fer){let c=0;for(let d=a;d<=b;d++)if(util(d,fer))c++;return c}
function maisUteis(s,n,fer){while(n>0){s++;if(util(s,fer))n--}return s}
/* Onde um serviço cai no calendário da máquina: das horas "a" às horas "b" da fila. Devolve trechos [início, fim] em dias
   (2.5 = meio do terceiro dia), separados nos dias sem trabalho. null: não cabe nos dias calculados. */
function trecho(M,a,b){if(!(b>a)||!M.acum.length||M.acum[N-1]<b-0.0001)return null;const o=[];let u=null;
  for(let k=0;k<N;k++){const h=M.dia[k],z=M.acum[k],i=z-h;if(z<=a+0.0001||!h)continue;if(i>=b-0.0001)break;const x=k+Math.max(0,(a-i)/h),y=k+Math.min(1,(b-i)/h);if(u&&Math.abs(u[1]-x)<1e-6)u[1]=y;else o.push(u=[x,y])}
  return o}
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
    const capDia=d=>{if(!ativa)return 0;let h=fer.has(d)?0:brutas[dow(d)];
      for(const e of st.excecoes)if(e.d===d&&(up(e.maq)===sig||up(e.maq)==='TODAS'))h+=n0(e.h);
      return Math.max(0,h)*ef},dia=datas.map(capDia);
    let a=0;const acum=dia.map(h=>a+=h);
    const verif=st.maquinas.filter(x=>up(x.sigla)===sig).length>1?'Sigla duplicada':!ts.length?'Sem turno':
      ts.some(x=>!st.turnos.some(t=>up(t.cod)===up(x)))?'Turno inválido':'OK';
    return {i,m,sig,ativa,semana,uteis:ativa?semana*ef:0,capDia,dia,acum,verif}});
  const achar=s=>maqs.find(x=>x.sig===up(s)&&x.sig);
  const filas={};
  const peds=st.pedidos.map(p=>{const r={p,h:null,falta:0,feitas:0,passou:false,fila:null,dias:null,fim:null,sit:'',desvio:null};if(!p.maq)return r;
    r.h=horasPedido(p);const k=up(p.maq),M=achar(p.maq);
    if(concl(p)){if(isN(p.real))r.desvio=p.real-r.h;r.sit='Concluído';return r}
    const f=(st.feito||{})[p.id];r.feitas=horasFeitas(p,f,ref);r.falta=horasFalta(p,f,r.h,r.feitas);r.passou=r.h>0&&r.falta<1e-6;
    filas[k]=(filas[k]||0)+r.falta;r.fila=filas[k];
    if(M){r.dias=diaTermino(M.acum,r.fila);if(r.dias<=N)r.fim=datas[r.dias-1]}
    r.sit=!M?'Máquina não cadastrada':!M.ativa?'Máquina inativa':r.dias>N?'Além do calendário':!isN(p.prazo)?'Sem prazo':r.fim>p.prazo?'ATRASA':'OK';
    return r});
  const carga=maqs.map(M=>{const g=peds.filter(r=>r.fila!==null&&up(r.p.maq)===M.sig);
    const fila=g.reduce((a,r)=>a+r.falta,0),lim=ref+7*n0(c.hor);
    const cap=M.dia.reduce((a,h,i)=>a+(datas[i]<lim?h:0),0),dt=fila===0?null:diaTermino(M.acum,fila);
    const oc=cap?fila/cap:null;
    return {M,cap,fila,abertos:g.length,fim:dt===null?null:dt>N?'> 180 dias':datas[dt-1],oc,livre:cap-fila,
      atras:g.filter(r=>r.sit==='ATRASA').length,
      sit:!M.ativa?'Inativa':!cap?'Sem capacidade':oc>=c.limN?'Não cabe':oc>=c.limA?'Apertado':'Livre'}});
  function simular(maq,h,prazo){
    const M=achar(maq),g=peds.filter(r=>r.fila!==null&&up(r.p.maq)===up(maq)),fila=g.reduce((a,r)=>a+r.falta,0),total=fila+n0(h);
    const r={M,fila,total,dias:null,fim:null,folga:null,res:'Máquina não cadastrada'};if(!M)return r;
    r.dias=diaTermino(M.acum,total);if(r.dias<=N)r.fim=datas[r.dias-1];
    if(r.fim!==null)r.folga=r.fim<=prazo?diasUteis(r.fim,prazo,fer)-1:-(diasUteis(prazo,r.fim,fer)-1);
    r.res=!M.ativa?'Máquina inativa':r.fim===null||r.fim>prazo?'NÃO CABE':r.folga<=1?'CABE NO LIMITE':'CABE';return r}
  // Horas úteis da máquina, da referência até o dia d. Passa dos 180 dias quando o mês pedido é distante.
  const horasAte=(M,d)=>{const i=d-ref;if(i<0)return 0;if(i<N)return M.acum[i];const l=M.longe||(M.longe=[M.acum[N-1]]);while(l.length<=i-N+1)l.push(l[l.length-1]+M.capDia(ref+N-1+l.length));return l[i-N+1]};
  /* Medidor do mês (k: 0 = mês da referência, 1 = próximo...). O pedido conta como vendido no mês da ENTREGA.
     livre: o que sobra depois da fila inteira da máquina, inclusive pedidos de outros meses e sem data.
     Negativo só quando o que vence até o fim do mês não cabe até lá, em nenhuma ordem.
     perdida: dias que já passaram sem venda. feito: horas concluídas, inclusive a parte pronta dos pedidos em aberto. passou: horas feitas nos dias que já passaram. antes: parte vendida deste mês feita em outro. outros: horas tomadas por pedidos de outros meses ou sem data.
     cap = vend + atras - antes + outros + perdida + livre. */
  function mes(k){
    const r0=new Date((ref-25569)*864e5),ini=Date.UTC(r0.getUTCFullYear(),r0.getUTCMonth()+k,1)/864e5+25569,fim=Date.UTC(r0.getUTCFullYear(),r0.getUTCMonth()+k+1,0)/864e5+25569;
    const contar=x=>{if(k<0){x.livre=x.antes=x.outros=0;x.perdida=x.cap-x.vend-x.atras;return}
      const A=horasAte(x.M,ini-1),B=horasAte(x.M,fim);let fila=0,vence=0;
      for(const r of peds)if(r.fila!==null&&x.M.sig&&up(r.p.maq)===x.M.sig){fila+=r.falta;if(isN(r.p.prazo)&&r.p.prazo<=fim)vence+=r.falta}
      const falta=Math.max(0,vence-B),dentro=Math.max(0,Math.min(fila,B)-A),pas=x.cap-x.resta,fp=Math.min(x.feito,pas),adi=Math.max(0,x.aberto-dentro-falta);
      x.livre=falta>1e-9?-falta:x.resta-dentro;x.perdida=pas-fp;x.passou=fp;x.antes=adi+x.feito-fp;x.outros=x.resta-x.livre-(x.aberto-adi)};
    const fechar=x=>{const oc=x.vend+x.atras;x.oc=x.cap?oc/x.cap:null;
      const base=k<0?x.cap:x.resta,uso=base?1-x.livre/base:null;
      x.sit=k<0?'Mês encerrado':!base?(x.livre<-1e-9?'Acima da capacidade':x.cap?'Sem horas restantes':'Sem capacidade'):uso>c.limN+1e-9?'Acima da capacidade':uso>=c.limA-1e-9?'No ponto':'Falta serviço';
      return x};
    const zero=o=>({...o,cap:0,resta:0,vend:0,feito:0,atras:0,aberto:0,livre:0,perdida:0,antes:0,outros:0,passou:0}),CAMPOS=['cap','resta','vend','feito','atras','aberto','livre','perdida','antes','outros','passou'];
    const itens=[],semPrazo=[],semMaq=[];
    const ms=maqs.map(m=>{const x=zero({M:m,tipo:String(m.m.tipo||'').trim()||'Sem tipo'});
      for(let d=ini;d<=fim;d++){const h=m.capDia(d);x.cap+=h;if(d>=ref)x.resta+=h}return x});
    for(const r of peds){const p=r.p,feito=concl(p),h=horasPedido(p);
      if(!isN(p.prazo)){if(!feito)semPrazo.push({r,h});continue}
      const doMes=p.prazo>=ini&&p.prazo<=fim,atras=k===0&&!feito&&p.prazo<ini;if(!doMes&&!atras)continue;
      const x=ms.find(y=>y.M.sig&&y.M.sig===up(p.maq));if(!x){semMaq.push({r,h});continue}
      x[atras?'atras':'vend']+=h;const fa=feito?0:r.falta;x.feito+=h-fa;x.aberto+=fa;itens.push({r,h,atras,feito,tipo:x.tipo})}
    ms.forEach(contar);
    const soma=(o,l)=>{const x=zero(o);for(const y of l)for(const n of CAMPOS)x[n]+=y[n];return fechar(x)};
    const vistas=ms.filter(x=>x.M.ativa||x.vend+x.atras>0),centros=[...new Set(vistas.map(x=>x.tipo))].map(tipo=>{const l=vistas.filter(x=>x.tipo===tipo);return soma({tipo,maqs:l},l)});
    const total=soma({},vistas);vistas.forEach(fechar);
    itens.sort((a,b)=>a.r.p.prazo-b.r.p.prazo);
    return {k,ini,fim,centros,total,itens,semPrazo,semMaq}}
  return {ref,datas,fer,maqs,peds,carga,simular,mes,achar,uteis:(d,n)=>maisUteis(d,n,fer),prazoPadrao:maisUteis(ref,5,fer)};
}
/* "E se...": devolve as horas a mais de cada dia, no formato das exceções, sem gravar nada. R é o resultado de calcular(st).
   s = {tipo:'turno',turno} ou {tipo:'horas',h,dias:'uteis'|'seis'|'sabados'}, com maq, de e ate. Pula feriados e dias que já passaram. */
const DIAS_SIM={uteis:[1,1,1,1,1,0,0],seis:[1,1,1,1,1,1,0],sabados:[0,0,0,0,0,1,0]};
function cenario(st,R,s){
  const M=R.achar(s.maq),r={excecoes:[],dias:0,horas:0,uteis:0,cortado:false,repetido:false,sobrepoe:[]};if(!M||!M.ativa)return r;
  const tn=s.tipo==='turno'?st.turnos.find(t=>up(t.cod)===up(s.turno)):null,hd=s.tipo==='turno'?(tn?horasTurno(tn):null):s.h,dias=tn?tn.dias:DIAS_SIM[s.dias]||DIAS_SIM.uteis;
  if(!(hd>0)||!isN(s.de)||!isN(s.ate))return r;
  if(tn){const seus=M.m.t.filter(Boolean),faixas=t=>t.fim<t.ini?[[t.ini,1],[0,t.fim]]:[[t.ini,t.fim]];
    if(seus.some(x=>up(x)===up(tn.cod))){r.repetido=true;return r}
    r.sobrepoe=st.turnos.filter(t=>seus.some(x=>up(x)===up(t.cod))&&isN(t.ini)&&isN(t.fim)&&t.dias.some((d,i)=>n0(d)&&n0(tn.dias[i]))&&faixas(t).some(a=>faixas(tn).some(b=>Math.min(a[1],b[1])-Math.max(a[0],b[0])>1e-6))).map(t=>t.cod)}
  const ef=n0(M.m.ef);
  for(let d=Math.max(s.de,R.ref),n=0;d<=s.ate&&n<366;d++,n++){if(!n0(dias[dow(d)])||R.fer.has(d))continue;
    const cabe=ef?24-M.capDia(d)/ef:0,h=Math.max(0,Math.min(hd,cabe));if(h<hd-1e-9)r.cortado=true;if(!h)continue;
    r.excecoes.push({d,maq:M.m.sigla,h,tipo:'Simulação',obs:''});r.dias++;r.horas+=h;r.uteis+=h*ef}
  return r}
return {calcular,cenario,trecho,hojeSerial,horasTurno,horasPedido,dow,DIAS,N,isN,up,concl};
})();
if(typeof module!=='undefined')module.exports=Motor;
