/* CalcGame engine. All course content lives in map.json and decks/*.json.
   Nothing in this file needs to change when you add or edit a stop. */

/* Game rules, all in one place so they are easy to tune. */
const RULES={streak:5,setSize:8,masterAt:2,dailyPlays:5,misses:3,pairPts:10,clearPts:50,walkSpeed:55,
  /* passing a drill (what clears a stop): passRun right in a row, or a finished set at passPct or better */
  passRun:3,passPct:0.8,
  /* questions in a set drawn from a big pool ("mode": "pool"); a drill can set its own "setSize" */
  poolSet:12,
  /* drill mastery (the star): masterPct or better on the last masterWin answers in that drill */
  masterWin:10,masterPct:0.8};

/* ---------- small helpers ---------- */
const $=(s,r=document)=>r.querySelector(s);
const app=$('#app');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const neg=s=>String(s).replace(/-/g,'−');
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
/* an exponent in ( ) that holds more ( ): e^(sin(x)) or (x+1)^(sqrt(x)). t starts just after the "^(". */
function supBal(t){
  let d=1,j=0; for(;j<t.length;j++){if(t[j]==='(')d++;else if(t[j]===')'){d--;if(!d)break;}}
  return j<t.length?'<sup>'+t.slice(0,j).replace(/\^\(([^()]*)\)/g,'<sup>$1</sup>').replace(/\^([+-]?[A-Za-z0-9.]+)/g,'<sup>$1</sup>')+'</sup>'+t.slice(j+1):'^('+t;
}
/* letters in math are italic variables; function names stay upright, also when run together: 2xh, xy, xsin(x) */
const MNAMES=['arcsin','arccos','arctan','sinh','cosh','tanh','sech','csch','coth','sin','cos','tan','sec','csc','cot','ln','log','lim','exp','abs','max','min'];
const MWORDS=new Set(['kg','cm','ft','mi','hr','mph','DNE','and','or','if','for','is','so','at','in','on','of','to','no','not','the','sup','sub','br','lt','gt','amp','quot']);
function mword(w){
  if(w.length===1)return '<i>'+w+'</i>';
  if(MWORDS.has(w))return w;
  let out='',i=0,hit=false;
  while(i<w.length){const nm=MNAMES.find(k=>w.startsWith(k,i));
    if(nm){out+=nm;i+=nm.length;hit=true;}else{out+='<i>'+w[i]+'</i>';i++;}}
  return !hit&&w.length>=5?w:out;
}
function mpart(t){
  return esc(t).replace(/-&gt;/g,'→').replace(/&lt;=/g,'≤').replace(/&gt;=/g,'≥').replace(/!=/g,'≠')
    .replace(/\^([+-])(?![A-Za-z0-9.])/g,(_,c)=>'<sup>'+(c==='-'?'−':'+')+'</sup>')
    .replace(/\^\((?=[^)]*\()/g,'\u0004').split('\u0004').reduce((acc,t,k)=>k?acc+supBal(t):t,'')
    .replace(/\^\(([^)]*)\)|\^([+-]?[A-Za-z0-9.]+)/g,(_,a,b)=>'<sup>'+(a!=null?a.replace(/\^([+-]?[A-Za-z0-9.]+)/g,'<sup>$1</sup>'):b)+'</sup>')
    .replace(/_\(([^)]*)\)|_([A-Za-z0-9]+)/g,(_,a,b)=>'<sub>'+(a!=null?a:b)+'</sub>')
    .replace(/-/g,'−').replace(/(?<![A-Za-z])pi(?![A-Za-z])/g,'π').replace(/(?<![A-Za-z])int(?![A-Za-z])/g,'∫').replace(/(?<![A-Za-z])theta(?![A-Za-z])/g,'θ').replace(/(?<![A-Za-z])Delta(?![A-Za-z])/g,'Δ').replace(/\binfty\b/g,'∞').replace(/(?<![A-Za-z])sqrt(?![A-Za-z])/g,'√').replace(/(?<![A-Za-z])cbrt(?![A-Za-z])/g,'∛').replace(/([√∛])\(([A-Za-z0-9.]+)\)(?!<sup)/g,'$1$2')
    .replace(/(?<![A-Za-z])delta(?![A-Za-z])/g,'δ').replace(/(?<![A-Za-z])epsilon(?![A-Za-z])/g,'ε')
    .replace(/[A-Za-z]+/g,mword);
}
/* int[a,b] and sum[k=1,n] draw a big ∫ or Σ with limits; a plain "int" is just the ∫ sign */
function bigop(sym,lo,hi){return '<span class="bigop"><span class="bo-s">'+sym+'</span><span class="bo-l"><span>'+mpart(hi||'')+'</span><span>'+mpart(lo||'')+'</span></span></span>';}
/* cases{x + 1, x < 2; x^2, x >= 2} draws a piecewise function with its big brace */
function casesHTML(body){
  const rows=body.split(';').map(r=>{const k=r.indexOf(',');return k<0?[r.trim(),'']:[r.slice(0,k).trim(),r.slice(k+1).trim()];});
  return '<span class="cases"><svg class="cs-b" viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true"><path d="M9 1C2 1 6 22 5 40C5 47 3 49 1 50C3 51 5 53 5 60C6 78 2 99 9 99"/></svg><span class="cs-rows">'+
    rows.map(([a,b])=>'<span class="cs-r"><span>'+minner(a)+'</span><span class="cs-c">'+minner(b)+'</span></span>').join('')+'</span></span>';
}
/* frac{..}{..} and cases{..} may hold more markup inside them (a fraction inside a fraction) */
function mbrace(s,i){let d=0;for(let j=i;j<s.length;j++){if(s[j]==='{')d++;else if(s[j]==='}'){d--;if(!d)return j;}}return -1;}
function mflat(m){
  return m.split(/(lim\[[^\]]*\]|int\[[^\]]*\]|sum\[[^\]]*\])/).map(t=>{const k=/^lim\[(.*)\]$/.exec(t),I=/^(int|sum)\[([^,\]]*),([^\]]*)\]$/.exec(t);
    if(I)return bigop(I[1]==='int'?'∫':'Σ',I[2].trim(),I[3].trim());
    return k?'<span class="lim"><span>lim</span><span class="lim-s">'+mpart(k[1])+'</span></span>':mpart(t);}).join('');
}
function minner(m){
  let out='',i=0,plain='';
  const flush=()=>{if(plain){out+=mflat(plain);plain='';}};
  while(i<m.length){
    if(m.startsWith('frac{',i)){const a=mbrace(m,i+4),b=a>0&&m[a+1]==='{'?mbrace(m,a+1):-1;
      if(b>0){flush();out+='<span class="frac"><span>'+minner(m.slice(i+5,a))+'</span><span>'+minner(m.slice(a+2,b))+'</span></span>';i=b+1;continue;}}
    {const R=/^(sqrt|cbrt)\(/.exec(m.slice(i)),U=m[i]==='√'||m[i]==='∛';
      if((R&&!(i>0&&/[A-Za-z]/.test(m[i-1])))||U){
        const cube=R?R[1]==='cbrt':m[i]==='∛',st=i+(R?R[1].length:1); let body=null,end=-1;
        if(m[st]==='('){let d=0;for(let j=st;j<m.length;j++){if(m[j]==='(')d++;else if(m[j]===')'){d--;if(!d){end=j;break;}}} if(end>0)body=m.slice(st+1,end);}
        else if(U){const t=/^[A-Za-z0-9.]+/.exec(m.slice(st)); if(t){body=t[0];end=st+t[0].length-1;}}
        if(body!=null&&body.trim()){flush();out+=radHTML(minner(body),cube);i=end+1;continue;}
      }}
    if(m.startsWith('cases{',i)){const a=mbrace(m,i+5);
      if(a>0){flush();out+=casesHTML(m.slice(i+6,a));i=a+1;continue;}}
    plain+=m[i++];
  }
  flush(); return out;
}
/* a square root drawn with its bar over everything inside (it stretches over fractions too) */
function radHTML(inner,cube){return '<span class="rad'+(cube?' rad3':'')+'">'+(cube?'<span class="rad-n">3</span>':'')+'<svg class="rad-s" viewBox="0 0 12 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0.6 15.2L3 13.8L6.2 22.6L11.4 0.8H12"/></svg><span class="rad-in">'+inner+'</span></span>';}
function math(m){return '<span class="math">'+minner(m)+'</span>';}
/* {{table: x | f(x) ;; 1.9 | 3.61 ;; 1.99 | 3.9601}} draws a small table; the first row is the heading.
   A row that starts with ! is highlighted (the row the question is about). */
/* {{triangle: hypotenuse | opposite | adjacent | angle}} draws a labelled right triangle (the angle sits at the left corner) */
function triHTML(body){
  const [hyp,opp,adj,ang]=body.split('|').map(t=>t.trim()),L=t=>t?math(t):'';
  return '<span class="tri"><svg viewBox="0 0 220 130" aria-hidden="true"><path d="M20 110H190V20Z"/><path class="tri-r" d="M176 110V96H190"/><path class="tri-a" d="M52 110A32 32 0 0 0 48.3 95.2"/></svg>'+
    '<span class="tri-l tri-h">'+L(hyp)+'</span><span class="tri-l tri-o">'+L(opp)+'</span><span class="tri-l tri-j">'+L(adj)+'</span><span class="tri-l tri-t">'+L(ang)+'</span></span>';
}
function tableHTML(body){
  const rows=body.split(';;').map(r=>r.trim()).filter(Boolean);
  return '<span class="vtab">'+rows.map((r,i)=>{const hi=r[0]==='!';if(hi)r=r.slice(1);
    return '<span class="vt-r'+(i===0?' vt-h':'')+(hi?' vt-hi':'')+'">'+r.split('|').map(c=>'<span>'+math(c.trim())+'</span>').join('')+'</span>';}).join('')+'</span>';
}
/* \$ in text is a literal dollar sign (money), not the start of math. **bold** may wrap math. */
/* $$...$$ puts a formula on its own line in a box, so the formula and the question about it are apart. */
function fmt(s){
  let on=false; const blocks=[];
  const src=String(s).replace(/\\\$/g,'\u0003')
    .replace(/\n?(?:\{\{triangle:([^}]*)\}\}|\{\{table:([^}]*)\}\}|\$\$([^$]+)\$\$)\n?/g,(_,tr,t,m)=>{blocks.push(tr!=null?triHTML(tr):t!=null?tableHTML(t):'<span class="dmath">'+m.split(';;').map(l=>math(l.trim())).join('<br>')+'</span>');return '\u0005';});
  const out=src.split('$').map((t,i)=>i%2?math(t):esc(t).split('**').map((u,k)=>(k?((on=!on)?'<strong>':'</strong>'):'')+u).join('').replace(/\n/g,'<br>')).join('');
  return (on?out+'</strong>':out).replace(/\u0003/g,'$').replace(/\u0005/g,()=>blocks.shift());
}

/* ---------- expression parser (no eval) ---------- */
const DEG=Math.PI/180;
const FN={sin:Math.sin,cos:Math.cos,tan:Math.tan,sqrt:Math.sqrt,abs:Math.abs,exp:Math.exp,ln:Math.log,cbrt:Math.cbrt,
  sind:x=>Math.sin(x*DEG),cosd:x=>Math.cos(x*DEG),tand:x=>Math.tan(x*DEG),arctan:Math.atan,arcsin:Math.asin,arccos:Math.acos,
  sec:x=>1/Math.cos(x),csc:x=>1/Math.sin(x),cot:x=>1/Math.tan(x),sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh};
/* a^b, with real roots of negative numbers when b = p/q and q is odd (so x^(3/5) works for x < 0) */
function rpow(a,b){
  if(a>=0||Number.isInteger(b))return Math.pow(a,b);
  for(let q=1;q<=15;q++){const p=b*q; if(Math.abs(p-Math.round(p))<1e-9){return q%2?(Math.round(p)%2?-1:1)*Math.pow(-a,b):NaN;}}
  return NaN;
}
function compile(src){
  const s=String(src).replace(/\s+/g,''); let i=0;
  const expr=()=>{let a=term();while(s[i]==='+'||s[i]==='-'){const op=s[i++],l=a,r=term();a=op==='+'?x=>l(x)+r(x):x=>l(x)-r(x);}return a;};
  const term=()=>{let a=unary();while(s[i]==='*'||s[i]==='/'){const op=s[i++],l=a,r=unary();a=op==='*'?x=>l(x)*r(x):x=>l(x)/r(x);}return a;};
  const unary=()=>{if(s[i]==='-'){i++;const a=unary();return x=>-a(x);}return power();};
  const power=()=>{const a=atom();if(s[i]==='^'){i++;const b=unary();return x=>rpow(a(x),b(x));}return a;};
  const atom=()=>{
    if(s[i]==='('){i++;const a=expr();if(s[i]!==')')throw Error('missing )');i++;return a;}
    const num=/^\d*\.?\d+/.exec(s.slice(i));
    if(num){i+=num[0].length;const v=+num[0];return()=>v;}
    const id=/^[a-z]+/.exec(s.slice(i));
    if(id){i+=id[0].length;const n=id[0];
      if(n==='x')return x=>x; if(n==='pi')return()=>Math.PI;
      if(FN[n]){if(s[i]!=='(')throw Error(n+' needs ( )');i++;const a=expr();if(s[i]!==')')throw Error('missing )');i++;return x=>FN[n](a(x));}
      throw Error('unknown name "'+n+'"');}
    throw Error(i<s.length?'unexpected "'+s[i]+'" (write 2*x, not 2x)':'expression ends early');
  };
  const f=expr(); if(i<s.length)throw Error('unexpected "'+s[i]+'" (write 2*x, not 2x)'); return f;
}
const cache={};
const fn=e=>cache[e]||(cache[e]=compile(e));

/* ---------- graph maths (also used by the deck test) ---------- */
function valueAt(g,a){
  const d=(g.dots||[]).find(p=>p[0]===a); if(d)return d[1];
  if((g.holes||[]).some(p=>p[0]===a))return null;
  const p=g.pieces.find(p=>p.from<=a&&a<=p.to); return p?fn(p.expr)(a):null;
}
function sideLimit(g,a,dir){
  const p=g.pieces.find(p=>dir<0?(p.from<a&&a<=p.to):(p.from<=a&&a<p.to)); if(!p)return null;
  const v=fn(p.expr)(a+dir*1e-6); return Number.isFinite(v)&&Math.abs(v)<1e4?v:null;
}
const EXTASK=['absmax','absmin','argmax','argmin'];
/* Reads the highest or lowest point off a graph the way a student would. 'NONE' when it is never reached. */
function extTruth(g,q){
  const want=/max$/.test(q.ask)?1:-1,[,,y0,y1]=g.window,holes=g.holes||[],dots=g.dots||[],pts=[];
  let step=0;
  for(const p of g.pieces||[]){
    const f=fn(p.expr),N=2000; step=Math.max(step,(p.to-p.from)/N);
    for(let k=0;k<=N;k++){
      const x=p.from+(p.to-p.from)*k/N; if(holes.some(h=>Math.abs(h[0]-x)<1e-9))continue;
      const d=dots.find(d=>Math.abs(d[0]-x)<1e-9),y=d?d[1]:f(x); if(!Number.isFinite(y))continue;
      pts.push({x,y,open:(k===0&&/L/.test(p.arrow||''))||(k===N&&/R/.test(p.arrow||''))});
    }
  }
  dots.forEach(d=>pts.push({x:d[0],y:d[1],open:false}));
  if(!pts.length)return 'NONE';
  let b=pts[0]; pts.forEach(t=>{if(want*(t.y-b.y)>1e-9)b=t;});
  if(b.open||b.y>y1+1e-9||b.y<y0-1e-9||holes.some(h=>Math.abs(h[0]-b.x)<=step*1.5))return 'NONE';
  if(q.ask==='absmax'||q.ask==='absmin')return b.y;
  const xs=[]; pts.forEach(t=>{if(Math.abs(t.y-b.y)<1e-5&&!xs.some(v=>Math.abs(v-t.x)<0.05))xs.push(t.x);});
  return xs.length>1?'MULTI':b.x;
}
function truth(g,q){
  if(EXTASK.includes(q.ask))return extTruth(g,q);
  if(q.ask==='value'){const v=valueAt(g,q.at);return v==null?'UND':v;}
  const L=sideLimit(g,q.at,-1),R=sideLimit(g,q.at,1);
  if(q.side==='left')return L==null?'DNE':L;
  if(q.side==='right')return R==null?'DNE':R;
  return L!=null&&R!=null&&Math.abs(L-R)<1e-3?(L+R)/2:'DNE';
}
function evalAt(g,x){
  const sp=[...(g.holes||[]),...(g.dots||[])].find(p=>Math.abs(p[0]-x)<0.005); if(sp)return valueAt(g,sp[0]);
  const p=g.pieces.find(p=>p.from<=x&&x<=p.to); return p?fn(p.expr)(x):null;
}

/* ---------- graph drawing ---------- */
let plotN=0;
function plot(g,marker){
  const [x0,x1,y0,y1]=g.window,m=14,W=320,u=(W-2*m)/(x1-x0);
  /* keep the picture a sensible shape: squares unless that would make it very tall or very flat */
  const nat=2*m+u*(y1-y0),H=Math.min(Math.max(nat,0.62*W),1.25*W),uy=(H-2*m)/(y1-y0);
  /* autoTicks: 1-2-5 spacing at any scale, for zoomed-in pictures */
  const nice=g.autoTicks?n=>{const raw=n/6,p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p;return (f<1.5?1:f<3.5?2:f<7.5?5:10)*p;}
    :n=>n<=9?1:n<=18?2:n<=45?5:n<=90?10:n<=180?20:50,tx=g.xstep||nice(x1-x0),ty=g.ystep||nice(y1-y0);
  const xt=[],yt=[],rt=v=>Math.round(v*1e6)/1e6;
  for(let k=Math.ceil(x0/tx-1e-9);k*tx<=x1+1e-9;k++)if(k!==0)xt.push(rt(k*tx));
  for(let k=Math.ceil(y0/ty-1e-9);k*ty<=y1+1e-9;k++)if(k!==0)yt.push(rt(k*ty));
  const sx=x=>m+(x-x0)*u,sy=y=>m+(y1-y)*uy,r=n=>Math.round(n*10)/10;
  const ax=Math.min(Math.max(0,x0),x1),ay=Math.min(Math.max(0,y0),y1);
  let s='<svg class="graph" viewBox="0 0 '+W+' '+r(H)+'" role="img" aria-label="Graph of the function f"><rect class="g-bg" x="'+m+'" y="'+m+'" width="'+(W-2*m)+'" height="'+r(H-2*m)+'"/>';
  xt.forEach(x=>{s+='<line class="g-grid" x1="'+r(sx(x))+'" x2="'+r(sx(x))+'" y1="'+m+'" y2="'+r(H-m)+'"/>';});
  yt.forEach(y=>{s+='<line class="g-grid" x1="'+m+'" x2="'+(W-m)+'" y1="'+r(sy(y))+'" y2="'+r(sy(y))+'"/>';});
  s+='<line class="g-axis" x1="'+r(sx(ax))+'" x2="'+r(sx(ax))+'" y1="'+m+'" y2="'+r(H-m)+'"/><line class="g-axis" x1="'+m+'" x2="'+(W-m)+'" y1="'+r(sy(ay))+'" y2="'+r(sy(ay))+'"/>';
  xt.forEach(x=>{s+='<text class="g-t" text-anchor="middle" x="'+r(sx(x))+'" y="'+r(sy(ay)+11)+'">'+neg(x)+'</text>';});
  yt.forEach(y=>{s+='<text class="g-t" text-anchor="end" x="'+r(sx(ax)-4)+'" y="'+r(sy(y)+3.5)+'">'+neg(y)+'</text>';});
  for(const v of g.vlines||[])s+='<line class="g-vline" x1="'+r(sx(v))+'" x2="'+r(sx(v))+'" y1="'+m+'" y2="'+r(H-m)+'"/>';
  for(const [a,b,h] of g.rects||[]){const ya=sy(Math.max(0,h)),yb=sy(Math.min(0,h));s+='<rect class="g-rect" x="'+r(sx(a))+'" y="'+r(ya)+'" width="'+r(sx(b)-sx(a))+'" height="'+r(yb-ya)+'"/>';}
  for(const p of g.pieces||[]){
    let f; try{f=fn(p.expr);}catch(e){continue;}
    let d='',pen=false; const N=96;
    for(let k=0;k<=N;k++){const x=p.from+(p.to-p.from)*k/N,y=f(x);
      if(Number.isFinite(y)&&y>=y0-0.5&&y<=y1+0.5){d+=(pen?'L':'M')+r(sx(x))+' '+r(sy(y));pen=true;}else pen=false;}
    s+='<path class="g-curve'+(p.dash?' g-dash':'')+'" d="'+d+'"/>';
    for(const end of ['L','R'])if((p.arrow||'').includes(end)){
      const xe=end==='L'?p.from:p.to,dx=(end==='L'?1:-1)*(p.to-p.from)*0.01,ye=f(xe),yi=f(xe+dx);
      if(!Number.isFinite(ye)||!Number.isFinite(yi)||ye<y0||ye>y1)continue;
      const ex=sx(xe),ey=sy(ye),vx=ex-sx(xe+dx),vy=ey-sy(yi),n=Math.hypot(vx,vy)||1,ux=vx/n,uy=vy/n;
      s+='<polygon class="g-arrow" points="'+r(ex+ux*5)+','+r(ey+uy*5)+' '+r(ex-ux*5-uy*4.2)+','+r(ey-uy*5+ux*4.2)+' '+r(ex-ux*5+uy*4.2)+','+r(ey-uy*5-ux*4.2)+'"/>';
    }
  }
  const clip='pc'+(++plotN);
  s+='<clipPath id="'+clip+'"><rect x="'+m+'" y="'+m+'" width="'+(W-2*m)+'" height="'+r(H-2*m)+'"/></clipPath>';
  /* tangents: x-values where the tangent to the first piece is drawn, with a dashed drop to the axis */
  for(const t of g.tangents||[]){
    let F; try{F=fn(g.pieces[0].expr);}catch(e){continue;}
    const y=F(t),d=numDeriv(F,t); if(!Number.isFinite(y)||!Number.isFinite(d))continue;
    s+='<g clip-path="url(#'+clip+')"><line class="g-tan" x1="'+r(sx(x0))+'" y1="'+r(sy(y+d*(x0-t)))+'" x2="'+r(sx(x1))+'" y2="'+r(sy(y+d*(x1-t)))+'"/>'+
      '<line class="g-guide" x1="'+r(sx(t))+'" x2="'+r(sx(t))+'" y1="'+r(sy(ay))+'" y2="'+r(sy(y))+'"/></g>';
  }
  for(const [x,y] of g.holes||[])s+='<circle class="g-hole" cx="'+r(sx(x))+'" cy="'+r(sy(y))+'" r="4.4"/>';
  for(const [x,y] of g.dots||[])s+='<circle class="g-dot" cx="'+r(sx(x))+'" cy="'+r(sy(y))+'" r="4.8"/>';
  /* labels: [x, y, "text"] or [x, y, "text", "big"]; text is placed just above the point */
  for(const [x,y,t,st] of g.labels||[])s+='<text class="g-lab'+(st==='big'?' big':'')+'" text-anchor="middle" x="'+r(sx(x))+'" y="'+r(sy(y)-7)+'">'+esc(t)+'</text>';
  if(marker)s+='<path class="g-guide mk-g" d=""/><circle class="g-mk mk-d" cx="-20" cy="-20" r="5.5"/>';
  return {svg:s+'</svg>',sx,sy,ax,ay,clip};
}


/* ---------- content loading ---------- */
let MAP=null,DECK=null,WORLDS=[]; const DECKS={};
async function getJSON(path){
  const r=await fetch(path,{cache:'no-cache'}); if(!r.ok)throw Error('Could not load '+path+' ('+r.status+')');
  const t=await r.text(); try{return JSON.parse(t);}catch(e){throw Error(path+' is not valid JSON: '+e.message);}
}
const nodeById=id=>MAP.nodes.find(n=>n.id===id);

/* ---------- saved progress (this browser only for now) ---------- */
let KEY='calcgame.v1';   /* signed-in students use 'calcgame.v1.<id>' (account.js) */
const fresh=()=>({world:'',pos:{},decks:{},streak:0,plays:0,points:0,day:'',playsToday:0,setDay:{},game:null,preview:false,sid:null});
let S=fresh();
try{const raw=localStorage.getItem(KEY); if(raw)S=Object.assign(fresh(),JSON.parse(raw));}catch(e){}
const save=()=>{S.savedAt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){} if(typeof ACCT!=='undefined')ACCT.saved();};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
function rollDay(){if(S.day!==today()){S.day=today();S.playsToday=0;}}
function awardPlay(){rollDay();if(S.playsToday>=RULES.dailyPlays)return false;S.plays++;S.playsToday++;return true;}
/* progress for one deck. v2 = saved under the pass/mastery rules (older saves count a finished set as a pass) */
const ds=id=>S.decks[id]||(S.decks[id]={lessonAt:0,lessonDone:false,q:{},sets:{},pass:{},hist:{},run:{},v2:true});
const isMastered=q=>((ds(DECK.id).q[q.id]||{}).right||0)>=RULES.masterAt;
const drillKinds=d=>Object.keys(d.drills||{});

/* A deck has "lesson": {slides} or "lessons": [{id, title, slides}, ...] (several lessons at one stop). */
const lessonsOf=d=>!d||d.error?[]:d.lessons||(d.lesson?[Object.assign({id:'main',title:'Lesson'},d.lesson)]:[]);
const lessonById=(d,id)=>lessonsOf(d).find(l=>l.id===id);
function lp(d,id){
  const p=ds(d.id),L=lessonsOf(d);
  if(!p.ls){ p.ls={}; /* carry over progress saved before a deck had several lessons */
    if(p.lessonDone)L.forEach(l=>{p.ls[l.id]={at:0,done:true};});
    else if(p.lessonAt&&L[0]&&p.lessonAt<L[0].slides.length)p.ls[L[0].id]={at:p.lessonAt,done:false}; }
  const o=p.ls[id]||(p.ls[id]={at:0,done:false}); if(!o.ok)o.ok=[]; return o;
}
/* with several lessons the buttons say "Lesson 1", "Lesson 2"; the lesson's title shows underneath */
const lname=(d,i)=>lessonsOf(d).length>1?'Lesson '+(i+1):'Lesson';
const lessonsDone=d=>lessonsOf(d).every(l=>lp(d,l.id).done);
/* Nothing at a stop is locked: lessons and drills all open right away.
   The old "needs" and "after" settings now only suggest an order (shown on the stop panel). */
const lessonOpen=()=>true;
const drillOpen=()=>true;
const lessonsReq=d=>true;

/* Passing a drill: passRun right in a row, a finished set at passPct or better, or finishing a staged drill / practice test.
   Mastering a drill: masterPct or better on the last masterWin answers (or on all of them when the drill is shorter). */
function drillPassed(d,k){const p=ds(d.id);return !!(p.pass||{})[k]||(!p.v2&&(p.sets[k]||0)>0);}
function drillMastery(d,k){
  const h=((ds(d.id).hist||{})[k])||[],w=Math.min(RULES.masterWin,d.drills[k].questions.length),r=h.slice(-w),ok=r.filter(Boolean).length;
  return {n:r.length,ok,w,mastered:r.length>=w&&ok>=Math.ceil(RULES.masterPct*w-1e-9)};
}
/* A stop is cleared when every drill is passed. (Lessons are recommended, not required.) */
function deckCleared(d){
  if(!d||d.error)return false;
  return drillKinds(d).length?drillKinds(d).every(k=>drillPassed(d,k)):lessonsDone(d);
}
function nodeCleared(n){return n.kind==='start'||(!!n.deck&&deckCleared(DECKS[n.deck]));}
/* Every stop is open. Progress lives only in this browser, so a lock would mostly punish a student who lost
   their data; the class calendar sets the pace. The lines on the map are a suggested path. */
function nodeOpen(n){return true;}

/* A correct answer builds the streak only on questions not yet mastered. kind = the drill, for the mastery history. */
function record(q,ok,kind){
  if(S.preview)return 'Preview mode: not recorded.';
  ACCT.answer(q,ok);
  const p=ds(DECK.id),all=p.q,r=all[q.id]||(all[q.id]={right:0,wrong:0}),was=r.right>=RULES.masterAt; let note='';
  if(kind){p.hist=p.hist||{};const h=p.hist[kind]||(p.hist[kind]=[]);h.push(ok?1:0);if(h.length>RULES.masterWin)h.splice(0,h.length-RULES.masterWin);}
  if(ok){r.right++;
    if(was)note='You have already mastered this one, so it does not add to your streak.';
    else{S.streak++; if(S.streak>=RULES.streak){S.streak=0; note=awardPlay()?'Streak complete. You earned a game play!':'Streak complete, but you have reached today’s limit of '+RULES.dailyPlays+' plays.';}}
  }else{r.wrong++; if(S.streak>0)note='Streak reset.'; S.streak=0;}
  save(); return note;
}

/* ---------- screen plumbing ---------- */
let keyHook=null,itemKeys=null,SINK=null;  /* SINK: where the calculator's “Use” button puts its answer */
document.addEventListener('keydown',e=>{if(keyHook)keyHook(e);});
app.addEventListener('click',e=>{
  const w=e.target.closest('[data-world]');
  if(w){const m=WORLDS.find(x=>x.id===w.dataset.world);if(m&&m!==MAP&&!walking){MAP=m;S.world=m.id;save();home();window.scrollTo(0,0);}return;}
  const b=e.target.closest('[data-go]');if(b&&!b.disabled)go(b.dataset.go);});
function screen(p){
  app.classList.toggle('wide',!!p.wide);
  keyHook=null;itemKeys=null;stepEnter=null;SINK=null;
  app.innerHTML=(p.top||'')+'<main class="body">'+(p.body||'')+'</main>'+(p.foot?'<footer class="foot">'+p.foot+'</footer>':'')+
    (BACK?'<button class="fb-tab" data-feedback aria-label="Send feedback">Feedback</button>':'');
  if(CALC.open&&$('[data-calc]'))calcPanel();
}
const bar=(label,prog,right)=>'<header class="bar"><button class="x" data-go="home" aria-label="Back to the map">←</button><div class="bar-mid"><span class="bar-l">'+label+'</span>'+(prog!=null?'<div class="prog"><i style="width:'+prog+'%"></i></div>':'')+'</div>'+(right||'')+'</header>';
const pips=()=>'<div class="streak" role="img" aria-label="Streak '+S.streak+' of '+RULES.streak+'">'+Array.from({length:RULES.streak},(_,k)=>'<i class="'+(k<S.streak?'on':'')+'"></i>').join('')+'</div>';
function toast(m){const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=m;app.appendChild(t);setTimeout(()=>t.remove(),2600);}
function feedback(el,ok,msg,note){
  el.hidden=false;el.className='fb '+(ok?'good':'bad');
  el.innerHTML='<strong>'+(ok?'✓ Correct':'✗ Not quite')+'</strong>'+(msg?'<span>'+fmt(msg)+'</span>':'')+(note?'<em>'+esc(note)+'</em>':'');
  if(CTX!=='exam')HELP.link($('span',el),new Set());
  el.scrollIntoView({block:'nearest'});
}
function enterKey(btn){
  keyHook=e=>{
    if(e.key==='Enter'){if(!e.target.closest('button')){if(!btn.disabled)btn.click();else if(stepEnter)stepEnter();e.preventDefault();}}
    else if(itemKeys)itemKeys(e);
  };
}
/* the deck test and preview mode are for the instructor (or when no server is set up, for local editing) */
/* With no server, instructor tools (deck test, answer keys, preview mode) show only where the page sets
   window.CALCGAME_INSTRUCTOR, or after opening the game once with ?instructor in the address on that browser. */
const INSTR=(()=>{try{if(/[?&]instructor\b/.test(location.search))localStorage.setItem('calcgame.instructor','1');return localStorage.getItem('calcgame.instructor')==='1';}catch(e){return false;}})();
const isInstructor=()=>BACK?(BACK.kind==='mock'||!!(ACCT.profile&&ACCT.profile.is_instructor)):(!!window.CALCGAME_INSTRUCTOR||INSTR);
function go(name){
  if((name==='test'||name==='key')&&!isInstructor())name='home';
  if(name.indexOf('drill:')===0)return drill(name.slice(6));
  if(name.indexOf('lesson:')===0)return lesson(name.slice(7));
  ({home,lesson,game,test,key}[name]||home)();
}

/* ---------- item players: one per item type ---------- */
/* what the student put for a missed question, for "Review your misses" (kept for this visit only) */
const GIVEN={};
function givenHTML(host){
  try{
    const sel=[...host.querySelectorAll('.opt[aria-pressed="true"],.opt.on')]; if(sel.length)return sel.map(b=>b.innerHTML).join(' · ');
    const boxes=[...host.querySelectorAll('.ans-box')].filter(b=>!b.classList.contains('empty')); if(boxes.length)return boxes.map(b=>'<span class="math">'+b.innerHTML+'</span>').join(' , ');
  }catch(e){}
  return '';
}
function mountItem(it,host,onChange){
  let h='';
  if(it.title)h+='<h2>'+fmt(it.title)+'</h2>';
  const text=it.text||(it.type==='graph'?'Use the graph of $f$.':'');
  if(text&&it.type!=='bank')h+='<p class="txt">'+fmt(text)+'</p>';
  if(it.figure)h+='<div class="gwrap fig">'+it.figure+'</div>';
  if(it.show&&it.fn)h+='<div class="gwrap">'+plot(autoGraph(it.fn),false).svg+'</div>';
  if(it.graph&&DECK.graphs[it.graph]&&it.type!=='tap')h+='<div class="gwrap">'+plot(DECK.graphs[it.graph],it.type==='explore').svg+'</div>';
  host.innerHTML=h+'<div class="ix"></div>';
  const M={info:()=>({kind:'pass',canGo:()=>true}),explore:mountExplore,graph:mountGraphQ,mc:mountMC,tf:mountMC,bank:mountBank,num:mountNum,crit:mountCrit,extrema:mountExtrema,multi:mountMulti,newton:mountNewton,bisect:mountBisect,
    match:mountMatch,pick:mountPick,mvt:mountMVT,linear:mountLinear,diff:mountDiff,
    tap:mountTap,expr:mountExpr,interval:mountInterval,order:mountOrder,steps:mountSteps,sketch:mountSketch,optim:mountOptim,rr:mountRR,curvex:mountCurvex,ratio:mountRatio,
    secant:mountSecant,dtrace:mountDtrace,riemann:mountRiemann,lim:mountLim,
    cancel:mountCancel,transform:mountTransform,ucircle:mountUcircle,cards:mountCards}[it.type];
  const C=M(it,$('.ix',host),onChange,host); HELP.decorate(it,host); return C;
}
function answerLabel(q){
  if(q.ask==='absmax')return 'Absolute maximum =';
  if(q.ask==='absmin')return 'Absolute minimum =';
  if(q.ask==='argmax')return 'The maximum occurs at $x$ =';
  if(q.ask==='argmin')return 'The minimum occurs at $x$ =';
  if(q.ask==='value')return '$f('+q.at+')$ =';
  return '$lim[x->'+q.at+(q.side==='left'?'^-':q.side==='right'?'^+':'')+'] f(x)$ =';
}
function answerText(q){
  if(q.type==='graph')return typeof q.answer==='string'?(q.answer==='UND'?'undefined':q.answer==='NONE'?'none (there is no such point)':'DNE'):neg(q.answer);
  if(q.type==='num')return neg(q.answer);
  if(q.type==='lim')return typeof q.answer==='string'?({inf:'∞','-inf':'−∞',DNE:'DNE (does not exist)'}[q.answer]||q.answer):neg(q.answer);
  if(q.type==='multi')return q.fails?(q.failText||'Newton’s method breaks down here'):q.parts.map(p=>p.label+' '+neg(+p.answer.toFixed(4))).join(', ');
  if(q.type==='crit')return q.answers.length?q.answers.map(v=>neg(+v.toFixed(4))).join(', '):(q.noneText||'no critical numbers');
  if(q.type==='pick')return q.answers.map(i=>q.options[i]).join('; ');
  if(q.type==='match')return '\n'+q.pairs.map(p=>'• '+p[0]+' → '+p[1]).join('\n');
  if(q.type==='mc')return q.options[q.answer];
  if(q.type==='tf')return q.answer?'True':'False';
  if(q.type==='expr')return q.show||'$'+String([].concat(q.answer)[0]).replace(/\*/g,'·')+'$';
  if(q.type==='interval')return q.answer==='none'?(q.noneText||'none'):'$'+pint([].concat(q.answer)[0]).replace(/&lt;/g,'<')+'$';
  if(q.type==='order')return '\n'+q.items.map((t,i)=>(i+1)+'. '+t).join('\n');
  if(q.type==='cancel')return cancelAnswer(q);
  if(q.type==='transform')return transformAnswer(q);
  if(q.type==='ucircle')return ucAnswer(q);
  if(q.type==='steps'||q.type==='sketch'||!q.blanks)return '';
  return q.blanks.join(', ');
}
function mountGraphQ(q,ix,onChange){
  const ext=EXTASK.includes(q.ask),sp=ext?'NONE':q.ask==='value'?'UND':'DNE',spWord=ext?'None':q.ask==='value'?'Undefined':'DNE'; let val='',locked=false;
  ix.innerHTML='<div class="ans"><span>'+fmt(answerLabel(q))+'</span><output class="ans-box empty" aria-live="polite">?</output></div>'+
    padHTML('<button class="key wide sp" data-k="'+sp+'" aria-pressed="false">'+spWord+'</button>');
  const box=$('.ans-box',ix),spB=$('.sp',ix);
  const show=()=>{box.innerHTML=val===sp?spWord:valHTML(val);box.classList.toggle('empty',val==='');spB.setAttribute('aria-pressed',val===sp);};
  const press=k=>{
    if(locked)return;
    if(k==='back')val=val===sp?'':val.slice(0,-1);
    else if(k===sp)val=val===sp?'':sp;
    else{ if(val===sp)val=''; val=editVal(val,k,6); }
    show();onChange();
  };
  ix.addEventListener('click',e=>{const b=e.target.closest('.key');if(b)press(b.dataset.k);});
  itemKeys=padKeys(press);
  SINK=v=>{if(locked)return;val=v;show();onChange();};
  return {kind:'q',
    canGo:()=>val===sp||!Number.isNaN(parseVal(val)),
    check:()=>typeof q.answer==='string'?val===q.answer:(val!==sp&&Math.abs(parseVal(val)-q.answer)<=(q.tol==null?0.01:q.tol)),
    lock(reveal,ok){locked=true;box.classList.add(ok?'is-right':'is-wrong');},
    reset(){locked=false;val='';box.classList.remove('is-right','is-wrong');show();onChange();}};
}
/* The order students see the choices in. The deck lists the right answer anywhere (often first), so choices are shuffled,
   except: "fixed": true, single-letter labels (A, B, C), and the "Both / max only / min only / Neither" family keep their order;
   choices like "Does not exist", "None of these", "Neither" stay last; lists of plain numbers are sorted. */
const LASTOPT=/^(it )?does not exist|^dne$|^none( of|$)|^neither|^all (of|three)|impossible to tell|^you can.t tell|^both$/i;
function optOrder(it){
  const o=it.options,ix=o.map((_,i)=>i);
  if(it.type!=='mc'||it.fixed||o.every(t=>/^[A-Z]$/.test(t))||(o.some(t=>/^both/i.test(t))&&o.some(t=>/^neither/i.test(t))))return ix;
  const tail=ix.filter(i=>LASTOPT.test(String(o[i]).replace(/\$/g,'').trim())),body=ix.filter(i=>!tail.includes(i));
  const num=t=>{const v=String(t).replace(/\$/g,'').replace(/−/g,'-').trim();return /^-?\d+(\.\d+)?$/.test(v)?+v:NaN;};
  if(body.length>1&&body.every(i=>!Number.isNaN(num(o[i]))))body.sort((a,b)=>num(o[a])-num(o[b])); else shuffle(body);
  return body.concat(tail);
}
function mountMC(it,ix,onChange){
  const opts=it.type==='tf'?['True','False']:it.options,right=it.type==='tf'?(it.answer?0:1):it.answer,order=it.type==='tf'?[0,1]:optOrder(it); let sel=-1,locked=false;
  ix.innerHTML='<div class="opts '+it.type+'">'+order.map(i=>'<button class="opt" data-i="'+i+'" aria-pressed="false">'+fmt(opts[i])+'</button>').join('')+'</div>';
  const all=()=>ix.querySelectorAll('.opt');
  ix.addEventListener('click',e=>{const b=e.target.closest('.opt');if(!b||locked)return;sel=+b.dataset.i;all().forEach(x=>x.setAttribute('aria-pressed',+x.dataset.i===sel));onChange();});
  return {kind:'q',canGo:()=>sel>=0,check:()=>sel===right,
    lock(reveal){locked=true;all().forEach(x=>{const i=+x.dataset.i;x.disabled=true;if(i===sel)x.classList.add(sel===right?'is-right':'is-wrong');else if(reveal&&i===right)x.classList.add('is-right');});},
    reset(){locked=false;sel=-1;all().forEach(x=>{x.disabled=false;x.className='opt';x.setAttribute('aria-pressed','false');});onChange();}};
}
function mountBank(it,ix,onChange){
  /* blanks may sit inside a stacked fraction written as frac{top}{bottom} in the plain text, e.g. frac{___}{___} */
  const n=it.blanks.length,chips=shuffle([...it.blanks,...(it.distractors||[])]);
  const tmpl=fmt(String(it.text).replace(/___/g,'\u000e').split('$').map((t,i)=>i%2?t:t.replace(/frac\{([^{}]*)\}\{([^{}]*)\}/g,'\u0006$1\u0007$2\u0008')).join('$'))
    .replace(/\u0006/g,'<span class="frac bf"><span>').replace(/\u0007/g,'</span><span>').replace(/\u0008/g,'</span></span>');
  let fill=Array(n).fill(null),locked=false,marks=null;
  const draw=()=>{ let b=0;
    ix.innerHTML='<p class="txt bank-t">'+tmpl.replace(/\u000e/g,()=>{const i=b++;return '<button class="blank'+(marks?(marks[i]?' is-right':' is-wrong'):'')+'" data-b="'+i+'" aria-label="Blank '+(i+1)+'">'+(fill[i]!=null?fmt(chips[fill[i]]):'&nbsp;')+'</button>';})+
      '</p><div class="chips">'+chips.map((c,i)=>'<button class="chip" data-c="'+i+'"'+(fill.includes(i)||locked?' disabled':'')+'>'+fmt(c)+'</button>').join('')+'</div>';
  };
  ix.addEventListener('click',e=>{
    if(locked)return;
    const c=e.target.closest('.chip'),b=e.target.closest('.blank');
    if(c){const slot=fill.indexOf(null);if(slot<0)return;fill[slot]=+c.dataset.c;}
    else if(b)fill[+b.dataset.b]=null; else return;
    draw();onChange();
  });
  draw();
  /* "alts": other fillings that are just as right (the two factors of a product swapped, say). Marks follow the closest one. */
  const keys=[it.blanks].concat(it.alts||[]),hits=k=>k.map((c,i)=>fill[i]!=null&&chips[fill[i]]===c),
    best=()=>keys.map(hits).sort((a,b)=>b.filter(Boolean).length-a.filter(Boolean).length)[0];
  return {kind:'q',canGo:()=>!fill.includes(null),check:()=>best().every(Boolean),
    lock(){locked=true;marks=best();draw();},
    reset(){locked=false;marks=null;fill=Array(n).fill(null);draw();onChange();}};
}
function mountExplore(sl,ix,onChange,host){
  const g=DECK.graphs[sl.graph],P=plot(g,true),a=sl.target.at,w=sl.target.within==null?0.15:sl.target.within,[x0,x1]=g.window;
  let L=false,R=false;
  ix.innerHTML='<label class="slide-l" for="xs">Drag to move along the graph</label><input type="range" id="xs" min="'+x0+'" max="'+x1+'" step="0.01" value="'+(sl.start==null?x0+0.4:sl.start)+'">'+
    '<div class="read"><span>'+fmt('$x$ =')+' <b id="rx"></b></span><span>'+fmt('$f(x)$ =')+' <b id="rf"></b></span></div>'+
    '<div class="goals"><span class="goal" id="gl">Close from the left</span><span class="goal" id="gr">Close from the right</span></div><div class="fb good" id="after" hidden></div>';
  const xs=$('#xs',ix),dot=$('.mk-d',host),guide=$('.mk-g',host);
  const up=()=>{
    const x=+xs.value,y=evalAt(g,x);
    $('#rx',ix).textContent=neg(x.toFixed(2));$('#rf',ix).textContent=y==null?'undefined':neg(y.toFixed(2));
    if(y==null){dot.setAttribute('cx',-20);guide.setAttribute('d','');}
    else{const px=P.sx(x),py=P.sy(y);dot.setAttribute('cx',px);dot.setAttribute('cy',py);
      guide.setAttribute('d','M'+px+' '+P.sy(P.ay)+'L'+px+' '+py+'L'+P.sx(P.ax)+' '+py);}
    if(x<a-0.004&&x>=a-w-1e-9)L=true; if(x>a+0.004&&x<=a+w+1e-9)R=true;
    $('#gl',ix).classList.toggle('on',L);$('#gr',ix).classList.toggle('on',R);
    if(L&&R&&sl.after){const af=$('#after',ix);if(af.hidden){af.hidden=false;af.innerHTML="<span>"+fmt(sl.after)+"</span>";af.scrollIntoView({block:"nearest"});}}
    onChange();
  };
  xs.addEventListener('input',up);up();
  return {kind:'pass',canGo:()=>L&&R};
}


/* ---------- tap: tap a spot on the graph (e.g. roughly where the root is) ---------- */
/* "answers": the x-values that count, "tol": how close a tap must be (default 0.15). */
function mountTap(q,ix,onChange,host){
  const g=DECK.graphs[q.graph],[x0,x1]=g.window,tol=q.tol||0.15,P=plot(g,false); let x=null,locked=false,reveal=false,okNow=false;
  const gw=document.createElement('div');gw.className='gwrap tapg';host.insertBefore(gw,ix);
  const r=v=>Math.round(v*10)/10;
  const draw=()=>{ let o='';
    if(reveal)q.answers.forEach(a=>{o+='<circle class="tap-true" cx="'+r(P.sx(a))+'" cy="'+r(P.sy(P.ay))+'" r="7"/>';});
    if(x!=null)o+='<line class="g-guide" x1="'+r(P.sx(x))+'" x2="'+r(P.sx(x))+'" y1="14" y2="'+r(P.sy(g.window[2]))+'"/><circle class="tap-mk'+(locked?(okNow?' ok':' bad'):'')+'" cx="'+r(P.sx(x))+'" cy="'+r(P.sy(P.ay))+'" r="6"/>';
    gw.innerHTML=P.svg.replace('</svg>',o+'</svg>'); };
  ix.innerHTML='<p class="tiny">'+fmt(q.howto||'Tap the graph where you think it is.')+'</p><p class="txt" id="tread" aria-live="polite"></p>';
  gw.addEventListener('click',e=>{ if(locked)return;
    const sv=gw.querySelector('svg'),b=sv.getBoundingClientRect(),px=(e.clientX-b.left)*320/b.width,v=x0+(px-14)*(x1-x0)/(320-28);
    if(v<x0||v>x1)return; x=v; $('#tread',ix).innerHTML='You picked '+fmt('$x$')+' ≈ <b>'+fix(x,2)+'</b>'; draw(); onChange(); });
  draw();
  const good=()=>x!=null&&q.answers.some(a=>Math.abs(a-x)<=tol);
  return {kind:'q',canGo:()=>x!=null,check:good,
    lock(rv,ok){locked=true;okNow=good();reveal=!!(rv||ok);draw();},
    reset(){locked=false;reveal=false;x=null;$('#tread',ix).textContent='';draw();onChange();}};
}

/* ---------- number pad shared by the typed-answer items ---------- */
/* answers may be typed as decimals or fractions such as 7/4 or -1/3 */
function parseVal(s){
  s=String(s); if(!/\d/.test(s))return NaN;
  if(s.includes('/')){const [a,b]=s.split('/'),n=parseFloat(a),d=parseFloat(b);return Number.isFinite(n)&&Number.isFinite(d)&&d!==0?n/d:NaN;}
  return parseFloat(s);
}
function editVal(val,k,max){
  if(k==='clear')return ''; if(k==='back')return val.slice(0,-1);
  if(k==='-')return val[0]==='-'?val.slice(1):'-'+val;
  const tail=val.split('/').pop();
  if(k==='.')return tail.includes('.')?val:val+(tail===''||tail==='-'?'0.':'.');
  if(k==='/')return val.includes('/')||!/\d$/.test(val)?val:val+'/';
  return val.replace(/\D/g,'').length<(max||9)?val+k:val;
}
/* a typed answer as it shows in its box: 7/4 is drawn as a stacked fraction while it is being typed */
const valHTML=v=>{if(v==='')return '?';const t=neg(v);if(!v.includes('/'))return esc(t);const [a,b]=t.split('/');
  return '<span class="frac pf"><span>'+esc(a)+'</span><span>'+(b===''?'<i class="ph">□</i>':esc(b))+'</span></span>';};
/* the calculator's answer, ready to drop into an answer box */
const useStr=v=>Math.abs(v)>=1e-4||v===0?String(+v.toFixed(6)):String(+v.toPrecision(6));
const PADKEYS=['7','8','9','back','4','5','6','-','1','2','3','.','0','/'];
const padHTML=last=>'<div class="pad">'+PADKEYS.map(k=>'<button class="key" data-k="'+k+'"'+(k==='back'?' aria-label="Delete"':k==='-'?' aria-label="Negative sign"':k==='/'?' aria-label="Fraction bar"':'')+'>'+(k==='back'?'⌫':k==='-'?'−':k==='/'?'<span class="frac kf"><span>▢</span><span>▢</span></span>':k)+'</button>').join('')+last+'</div>';
const padKeys=press=>e=>{
  if(/^[0-9]$/.test(e.key))press(e.key); else if(e.key==='-'||e.key==='.'||e.key==='/')press(e.key);
  else if(e.key==='Backspace')press('back'); else return false; e.preventDefault(); return true;
};
function makePad(ix,o){
  let val='',locked=false;
  ix.innerHTML='<div class="ans"><span>'+fmt(o.label||'Answer =')+'</span><output class="ans-box empty" aria-live="polite">?</output></div>'+
    padHTML(o.extra?'<button class="key wide sp" data-k="extra">'+esc(o.extra)+'</button>':'<button class="key wide" data-k="clear">Clear</button>');
  const box=$('.ans-box',ix),show=()=>{box.innerHTML=valHTML(val);box.classList.toggle('empty',val==='');};
  const press=k=>{
    if(locked)return;
    if(k==='extra'){o.onExtra&&o.onExtra();return;}
    val=editVal(val,k); show();o.onChange&&o.onChange();
  };
  ix.addEventListener('click',e=>{const b=e.target.closest('.key');if(b)press(b.dataset.k);});
  itemKeys=padKeys(press);
  SINK=v=>{if(locked)return;val=v;show();o.onChange&&o.onChange();};
  return {get:()=>val,num:()=>parseVal(val),clear(){val='';show();},
    lock(ok){locked=true;box.classList.add(ok?'is-right':'is-wrong');},
    reset(){locked=false;val='';box.classList.remove('is-right','is-wrong');show();}};
}
function mountNum(q,ix,onChange){
  const P=makePad(ix,{label:q.label||'Answer =',onChange});
  return {kind:'q',canGo:()=>!Number.isNaN(P.num()),check:()=>Math.abs(P.num()-q.answer)<=(q.tol==null?0.01:q.tol),
    lock(reveal,ok){P.lock(ok);},reset(){P.reset();onChange();}};
}
/* enter every critical number: type one, tap Add; tap a chip to remove it */
function critWidget(ix,o){
  let vals=[],none=false,locked=false; const pad=document.createElement('div'),list=document.createElement('div');
  ix.appendChild(pad); ix.appendChild(list);
  const P=makePad(pad,{label:o.label||'$x$ =',extra:'Add to list',onChange:()=>{upd();o.onChange&&o.onChange();},onExtra:add});
  function add(){const v=P.num(); if(locked||Number.isNaN(v))return; if(!vals.some(w=>Math.abs(w-v)<1e-9))vals.push(v); none=false; P.clear(); draw(); o.onChange&&o.onChange();}
  const upd=()=>{};
  function draw(){
    list.className='critlist';
    list.innerHTML='<p class="tiny">'+(vals.length?'Your list (tap one to remove it):':'Your list is empty.')+'</p><div class="chips">'+
      vals.slice().sort((a,b)=>a-b).map(v=>'<button class="chip" data-v="'+v+'"'+(locked?' disabled':'')+'>'+(o.v||'x')+' = '+neg(+v.toFixed(4))+'</button>').join('')+'</div>'+
      (o.allowNone?'<button class="btn small ghost nonebtn" aria-pressed="'+none+'"'+(locked?' disabled':'')+'>'+esc(o.noneText||'There are no critical numbers')+'</button>':'');
  }
  list.addEventListener('click',e=>{
    if(locked)return;
    const c=e.target.closest('.chip'),n=e.target.closest('.nonebtn');
    if(c){const v=+c.dataset.v;vals=vals.filter(w=>Math.abs(w-v)>1e-9);}
    else if(n){none=!none;if(none){vals=[];P.clear();}}
    else return; draw(); o.onChange&&o.onChange();
  });
  draw();
  const all=()=>{const v=P.num();return Number.isNaN(v)||vals.some(w=>Math.abs(w-v)<1e-9)?vals.slice():vals.concat([v]);};
  return {canGo:()=>none||all().length>0,
    entered:()=>all(),
    check:()=>{const a=all().sort((x,y)=>x-y),k=o.answers.slice().sort((x,y)=>x-y);
      if(!k.length)return none&&!a.length; return !none&&a.length===k.length&&k.every((v,i)=>Math.abs(v-a[i])<=0.01);},
    lock(ok){locked=true;const v=P.num();if(!Number.isNaN(v)&&!vals.some(w=>Math.abs(w-v)<1e-9))vals.push(v);P.clear();P.lock(ok);draw();},
    reset(){locked=false;vals=[];none=false;P.reset();draw();}};
}
function mountCrit(q,ix,onChange){
  const W=critWidget(ix,{answers:q.answers,allowNone:true,noneText:q.noneText,label:q.label,v:q.var,onChange});
  return {kind:'q',canGo:W.canGo,check:W.check,lock:(r,ok)=>W.lock(ok),reset(){W.reset();onChange();}};
}
/* the "test every candidate" lesson widget: crit numbers, endpoints, table of values, tap the max, tap the min */
function autoGraph(f){
  const [a,b]=f.domain,F=fn(f.expr); let lo=Infinity,hi=-Infinity;
  for(let k=0;k<=400;k++){const y=F(a+(b-a)*k/400);if(Number.isFinite(y)){lo=Math.min(lo,y);hi=Math.max(hi,y);}}
  const px=Math.max((b-a)*0.12,0.3),py=Math.max((hi-lo)*0.15,0.5),dots=[[a,F(a)],[b,F(b)]];
  (f.mark||[]).forEach(x=>dots.push([x,F(x)]));
  return {window:[Math.floor(a-px),Math.ceil(b+px),Math.floor(lo-py),Math.ceil(hi+py)],pieces:[{expr:f.expr,from:a,to:b}],dots};
}
const trim=v=>{const t=+v.toFixed(3);return neg(String(t));};
function mountExtrema(it,ix,onChange,host){
  const F=fn(it.fn.expr),[a,b]=it.fn.domain; let phase='crit',done=false,cand=[],step=0;
  ix.innerHTML='<div class="ext-given">'+(it.deriv?'<p class="txt">'+fmt(it.deriv)+'</p>':'')+'</div><div id="x-body"></div><div class="fb" id="x-fb" hidden></div>';
  const body=$('#x-body',ix),fb=$('#x-fb',ix);
  const say=(ok,msg)=>{fb.hidden=false;fb.className='fb '+(ok?'good':'bad');fb.innerHTML='<span>'+fmt(msg)+'</span>';};
  const crit=()=>{
    body.innerHTML='<p class="txt"><strong>Step 1.</strong> '+fmt(it.step1||'Find the critical numbers inside the interval and add them to your list.')+'</p><div id="cw"></div><button class="btn small" id="cchk">Check my list</button>';
    const W=critWidget($('#cw',body),{answers:it.crit,allowNone:it.crit.length===0,onChange:()=>{$('#cchk',body).disabled=!W.canGo();}});
    const btn=$('#cchk',body);btn.disabled=true;
    btn.onclick=()=>{
      if(W.check()){say(true,it.afterCrit||'Those are all of them. Now add the two endpoints.');W.lock(true);btn.remove();table();}
      else say(false,it.hint||'Not quite. Set the derivative equal to 0, and also look for places where it does not exist.');
    };
  };
  const table=()=>{
    cand=[{x:a,tag:'endpoint'},...it.crit.filter(c=>c>a&&c<b).map(c=>({x:c,tag:'critical'})),{x:b,tag:'endpoint'}]
      .sort((p,q)=>p.x-q.x).map(c=>Object.assign(c,{y:F(c.x)}));
    phase='max'; draw();
  };
  const draw=()=>{
    const mx=Math.max(...cand.map(c=>c.y)),mn=Math.min(...cand.map(c=>c.y));
    const msg=phase==='max'?'**Steps 2 and 3.** Here is every candidate with its value $f(x)$. Tap the **largest** value.':phase==='min'?'Now tap the **smallest** value.':'';
    let t=$('#tbl',body); const tb=document.createElement('div'); tb.id='tbl';
    tb.innerHTML=(msg?'<p class="txt">'+fmt(msg)+'</p>':'')+'<div class="cand">'+cand.map((c,i)=>
      '<button class="cand-r'+(c.pick?' is-'+c.pick:'')+'" data-i="'+i+'"'+(phase==='done'?' disabled':'')+'><span>x = '+trim(c.x)+'<em>'+c.tag+'</em></span><b>f(x) = '+trim(c.y)+'</b></button>').join('')+'</div>';
    if(t)t.replaceWith(tb); else body.appendChild(tb);
    tb.onclick=e=>{
      const r=e.target.closest('.cand-r');if(!r||phase==='done')return; const c=cand[+r.dataset.i];
      if(phase==='max'){
        if(Math.abs(c.y-mx)<1e-9){cand.forEach(k=>{if(Math.abs(k.y-mx)<1e-9)k.pick='max';});phase='min';say(true,'Yes. The largest value is '+trim(mx)+', so the absolute maximum is '+trim(mx)+'.');draw();}
        else say(false,'Not that one. Look for the largest $f(x)$ in the right-hand column.');
      }else if(phase==='min'){
        if(Math.abs(c.y-mn)<1e-9){cand.forEach(k=>{if(Math.abs(k.y-mn)<1e-9)k.pick='min';});phase='done';done=true;
          const xm=cand.filter(k=>k.pick==='max').map(k=>trim(k.x)).join(' and '),xn=cand.filter(k=>k.pick==='min').map(k=>trim(k.x)).join(' and ');
          say(true,'**Absolute maximum: '+trim(mx)+'** (at $x$ = '+xm+').\n**Absolute minimum: '+trim(mn)+'** (at $x$ = '+xn+').'+(it.after?'\n'+it.after:''));
          const g=document.createElement('div');g.className='gwrap';g.innerHTML=plot(autoGraph(Object.assign({},it.fn,{mark:cand.map(k=>k.x)})),false).svg;body.appendChild(g);
          draw();onChange();g.scrollIntoView({block:'nearest'});}
        else say(false,'Not that one. Look for the smallest $f(x)$. Negative numbers count as smaller.');
      }
    };
  };
  crit();
  return {kind:'pass',canGo:()=>done};
}

/* ---------- multi: several answer boxes sharing one pad (f(x0), f'(x0), x1 ...) ---------- */
function mountMulti(q,ix,onChange){
  const n=q.parts.length; let vals=Array(n).fill(''),cur=0,fail=false,locked=false,marks=null;
  ix.innerHTML='<div class="multi"></div>'+(q.fail?'<button class="btn small ghost failbtn" aria-pressed="false">'+esc(q.failText||'Newton’s method breaks down here')+'</button>':'')+
    padHTML('<button class="key wide" data-k="next">Next box ↓</button>');
  const box=$('.multi',ix),fb=$('.failbtn',ix);
  const okAt=i=>Math.abs(parseVal(vals[i])-q.parts[i].answer)<=(q.parts[i].tol!=null?q.parts[i].tol:q.tol!=null?q.tol:0.001);
  const draw=()=>{
    box.innerHTML=q.parts.map((p,i)=>'<button class="mrow'+(i===cur&&!locked&&!fail?' on':'')+(fail?' off':'')+'" data-p="'+i+'"'+(locked?' disabled':'')+'><span>'+fmt(p.label)+'</span><output class="ans-box'+(vals[i]===''?' empty':'')+
      (marks?(marks[i]?' is-right':' is-wrong'):'')+'">'+valHTML(vals[i])+'</output></button>').join('');
    if(fb)fb.setAttribute('aria-pressed',fail);
  };
  const press=k=>{
    if(locked)return;
    if(k==='next')cur=(cur+1)%n; else{ if(fail){fail=false;} vals[cur]=editVal(vals[cur],k); }
    draw();onChange();
  };
  ix.addEventListener('click',e=>{
    if(locked)return;
    const k=e.target.closest('.key'),r=e.target.closest('.mrow');
    if(k)return press(k.dataset.k);
    if(r){cur=+r.dataset.p;fail=false;draw();onChange();return;}
    if(e.target.closest('.failbtn')){fail=!fail;draw();onChange();}
  });
  const keys=padKeys(press);
  itemKeys=e=>{ if(e.key==='ArrowDown'||e.key==='Tab'&&!e.shiftKey){press('next');e.preventDefault();}
    else if(e.key==='ArrowUp'||e.key==='Tab'){cur=(cur+n-1)%n;draw();e.preventDefault();} else keys(e); };
  SINK=v=>{if(locked)return;fail=false;vals[cur]=v;draw();onChange();};
  draw();
  return {kind:'q',
    canGo:()=>fail||vals.every(v=>!Number.isNaN(parseVal(v))),
    check:()=>q.fails?fail:(!fail&&q.parts.every((_,i)=>okAt(i))),
    lock(reveal,ok){locked=true; if(!fail)marks=q.parts.map((_,i)=>okAt(i));
      if(fb){fb.disabled=true; if(fail)fb.classList.add(q.fails?'is-right':'is-wrong'); else if(reveal&&q.fails)fb.classList.add('is-right');}
      draw(); if(q.verify&&q.picture!==false&&!ix.querySelector('.npic'))ix.insertAdjacentHTML('beforeend',newtonPic(q));},
    reset(){locked=false;marks=null;fail=false;cur=0;vals=Array(n).fill('');if(fb){fb.disabled=false;fb.classList.remove('is-right','is-wrong');}draw();onChange();}};
}

/* after a Newton calculation: the curve, each tangent line, and where it meets the axis */
function newtonPic(q){
  try{
    const V=q.verify,F=fn(V.expr),d=x=>numDeriv(F,x),k=Math.max(1,...q.parts.map(p=>{const m=/(\d)\)?$/.exec(p.calc||'');return m?+m[1]:0;}));
    const xs=[V.x0]; if(!q.fails)for(let j=0;j<k;j++){const x=xs[j],dd=d(x);if(Math.abs(dd)<1e-9)break;xs.push(x-F(x)/dd);}
    const a=Math.min(...xs),b=Math.max(...xs),pad=Math.max(0.6,(b-a)*0.7),W=viewOf(F,a-pad,b+pad);
    const SB='₀₁₂₃',g={window:W,pieces:[{expr:V.expr,from:W[0],to:W[1]}],autoTicks:true,tangents:xs.slice(0,q.fails?1:xs.length-1),
      dots:xs.map(x=>[x,F(x)]).filter(p=>p[1]>=W[2]&&p[1]<=W[3]),labels:xs.map((x,j)=>[x,0,'x'+SB[j]]).filter((l,j)=>j===0||Math.abs(xs[j]-xs[j-1])>(W[1]-W[0])*0.07)};
    const cap=q.fails?'The tangent line at $x_0$ is flat, so it never reaches the $x$-axis.':
      'Each dashed tangent line meets the $x$-axis at the next guess'+(xs.length>2?': $x_1$, then $x_2$.':', $x_1$.');
    return '<div class="npic"><div class="gwrap">'+plot(g,false).svg+'</div><p class="tiny">'+fmt(cap)+'</p></div>';
  }catch(e){return '';}
}

/* ---------- Newton explorer: drag x0, watch the tangent hit the axis, step to x1, x2, ... ---------- */
const SUBD='₀₁₂₃₄₅₆₇₈₉',sub=k=>String(k).split('').map(d=>SUBD[+d]).join('');
const fix=(v,d)=>neg(String(+v.toFixed(d==null?6:d)));
/* a window around [a,b] tall enough for the curve there, always showing the x-axis */
function viewOf(F,a,b){
  let lo=0,hi=0; for(let k=0;k<=240;k++){const y=F(a+(b-a)*k/240);if(Number.isFinite(y)){lo=Math.min(lo,y);hi=Math.max(hi,y);}}
  const py=(hi-lo)*0.12||1; return [a,b,lo-py,hi+py];
}
function mountNewton(it,ix,onChange,host){
  const F=fn(it.fn),D=it.dfn?fn(it.dfn):(x=>numDeriv(F,x)),W0=it.window,[lo,hi]=it.range||[W0[0],W0[1]];
  const tol=it.tol||0.0005,minSteps=it.minSteps||2,pick=it.pick!==false,slow=!!it.slow,tapSteps=it.tapSteps==null?2:it.tapSteps;
  /* slow: one piece at a time. stage 'pick' (choose x0) → 'tan' (draw the tangent) → 'cross' (find where it meets the axis) → 'tan' ... */
  let xs=[it.start==null?(lo+hi)/2:it.start],phase=pick?'pick':'iter',stage=pick?'pick':'tan',zoom=1,done=false,taps=0,tapX=null;
  const gw=document.createElement('div');gw.className='gwrap gw-s';host.insertBefore(gw,ix);
  const nextOf=x=>{const d=D(x);return Math.abs(d)<1e-9||!Number.isFinite(d)?null:x-F(x)/d;};
  const view=()=>{if(zoom===1)return W0;const c=xs[xs.length-1],w=(W0[1]-W0[0])/zoom;return viewOf(F,c-w/2,c+w/2);};
  let P=null,V=null;
  const drawG=()=>{
    V=view();P=plot({window:V,pieces:[{expr:it.fn,from:V[0],to:V[1]}],autoTicks:zoom>1||it.autoTicks,xstep:zoom===1?it.xstep:0,ystep:zoom===1?it.ystep:0},false);
    const r=v=>Math.round(Math.max(-9999,Math.min(9999,v))*10)/10,X=x=>r(P.sx(x)),Y=y=>r(P.sy(y)),last=xs.length-1;
    const showTan=slow?stage==='cross':phase!=='pick'||!slow, showNext=!slow;
    let o='<g clip-path="url(#'+P.clip+')">';
    xs.forEach((x,k)=>{const y=F(x),cls=k<last?' old':'';
      o+='<line class="n-v'+cls+'" x1="'+X(x)+'" x2="'+X(x)+'" y1="'+Y(0)+'" y2="'+Y(y)+'"/>';
      if(k<last)o+='<line class="n-t old" x1="'+X(x)+'" y1="'+Y(y)+'" x2="'+X(xs[k+1])+'" y2="'+Y(0)+'"/>';
      else if(showTan){const d=D(x);o+='<line class="n-t'+(slow?' dash':'')+'" x1="'+X(V[0])+'" y1="'+Y(y+d*(V[0]-x))+'" x2="'+X(V[1])+'" y2="'+Y(y+d*(V[1]-x))+'"/>';}
    });
    xs.forEach((x,k)=>{o+='<circle class="n-x'+(k<last?' old':'')+'" cx="'+X(x)+'" cy="'+Y(0)+'" r="'+(k<last?3:4.5)+'"/>';});
    const nx=nextOf(xs[last]),cur=xs[last];
    o+='<circle class="n-p" cx="'+X(cur)+'" cy="'+Y(F(cur))+'" r="5"/>';
    if(nx!=null&&showNext)o+='<circle class="n-next" cx="'+X(nx)+'" cy="'+Y(0)+'" r="5.5"/>';
    if(tapX!=null)o+='<circle class="tap-mk bad" cx="'+X(tapX)+'" cy="'+Y(0)+'" r="6"/>';
    o+='</g>';
    const lab=(x,t,dy)=>x>=V[0]&&x<=V[1]?'<text class="n-lab" text-anchor="middle" x="'+X(x)+'" y="'+(Y(0)+dy)+'">'+t+'</text>':'';
    const below=F(cur)>0?-8:17; o+=lab(cur,'x'+sub(last),below);
    if(nx!=null&&showNext&&Math.abs(P.sx(nx)-P.sx(cur))>16)o+=lab(nx,'x'+sub(last+1),below);
    gw.innerHTML=P.svg.replace('</svg>',o+'</svg>');
    gw.classList.toggle('tapg',slow&&stage==='cross'&&canTap());
  };
  const say=(ok,msg)=>{const fb=$('#nfb',ix);if(!fb)return;fb.hidden=false;fb.className='fb '+(ok?'good':'bad');fb.innerHTML='<span>'+fmt(msg)+'</span>';};
  const table=()=>'<div class="ntab n4"><span>n</span><span>'+fmt('$x_n$')+'</span><span>'+fmt('$f(x_n)$')+'</span><span>'+fmt("$f'(x_n)$")+'</span>'+
    xs.map((x,k)=>'<span>'+k+'</span><span>'+fix(x)+'</span><span>'+fix(F(x),6)+'</span><span>'+fix(D(x),6)+'</span>').join('')+'</div>';
  const canTap=()=>{const nx=nextOf(xs[xs.length-1]);return taps<tapSteps&&nx!=null&&V&&nx>=V[0]&&nx<=V[1];};
  const zoomBtns=()=>'<button class="btn small ghost" id="zin" aria-label="Zoom in">Zoom +</button><button class="btn small ghost" id="zout" aria-label="Zoom out"'+(zoom===1?' disabled':'')+'>Zoom −</button>';
  const wireZoom=()=>{$('#zin',ix).onclick=()=>{zoom=Math.min(zoom*4,4096);tapX=null;drawG();ui();};$('#zout',ix).onclick=()=>{zoom=Math.max(zoom/4,1);tapX=null;drawG();ui();};
    if($('#nre',ix))$('#nre',ix).onclick=()=>{xs=[xs[0]];phase='pick';stage='pick';zoom=1;taps=0;tapX=null;ui();};};
  const restart=()=>pick?'<button class="link" id="nre">Start over with a new '+fmt('$x_0$')+'</button>':'';
  const ui=()=>{
    if(phase==='pick'){
      ix.innerHTML='<label class="slide-l" for="nx0">'+fmt(it.pickText||'Drag to choose your first guess $x_0$')+'</label>'+
        '<input type="range" id="nx0" min="'+lo+'" max="'+hi+'" step="'+((hi-lo)/400)+'" value="'+xs[0]+'"><div class="read" id="nrd"></div>'+
        '<button class="btn small" id="nlock">Use this guess</button><div class="fb" id="nfb" hidden></div>';
      const s=$('#nx0',ix),rd=()=>{const x=+s.value,d=D(x),nx=nextOf(x);xs=[x];
        $('#nrd',ix).innerHTML='<span>'+fmt('$x_0$ =')+' <b>'+fix(x,2)+'</b></span>'+(slow?'<span>'+fmt('$f(x_0)$ =')+' <b>'+fix(F(x),2)+'</b></span>':
          '<span>'+fmt("$f'(x_0)$ =")+' <b>'+fix(d,2)+'</b></span><span>'+(nx==null?'Tangent is flat':'Tangent hits the axis at '+fmt('$x_1$ =')+' <b>'+fix(nx,3)+'</b>')+'</span>');
        drawG();};
      s.addEventListener('input',rd);rd();
      $('#nlock',ix).onclick=()=>{phase='iter';stage='tan';ui();};
      return;
    }
    const n=xs.length-1;
    if(!slow){
      ix.innerHTML='<div class="row nrow"><button class="btn small" id="nstep">Next guess '+fmt('$x_'+xs.length+'$')+'</button>'+zoomBtns()+'</div>'+
        '<div class="fb" id="nfb" hidden></div>'+table()+restart();
      $('#nstep',ix).onclick=step; wireZoom(); drawG(); return;
    }
    if(done){
      ix.innerHTML='<div class="row nrow">'+zoomBtns()+'</div><div class="fb" id="nfb" hidden></div>'+table()+restart();
      wireZoom(); drawG(); return;
    }
    if(stage==='tan'){
      ix.innerHTML='<p class="txt"><strong>Step '+(n+1)+'.</strong> '+fmt('Draw the tangent line at the point $(x_'+n+', f(x_'+n+'))$.')+'</p>'+
        '<div class="row nrow"><button class="btn small" id="ntan">Draw the tangent line</button>'+zoomBtns()+'</div><div class="fb" id="nfb" hidden></div>'+table()+restart();
      $('#ntan',ix).onclick=()=>{
        if(nextOf(xs[n])==null){drawG();return say(false,it.flat||"Here $f'(x)$ = 0, so the tangent line is flat. It never crosses the $x$-axis, and the formula would divide by zero. Start over with a different guess.");}
        stage='cross';tapX=null;drawG();ui();};
      wireZoom(); drawG(); return;
    }
    /* stage 'cross' */
    drawG(); const tap=canTap();
    ix.innerHTML='<p class="txt">'+(tap?fmt('Where does the dashed tangent line cross the $x$-axis? **Tap that spot** on the graph. That will be $x_'+(n+1)+'$.'):
        fmt('Slide down the tangent line to the $x$-axis to get $x_'+(n+1)+'$.'))+'</p>'+
      '<div class="row nrow">'+(tap?'':'<button class="btn small" id="nslide">Slide down to the axis</button>')+zoomBtns()+'</div><div class="fb" id="nfb" hidden></div>'+table()+restart();
    if($('#nslide',ix))$('#nslide',ix).onclick=step;
    wireZoom(); drawG();
  };
  gw.addEventListener('click',e=>{
    if(!slow||stage!=='cross'||phase==='pick'||done||!canTap())return;
    const sv=gw.querySelector('svg'),b=sv.getBoundingClientRect(),px=(e.clientX-b.left)*320/b.width,v=V[0]+(px-14)*(V[1]-V[0])/(320-28),nx=nextOf(xs[xs.length-1]);
    if(Math.abs(P.sx(v)-P.sx(nx))<=16){taps++;tapX=null;step(true);}
    else{tapX=v;drawG();say(false,'Not quite. Follow the dashed tangent line until it meets the $x$-axis, and tap right there.');}
  });
  const step=(tapped)=>{
    const x=xs[xs.length-1],nx=nextOf(x);
    if(nx==null){ui();return say(false,it.flat||"Here $f'(x)$ = 0, so the tangent line is flat. It never crosses the $x$-axis, and the formula would divide by zero. Start over with a different guess.");}
    xs.push(nx); stage='tan';
    const n=xs.length-1;
    const conv=Math.abs(nx-x)<tol&&n>=minSteps;
    if(conv)done=true;
    ui();
    if(!Number.isFinite(nx)||Math.abs(nx)>1e6)return say(false,'The guesses are running away. Start over with a guess closer to the root.');
    if(conv){ say(true,(it.after||'Converged! The root is about {x}. That took {n} steps.').replace(/\{n\}/g,n).replace(/\{x\}/g,fix(nx,6))); onChange(); }
    else if(nx<W0[0]||nx>W0[1])say(false,'That guess landed off the picture at $x$ = '+fix(nx,3)+'. Keep going, or start over closer to the root.');
    else if(slow)say(true,(tapped===true?'Yes! ':'')+'The tangent line meets the axis at $x_'+n+'$ = '+fix(nx,4)+'. That is the new guess.'+(n===1?' Now repeat: draw the tangent line there.':''));
    else if(done)say(true,'The digits have stopped changing: the root is about '+fix(nx,6)+'.');
  };
  ui();
  return {kind:'pass',canGo:()=>done||!!it.free};
}

/* ---------- bisection game: cut the interval in half, keep the half where the sign changes ---------- */
function mountBisect(it,ix,onChange,host){
  const F=fn(it.fn),goal=it.goal||0.05; let a=it.a,b=it.b,steps=0,done=false,rows=[];
  const gw=document.createElement('div');gw.className='gwrap gw-s';host.insertBefore(gw,ix);
  const sg=v=>v>0?'<b class="pos">positive</b>':v<0?'<b class="negv">negative</b>':'<b>zero</b>';
  const drawG=()=>{
    const w=b-a,V=steps===0&&it.window?it.window:viewOf(F,a-w*0.4,b+w*0.4),m=(a+b)/2;
    const P=plot({window:V,pieces:[{expr:it.fn,from:V[0],to:V[1]}],autoTicks:steps>0||it.autoTicks,xstep:steps===0?it.xstep:0,ystep:steps===0?it.ystep:0},false);
    const r=v=>Math.round(v*10)/10,X=x=>r(P.sx(x)),Y=y=>r(P.sy(Math.max(V[2],Math.min(V[3],y))));
    let o='<rect class="b-band" x="'+X(a)+'" y="'+Y(V[3])+'" width="'+r(P.sx(b)-P.sx(a))+'" height="'+r(P.sy(V[2])-P.sy(V[3]))+'"/>';
    o+='<line class="n-v" x1="'+X(m)+'" x2="'+X(m)+'" y1="'+Y(0)+'" y2="'+Y(F(m))+'"/>';
    [[a,'a'],[b,'b'],[m,'m']].forEach(([x,t])=>{const y=F(x);
      o+='<circle class="'+(t==='m'?'n-p':y>0?'b-pos':'b-neg')+'" cx="'+X(x)+'" cy="'+Y(y)+'" r="5"/><text class="n-lab" text-anchor="middle" x="'+X(x)+'" y="'+(Y(0)-8)+'">'+t+'</text>';});
    gw.innerHTML=P.svg.replace('</svg>',o+'</svg>');
  };
  const say=(ok,msg)=>{const fb=$('#bfb',ix);fb.hidden=false;fb.className='fb '+(ok?'good':'bad');fb.innerHTML='<span>'+msg+'</span>';};
  const ui=()=>{
    const m=(a+b)/2,fa=F(a),fb=F(b),fm=F(m);
    ix.innerHTML='<div class="bq"><p>Interval ['+fix(a,5)+', '+fix(b,5)+'], width '+fix(b-a,5)+'</p>'+
      '<p>'+fmt('$f(a)$')+' = '+fix(fa,3)+' '+sg(fa)+' · '+fmt('$f(b)$')+' = '+fix(fb,3)+' '+sg(fb)+'</p>'+
      '<p>Midpoint '+fmt('$m$')+' = '+fix(m,5)+', and '+fmt('$f(m)$')+' = '+fix(fm,3)+' '+sg(fm)+'</p></div>'+
      (done?'':'<p class="txt">'+fmt(it.ask||'Which half must contain the root?')+'</p><div class="duo"><button class="btn small ghost" data-h="L">Left half ['+fix(a,4)+', '+fix(m,4)+']</button><button class="btn small ghost" data-h="R">Right half ['+fix(m,4)+', '+fix(b,4)+']</button></div>')+
      '<div class="fb" id="bfb" hidden></div>'+
      (rows.length?'<div class="ntab b3"><span>step</span><span>interval</span><span>width</span>'+rows.map((q,k)=>'<span>'+(k+1)+'</span><span>['+fix(q[0],5)+', '+fix(q[1],5)+']</span><span>'+fix(q[1]-q[0],5)+'</span>').join('')+'</div>':'')+
      '<p class="tiny">Goal: an interval narrower than '+fix(goal,4)+'. Steps so far: '+steps+'.</p>';
    drawG();
  };
  ix.addEventListener('click',e=>{
    const h=e.target.closest('[data-h]'); if(!h||done)return;
    const m=(a+b)/2,fa=F(a),fm=F(m),right=fa*fm<=0?'L':'R';
    if(h.dataset.h!==right){
      const side=h.dataset.h==='L'?['a','m',fa,fm]:['m','b',fm,F(b)];
      return say(false,'Not that half. At '+side[0]+' and '+side[1]+' the function is '+sg(side[2])+' and '+sg(side[3])+'. With the same sign at both ends, the graph does not have to cross the axis in between. Look for the half where the sign <b>changes</b>.');
    }
    if(right==='L')b=m; else a=m; steps++; rows.push([a,b]);
    if(b-a<=goal){done=true;ui();say(true,fmt((it.after||'Done in {n} steps. The root is in [{a}, {b}].').replace(/\{n\}/g,steps).replace(/\{a\}/g,fix(a,5)).replace(/\{b\}/g,fix(b,5))));onChange();}
    else{ui();say(true,'Yes. The sign changes on that half, so the root is in ['+fix(a,5)+', '+fix(b,5)+']. Cut it again.');}
  });
  ui();
  return {kind:'pass',canGo:()=>done};
}

/* ---------- match: tap a card on the left, then the card on the right it goes with ---------- */
function mountMatch(q,ix,onChange){
  const n=q.pairs.length,R=shuffle(q.pairs.map((_,i)=>i));
  let pick=-1,link=Array(n).fill(-1),locked=false,marks=null;
  const draw=()=>{
    const left=q.pairs.map((p,i)=>'<button class="mt'+(pick===i?' on':'')+(link[i]>=0?' done c'+(i%6):'')+(marks?(marks[i]?' is-right':' is-wrong'):'')+'" data-l="'+i+'"'+(locked?' disabled':'')+'><span class="tag">'+(i+1)+'</span><span>'+fmt(p[0])+'</span></button>').join('');
    const right=R.map(j=>{const o=link.indexOf(j);return '<button class="mt'+(o>=0?' done c'+(o%6):'')+'" data-r="'+j+'"'+(locked?' disabled':'')+'>'+(o>=0?'<span class="tag">'+(o+1)+'</span>':'<span class="tag empty"></span>')+'<span>'+fmt(q.pairs[j][1])+'</span></button>';}).join('');
    ix.innerHTML='<p class="tiny">'+esc(q.howto||'Tap a card on the left, then the card on the right that goes with it. Tap a matched card to undo.')+'</p><div class="match"><div class="mcol">'+left+'</div><div class="mcol">'+right+'</div></div>';
  };
  ix.addEventListener('click',e=>{
    if(locked)return;
    const l=e.target.closest('[data-l]'),r=e.target.closest('[data-r]');
    if(l){const i=+l.dataset.l; if(link[i]>=0){link[i]=-1;pick=i;} else pick=pick===i?-1:i;}
    else if(r){const j=+r.dataset.r,o=link.indexOf(j);
      if(pick<0){if(o>=0){link[o]=-1;pick=o;}}
      else{if(o>=0)link[o]=-1; link[pick]=j; pick=-1;} }
    else return;
    draw();onChange();
  });
  draw();
  return {kind:'q',canGo:()=>link.every(v=>v>=0),check:()=>link.every((v,i)=>v===i),
    lock(){locked=true;pick=-1;marks=link.map((v,i)=>v===i);draw();},
    reset(){locked=false;marks=null;pick=-1;link=Array(n).fill(-1);draw();onChange();}};
}

/* ---------- pick: select all that apply ---------- */
function mountPick(q,ix,onChange){
  let sel=new Set(),locked=false;
  ix.innerHTML='<p class="tiny">Select all that apply.</p><div class="opts">'+q.options.map((o,i)=>'<button class="opt chk" data-i="'+i+'" aria-pressed="false"><span class="box"></span><span>'+fmt(o)+'</span></button>').join('')+'</div>';
  const all=()=>ix.querySelectorAll('.opt');
  ix.addEventListener('click',e=>{const b=e.target.closest('.opt');if(!b||locked)return;const i=+b.dataset.i;sel.has(i)?sel.delete(i):sel.add(i);b.setAttribute('aria-pressed',sel.has(i));onChange();});
  const want=new Set(q.answers);
  return {kind:'q',canGo:()=>sel.size>0,check:()=>sel.size===want.size&&[...sel].every(i=>want.has(i)),
    lock(reveal){locked=true;all().forEach((x,i)=>{x.disabled=true;
      if(sel.has(i))x.classList.add(want.has(i)?'is-right':'is-wrong'); else if(want.has(i)&&reveal)x.classList.add('is-miss');});},
    reset(){locked=false;sel=new Set();all().forEach(x=>{x.disabled=false;x.className='opt chk';x.setAttribute('aria-pressed','false');});onChange();}};
}

/* ---------- MVT explorer: slide c until the tangent is parallel to the secant ---------- */
function mountMVT(it,ix,onChange,host){
  const F=fn(it.fn),D=it.dfn?fn(it.dfn):(x=>numDeriv(F,x)),a=it.a,b=it.b,W=it.window,cs=it.cs||[],tol=it.tol||(b-a)/60;
  const m=(F(b)-F(a))/(b-a),found=new Set(),v=it.v||'c';
  const gw=document.createElement('div');gw.className='gwrap gw-s';host.insertBefore(gw,ix);
  ix.innerHTML='<label class="slide-l" for="mc">'+fmt(it.pickText||'Drag to move the point $'+v+'$')+'</label><input type="range" id="mc" min="'+(a+(b-a)/800)+'" max="'+(b-(b-a)/800)+'" step="'+((b-a)/800)+'" value="'+(it.start==null?a+(b-a)*0.12:it.start)+'">'+
    '<div class="read" id="mr"></div><div class="goals" id="mg"></div><div class="fb" id="mfb" hidden></div>';
  const sl=$('#mc',ix);
  const draw=()=>{
    const c=+sl.value,d=D(c),hit=cs.findIndex(k=>Math.abs(k-c)<=tol),P=plot({window:W,pieces:[{expr:it.fn,from:a,to:b}],dots:[[a,F(a)],[b,F(b)]],xstep:it.xstep,ystep:it.ystep,autoTicks:it.autoTicks},false);
    const r=v=>Math.round(Math.max(-9999,Math.min(9999,v))*10)/10,X=x=>r(P.sx(x)),Y=y=>r(P.sy(y)),cx=hit>=0?cs[hit]:c,cy=F(cx),dd=hit>=0?m:d;
    let o='<g clip-path="url(#'+P.clip+')"><line class="g-sec" x1="'+X(W[0])+'" y1="'+Y(F(a)+m*(W[0]-a))+'" x2="'+X(W[1])+'" y2="'+Y(F(a)+m*(W[1]-a))+'"/>'+
      '<line class="n-t'+(hit>=0?' par':'')+'" x1="'+X(W[0])+'" y1="'+Y(cy+dd*(W[0]-cx))+'" x2="'+X(W[1])+'" y2="'+Y(cy+dd*(W[1]-cx))+'"/>'+
      '<line class="n-v" x1="'+X(cx)+'" x2="'+X(cx)+'" y1="'+Y(Math.max(W[2],Math.min(W[3],0)))+'" y2="'+Y(cy)+'"/></g>';
    [...found].forEach(k=>{o+='<circle class="mv-f" cx="'+X(cs[k])+'" cy="'+Y(F(cs[k]))+'" r="5"/>';});
    o+='<circle class="n-p'+(hit>=0?' par':'')+'" cx="'+X(cx)+'" cy="'+Y(cy)+'" r="5.5"/>';
    o+='<text class="n-lab" text-anchor="middle" x="'+X(a)+'" y="'+(Y(Math.max(W[2],Math.min(W[3],0)))+15)+'">a</text><text class="n-lab" text-anchor="middle" x="'+X(b)+'" y="'+(Y(Math.max(W[2],Math.min(W[3],0)))+15)+'">b</text>';
    gw.innerHTML=P.svg.replace('</svg>',o+'</svg>');
    $('#mr',ix).innerHTML='<span>'+esc(it.secLabel||'Secant slope')+' <b class="sec">'+fix(m,3)+'</b></span><span>'+fmt('$f\'('+v+')$')+' <b>'+fix(dd,3)+'</b></span>';
    if(hit>=0&&!found.has(hit)){found.add(hit);
      const fb=$('#mfb',ix);fb.hidden=false;fb.className='fb good';
      fb.innerHTML='<span>'+fmt((found.size===cs.length?(it.after||'Parallel at $'+v+'$ ≈ {c}. You found them all.'):(it.found||'Parallel at $'+v+'$ ≈ {c}. There is another one. Keep looking.')).replace(/\{c\}/g,fix(cs[hit],4)))+'</span>';
      if(found.size===cs.length)onChange(); }
    $('#mg',ix).innerHTML=cs.map((k,i)=>'<span class="goal'+(found.has(i)?' on':'')+'">'+(found.has(i)?esc(v)+' ≈ '+fix(k,3)+' ✓':'Find '+esc(v)+(cs.length>1?' #'+(i+1):''))+'</span>').join('');
  };
  sl.addEventListener('input',draw);draw();
  return {kind:'pass',canGo:()=>found.size===cs.length};
}

/* ---------- linearization explorer: zoom until the curve is a line, or wander off and re-center ---------- */
function mountLinear(it,ix,onChange,host){
  const F=fn(it.fn),D=it.dfn?fn(it.dfn):(x=>numDeriv(F,x)),W0=it.window,mode=it.goal||'zoom';
  let a=it.a,zoom=1,x=it.x0==null?it.a:it.x0,done=false,sawFar=false,moved=false;
  const gw=document.createElement('div');gw.className='gwrap gw-s';host.insertBefore(gw,ix);
  const L=t=>F(a)+D(a)*(t-a);
  const view=()=>{if(zoom===1)return W0;const w=(W0[1]-W0[0])/zoom,h=(W0[3]-W0[2])/zoom,y=F(a);return [a-w/2,a+w/2,y-h/2,y+h/2];};
  const say=(ok,msg)=>{const fb=$('#lfb',ix);fb.hidden=false;fb.className='fb '+(ok?'good':'bad');fb.innerHTML='<span>'+fmt(msg)+'</span>';};
  const finish=msg=>{if(!done){done=true;say(true,msg);onChange();}};
  const draw=()=>{
    const V=view(),P=plot({window:V,pieces:[{expr:it.fn,from:V[0],to:V[1]}],autoTicks:true,xstep:zoom===1?it.xstep:0,ystep:zoom===1?it.ystep:0},false);
    const r=v=>Math.round(Math.max(-9999,Math.min(9999,v))*10)/10,X=t=>r(P.sx(t)),Y=t=>r(P.sy(t));
    let o='<g clip-path="url(#'+P.clip+')"><line class="g-lin" x1="'+X(V[0])+'" y1="'+Y(L(V[0]))+'" x2="'+X(V[1])+'" y2="'+Y(L(V[1]))+'"/>';
    if(mode!=='zoom')o+='<line class="l-err" x1="'+X(x)+'" x2="'+X(x)+'" y1="'+Y(F(x))+'" y2="'+Y(L(x))+'"/><circle class="l-on" cx="'+X(x)+'" cy="'+Y(L(x))+'" r="4.5"/><circle class="n-p" cx="'+X(x)+'" cy="'+Y(F(x))+'" r="4.5"/>';
    o+='</g><circle class="l-a" cx="'+X(a)+'" cy="'+Y(F(a))+'" r="5.5"/>';
    gw.innerHTML=P.svg.replace('</svg>',o+'</svg>');
    if(mode==='zoom'){$('#lz',ix).textContent='Zoom ×'+zoom; $('#zout',ix).disabled=zoom===1;}
    else{const e=Math.abs(F(x)-L(x));
      $('#lr',ix).innerHTML='<span>'+fmt('$x$')+' = <b>'+fix(x,3)+'</b></span><span>'+fmt('$f(x)$')+' = <b>'+fix(F(x),5)+'</b></span><span>'+fmt('$L(x)$')+' = <b class="lin">'+fix(L(x),5)+'</b></span><span>error = <b class="'+(it.err&&e>=it.err?'bad':'')+'">'+fix(e,5)+'</b></span>';}
  };
  if(mode==='zoom'){
    ix.innerHTML='<div class="row nrow"><button class="btn small" id="zin">Zoom in +</button><button class="btn small ghost" id="zout">Zoom out −</button><span class="pts" id="lz"></span></div><div class="fb" id="lfb" hidden></div>';
    $('#zin',ix).onclick=()=>{zoom=Math.min(zoom*4,1024);draw();if(zoom>=(it.zoomGoal||16))finish(it.after||'Zoomed in this far, the curve and its tangent line look the same.');};
    $('#zout',ix).onclick=()=>{zoom=Math.max(zoom/4,1);draw();};
  }else{
    const [lo,hi]=it.range||[W0[0],W0[1]];
    ix.innerHTML='<label class="slide-l" for="lx">'+fmt(it.pickText||'Drag to move $x$')+'</label><input type="range" id="lx" min="'+lo+'" max="'+hi+'" step="'+((hi-lo)/1000)+'" value="'+x+'"><div class="read lread" id="lr"></div>'+
      (it.recenter?'<button class="btn small ghost" id="lre">'+fmt('New linearization at this $x$')+'</button>':'')+'<div class="fb" id="lfb" hidden></div>';
    $('#lx',ix).addEventListener('input',e=>{x=+e.target.value;moved=true;
      if(it.target!=null&&Math.abs(x-it.target)<=(it.ttol||(hi-lo)/200)){x=it.target;e.target.value=x;}
      draw();
      const er=Math.abs(F(x)-L(x));
      if(mode==='target'&&x===it.target)finish(it.after||'');
      if(mode==='far'&&it.err&&er>=it.err&&!sawFar){sawFar=true;say(false,it.farMsg||'Too far: the error is now bigger than '+it.err+'. Tap the **New linearization** button to fix it.');}
    });
    if($('#lre',ix))$('#lre',ix).onclick=()=>{if(!moved)return;a=x;draw();
      if(mode==='far'&&sawFar)finish(it.after||'New tangent line, new point. Near here the error is tiny again.');};
  }
  draw();
  return {kind:'pass',canGo:()=>done};
}

/* ---------- differentials: dx along, dy up to the tangent, Δy up to the curve ---------- */
function mountDiff(it,ix,onChange,host){
  const F=fn(it.fn),D=it.dfn?fn(it.dfn):(x=>numDeriv(F,x)),a=it.a,W=it.window,[lo,hi]=it.range||[0.05,(W[1]-a)*0.9];
  let dx=it.start||hi*0.8,phase='id',swap=Math.random()<0.5,done=false;
  const gw=document.createElement('div');gw.className='gwrap gw-s';host.insertBefore(gw,ix);
  const say=(ok,msg)=>{const fb=$('#dfb',ix);fb.hidden=false;fb.className='fb '+(ok?'good':'bad');fb.innerHTML='<span>'+fmt(msg)+'</span>';};
  const draw=()=>{
    const P=plot({window:W,pieces:[{expr:it.fn,from:W[0],to:W[1]}],xstep:it.xstep,ystep:it.ystep,autoTicks:it.autoTicks},false);
    const r=v=>Math.round(v*10)/10,X=t=>r(P.sx(t)),Y=t=>r(P.sy(t)),y0=F(a),d=D(a),x1=a+dx,dy=d*dx,Dy=F(x1)-y0;
    const lab=(t,cls)=>phase==='id'?(cls==='dy'?(swap?'B':'A'):(swap?'A':'B')):(cls==='dy'?'dy':'Δy');
    let o='<g clip-path="url(#'+P.clip+')"><line class="g-lin" x1="'+X(W[0])+'" y1="'+Y(y0+d*(W[0]-a))+'" x2="'+X(W[1])+'" y2="'+Y(y0+d*(W[1]-a))+'"/>'+
      '<line class="d-dx" x1="'+X(a)+'" x2="'+X(x1)+'" y1="'+Y(y0)+'" y2="'+Y(y0)+'"/>'+
      '<line class="d-dy'+(phase==='id'?' q':'')+'" x1="'+X(x1)+'" x2="'+X(x1)+'" y1="'+Y(y0)+'" y2="'+Y(y0+dy)+'"/>'+
      '<line class="d-Dy'+(phase==='id'?' q':'')+'" x1="'+(X(x1)+7)+'" x2="'+(X(x1)+7)+'" y1="'+Y(y0)+'" y2="'+Y(y0+Dy)+'"/>'+
      '<line class="n-v" x1="'+(X(x1)+7)+'" x2="'+X(x1)+'" y1="'+Y(y0+Dy)+'" y2="'+Y(y0+Dy)+'"/></g>'+
      '<circle class="l-a" cx="'+X(a)+'" cy="'+Y(y0)+'" r="5"/><circle class="n-p" cx="'+X(x1)+'" cy="'+Y(F(x1))+'" r="4"/><circle class="l-on" cx="'+X(x1)+'" cy="'+Y(y0+dy)+'" r="4"/>'+
      '<text class="d-lab" text-anchor="middle" x="'+r((X(a)+X(x1))/2)+'" y="'+(Y(y0)+15)+'">dx</text>'+
      '<text class="d-lab'+(phase==='id'?'':' dy')+'" text-anchor="end" x="'+(X(x1)-5)+'" y="'+r(Y(y0+dy/2)+4)+'">'+lab(0,'dy')+'</text>'+
      '<text class="d-lab'+(phase==='id'?'':' Dy')+'" text-anchor="start" x="'+(X(x1)+12)+'" y="'+r(Y(y0+Dy/2)+4)+'">'+lab(0,'Dy')+'</text>';
    gw.innerHTML=P.svg.replace('</svg>',o+'</svg>');
    $('#dr',ix).innerHTML='<span>dx = <b>'+fix(dx,3)+'</b></span>'+(phase==='id'?'':'<span>dy = <b class="lin">'+fix(dy,4)+'</b></span><span>Δy = <b class="dDy">'+fix(Dy,4)+'</b></span><span>gap = <b>'+fix(Math.abs(Dy-dy),4)+'</b></span>');
  };
  const ui=()=>{
    ix.innerHTML='<label class="slide-l" for="ddx">'+fmt(phase==='id'?'Drag to choose $dx$':'Drag $dx$ toward 0')+'</label><input type="range" id="ddx" min="'+lo+'" max="'+hi+'" step="'+((hi-lo)/500)+'" value="'+dx+'">'+
      '<div class="read lread" id="dr"></div>'+
      (phase==='id'?'<p class="txt">'+fmt(it.ask||'Two vertical segments, A and B. One goes up to the **tangent line**, the other up to the **curve**. Which one is $dy$?')+'</p><div class="duo"><button class="btn small ghost" data-s="A">A is dy</button><button class="btn small ghost" data-s="B">B is dy</button></div>':
       '<p class="txt">'+fmt(it.shrink||'Now make $dx$ small. Drag until $dy$ and $Δy$ are within {g} of each other.').replace('{g}',it.agree||0.01)+'</p>')+
      '<div class="fb" id="dfb" hidden></div>';
    $('#ddx',ix).addEventListener('input',e=>{dx=+e.target.value;draw();
      if(phase==='shrink'&&!done&&Math.abs((F(a+dx)-F(a))-D(a)*dx)<=(it.agree||0.01)){done=true;say(true,it.after||'Close enough: for small $dx$, $dy$ is a great stand-in for $Δy$, and it is much easier to compute.');onChange();}});
    ix.querySelectorAll('[data-s]').forEach(bt=>bt.onclick=()=>{
      const right=(bt.dataset.s==='A')!==swap;
      if(!right)return say(false,'Not that one. $dy$ = $f\'(x)dx$ is the rise along the **tangent line**. Find the segment that ends on the straight line.');
      phase='shrink';ui();say(true,'Yes. $dy$ rises to the tangent line; $Δy$ rises to the curve, the real change in $f$.');});
    draw();
  };
  ui();
  return {kind:'pass',canGo:()=>done};
}

/* ---------- calculator: always one tap away in lessons and drills ---------- */
const CALC={toks:[],ans:0,deg:false,open:false,out:''};
const CKEYS=[['sin','sin('],['cos','cos('],['tan','tan('],['ln','ln('],['√','sqrt('],['^','^'],
  ['7','7'],['8','8'],['9','9'],['(','('],[')',')'],['÷','/'],
  ['4','4'],['5','5'],['6','6'],['π','pi'],['e','e'],['×','*'],
  ['1','1'],['2','2'],['3','3'],['x²','^2'],['ANS','ans'],['−','-'],
  ['0','0'],['.','.'],['⌫','back'],['AC','clear'],['=','eq'],['+','+']];
function calcCode(){
  let c='',prevVal=false;
  for(const t of CALC.toks){
    const isNum=/^[0-9.]$/.test(t),startsVal=isNum||/^(pi|e|ans|\(|[a-z]+\()$/.test(t);
    if(startsVal&&prevVal&&!(isNum&&/[0-9.]$/.test(c)))c+='*';
    if(t==='pi')c+='pi'; else if(t==='e')c+='(exp(1))'; else if(t==='ans')c+='('+CALC.ans+')';
    else if(/^(sin|cos|tan)\($/.test(t)&&CALC.deg)c+=t.replace('(','d(');
    else c+=t;
    prevVal=isNum||t===')'||t==='pi'||t==='e'||t==='ans'||t==='^2';
  }
  return c.replace(/sqrt\(/g,'sqrt(');
}
function calcPanel(){
  let el=$('#calc'); if(!el){el=document.createElement('div');el.id='calc';el.className='calc';app.appendChild(el);}
  if(!CALC.open){el.hidden=true;return;} el.hidden=false;
  const disp=CALC.toks.map(t=>({'pi':'π','sqrt(':'√(','*':'×','/':'÷','-':'−','^2':'²','ans':'ANS','e':'e'}[t]||t)).join('')||'0';
  el.innerHTML='<div class="calc-h"><button class="calc-m" data-c="mode">'+(CALC.deg?'DEG':'RAD')+'</button><span class="kick">Calculator</span><button class="calc-x" data-c="close" aria-label="Close calculator">✕</button></div>'+
    '<div class="calc-d"><div class="calc-e">'+esc(disp)+'</div><div class="calc-o">'+esc(CALC.out)+(CALC.out[0]==='='?'<button class="calc-use" data-c="use" aria-label="Put this number in the answer box">Use ↓</button>':'')+'</div></div>'+
    '<div class="calc-k">'+CKEYS.map(([l,c])=>'<button data-c="'+esc(c)+'" class="'+(c==='eq'?'eq':/^[0-9.]$/.test(c)?'n':'')+'">'+l+'</button>').join('')+'</div>';
}
function calcPress(c){
  if(c==='close'){CALC.open=false;return calcPanel();}
  if(c==='use'){if(SINK){SINK(useStr(CALC.ans));toast('Put '+neg(useStr(CALC.ans))+' in the answer box');}else toast('There is no number box on this screen');return;}
  if(c==='mode'){CALC.deg=!CALC.deg;}
  else if(c==='clear'){CALC.toks=[];CALC.out='';}
  else if(c==='back')CALC.toks.pop();
  else if(c==='eq'){
    try{const v=compile(calcCode())(0); if(!Number.isFinite(v))throw Error('undefined');
      CALC.ans=v;CALC.out='= '+neg(String(+v.toPrecision(10)));}catch(e){CALC.out='Can’t compute that';}
  }else{ if(CALC.out&&CALC.out[0]==='='&&/^[-+*/^]|\^2$/.test(c))CALC.toks=['ans']; else if(CALC.out&&CALC.out[0]==='=')CALC.toks=[];
    CALC.out=''; CALC.toks.push(c); }
  calcPanel();
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-calc]')){CALC.open=!CALC.open;calcPanel();return;}
  const k=e.target.closest('#calc [data-c]'); if(k)calcPress(k.dataset.c);
});
const calcBtn=()=>(BACK?'<button class="calc-b stuck-b" data-stuck aria-label="I don’t understand">Stuck?</button>':'')+(DECK&&DECK.calculator===false?'':'<button class="calc-b" data-calc aria-label="Calculator">Calc</button>');

/* ---------- the map (home screen) ---------- */
const MARK={review:'↺',extra:'★',boss:'♛',start:'GO'};
const KIND={main:'Level',review:'Review',extra:'Extra',boss:'Boss',start:'Start'};
/* (the map character is now the student's chosen avatar; see avatars.js) */
const HERO_OLD='<svg viewBox="0 0 30 34" aria-hidden="true"><ellipse cx="15" cy="31.5" rx="9" ry="2.2" style="fill:var(--ink);opacity:.25"/><rect x="5" y="9" width="20" height="21" rx="9" style="fill:var(--gold);stroke:var(--ink);stroke-width:2"/><path d="M4 13 Q15 -3 26 13 Z" style="fill:var(--curve);stroke:var(--ink);stroke-width:2;stroke-linejoin:round"/><circle cx="11" cy="19" r="2" style="fill:var(--ink)"/><circle cx="19" cy="19" r="2" style="fill:var(--ink)"/></svg>';
const edgesOf=n=>n.from||n.requires||[];
function route(a,b){ // shortest way along the drawn roads
  const adj={}; MAP.nodes.forEach(n=>edgesOf(n).forEach(m=>{(adj[n.id]=adj[n.id]||[]).push(m);(adj[m]=adj[m]||[]).push(n.id);}));
  const prev={},q=[a]; prev[a]=null;
  while(q.length){const c=q.shift(); if(c===b)break; (adj[c]||[]).forEach(x=>{if(!(x in prev)){prev[x]=c;q.push(x);}});}
  if(!(b in prev))return null; const p=[]; for(let c=b;c!=null;c=prev[c])p.unshift(c); return p;
}
let walking=false;
function home(){
  rollDay(); walking=false; CUR={where:'the '+MAP.title+' map'};
  const H=MAP.height,lvl={}; let num=0;
  MAP.nodes.forEach(n=>{if(n.kind==='main')lvl[n.id]=++num;});
  if(!nodeById(S.pos[MAP.id]))S.pos[MAP.id]=MAP.nodes[0].id;
  let svg='<svg class="roads" viewBox="0 0 100 '+H+'" aria-hidden="true">';
  (MAP.regions||[]).forEach(r=>{svg+='<rect class="region" x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+'" rx="4"/><text class="region-t" x="'+(r.x+3)+'" y="'+(r.y+5.5)+'">'+esc(r.label)+'</text>';});
  MAP.nodes.forEach(n=>edgesOf(n).forEach(id=>{const m=nodeById(id); if(!m)return; const side=n.kind==='review'||n.kind==='extra';
    svg+='<line class="road'+(side?' side':nodeCleared(m)?' open':'')+'" x1="'+m.x+'" y1="'+m.y+'" x2="'+n.x+'" y2="'+n.y+'"/>';}));
  svg+='</svg>';
  /* one pip per part of a stop (each lesson, then each drill), filled once that part is done, so the map shows
     what has been finished even before the whole stop is cleared */
  const parts=n=>{const d=n.deck&&DECKS[n.deck];if(!d||d.error)return null;
    return lessonsOf(d).map(l=>({lesson:true,done:lp(d,l.id).done})).concat(drillKinds(d).map(k=>({lesson:false,done:drillPassed(d,k)})));};
  const tiles=MAP.nodes.map(n=>{const open=nodeOpen(n),done=nodeCleared(n)&&n.kind!=='start',P=n.kind==='start'?null:parts(n);
    const nd=P?P.filter(x=>x.done).length:0,ld=P&&P.some(x=>x.lesson)&&P.filter(x=>x.lesson).every(x=>x.done);
    const pips=P&&P.length?'<span class="npips" aria-hidden="true">'+P.map(x=>'<i class="'+(x.lesson?'l':'d')+(x.done?' on':'')+'"></i>').join('')+'</span>':'';
    const say=done?', cleared':P&&nd?(ld?', lesson done':'')+', '+nd+' of '+P.length+' parts done':'';
    return '<button class="node k-'+n.kind+(open?'':' locked')+(done?' done':nd?' started':'')+ACCT.dueDot(MAP,n)+'" data-n="'+n.id+'" style="left:'+n.x+'%;top:'+(100*n.y/H)+'%" aria-label="'+esc(n.title)+(open?'':', locked')+say+'"><span class="sq">'+(n.kind==='main'?lvl[n.id]:MARK[n.kind])+'</span>'+pips+'<span class="nl">'+esc(n.label||n.title)+'</span></button>';}).join('');
  const left=RULES.streak-S.streak;
  screen({
    top:'<header class="hud"><div class="hud-a"><div><p class="eyebrow">'+esc(MAP.course)+' · World '+MAP.world+'</p><h1>'+esc(MAP.title)+'</h1></div><div class="hud-r"><div class="hud-p"><b>'+S.points+'</b><span class="kick">game points</span></div>'+(BACK?'<button class="me-b" data-me aria-label="Your account">'+avatarSVG(ACCT.avatar())+'</button>':'<button class="code-b'+(S.sid==null?' need':'')+'" data-appcode>App code</button>')+'</div></div>'+
      '<nav class="worlds" aria-label="Worlds">'+WORLDS.map(w=>'<button class="wt'+(w===MAP?' on':'')+'" data-world="'+w.id+'" aria-pressed="'+(w===MAP)+'"><b>'+w.world+'</b><span>'+esc(w.short||w.title)+'</span></button>').join('')+'</nav>'+
      '<div class="hud-b">'+pips()+'<span class="tiny">'+left+' more new '+(left===1?'answer':'answers')+' for a play</span><button class="mb" data-go="game">Match Board'+(S.plays?' · '+S.plays:'')+'</button></div></header>',
    body:(S.preview?'<p class="banner">Preview mode is on. Every stop is open and nothing is recorded.</p>':'')+
      '<div class="map" style="aspect-ratio:100/'+H+'">'+svg+tiles+'<div class="hero-ch" id="ch">'+avatarSVG(ACCT.avatar(),'av hero')+'</div></div>'+
      (isInstructor()?'<p class="tiny"><button class="link" data-go="test">Instructor: deck test</button> · <a class="link" href="'+(BACK?'instructor.html':'codes.html')+'">'+(BACK?'Instructor page':'Code decoder')+'</a></p>':''),
    foot:'<div class="stop" id="stop"></div>'});
  const ch=$('#ch');
  const place=n=>{ch.style.left=n.x+'%';ch.style.top=(100*n.y/H)+'%';};
  /* the class rhythm: the lesson and the theory set before class, practice after it */
  const WHEN={lesson:'Before class',theory:'Before class',practice:'After class'};
  const act=(to,name,status,off,when)=>'<button class="act" data-go="'+to+'"'+(off?' disabled':'')+'>'+(when?'<i class="when'+(when==='After class'?' aft':'')+'">'+when+'</i>':'')+'<b>'+esc(name)+'</b><span>'+status+'</span></button>';
  const stopHTML=n=>{
    const open=nodeOpen(n),d=n.deck?DECKS[n.deck]:null;
    let h='<div class="stop-h"><span class="badge k-'+n.kind+'">'+(n.kind==='main'?'Level '+lvl[n.id]:KIND[n.kind])+'</span><h2>'+esc(n.title)+'</h2>'+(nodeCleared(n)&&n.kind!=='start'?'<span class="clr">Cleared ✓</span>':'')+(n.kind!=='start'?'<button class="stop-x" data-min aria-label="Hide or show this panel" title="Hide or show this panel"><span></span></button>':'')+'</div>';
    if(n.blurb)h+='<p class="tiny">'+esc(n.blurb)+'</p>';
    h+=ACCT.dueHTML(MAP,n);
    if(n.kind==='start')return h;
    if(!open)return h+'<p class="note">Locked. Clear '+(n.requires||[]).map(nodeById).filter(r=>r&&!nodeCleared(r)).map(r=>r.title).join(' and ')+' first.</p>';
    if(!n.deck)return h+'<p class="note">Coming soon. This stop is still being built.</p>';
    if(!d||d.error)return h+'<p class="note bad">'+esc(d?d.error:'Deck not loaded')+'</p>';
    const p=ds(d.id),L=lessonsOf(d); let a='';
    const dAct=k=>{const dr=d.drills[k],M=drillMastery(d,k),ps=drillPassed(d,k),run=(p.run||{})[k];
      const live=run&&run.v===3&&!run.over,qn=dr.questions.length,ss=Math.min(dr.setSize||RULES.poolSet,qn);
      const st=dr.mode==='all'?(ps?'Done ✓':live?'In progress · '+(run.ids.length-run.i)+' left':'All '+qn+' required')
        :dr.mode==='pool'?(M.mastered?'Mastered ★':ps?'Passed ✓'+(M.n?' · '+M.ok+'/'+M.n+' recent':''):live?'In progress · '+run.i+' of '+run.ids.length+' done':ss+' questions · '+Math.round(100*RULES.passPct)+'% to pass')
        :M.mastered?'Mastered ★':ps?'Passed ✓'+(M.n?' · '+M.ok+'/'+M.n+' recent':''):live?'In progress · question '+(run.i+1):dr.exam?'Finish it to pass':dr.stages?'3 in a row skips ahead':RULES.passRun+' in a row to pass';
      a+=act('drill:'+k,dr.title,st,false,WHEN[k]);};
    L.forEach((l,i)=>{const st=lp(d,l.id);
      const pre=(d.lessonOptional?'Optional · ':'')+(L.length>1&&l.title?l.title+' · ':'');
      const sug=!st.done&&!st.at&&(i>0&&!lp(d,L[i-1].id).done?'best after '+lname(d,i-1):(l.needs||[]).some(k=>d.drills[k]&&!drillPassed(d,k))?'best after '+(l.needs||[]).map(k=>d.drills[k]?d.drills[k].title:k).join(' and '):'');
      a+=act('lesson:'+l.id,lname(d,i),pre+(st.done?'done ✓':st.at>0?'step '+(st.at+1)+' of '+l.slides.length:sug||l.slides.length+' steps'),false,WHEN.lesson);
      drillKinds(d).filter(k=>d.drills[k].after===l.id).forEach(dAct);});
    drillKinds(d).filter(k=>!d.drills[k].after||!L.some(l=>l.id===d.drills[k].after)).forEach(dAct);
    return h+'<div class="acts">'+a+'</div><button class="look-b" data-look>Look up formulas and words</button>'+(isInstructor()?'<p class="tiny"><button class="link" data-go="key">Answer key: every question at a glance</button></p>':'')+ACCT.codeHTML(MAP,n);
  };
  const select=id=>{
    const n=nodeById(id),d=n.deck?DECKS[n.deck]:null; S.pos[MAP.id]=id; save(); DECK=d&&!d.error?d:null;
    $('#stop').innerHTML=stopHTML(n); $('#stop').classList.remove('min');
    app.querySelectorAll('.node').forEach(b=>b.classList.toggle('here',b.dataset.n===id));
  };
  /* the little arrow tucks the panel away so the map is easier to see; tapping any stop brings it back */
  $('#stop').addEventListener('click',e=>{if(e.target.closest('[data-min]'))$('#stop').classList.toggle('min');});
  $('.map').onclick=e=>{
    const b=e.target.closest('.node'); if(!b||walking)return;
    const id=b.dataset.n,n=nodeById(id); if(id===S.pos[MAP.id]){$('#stop').classList.remove('min');return;}
    if(!nodeOpen(n)){$('#stop').innerHTML=stopHTML(n);toast('Locked for now');return;}
    const path=route(S.pos[MAP.id],id),still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!path||path.length<2||still){place(n);return select(id);}
    const pts=path.map(nodeById); let seg=0,t0=null; walking=true; ch.classList.add('walk');
    const step=ts=>{
      if(!document.body.contains(ch)){walking=false;return;}
      if(t0==null)t0=ts;
      const a=pts[seg],c=pts[seg+1],len=Math.hypot(c.x-a.x,c.y-a.y)||1,f=Math.min(1,(ts-t0)*RULES.walkSpeed/1000/len);
      ch.style.left=(a.x+(c.x-a.x)*f)+'%';ch.style.top=(100*(a.y+(c.y-a.y)*f)/H)+'%';
      if(f>=1){seg++;t0=ts;
        if(seg>=pts.length-1){walking=false;ch.classList.remove('walk');select(id);ch.scrollIntoView({block:'nearest',behavior:'smooth'});return;}}
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  place(nodeById(S.pos[MAP.id])); select(S.pos[MAP.id]); ch.scrollIntoView({block:'center'});
}

/* ---------- what comes next: the Continue button at the end of a lesson or a set ---------- */
/* the parts of a stop in the order the stop panel lists them */
function actsOf(d){
  const L=lessonsOf(d),K=drillKinds(d),out=[],dr=k=>out.push({to:'drill:'+k,name:d.drills[k].title,done:drillPassed(d,k),after:k==='practice'});
  L.forEach((l,i)=>{out.push({to:'lesson:'+l.id,name:lname(d,i)+(L.length>1&&l.title?': '+l.title:''),done:lp(d,l.id).done});K.filter(k=>d.drills[k].after===l.id).forEach(dr);});
  K.filter(k=>!L.some(l=>l.id===d.drills[k].after)).forEach(dr); return out;
}
/* the next stop on the main path that is not cleared yet: later in this world, then earlier, then the next worlds */
function nextStop(){
  const ok=n=>(n.kind==='main'||n.kind==='boss')&&n.deck&&DECKS[n.deck]&&!DECKS[n.deck].error,by=(a,b)=>a.y-b.y||a.x-b.x;
  const here=nodeById(S.pos[MAP.id]),L=MAP.nodes.filter(ok).sort(by),pos=n=>here?by(n,here):1;
  const pick=L.find(n=>pos(n)>0&&!nodeCleared(n))||L.find(n=>n!==here&&!nodeCleared(n));
  if(pick)return {map:MAP,node:pick};
  for(const w of WORLDS.slice(WORLDS.indexOf(MAP)+1)){const n=w.nodes.filter(ok).sort(by).find(x=>!nodeCleared(x));if(n)return {map:w,node:n};}
  return null;
}
/* after finishing "to" (like "lesson:main"): the next unfinished part of this stop, or else the next stop */
function nextUp(to){
  const A=actsOf(DECK),i=A.findIndex(a=>a.to===to),a=A.slice(i+1).find(x=>!x.done)||(S.preview?null:A.slice(0,Math.max(i,0)).find(x=>!x.done)),st=nextStop();
  const stop=st&&{go(){MAP=st.map;S.world=MAP.id;S.pos[MAP.id]=st.node.id;save();DECK=DECKS[st.node.deck];const B=actsOf(DECK);go((B.find(x=>!x.done)||B[0]).to);},name:(st.map!==MAP?'World '+st.map.world+': ':'')+st.node.title,stop:true};
  return {main:a?{go(){go(a.to);},name:a.name,after:a.after}:stop,stop:a?stop:null};
}
const contBtn=N=>N.main?'<button class="btn cont" data-cont="main"><span>Continue</span><small>'+esc(N.main.name)+'</small></button>':'<button class="btn" data-go="home">Back to the map</button>';
const stopLink=N=>N.main&&N.main.after&&N.stop?'<p class="tiny">Practice is your after-class work. Do it now, or <button class="link" data-cont="stop">go on to '+esc(N.stop.name)+'</button>.</p>':'';
const wireCont=N=>app.querySelectorAll('[data-cont]').forEach(b=>{b.onclick=()=>N[b.dataset.cont].go();});

/* ---------- lesson ---------- */
/* The lesson remembers where the student is (also after leaving by accident). ‹ and › move freely:
   nothing is locked, but a lesson earns its game play only once every step has been done. */
const arrows=(prevOff,nextOff,nextLabel)=>[
  '<button class="btn ghost arrow" id="prev" aria-label="Previous"'+(prevOff?' disabled':'')+'>‹</button>',
  '<button class="btn ghost arrow" id="nextb" aria-label="'+(nextLabel||'Next')+'"'+(nextOff?' disabled':'')+'>›</button>'];
function lesson(id){
  const L=lessonsOf(DECK),li=L.findIndex(l=>l.id===id),k=li<0?0:li,LS=L[k];
  if(!LS)return home();
  const slides=LS.slides,p=lp(DECK,LS.id); let i=Math.max(0,Math.min(p.at||0,slides.length-1)); CTX='lesson';
  const mark=sl=>{if(!S.preview&&!p.ok.includes(sl.id)){p.ok.push(sl.id);save();}};
  const show=()=>{
    const sl=slides[i],last=i===slides.length-1; p.at=i; save();
    AREA='lesson:'+LS.id; CUR={deck:DECK.id,qid:sl.id,where:DECK.title+' · '+lname(DECK,k)+(L.length>1&&LS.title?' ('+LS.title+')':'')+', step '+(i+1),text:plain(sl.title||sl.text)};
    const [pv,nx]=arrows(i===0,last,'Skip to the next step');
    screen({top:bar(lname(DECK,k)+' · step '+(i+1)+' of '+slides.length,100*i/slides.length,calcBtn()),
      body:'<article class="item"></article><div class="fb" hidden></div>',
      foot:pv+'<button class="btn" id="go">Continue</button>'+nx});
    const goB=$('#go'),fb=$('.fb'); let phase='answer',C=null;
    const upd=()=>{ if(!C)return;
      goB.textContent=C.kind==='pass'||phase==='right'?(last?'Finish lesson':'Continue'):phase==='wrong'?'Try again':'Check';
      goB.disabled=phase==='answer'&&!C.canGo(); };
    C=mountItem(sl,$('.item'),upd); upd();
    const next=()=>{
      if(last){ const before=deckCleared(DECK),miss=slides.filter(s=>!p.ok.includes(s.id)).length; let won=false;
        p.at=0;
        if(!S.preview){p.done=true;if(!miss&&!p.played){p.played=true;won=awardPlay();}ACCT.done('lesson',LS.id);}
        save();
        const N=nextUp('lesson:'+LS.id);
        screen({top:bar(lname(DECK,k),100),
          body:'<div class="done"><p class="eyebrow">'+esc(DECK.title)+'</p><h2>'+(S.preview?'End of lesson (preview)':'Lesson done ✓')+'</h2>'+
            (!S.preview&&!before&&deckCleared(DECK)?'<p class="verdict">Stop cleared!</p>':'')+
            (S.preview?'':miss?'<p class="txt">You skipped '+miss+(miss===1?' step':' steps')+'. Finish '+(miss===1?'it':'them')+' for a game play. <button class="link" data-go="lesson:'+LS.id+'">Go back to the lesson</button></p>':won?'<p class="txt">You earned a game play!</p>':'')+
            stopLink(N)+(S.plays>0?'<div class="row"><button class="btn small ghost" data-go="game">Play Match Board · '+S.plays+'</button></div>':'')+'</div>',
          foot:'<button class="btn ghost" data-go="home">Map</button>'+contBtn(N)});
        wireCont(N); if($('[data-cont="main"]'))enterKey($('[data-cont="main"]')); return; }
      i++; show();
    };
    goB.onclick=()=>{
      if(C.kind==='pass'){mark(sl);return next();}
      if(phase==='right')return next();
      if(phase==='wrong'){phase='answer';fb.hidden=true;C.reset();return upd();}
      const ok=C.check(); if(!S.preview)ACCT.answer(sl,ok);
      if(ok){phase='right';mark(sl);C.lock(true,true);upd();feedback(fb,true,sl.explain||'');}
      else{phase='wrong';C.lock(false,false);upd();feedback(fb,false,(C.why&&C.why())||sl.hint||'Look again and give it another try.');}
    };
    $('#prev').onclick=()=>{if(i>0){i--;show();}};
    $('#nextb').onclick=()=>{if(!last){i++;show();}};
    enterKey(goB);
  };
  show();
}

/* ---------- drills ---------- */
/* A drill can set "setSize" (questions per set). With "exam": true it runs like a test:
   no feedback until the end, then a score by topic and a review of every miss.
   Questions may carry a "topic"; the results screen then shows how each topic went.
   "stages": [{"id", "title", "oneOf": [question ids]}] runs the drill in parts (questions carry "stage"):
   passRun right in a row skips the rest of that part. oneOf: one of these lands in the first passRun questions.
   A set in progress is saved, so leaving by accident picks up where the student left off. */
function pickSet(D,all){
  const n=Math.min(D.setSize||RULES.setSize,all.length);
  if(!D.exam)return shuffle([...shuffle(all.filter(q=>!isMastered(q))),...shuffle(all.filter(isMastered))].slice(0,n));
  const by={};all.forEach(q=>{(by[q.topic||'']=by[q.topic||'']||[]).push(q);});
  const pools=shuffle(Object.values(by).map(l=>shuffle([...shuffle(l.filter(q=>!isMastered(q))),...shuffle(l.filter(isMastered))])));
  const out=[];for(let k=0;out.length<n;k++){const p=pools[k%pools.length];if(p.length)out.push(p.shift());if(pools.every(p=>!p.length))break;}
  return shuffle(out);
}
function pickStaged(D,all){
  const out=[];
  D.stages.forEach(st=>{
    const qs=all.filter(q=>q.stage===st.id),l=[...shuffle(qs.filter(q=>!isMastered(q))),...shuffle(qs.filter(isMastered))];
    const pool=(st.oneOf||[]).map(id=>l.find(q=>q.id===id)).filter(Boolean);
    if(pool.length){const f=pool[Math.floor(Math.random()*pool.length)],pos=Math.floor(Math.random()*Math.min(RULES.passRun,l.length));
      l.splice(l.indexOf(f),1);l.splice(pos,0,f);}
    out.push(...(st.max?l.slice(0,st.max):l));
  });
  return out;
}
function topicTable(res){
  const T={};res.forEach(r=>{const t=r.q.topic;if(!t)return;(T[t]=T[t]||{n:0,ok:0}).n++;if(r.ok)T[t].ok++;});
  const ks=Object.keys(T); if(!ks.length)return '';
  return '<div class="topics">'+ks.sort((a,b)=>T[a].ok/T[a].n-T[b].ok/T[b].n).map(k=>{const t=T[k],f=t.ok/t.n;
    return '<div class="tp'+(f<0.6?' weak':'')+'"><span>'+esc(k)+'</span><b>'+t.ok+'/'+t.n+'</b><span class="meter"><i style="width:'+(100*f)+'%"></i></span></div>';}).join('')+'</div>'+
    (ks.some(k=>T[k].ok/T[k].n<0.6)?'<p class="tiny">Red topics are the ones to revisit before the test. Go back to that stop on the map and run its drills.</p>':'');
}
/* "mode": "pool" draws setSize questions (default RULES.poolSet) from a big pool, spread over the "level" of each
   question (1 = one small piece, 2 = a few pieces, 3 = a whole problem) and shown in level order, so a set builds up.
   Questions the student has not seen yet come first. Passing = passPct on a finished set; a miss means a fresh set. */
function pickPool(D,all,seen){
  const n=Math.min(D.setSize||RULES.poolSet,all.length),by={};
  all.forEach(q=>{const l=q.level||1;(by[l]=by[l]||[]).push(q);});
  const lv=Object.keys(by).map(Number).sort((a,b)=>a-b);
  /* each level gets its share of the set (largest remainder), at least one when there is room */
  const quota={};let used=0;
  const rem=lv.map(l=>{const e=n*by[l].length/all.length;quota[l]=Math.floor(e);used+=quota[l];return {l,f:e-quota[l]};}).sort((a,b)=>b.f-a.f);
  for(const r of rem){if(used>=n)break;quota[r.l]++;used++;}
  if(n>=lv.length)lv.forEach(l=>{if(!quota[l]){const big=lv.reduce((a,b)=>quota[b]>quota[a]?b:a);quota[big]--;quota[l]=1;}});
  const out=[];
  lv.forEach(l=>{const fresh=shuffle(by[l].filter(q=>!seen.has(q.id))),old=shuffle(by[l].filter(q=>seen.has(q.id)));
    out.push(...[...fresh,...old].slice(0,quota[l]));});
  return out;
}
const LEVELS=['Warm-up','Build it','Full problem'];
const levelName=(D,l)=>((D.levels||LEVELS)[(l||1)-1])||('Level '+l);
const poolNeed=n=>Math.ceil(RULES.passPct*n-1e-9);
function drill(kind){
  if(!DECK||!DECK.drills||!DECK.drills[kind])return home();
  const p=ds(DECK.id); p.run=p.run||{}; p.pass=p.pass||{}; p.seen=p.seen||{};
  const D=DECK.drills[kind],all=D.questions,exam=!!D.exam,staged=!!(D.stages&&D.stages.length),byId={},rk=kind+(S.preview?'#preview':'');
  const mode=D.mode==='all'||D.mode==='pool'?D.mode:'set';   /* set = the original rules (3 in a row or 80%) */
  all.forEach(q=>{byId[q.id]=q;});
  const stageIx=q=>staged?Math.max(0,D.stages.findIndex(s=>s.id===q.stage)):0;
  const seen=new Set(p.seen[kind]||[]);
  let R=p.run[rk];
  if(!R||R.v!==3||R.over||!R.ids.length||!R.ids.every(id=>byId[id])){
    const qs=mode==='all'?(D.ordered?[...all]:shuffle([...all])):mode==='pool'?pickPool(D,all,seen):staged?pickStaged(D,all):pickSet(D,all);
    R=p.run[rk]={v:3,ids:qs.map(q=>q.id),i:0,ok:[],score:0,run:0,passed:false,t0:Date.now(),n:qs.length};
    save();
  }
  const VIEW={}; let at=R.i,justPassed=false;
  const answered=()=>R.ids.slice(0,R.i).map((id,k)=>({q:byId[id],ok:!!R.ok[k]}));
  /* in an "all" drill a miss comes back at the end, so count each question once: right on the first try or not */
  const firstTry=()=>{const f={};answered().forEach(r=>{if(!(r.q.id in f))f[r.q.id]=r.ok;});return f;};
  const finish=()=>{
    R.over=true; const res=answered(); let n=res.length,score=res.filter(r=>r.ok).length;
    if(mode==='all'){const f=firstTry();n=Object.keys(f).length;score=Object.values(f).filter(Boolean).length;}
    const allDone=mode!=='all'||R.ids.slice(R.i).length===0;
    let msg='Preview mode: nothing was recorded, so no Match Board play was earned. A student who finishes this set earns a play.',cleared='',passNow=false;
    if(!S.preview){ rollDay(); const key=DECK.id+':'+kind,before=deckCleared(DECK);
      passNow=mode==='all'?allDone:mode==='pool'?(n>=R.n&&score>=poolNeed(R.n)):exam||staged||R.passed||(n>0&&score/n>=RULES.passPct-1e-9);
      if(passNow)p.pass[kind]=true;
      p.sets[kind]=(p.sets[kind]||0)+1; ACCT.done('drill',kind,score,n);
      if(!before&&deckCleared(DECK))cleared='<p class="verdict">Stop cleared! A new road is open on the map.</p>';
      if(S.setDay[key]===S.day)msg='You already collected today’s play for finishing this drill.';
      else{S.setDay[key]=S.day;msg=awardPlay()?'You earned a game play for finishing the set.':'You have reached today’s limit of '+RULES.dailyPlays+' plays. More tomorrow.';}
    }
    save();
    const M=drillMastery(DECK,kind),sec=Math.round((Date.now()-R.t0)/1000),pct=n?Math.round(100*score/n):0;
    const miss=res.filter(r=>!r.ok),ps=drillPassed(DECK,kind);
    const review=(exam||mode==='pool')&&miss.length?'<h3 class="rv-h">Review your misses</h3><ol class="review">'+miss.map(r=>{const a=answerText(r.q);
      return '<li><p>'+fmt(r.q.text||r.q.title||'')+'</p>'+(GIVEN[r.q.id]?'<p class="rv-y"><strong>You answered:</strong> '+GIVEN[r.q.id]+'</p>':'')+(a?'<p><strong>Answer:</strong> '+fmt(a)+'</p>':'')+(r.q.explain?'<p class="tiny">'+fmt(r.q.explain)+'</p>':'')+'</li>';}).join('')+'</ol>':'';
    let passLine;
    if(S.preview)passLine='';
    else if(mode==='pool')passLine=passNow?'<p class="verdict">Passed ✓ '+score+' of '+R.n+' is at least '+Math.round(100*RULES.passPct)+'%.</p>'
      :ps?'<p class="txt">This set: '+pct+'%. You already passed this drill, so this was extra practice.</p>'
      :'<p class="txt"><strong>Not passed yet.</strong> You need '+poolNeed(R.n)+' of '+R.n+' ('+Math.round(100*RULES.passPct)+'%). A new set pulls different problems from the pool of '+all.length+'.</p>';
    else if(mode==='all')passLine=allDone?'<p class="verdict">Done ✓ Every question answered.</p>':'<p class="txt">Some questions are still waiting. Open this drill again to finish them.</p>';
    else passLine=ps?'<p class="verdict">'+(M.mastered?'Mastered ★':'Passed ✓')+'</p>':'<p class="txt">Not passed yet. Get '+RULES.passRun+' right in a row, or '+Math.round(100*RULES.passPct)+'% on a set.</p>';
    /* passed (or only practicing): move on. Not passed yet: a new set is the main button */
    const N=nextUp('drill:'+kind),moveOn=S.preview||ps||passNow,setName=mode==='all'?'Do it again':mode==='pool'?'New set':'Another set';
    const again='<div class="row">'+(S.plays>0?'<button class="btn small ghost" data-go="game">Play Match Board · '+S.plays+'</button>':'')+(moveOn?'<button class="btn small ghost" data-go="drill:'+kind+'">'+setName+'</button>':N.main?'<button class="btn small ghost" data-cont="main">'+(N.main.name==='Lesson'?'Do the lesson':'Go on to '+esc(N.main.name))+'</button>':'')+'</div>'+(moveOn?stopLink(N):'');
    const head=mode==='all'?'<p class="big">'+score+'<small> of '+n+' on the first try</small></p>':'<p class="big">'+score+'<small> of '+n+'</small></p>';
    screen({top:bar(D.title,100),
      body:'<div class="done"><p class="eyebrow">'+(exam?'Practice test complete':'Set complete')+'</p>'+head+
        (exam?'<p class="txt">'+pct+'% · '+Math.floor(sec/60)+' min '+(sec%60)+' s'+(pct>=90?' · Test ready!':pct>=75?' · Close. Shore up the red topics.':' · Keep practicing the red topics.')+'</p>':'')+
        passLine+cleared+topicTable(res)+'<p class="txt">'+msg+'</p>'+
        (mode==='all'?'':'<p class="tiny">Mastery: '+M.ok+' of the last '+M.n+' right (★ at '+Math.ceil(RULES.masterPct*M.w-1e-9)+' of '+M.w+')</p><span class="meter"><i style="width:'+(M.w?100*Math.min(1,M.ok/Math.ceil(RULES.masterPct*M.w-1e-9)):0)+'%"></i></span>')+again+review+'</div>',
      foot:'<button class="btn ghost" data-go="home">Map</button>'+(moveOn?contBtn(N):'<button class="btn" data-go="drill:'+kind+'">'+setName+'</button>')});
    wireCont(N); if(moveOn&&$('[data-cont="main"]'))enterKey($('[data-cont="main"]'));
  };
  /* the line above each question: which part of the set this is, and (pool) how the set is going */
  const status=q=>{
    if(mode==='pool'){const res=answered(),ok=res.filter(r=>r.ok).length,bad=res.length-ok,need=poolNeed(R.n),room=R.n-need;
      return '<div class="pstat"><span class="lvl l'+(q.level||1)+'">'+esc(levelName(D,q.level))+'</span><span>Pass: '+need+' of '+R.n+'</span><span class="ok">✓ '+ok+'</span><span class="no">✗ '+bad+'</span></div>'+
        (bad>room?'<p class="note small">This set can’t reach '+Math.round(100*RULES.passPct)+'% now. Finish it for practice, or <button class="link" id="fresh">start a fresh set</button>.</p>':'');}
    if(mode==='all'){const left=R.ids.length-R.i;return '<div class="pstat"><span>Every question is required</span><span>'+left+' left</span></div>';}
    return '';
  };
  const show=()=>{
    if(at>=R.ids.length)return finish();
    const q=byId[R.ids[at]],live=at===R.i; CTX=exam?'exam':'drill';
    AREA='drill:'+kind; CUR={deck:DECK.id,qid:q.id,where:DECK.title+' · '+D.title+', question '+(at+1),text:plain(q.title||q.text)};
    const st=staged?D.stages[stageIx(q)]:null,canSkip=live&&R.ids.slice(R.i+1).some(id=>stageIx(byId[id])===stageIx(q));
    const [pv,nx]=arrows(at===0||exam,live&&!canSkip,live?'Skip this question for now':'Next');
    screen({top:bar(D.title.replace(/ drill$/,'')+' · '+(at+1)+' of '+R.ids.length,100*at/R.ids.length,calcBtn()+pips()),
      body:(st?'<p class="eyebrow">Part '+(stageIx(q)+1)+' of '+D.stages.length+': '+esc(st.title)+'</p>':'')+(exam&&q.topic?'<p class="eyebrow">'+esc(q.topic)+'</p>':'')+
        (live?status(q):'')+'<div class="slot"></div>',
      foot:pv+'<button class="btn" id="go" disabled>'+(exam?'Submit':'Check')+'</button>'+nx});
    if($('#fresh'))$('#fresh').onclick=()=>{R.over=true;save();drill(kind);};
    const slot=$('.slot'),goB=$('#go');
    let v=VIEW[at];
    if(v){slot.append(v.art,v.fb);itemKeys=v.keys;SINK=v.sink;stepEnter=v.step;}
    else{
      const art=document.createElement('article'),fb=document.createElement('div');art.className='item';fb.className='fb';fb.hidden=true;slot.append(art,fb);
      const pos=at; v=VIEW[at]={art,fb,C:null,done:!live};
      v.C=mountItem(q,art,()=>{if(v.C&&!v.done&&at===R.i&&pos===at){const g=$('#go');g.disabled=!v.C.canGo();
        /* a multi-step problem grades itself when its last part is done */
        if(v.C.auto&&v.C.canGo())setTimeout(()=>{if(!v.done&&$('#go')===g)g.click();},250);}});
      v.keys=itemKeys;v.sink=SINK;v.step=stepEnter;
      if(!live){const ok=!!R.ok[at],a=answerText(q);try{v.C.lock(true,ok);}catch(e){}
        feedback(fb,ok,(ok?'You got this one right.':'You missed this one.')+(a?'\nAnswer: '+a:'')+(q.explain?'\n'+q.explain:''));}
    }
    if(v.done){goB.textContent=justPassed&&at===R.i-1?'Finish ✓':at===R.ids.length-1?'See results':'Next';goB.disabled=false;}
    else goB.disabled=!v.C.canGo();
    goB.onclick=()=>{
      if(v.done){ if(justPassed&&at===R.i-1)return finish(); at++; return show(); }
      const ok=v.C.check(); v.done=true; R.ok[R.i]=ok; if(ok)R.score++;
      if(!ok)GIVEN[q.id]=givenHTML(v.art);
      R.i++; const note=record(q,ok,kind);
      if(mode==='pool'){seen.add(q.id);if(seen.size>=all.length)seen.clear();p.seen[kind]=[...seen];}
      let again='';
      if(mode==='all'&&!ok){R.ids.push(q.id);again='You will see this one again at the end.';}
      if(R.lastStage!==stageIx(q)){R.lastStage=stageIx(q);R.run=0;}
      R.run=ok?R.run+1:0;
      if(exam){save();at=R.i;return show();}
      v.C.lock(true,ok);
      let pass='';
      if(mode==='set'&&R.run>=RULES.passRun){
        if(staged){const s=stageIx(q),rest=R.ids.slice(R.i).filter(id=>stageIx(byId[id])===s).length;
          if(rest){R.ids=R.ids.slice(0,R.i).concat(R.ids.slice(R.i).filter(id=>stageIx(byId[id])!==s));
            const nx2=R.ids[R.i]?D.stages[stageIx(byId[R.ids[R.i]])]:null;
            pass=RULES.passRun+' in a row! That skips the rest of this part.'+(nx2?' Next up: '+nx2.title+'.':'');}
          R.run=0;}
        else if(!R.passed){R.passed=true;justPassed=true;if(!S.preview){p.pass[kind]=true;}
          pass=RULES.passRun+' in a row: you passed this drill! Tap Finish, or keep practicing.';}
      }
      save();
      goB.textContent=justPassed?'Finish ✓':R.i>=R.ids.length?'See results':'Next'; goB.disabled=false;
      if(justPassed&&R.i<R.ids.length&&!$('#keep')){const kb=document.createElement('button');kb.className='link';kb.id='keep';kb.textContent='Keep practicing';
        kb.onclick=()=>{justPassed=false;at=R.i;show();};v.fb.after(kb);}
      $('#nextb').disabled=false;
      $('.streak').outerHTML=pips();
      const ps=$('.pstat');if(ps&&mode==='pool'){const t=document.createElement('div');t.innerHTML=status(q);ps.replaceWith(...t.childNodes);if($('#fresh'))$('#fresh').onclick=()=>{R.over=true;save();drill(kind);};}
      const a=ok?'':answerText(q),extra=v.C.summary?v.C.summary():'';
      feedback(v.fb,ok,(pass?'**'+pass+'**\n':'')+(a?'Answer: '+a+'\n':'')+(extra?extra+'\n':'')+(q.explain||''),[note,again].filter(Boolean).join(' '));
    };
    $('#prev').onclick=()=>{if(at>0&&!exam){at--;show();}};
    $('#nextb').onclick=()=>{
      if(v.done||at<R.i){if(justPassed&&at===R.i-1){justPassed=false;}at++;return show();}
      /* skip: move this question to the end of its part; it breaks the in-a-row count */
      const s=stageIx(q),ids=R.ids,rest=ids.slice(R.i+1);let end=R.i;
      rest.forEach((id,j)=>{if(stageIx(byId[id])===s)end=R.i+1+j;});
      if(end===R.i)return; ids.splice(R.i,1);ids.splice(end,0,q.id);R.run=0;delete VIEW[at];save();show();
    };
    enterKey(goB);
  };
  show();
}

/* ---------- answer key (instructor only): every lesson step and drill question with its answer ---------- */
function keyItem(q,n,stages){
  const kind={info:'info',explore:'explorer',extrema:'walk-through',newton:'Newton explorer',bisect:'bisection game',mvt:'MVT explorer',linear:'linearization explorer',diff:'differentials explorer',
    optim:'optimization explorer',rr:'related-rates scene',curvex:'curve explorer',ratio:'limit tug-of-war',tap:'tap the graph',secant:'secant explorer',dtrace:'derivative tracer',riemann:'Riemann sum explorer',cancel:'cancel the factors',transform:'move the graph',ucircle:'unit circle',cards:'tap-to-open cards'}[q.type]||q.type;
  let h='<div class="ak-q"><div class="ak-h"><b>'+esc(n)+'</b><span>'+esc(q.id||'')+' · '+esc(kind)+(q.stage?' · '+esc(((stages||[]).find(s=>s.id===q.stage)||{title:q.stage}).title):'')+(q.topic?' · '+esc(q.topic):'')+(q.level?' · level '+q.level:'')+'</span></div>';
  if(q.title)h+='<p><strong>'+fmt(q.title)+'</strong></p>';
  if(q.type==='bank')h+='<p>'+fmt(String(q.text).split('___').map((t,i,a)=>i<a.length-1?t+'【'+q.blanks[i]+'】':t).join(''))+'</p>';
  else if(q.text)h+='<p>'+fmt(q.text)+'</p>';
  const g=q.graph&&DECK.graphs[q.graph];
  if(g)h+='<div class="ak-g">'+plot(g,false).svg+'</div>';
  if(q.figure)h+='<div class="ak-g fig">'+q.figure+'</div>';
  if(q.type==='mc')h+='<ol class="ak-o">'+q.options.map((o,i)=>'<li'+(i===q.answer?' class="ok"':'')+'>'+fmt(o)+(i===q.answer?' ✓':'')+'</li>').join('')+'</ol>';
  else if(q.type==='pick')h+='<ol class="ak-o">'+q.options.map((o,i)=>{const r=q.answers.includes(i);return '<li'+(r?' class="ok"':'')+'>'+fmt(o)+(r?' ✓':'')+'</li>';}).join('')+'</ol>';
  else if(q.type==='bank')h+='<p class="ak-a"><strong>Blanks:</strong> '+q.blanks.map(esc).join(' · ')+(q.distractors&&q.distractors.length?' <span class="tiny">(extra words: '+q.distractors.map(esc).join(', ')+')</span>':'')+'</p>';
  else if(q.type==='cancel')h+='<p>'+fmt('$frac{'+cancelSide(q.top,new Set())+'}{'+cancelSide(q.bot,new Set())+'}$')+'</p><p class="ak-a"><strong>Answer:</strong> '+fmt(cancelAnswer(q))+'</p>';
  else if(q.type==='tap')h+='<p class="ak-a"><strong>Answer:</strong> '+fmt('a tap within '+(q.tol||0.15)+' of $x$ = '+q.answers.map(v=>+v.toFixed(4)).join(' or '))+'</p>';
  else if(q.type==='steps')h+='<ol class="ak-steps">'+q.steps.map((st,k)=>'<li>'+keyItem(st,'Part '+(k+1))+'</li>').join('')+'</ol>';
  else if(q.type==='sketch')h+='<p class="ak-a"><strong>Data given:</strong> '+((q.data||{}).lines||[]).map(fmt).join(' · ')+'</p><div class="ak-g">'+plot({window:q.window,pieces:[{expr:q.fn,from:q.window[0],to:q.window[1]}]},false).svg+'</div>';
  else if(q.type==='newton')h+='<p class="ak-a tiny">$f(x)$ = '+fmt('$'+q.fn+'$')+(q.pick===false?', starts at '+q.start:', student picks $x_0$')+(q.slow?', one piece at a time':'')+'</p>';
  else{const a=answerText(q);if(a)h+='<p class="ak-a"><strong>Answer:</strong> '+fmt(a)+'</p>';}
  if(q.type==='cards')h+='<ul>'+q.cards.map(c=>'<li><b>'+fmt(c[0])+'</b> '+math(c[1])+' · '+fmt(c[2])+'</li>').join('')+'</ul>';
  if(q.hint&&q.type!=='steps')h+='<p class="tiny"><b>Hint:</b> '+fmt(q.hint)+'</p>';
  if(q.explain)h+='<p class="tiny">'+fmt(q.explain)+'</p>';
  return h+'</div>';
}
function key(){
  if(!DECK||!isInstructor())return home();
  const L=lessonsOf(DECK),secs=[];
  L.forEach((l,i)=>secs.push({id:'l'+i,name:lname(DECK,i)+(l.title&&L.length>1?': '+l.title:''),note:l.slides.length+' steps',items:l.slides}));
  drillKinds(DECK).forEach(k=>{const D=DECK.drills[k];
    secs.push({id:'d'+k,name:D.title,stages:D.stages,note:D.questions.length+' questions'+(D.mode==='all'?', all required':D.mode==='pool'?', a pool: sets of '+Math.min(D.setSize||RULES.poolSet,D.questions.length)+' at random, '+Math.round(100*RULES.passPct)+'% to pass':D.stages?' in '+D.stages.length+' parts ('+D.stages.map(s=>s.title).join(', ')+')':D.exam?', practice test of '+(D.setSize||RULES.setSize):', sets of '+Math.min(D.setSize||RULES.setSize,D.questions.length)),
      items:D.mode==='pool'?[...D.questions].sort((a,b)=>(a.level||1)-(b.level||1)):D.stages?D.stages.flatMap(s=>D.questions.filter(q=>q.stage===s.id)).concat(D.questions.filter(q=>!D.stages.some(s=>s.id===q.stage))):D.questions});});
  screen({wide:true,top:bar('Answer key · '+DECK.title,null),
    body:'<div class="ak"><p class="tiny">Every lesson step and drill question at this stop, with its answer. The ✓ marks the right choice (students see the choices shuffled).</p>'+
      '<nav class="ak-nav">'+secs.map(s=>'<a href="#ak-'+esc(s.id)+'">'+esc(s.name)+'</a>').join('')+'</nav>'+
      secs.map(s=>'<details open id="ak-'+esc(s.id)+'"><summary><b>'+esc(s.name)+'</b> <span class="tiny">'+esc(s.note)+'</span></summary>'+
        s.items.map((q,i)=>keyItem(q,String(i+1),s.stages)).join('')+'</details>').join('')+'</div>',
    foot:'<button class="btn ghost" data-go="home">Map</button>'});
  $('.ak-nav').onclick=e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();const t=document.getElementById(a.getAttribute('href').slice(1));if(t)t.scrollIntoView({block:'start'});};
}

/* ---------- Match Board minigame: the board is saved between plays ---------- */
const NAMES=['circle','square','triangle','diamond','star','plus','ring','hexagon'];
const poly=(n,ro,ri)=>Array.from({length:ri?2*n:n},(_,k)=>{const a=-Math.PI/2+k*Math.PI*(ri?1:2)/n,r=ri&&k%2?ri:ro;return (20+r*Math.cos(a)).toFixed(1)+','+(20+r*Math.sin(a)).toFixed(1);}).join(' ');
const TINT=['var(--curve)','var(--teal)','var(--gold)','var(--ink)'];
function face(v){
  const c='style="fill:'+TINT[v%4]+'"';
  const s=[ '<circle cx="20" cy="20" r="14" '+c+'/>','<rect x="7" y="7" width="26" height="26" rx="3" '+c+'/>','<polygon points="20,5 36,33 4,33" '+c+'/>',
    '<polygon points="20,3 37,20 20,37 3,20" '+c+'/>','<polygon points="'+poly(5,17,7)+'" '+c+'/>','<path d="M15 4h10v11h11v10H25v11H15V25H4V15h11z" '+c+'/>',
    '<circle cx="20" cy="20" r="11" style="fill:none;stroke:'+TINT[v%4]+';stroke-width:6"/>','<polygon points="'+poly(6,16)+'" '+c+'/>' ][v];
  return '<svg viewBox="0 0 40 40" aria-hidden="true">'+s+'</svg>';
}
function newBoard(){const c=[];for(let k=0;k<8;k++)c.push(k,k);shuffle(c);return {cards:c,matched:c.map(()=>false),live:0,cleared:0};}
function game(){
  if(!S.game)S.game=newBoard();
  let open=[],busy=false;
  const draw=()=>{
    const G=S.game,found=G.matched.filter(Boolean).length/2;
    const msg=G.live>0?'Flip two cards. A pair scores '+RULES.pairPts+' points. '+RULES.misses+' misses ends this play, and the board stays as you left it.'
      :S.plays>0?'Your board is saved. Use a play to keep going.'
      :'Your board is saved. Earn a play in the drills: get '+RULES.streak+' new questions right in a row, or finish a set.';
    screen({top:bar('Match Board',null,'<span class="pts">'+S.points+' pts</span>'),
      body:'<div class="g-head"><div><span class="kick">Misses left</span><div class="lives">'+Array.from({length:RULES.misses},(_,k)=>'<i class="'+(k<G.live?'on':'')+'"></i>').join('')+'</div></div><div class="r"><span class="kick">Pairs found</span><b>'+found+' of 8</b></div></div>'+
        '<div class="board'+(G.live>0?'':' idle')+'">'+G.cards.map((v,k)=>{const up=G.matched[k]||open.includes(k);
          return '<button class="card'+(up?' up':'')+(G.matched[k]?' ok':'')+'" data-k="'+k+'" aria-label="'+(up?NAMES[v]:'Hidden card '+(k+1))+'">'+(up?face(v):'?')+'</button>';}).join('')+'</div>'+
        '<p class="tiny">'+msg+'</p><details class="g-why"><summary>What is this for?</summary><p>It is the fun part: a memory game you earn by doing calculus. Each pair is worth '+RULES.pairPts+' points, and clearing the board adds '+RULES.clearPts+' more and deals a new one.</p><p>The points are your score in the class game. '+(BACK?'They put you on the class leaderboard.':'They travel inside your app code, so your instructor can show a class leaderboard.')+' They are separate from your math progress, which comes only from the lessons and drills.</p><p>Earn a play with '+RULES.streak+' new right answers in a row, or by finishing a lesson or a set. You can earn up to '+RULES.dailyPlays+' a day, and plays you do not use are saved.</p></details><div id="lb"></div>',
      foot:G.live>0?'':'<button class="btn" id="use"'+(S.plays<1?' disabled':'')+'>'+(S.plays<1?'No plays yet':'Use a play ('+S.plays+' ready)')+'</button>'});
    if(ACCT.lbPts!==S.points){ACCT.lbPts=S.points;ACCT.leaderboard($('#lb'));}else $('#lb').innerHTML=ACCT.lbCache||'';
    if($('#use'))$('#use').onclick=()=>{if(S.plays<1)return;S.plays--;S.game.live=RULES.misses;save();draw();};
    $('.board').onclick=e=>{const b=e.target.closest('.card');if(b)flip(+b.dataset.k);};
  };
  const flip=k=>{
    const G=S.game; if(G.live<1||busy||G.matched[k]||open.includes(k))return;
    open.push(k); if(open.length<2)return draw();
    const [a,b]=open;
    if(G.cards[a]===G.cards[b]){
      G.matched[a]=G.matched[b]=true;S.points+=RULES.pairPts;open=[];
      if(G.matched.every(Boolean)){
        S.points+=RULES.clearPts;const live=G.live,cleared=(G.cleared||0)+1;busy=true;save();draw();
        setTimeout(()=>{S.game=newBoard();S.game.live=live;S.game.cleared=cleared;busy=false;save();if($('.board')){draw();toast('Board cleared! +'+RULES.clearPts+' bonus');}},900);
        return;
      }
      save();return draw();
    }
    busy=true;draw();
    setTimeout(()=>{open=[];G.live--;busy=false;save();if($('.board'))draw();},900);
  };
  draw();
}


/* ---------- deck test ---------- */
/* numeric helpers used only by the deck test */
function numDeriv(F,x){const h=1e-5;return (F(x+h)-F(x-h))/(2*h);}
function bf(expr,dom){const F=fn(expr),[a,b]=dom,N=40000;let mx=-Infinity,mn=Infinity,xmx=a,xmn=a;
  for(let k=0;k<=N;k++){const x=a+(b-a)*k/N,y=F(x);if(!Number.isFinite(y))continue;if(y>mx){mx=y;xmx=x;}if(y<mn){mn=y;xmn=x;}}return {mx,mn,xmx,xmn};}
/* finds where f' is 0 or does not exist, by scanning the derivative */
function critScan(expr,dom){
  const F=fn(expr),[a,b]=dom,N=Math.round((b-a)/0.005),d=[],out=[];
  for(let k=0;k<=N;k++){const x=a+(b-a)*k/N;d.push({x,v:numDeriv(F,x),f:F(x)});}
  const add=x=>{if(!out.some(v=>Math.abs(v-x)<0.04))out.push(Math.round(x*1000)/1000);};
  for(let i=1;i<d.length-1;i++){
    const p=d[i],q=d[i+1]; if(!Number.isFinite(p.f)||!Number.isFinite(q.f))continue;
    if(!Number.isFinite(p.v)||!Number.isFinite(q.v)||Math.abs(p.v)>1e3){add(p.x);continue;}
    const nb=Math.max(Math.abs(p.v-d[i-1].v),d[i+2]?Math.abs(d[i+2].v-q.v):0);
    if(Math.abs(q.v-p.v)>40||Math.abs(q.v-p.v)>0.3+8*nb){add((p.x+q.x)/2);continue;}
    if(p.v*q.v<0){add(p.x-p.v*(q.x-p.x)/(q.v-p.v));continue;}
    if(Math.abs(p.v)<1e-3&&Math.abs(p.v)<=Math.abs(d[i-1].v)&&Math.abs(p.v)<=Math.abs(q.v))add(p.x);
  }
  return out.sort((x,y)=>x-y);
}
function validate(D){
  const out=[],add=(l,m)=>out.push({l,m}),seen=new Set(),gOK={},used=new Set();
  const showA=v=>typeof v==='string'?v:String(Math.round(v*1000)/1000);
  for(const [name,g] of Object.entries(D.graphs||{})){
    let good=true; const bad=m=>{good=false;add('fail','Graph '+name+': '+m);};
    const w=g.window;
    if(!Array.isArray(w)||w.length!==4||!(w[0]<w[1])||!(w[2]<w[3])){bad('window must be [xmin, xmax, ymin, ymax]');gOK[name]=false;continue;}
    if(!(g.pieces||[]).length)bad('has no pieces');
    (g.pieces||[]).forEach((p,k)=>{
      try{const f=compile(p.expr); if(!(p.from<p.to))throw Error('"from" must be less than "to"');
        if(!Number.isFinite(f((p.from+p.to)/2)))throw Error('gives no value in the middle of its range');
        if(p.from<w[0]||p.to>w[1])add('warn','Graph '+name+', piece '+(k+1)+': runs past the window');
      }catch(e){bad('piece '+(k+1)+' "'+p.expr+'": '+e.message);}
    });
    [...(g.holes||[]),...(g.dots||[])].forEach(p=>{if(p[0]<w[0]||p[0]>w[1]||p[1]<w[2]||p[1]>w[3])bad('point ('+p[0]+', '+p[1]+') is outside the window');});
    gOK[name]=good; if(good)add('pass','Graph '+name+' draws');
  }
  let exam=false;
  const check=(q,where,inLesson)=>{
    const errs=[],warns=[],tag=where+' '+(q.id||'(no id)');
    if(!q.id)errs.push('missing id'); else if(seen.has(q.id))errs.push('this id is used twice'); else seen.add(q.id);
    const QT=['graph','mc','tf','bank','num','crit','multi','match','pick','expr','interval','order','steps','sketch','tap','lim','cancel','transform','ucircle'];
    const types=inLesson?['info','explore','extrema','newton','bisect','mvt','linear','diff','optim','rr','curvex','ratio','secant','dtrace','riemann','cards',...QT]:QT;
    if(q.type==='cards'&&!(Array.isArray(q.cards)&&q.cards.length&&q.cards.every(c=>Array.isArray(c)&&c.length===3)))errs.push('cards must be a list of [name, formula, example]');
    if(!types.includes(q.type))errs.push('type "'+q.type+'" is not allowed here');
    for(const k of ['title','text','hint','explain','after'])if(q[k]&&String(q[k]).replace(/\\\$/g,'').split('$').length%2===0)errs.push('unmatched $ in '+k);
    for(const k of ['title','text','hint','explain','after'])if(q[k]&&String(q[k]).replace(/\\\$/g,'').split('$').filter((t,i)=>i%2===0).join('').split('**').length%2===0)errs.push('a ** bold marker is not closed in '+k);
    const g=(D.graphs||{})[q.graph];
    if(q.graph){used.add(q.graph);if(!g)errs.push('graph "'+q.graph+'" does not exist');}
    if((q.type==='graph'||q.type==='explore')&&!q.graph)errs.push('needs a graph');
    if(q.type==='tap'){
      if(!q.graph)errs.push('needs a graph');
      if(!Array.isArray(q.answers)||!q.answers.length||q.answers.some(v=>typeof v!=='number'))errs.push('answers must be a list of x-values');
      else if(g&&gOK[q.graph]){q.answers.forEach(a=>{if(a<g.window[0]||a>g.window[1])errs.push('answer '+a+' is outside the graph window');
        else if(q.root!==false){const v=evalAt(g,a-0.002),w=evalAt(g,a+0.002);if(!(v!=null&&w!=null&&v*w<=0))errs.push('the graph does not cross the x-axis at '+a+' (set "root": false if that is intended)');}});}
    }
    const inPart=/ part \d+ ·$/.test(where);
    if(q.type!=='graph'&&q.type!=='explore'&&q.type!=='extrema'&&!q.text&&!q.title&&!(inPart&&q.label))errs.push('has no text');
    if(q.type==='graph'){
      if(![ 'value','limit',...EXTASK].includes(q.ask))errs.push('ask must be "value", "limit", "absmax", "absmin", "argmax" or "argmin"');
      else if(EXTASK.includes(q.ask)){
        if(g&&gOK[q.graph]){const t=extTruth(g,q);
          if(t==='MULTI')errs.push('the extreme value is reached at more than one x, so asking for the location is ambiguous');
          else{const same=typeof t==='string'?q.answer===t:(typeof q.answer==='number'&&Math.abs(q.answer-t)<0.011);
            if(!same)errs.push('answer key says '+showA(q.answer)+' but the graph gives '+showA(t));}}
      }
      else if(typeof q.at!=='number')errs.push('"at" must be a number');
      else if(q.ask==='limit'&&!['left','right','both'].includes(q.side))errs.push('side must be "left", "right" or "both"');
      else if(!EXTASK.includes(q.ask)&&g&&gOK[q.graph]){const t=truth(g,q),same=typeof t==='string'?q.answer===t:(typeof q.answer==='number'&&Math.abs(q.answer-t)<1e-3);
        if(!same)errs.push('answer key says '+showA(q.answer)+' but the graph gives '+showA(t));}
    }
    if(q.type==='explore'){
      if(!q.target||typeof q.target.at!=='number')errs.push('needs target.at');
      else if(g&&gOK[q.graph]&&(q.target.at<=g.window[0]||q.target.at>=g.window[1]))errs.push('target is outside the graph window');
    }
    if(q.type==='mc'){
      if(!Array.isArray(q.options)||q.options.length<2)errs.push('needs at least 2 options');
      else{ if(!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length)errs.push('answer must be the position of the correct option (0 is the first)');
        if(new Set(q.options).size!==q.options.length)errs.push('two options are identical'); }
    }
    if(q.type==='tf'&&typeof q.answer!=='boolean')errs.push('answer must be true or false');
    const fnOK=f=>{try{if(!f||typeof f.expr!=='string'||!Array.isArray(f.domain)||!(f.domain[0]<f.domain[1]))throw Error('needs "expr" and "domain": [a, b]');
      const F=compile(f.expr); if(!Number.isFinite(F((f.domain[0]+f.domain[1])/2)))throw Error('gives no value in the middle of the interval'); return true;}catch(e){errs.push('function: '+e.message);return false;}};
    if(q.type==='num'){
      if(typeof q.answer!=='number')errs.push('answer must be a number');
      if(q.verify&&fnOK(q.verify)){const B=bf(q.verify.expr,q.verify.domain),want={max:B.mx,min:B.mn,argmax:B.xmx,argmin:B.xmn}[q.verify.ask];
        if(want==null)errs.push('verify.ask must be max, min, argmax or argmin');
        else if(Math.abs(want-q.answer)>Math.max(0.011,q.tol||0))errs.push('answer key says '+showA(q.answer)+' but the function gives '+showA(want)+' on that interval');}
    }
    if(q.type==='crit'){
      if(!Array.isArray(q.answers)||q.answers.some(v=>typeof v!=='number'))errs.push('answers must be a list of numbers (empty if there are none)');
      else if(q.verify&&fnOK({expr:q.verify.expr,domain:q.verify.range||[-5,5]})){
        const found=critScan(q.verify.expr,q.verify.range||[-5,5]);
        if(found.length!==q.answers.length||!q.answers.every(v=>found.some(w=>Math.abs(w-v)<0.03)))errs.push('answer key lists '+q.answers.join(', ')+' but scanning the function finds critical numbers at '+(found.map(v=>showA(v)).join(', ')||'none'));
        if(q.verify.dexpr){const F=fn(q.verify.expr),D=compile(q.verify.dexpr);for(const x of [-1.3,0.7,2.2])if(Number.isFinite(F(x))&&Math.abs(numDeriv(F,x)-D(x))>1e-3)errs.push('the derivative formula does not match the function at x = '+x);}
      }
    }
    if(q.type==='extrema'){
      if(fnOK(q.fn)){
        const [a,b]=q.fn.domain,cs=q.crit||[],B=bf(q.fn.expr,q.fn.domain),F=fn(q.fn.expr),list=[a,b,...cs.filter(c=>c>a&&c<b)];
        const best=(w)=>list.reduce((m,x)=>w*(F(x)-m)>0?F(x):m,F(list[0]));
        if(Math.abs(best(1)-B.mx)>1e-3||Math.abs(best(-1)-B.mn)>1e-3)errs.push('testing the listed points gives max '+showA(best(1))+' and min '+showA(best(-1))+', but the function really reaches '+showA(B.mx)+' and '+showA(B.mn)+' (a critical number may be missing)');
        const found=critScan(q.fn.expr,[a+0.02,b-0.02]);
        if(found.length!==cs.filter(c=>c>a&&c<b).length||!found.every(v=>cs.some(w=>Math.abs(w-v)<0.03)))errs.push('crit list does not match the critical numbers found by scanning ('+(found.map(v=>showA(v)).join(', ')||'none')+')');
      }
    }
    if(q.type==='multi'){
      if(!Array.isArray(q.parts)||!q.parts.length)errs.push('needs a list of parts');
      else{
        q.parts.forEach((p,k)=>{if(!p.label)errs.push('part '+(k+1)+' has no label');else if(String(p.label).split('$').length%2===0)errs.push('unmatched $ in part '+(k+1));
          if(!q.fails&&typeof p.answer!=='number')errs.push('part '+(k+1)+' answer must be a number');});
        if(q.fails&&!q.fail)errs.push('"fails" is true but there is no "fail" button to press');
        /* verify: {expr, x0, dexpr?}. Parts with calc "x1", "f(x0)", "f'(x0)" are recomputed by running Newton's method */
        if(q.verify){ try{
          const F=compile(q.verify.expr),Dx=q.verify.dexpr?compile(q.verify.dexpr):null,d=x=>Dx?Dx(x):numDeriv(F,x),xs=[q.verify.x0];
          if(Dx)for(const x of [-1.3,0.7,2.2])if(Number.isFinite(F(x))&&Math.abs(numDeriv(F,x)-Dx(x))>1e-3)errs.push('dexpr does not match the derivative of expr at x = '+x);
          for(let k=0;k<6;k++){const x=xs[k],dd=d(x);if(Math.abs(dd)<1e-7)break;xs.push(x-F(x)/dd);}
          const broke=Math.abs(d(q.verify.x0))<1e-7;
          if(q.fails&&!broke)errs.push("marked as failing, but f'(x0) is not 0");
          if(!q.fails&&broke)errs.push("f'(x0) = 0 here, so Newton's method fails; set \"fails\": true");
          if(!q.fails&&!broke)q.parts.forEach((p,k)=>{ if(!p.calc)return;
            let m,v; if((m=/^x(\d)$/.exec(p.calc)))v=xs[+m[1]]; else if((m=/^f\(x(\d)\)$/.exec(p.calc)))v=F(xs[+m[1]]); else if((m=/^f'\(x(\d)\)$/.exec(p.calc)))v=d(xs[+m[1]]);
            else return errs.push('part '+(k+1)+': calc must look like x1, f(x0) or f\'(x0)');
            if(v==null||Math.abs(v-p.answer)>Math.max(0.0011,p.tol||q.tol||0))errs.push('part '+(k+1)+' answer key says '+showA(p.answer)+' but Newton\'s method gives '+showA(v));});
        }catch(e){errs.push('verify: '+e.message);} }
      }
    }
    if(q.type==='cancel'){
      for(const k of ['top','bot']){const sd=q[k];
        if(!sd||!['*','+'].includes(sd.op)||!Array.isArray(sd.parts)||!sd.parts.length)errs.push(k+' needs "op" ("*" or "+") and a list of parts');
        else if(sd.parts.some(p=>typeof p!=='string'||/[{}$]/.test(p)))errs.push(k+': parts are plain math text, with no $ or { }');}
    }
    if(q.type==='transform'){
      try{const F=compile(q.base),w=q.window,t=q.target||{};if(!Array.isArray(w)||w.length!==4)throw Error('window must be [xmin, xmax, ymin, ymax]');
        if(![t.h||0,t.k||0].every(Number.isInteger))throw Error('target h and k must be whole numbers (the arrows move one unit at a time)');
        if(![1,-1,2,-2,0.5,-0.5].includes(t.a==null?1:t.a))throw Error('target a must be 1, -1, 2, -2, 0.5 or -0.5');
        const c=q.controls||['h','k'];
        if((t.h||0)!==0&&!c.includes('h'))throw Error('the target is shifted sideways but there is no "h" control');
        if((t.k||0)!==0&&!c.includes('k'))throw Error('the target is shifted up or down but there is no "k" control');
        if((t.a==null?1:t.a)<0&&!c.includes('flip'))throw Error('the target is flipped but there is no "flip" control');
        if(Math.abs(t.a==null?1:t.a)!==1&&!c.includes('stretch'))throw Error('the target is stretched but there is no "stretch" control');
        let vis=0;for(let k=0;k<=60;k++){const x=w[0]+(w[1]-w[0])*k/60,y=(t.a==null?1:t.a)*F(x-(t.h||0))+(t.k||0);if(Number.isFinite(y)&&y>=w[2]&&y<=w[3])vis++;}
        if(vis<8)warns.push('very little of the target curve is inside the window');
      }catch(e){errs.push(e.message);}
    }
    if(q.type==='ucircle'){
      const okI=i=>Number.isInteger(i)&&i>=0&&i<16;
      if(!['explore','angle','where'].includes(q.ask||'explore'))errs.push('ask must be "explore", "angle" or "where"');
      else if(q.ask==='angle'&&!okI(q.answer))errs.push('answer must be an angle number from 0 to 15');
      else if(q.ask==='where'&&(!Array.isArray(q.answers)||!q.answers.length||!q.answers.every(okI)))errs.push('answers must list angle numbers from 0 to 15');
      else if((q.ask||'explore')==='explore'&&!inLesson)errs.push('the explore circle is for lessons only');
      if(q.need&&!q.need.every(okI))errs.push('need must list angle numbers from 0 to 15');
    }
    if(q.type==='match'){
      if(!Array.isArray(q.pairs)||q.pairs.length<2)errs.push('needs at least 2 pairs');
      else{const L=q.pairs.map(p=>p[0]),R=q.pairs.map(p=>p[1]);
        if(q.pairs.some(p=>!Array.isArray(p)||p.length!==2||!p[0]||!p[1]))errs.push('each pair must be ["left", "right"]');
        if(new Set(L).size!==L.length||new Set(R).size!==R.length)errs.push('two cards on the same side are identical');
        if(q.pairs.length>6)warns.push(q.pairs.length+' pairs is a lot for a phone screen');}
    }
    if(q.type==='pick'){
      if(!Array.isArray(q.options)||q.options.length<2)errs.push('needs at least 2 options');
      else if(!Array.isArray(q.answers)||!q.answers.length||q.answers.some(i=>!Number.isInteger(i)||i<0||i>=q.options.length))errs.push('answers must list the positions of the correct options (0 is the first)');
    }
    if(q.type==='mvt'){
      try{const F=compile(q.fn),Dx=q.dfn?compile(q.dfn):null,d=x=>Dx?Dx(x):numDeriv(F,x),m=(F(q.b)-F(q.a))/(q.b-q.a),cs=q.cs||[];
        if(!(q.a<q.b))throw Error('needs a < b');
        if(!cs.length)throw Error('needs cs, the list of c-values to find');
        cs.forEach(c=>{if(!(c>q.a&&c<q.b))errs.push('c = '+c+' is not inside (a, b)');else if(Math.abs(d(c)-m)>1e-3)errs.push("f'("+c+") = "+showA(d(c))+' but the secant slope is '+showA(m));});
        const N=4000,found=[];let p=d(q.a+(q.b-q.a)/N)-m;
        for(let k=2;k<N;k++){const x=q.a+(q.b-q.a)*k/N,v=d(x)-m;if(p*v<=0&&!(p===0&&v===0))found.push(x);p=v;}
        found.forEach(x=>{if(!cs.some(c=>Math.abs(c-x)<0.02))errs.push('there is another c near '+showA(x)+' that is not in cs');});
      }catch(e){errs.push(e.message);}
    }
    if(q.type==='linear'||q.type==='diff'){
      try{const F=compile(q.fn),w=q.window;if(!Array.isArray(w)||w.length!==4)throw Error('window must be [xmin, xmax, ymin, ymax]');
        if(!Number.isFinite(F(q.a)))throw Error('f(a) is not defined');
        if(q.type==='linear'&&q.goal==='target'&&typeof q.target!=='number')throw Error('goal "target" needs a target x');
        if(q.type==='linear'&&q.goal==='far'&&!(q.err>0))throw Error('goal "far" needs err');}
      catch(e){errs.push(e.message);}
    }
    if(q.type==='newton'||q.type==='bisect'){
      try{const F=compile(q.fn),w=q.window;
        if(!Array.isArray(w)||w.length!==4||!(w[0]<w[1])||!(w[2]<w[3]))throw Error('window must be [xmin, xmax, ymin, ymax]');
        if(q.dfn){const Dx=compile(q.dfn);for(const x of [w[0]*0.7+w[1]*0.3,(w[0]+w[1])/2])if(Math.abs(numDeriv(F,x)-Dx(x))>1e-3)throw Error('dfn does not match the derivative of fn');}
        if(q.type==='bisect'){if(!(F(q.a)*F(q.b)<0))throw Error('f(a) and f(b) must have opposite signs');}
        else if(q.pick===false){let x=q.start,ok=false;for(let k=0;k<40&&Number.isFinite(x);k++){const nx=x-F(x)/numDeriv(F,x);if(Math.abs(nx-x)<(q.tol||0.0005)){ok=true;break;}x=nx;}
          if(!ok)warns.push('starting at '+q.start+', Newton\'s method does not settle within 40 steps');}
      }catch(e){errs.push(e.message);}
    }
    if(q.type==='bank'){
      const n=String(q.text||'').split('___').length-1;
      if(!Array.isArray(q.blanks)||!q.blanks.length)errs.push('needs blanks');
      else{ if(n!==q.blanks.length)errs.push('text has '+n+' blanks but the key lists '+q.blanks.length);
        const chips=[...q.blanks,...(q.distractors||[])];
        if(new Set(chips).size!==chips.length)errs.push('the word bank repeats a word');
        if(!(q.distractors||[]).length)warns.push('word bank has no extra words'); }
    }
    if(q.type==='expr'){
      const vs=q.vars||['x'],ans=[].concat(q.answer);
      if(!q.answer)errs.push('needs an answer');
      ans.forEach(a=>{try{xcompile(a,vs);}catch(e){errs.push('answer "'+a+'": '+e.message+(vs.length?' (vars are '+vs.join(', ')+')':''));}});
      if(q.show&&String(q.show).split('$').length%2===0)errs.push('unmatched $ in show');
      /* can the student type it? every function and constant needs a key */
      const ks=(q.keys||[]).join(' ');
      ans.forEach(a=>{try{xtokens(a,vs).forEach(t=>{
        if(t.t==='f'&&!ks.includes(t.v+'('))errs.push('answer uses '+t.v+'( but there is no "'+t.v+'(" key');});
        if(/(^|[^a-z])pi/.test(a)&&!ks.includes('pi'))errs.push('answer uses pi but there is no "pi" key');
        if(/(^|[^a-z])e(?![a-z])/.test(a.replace(/sec|exp/g,''))&&!/(^| )e(\^\()?( |$)/.test(ks))errs.push('answer uses e but there is no "e" key');
      }catch(e){}});
      if(q.verify){try{const A=xcompile(ans[0],vs),B=xcompile(q.verify,vs);let bad=0;for(let k=0;k<8;k++){const env={};vs.forEach(v=>{env[v]=0.4+2*Math.random();});const a=A(env),b=B(env);if(Number.isFinite(b)&&Math.abs(a-b)>1e-6*Math.max(1,Math.abs(b)))bad++;}
        if(bad)errs.push('answer does not match verify');}catch(e){errs.push('verify: '+e.message);}}
    }
    if(q.type==='interval'){
      if(q.answer==='none'){if(!q.noneText)errs.push('answer is "none" but there is no noneText button');}
      else [].concat(q.answer).forEach(a=>{try{parseIntervals(a);}catch(e){errs.push('answer "'+a+'": '+e.message);}});
    }
    if(q.type==='order'){
      if(!Array.isArray(q.items)||q.items.length<2)errs.push('needs at least 2 items');
      else if(new Set(q.items).size!==q.items.length)errs.push('two items are identical');
    }
    if(q.type==='steps'){
      if(!Array.isArray(q.steps)||!q.steps.length)errs.push('needs a list of steps');
      else q.steps.forEach((st,k)=>{if(!st.id)st.id=(q.id||'step')+'.'+(k+1);check(st,tag+' part '+(k+1)+' ·',inLesson);});
    }
    if(q.type==='sketch'){
      try{const F=compile(q.fn),w=q.window,D=q.data||{};
        if(!Array.isArray(w)||w.length!==4||!(w[0]<w[1])||!(w[2]<w[3]))throw Error('window must be [xmin, xmax, ymin, ymax]');
        (D.points||[]).forEach(pt=>{const y=F(pt[0]);if(!Number.isFinite(y)||Math.abs(y-pt[1])>0.011+0.002*Math.abs(y))errs.push('point ('+pt[0]+', '+pt[1]+') is not on the graph (f = '+showA(y)+')');
          if(pt[0]<w[0]||pt[0]>w[1]||pt[1]<w[2]||pt[1]>w[3])warns.push('point ('+pt[0]+', '+pt[1]+') is outside the window');});
        (D.crit||[]).forEach(c=>{const d=numDeriv(F,c);if(Number.isFinite(d)&&Math.abs(d)>1e-3&&Number.isFinite(F(c)))errs.push('crit '+c+": f' = "+showA(d)+', not 0');});
        (D.infl||[]).forEach(c=>{const h=0.02,a=(F(c-h-1e-3)-2*F(c-h)+F(c-h+1e-3)),b=(F(c+h-1e-3)-2*F(c+h)+F(c+h+1e-3));if(!(a*b<0))errs.push('infl '+c+": f'' does not change sign there");});
        (D.va||[]).forEach(v=>{const y=Math.abs(F(v+1e-6));if(Number.isFinite(y)&&y<1e3)errs.push('va '+v+' is not a vertical asymptote');});
        (D.lines||[]).forEach(l=>{if(String(l).split('$').length%2===0)errs.push('unmatched $ in data line "'+l+'"');});
      }catch(e){errs.push(e.message);}
    }
    if(q.type==='optim'){
      try{if(!q.range||!(q.range[0]<q.range[1]))throw Error('needs range [a, b]');const B=bf(q.fn,q.range),want=(q.goal||'max')==='max'?B.xmx:B.xmn;
        if(typeof q.best!=='number')throw Error('needs best, the x that wins');
        if(Math.abs(want-q.best)>Math.max(0.011,(q.range[1]-q.range[0])/2000))errs.push('best is '+q.best+' but the function is '+(q.goal||'max')+'imized at '+showA(want));
        if(q.scene&&q.scene.w){compile(q.scene.w.replace(/x/g,'x'));}
      }catch(e){errs.push(e.message);}
    }
    if(q.type==='rr'){
      if(!RR[q.scene])errs.push('scene must be one of '+Object.keys(RR).join(', '));
      else if(q.goal){const S=RR[q.scene](q);let hit=false,pv=null;for(let k=0;k<=2000;k++){const v=S.at(q.T*k/2000)[q.goal.var]-q.goal.at;if(pv!=null&&pv*v<=0)hit=true;pv=v;}
        if(!hit)errs.push(q.goal.var+' never reaches '+q.goal.at+' for t in [0, '+q.T+']');}
    }
    if(q.type==='curvex'){try{compile(q.fn);}catch(e){errs.push(e.message);}}
    if(q.type==='ratio'){
      try{const f=compile(q.f),g=compile(q.g),op=q.op||'/',k=(q.goal||5)+1,x=q.inf?(q.start||10)*Math.pow(10,k):q.a+(q.dir||1)*(q.start||1)*Math.pow(10,-k);
        const v=op==='/'?f(x)/g(x):op==='*'?f(x)*g(x):op==='-'?f(x)-g(x):Math.pow(f(x),g(x));
        if(typeof q.value==='number'&&!(Math.abs(v-q.value)<=0.01*Math.max(1,Math.abs(q.value))))errs.push('value says '+q.value+' but the last row gives '+showA(v));}
      catch(e){errs.push(e.message);}
    }
    const isQ=['graph','mc','tf','bank','multi','match','pick','expr','interval','order','tap','lim'].includes(q.type);
    if(q.type==='lim'&&!(typeof q.answer==='number'||['inf','-inf','DNE'].includes(q.answer)))errs.push('answer must be a number, "inf", "-inf" or "DNE"');
    if(isQ&&inLesson&&!q.hint&&!/ part \d+ ·$/.test(where))warns.push('no hint for a wrong answer');
    if((isQ||q.type==='num'||q.type==='crit')&&!inLesson&&!q.hint&&!exam)warns.push('no hint');
    if(isQ&&!inLesson&&!q.explain&&!inPart)warns.push('no explanation');
    errs.forEach(e=>add('fail',tag+': '+e)); warns.forEach(x=>add('warn',tag+': '+x));
    if(!errs.length)add('pass',tag+' ('+q.type+')');
  };
  if(!D.id)add('fail','Deck has no id');
  if(D.lesson&&D.lessons)add('fail','Deck has both "lesson" and "lessons"; use one');
  const L=lessonsOf(D),lids=new Set();
  L.forEach((l,n)=>{const name=l.title||'Lesson '+(n+1);
    if(!l.id)add('fail',name+' has no id'); else if(lids.has(l.id))add('fail','Lesson id "'+l.id+'" is used twice'); lids.add(l.id);
    if(D.lessons&&!l.title)add('fail','Lesson "'+l.id+'" has no title');
    if(!(l.slides||[]).length)add('fail',name+' has no slides');
    (l.slides||[]).forEach(q=>check(q,L.length>1?name:'Lesson',true));});
  if(!L.length&&!Object.keys(D.drills||{}).length)add('fail','Deck has no lesson and no drills');
  for(const kind of Object.keys(D.drills||{})){
    const dr=D.drills[kind],qs=dr.questions||[],name=dr.title||kind;
    if(!dr.title)add('fail','Drill "'+kind+'" has no title');
    if(!qs.length)add('fail',name+' has no questions');
    else if(dr.mode&&!['all','pool'].includes(dr.mode))add('fail',name+': "mode" must be "all" or "pool"');
    else if(dr.mode==='pool'&&qs.length<2*(dr.setSize||RULES.poolSet))add('warn',name+' is a pool of only '+qs.length+'; aim for about 60 so a retry gets new problems');
    else if(!dr.mode&&qs.length<RULES.setSize)add('warn',name+' has '+qs.length+' questions, fewer than one set of '+RULES.setSize);
    if(dr.mode==='pool')qs.forEach(q=>{if(q.level!=null&&![1,2,3].includes(q.level))add('fail',name+' '+q.id+': "level" must be 1, 2 or 3');});
    exam=!!dr.exam; qs.forEach(q=>check(q,name,false)); exam=false;
    if(dr.stages){const sid=new Set(dr.stages.map(st=>st.id));
      dr.stages.forEach(st=>{if(!st.id||!st.title)add('fail',name+': each stage needs an id and a title');
        if(!qs.some(q=>q.stage===st.id))add('fail',name+': stage "'+st.id+'" has no questions');
        (st.oneOf||[]).forEach(id=>{const q=qs.find(x=>x.id===id);if(!q||q.stage!==st.id)add('fail',name+': oneOf lists '+id+', which is not a question in stage "'+st.id+'"');});});
      qs.forEach(q=>{if(!sid.has(q.stage))add('fail',name+' '+q.id+': "stage" must be one of '+[...sid].join(', '));});}
  }
  Object.keys(D.graphs||{}).forEach(n=>{if(!used.has(n))add('warn','Graph '+n+' is never used');});
  return out;
}
function validateMap(M){
  const out=[],add=(l,m)=>out.push({l,m:M.title+' · '+m}),ids=new Set(),kinds=['start','main','review','extra','boss'];
  if(!(M.height>0))add('fail','Map: height must be a positive number');
  (M.nodes||[]).forEach(n=>{
    const tag='Stop '+(n.id||'(no id)'),errs=[];
    if(!n.id)errs.push('missing id'); else if(ids.has(n.id))errs.push('this id is used twice'); ids.add(n.id);
    if(!n.title)errs.push('missing title');
    if(!kinds.includes(n.kind))errs.push('kind "'+n.kind+'" must be one of '+kinds.join(', '));
    if(!(n.x>=0&&n.x<=100)||!(n.y>=0&&n.y<=M.height))errs.push('x or y is off the map');
    [...(n.requires||[]),...(n.from||[])].forEach(r=>{if(!(M.nodes||[]).some(m=>m.id===r))errs.push('points to "'+r+'", which is not a stop');});
    if(n.deck){const d=DECKS[n.deck]; if(!d||d.error)errs.push(d?d.error:'deck "'+n.deck+'" did not load'); else if(d.id!==n.deck)errs.push('the deck file says its id is "'+d.id+'" but the map says "'+n.deck+'"');}
    errs.forEach(e=>add('fail',tag+': '+e));
    if(n.kind!=='start'&&!(n.requires||[]).length)add('warn',tag+': has no "requires", so it is open from the beginning');
    if(!errs.length)add('pass',tag+' ('+n.kind+(n.deck?', deck '+n.deck:', no deck yet')+')');
  });
  if(!(M.nodes||[]).some(n=>n.kind==='start'))add('fail','Map: needs one stop with kind "start"');
  return out;
}
function test(){
  let res=[]; WORLDS.forEach(w=>{res=res.concat(validateMap(w));});
  const ids=Object.keys(DECKS).filter(id=>!DECKS[id].error);
  ids.forEach(id=>{res=res.concat(validate(DECKS[id]).map(r=>({l:r.l,m:id+' · '+r.m})));});
  res=res.concat(HELP.validate());
  const cnt=l=>res.filter(r=>r.l===l).length,f=cnt('fail'),w=cnt('warn'),p=cnt('pass');
  const li=l=>res.filter(r=>r.l===l).map(r=>'<li class="'+l+'"><b>'+(l==='fail'?'Error':l==='warn'?'Warning':'OK')+'</b>'+esc(r.m)+'</li>').join('');
  const allNodes=[].concat(...WORLDS.map(w=>w.nodes)),soon=allNodes.filter(n=>n.kind!=='start'&&!n.deck).length;
  const rows=ids.map(id=>{const d=DECKS[id];return '<span>'+esc(id)+'</span><span>'+(lessonsOf(d).length?lessonsOf(d).map(l=>l.slides.length).join(' + ')+' steps, ':'')+drillKinds(d).reduce((s,k)=>s+d.drills[k].questions.length,0)+' questions</span>';}).join('');
  screen({top:bar('Deck test',null),
    body:'<div class="test"><h2>Deck test</h2>'+
      '<p class="verdict'+(f?' bad':'')+'">'+(f?f+(f===1?' error':' errors')+' to fix before students see this':'Map and decks are ready: no errors')+(w?', '+w+(w===1?' warning':' warnings'):'')+'</p>'+
      (f||w?'<ul class="res">'+li('fail')+li('warn')+'</ul>':'')+
      '<details><summary>'+p+' checks passed</summary><ul class="res">'+li('pass')+'</ul></details>'+
      '<p class="tiny">Every graph question is solved from its own graph and compared with the answer key.</p>'+
      '<h3>What is built</h3><div class="kv"><span>Worlds</span><span>'+WORLDS.length+'</span><span>Stops on the maps</span><span>'+allNodes.filter(n=>n.kind!=='start').length+'</span><span>Stops still to build</span><span>'+soon+'</span>'+rows+'</div>'+
      '<h3>Preview</h3><label class="switch" for="pv"><input type="checkbox" id="pv"'+(S.preview?' checked':'')+'> Preview mode</label>'+
      '<p class="tiny">Opens every stop on the map and records nothing. To see every question with its answer, tap a stop and choose Answer key.</p>'+
      '<h3>Testing tools</h3><div class="row"><button class="btn small ghost" id="addplay">Add a game play</button><button class="btn small ghost" id="reset">Reset my progress</button></div></div>'});
  $('#pv').onchange=e=>{S.preview=e.target.checked;save();};
  $('#addplay').onclick=()=>{S.plays++;save();toast('Play added. You have '+S.plays+'.');};
  let armed=false;
  $('#reset').onclick=e=>{
    if(!armed){armed=true;e.target.textContent='Tap again to erase progress';return;}
    const pv=S.preview;S=fresh();S.preview=pv;save();test();toast('Progress reset');
  };
}

/* ---------- start up ---------- */
async function boot(){
  app.innerHTML='<main class="body"><p class="tiny">Loading the map…</p></main>';
  try{const idx=await getJSON('worlds.json'); WORLDS=await Promise.all(idx.worlds.map(getJSON));
    WORLDS.forEach(w=>{if(!w.id)throw Error('A map file has no "id"');}); WORLDS.sort((a,b)=>a.world-b.world);
    MAP=WORLDS.find(w=>w.id===S.world)||WORLDS[0]; S.world=MAP.id;}
  catch(e){app.innerHTML='<main class="body"><p class="verdict bad">'+esc(e.message)+'</p><p class="tiny">If you opened index.html straight from a folder, it cannot read the map and deck files. Open the GitHub Pages address instead.</p></main>';return;}
  const ids=[...new Set([].concat(...WORLDS.map(w=>w.nodes)).map(n=>n.deck).filter(Boolean))];
  await Promise.all(ids.map(async id=>{try{DECKS[id]=await getJSON('decks/'+id+'.json');}catch(e){DECKS[id]={error:e.message};}}));
  try{HELP.setData(await getJSON('glossary.json'));}catch(e){}
  try{APPCODE.setRegistry((await getJSON('stops.json')).v1);}catch(e){}
  await ACCT.start();
  await APPCODE.welcome();
  if(!isInstructor()&&S.preview){S.preview=false;save();}
  MAP=WORLDS.find(w=>w.id===S.world)||MAP; S.world=MAP.id;
  home();
}
boot();
