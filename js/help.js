/* Help for students, on every lesson step and drill question:
   - Hint: each question's own "hint", shown when the student taps the button (never in a practice test)
   - words: terms from glossary.json are underlined where they first appear; a tap shows the definition and a picture
   - Look up: this stop's formula sheets, every other sheet, and all the words, from any screen
   All the wording lives in glossary.json and in the decks; nothing here needs to change when it does. */
const HELP=(()=>{
  let G={terms:[],sheets:[]},rx=null,byPhrase={},last=null;
  const MAXLINKS=4, rs=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  function setData(g){
    G=g||G; byPhrase={};
    G.terms.forEach(t=>(t.match||[]).forEach(p=>{byPhrase[p.toLowerCase()]=t;}));
    const ps=Object.keys(byPhrase).sort((a,b)=>b.length-a.length);
    rx=ps.length?new RegExp('(?<![A-Za-z-])('+ps.map(rs).join('|')+')(e?s)?(?![A-Za-z])','gi'):null;
  }
  const term=id=>G.terms.find(t=>t.id===id);
  const fits=t=>{const d=DECK&&DECK.id;return !(t.only&&!t.only.includes(d))&&!(t.skip&&t.skip.includes(d));};
  /* underline the first use of each word inside el; seen = ids already linked on this item */
  function link(el,seen){
    if(!rx||!el)return;
    const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('.math,.dmath,.vtab,.tri,button,svg')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}),nodes=[];
    while(w.nextNode())nodes.push(w.currentNode);
    nodes.forEach(n=>{
      const s=n.nodeValue,out=[];let at=0,m;rx.lastIndex=0;
      while((m=rx.exec(s))){const t=byPhrase[m[1].toLowerCase()];
        if(!t||seen.has(t.id)||seen.size>=MAXLINKS||!fits(t))continue;
        seen.add(t.id);out.push(document.createTextNode(s.slice(at,m.index)));
        const b=document.createElement('button');b.type='button';b.className='gl';b.dataset.term=t.id;b.textContent=m[0];out.push(b);at=m.index+m[0].length;}
      if(out.length){out.push(document.createTextNode(s.slice(at)));n.replaceWith(...out);}
    });
  }
  /* words that appear only in the choices (a choice is a button itself, so it cannot hold a link) or in the symbols */
  function extra(it,seen){
    const out=[],add=t=>{if(t&&!seen.has(t.id)&&seen.size<MAXLINKS+2&&fits(t)){seen.add(t.id);out.push(t);}};
    const src=[].concat(it.options||[],it.blanks||[],it.distractors||[],it.items||[],...(it.pairs||[])).concat(it.type==='bank'?[it.text]:[]).filter(s=>typeof s==='string').map(s=>s.replace(/\$[^$]*\$/g,' ')).join(' ; ');
    if(rx){let m;rx.lastIndex=0;while((m=rx.exec(src)))add(byPhrase[m[1].toLowerCase()]);}
    const raw=[it.text,it.label].filter(Boolean).join(' ');
    G.terms.forEach(t=>{if(t.raw&&new RegExp(t.raw).test(raw))add(t);});
    /* the plain word "asymptote" adds nothing next to a particular kind */
    return out.filter(t=>t.id!=='asym'||!['va','ha','slant'].some(k=>seen.has(k)));
  }
  /* called by mountItem after an item is on the page */
  function decorate(it,host){
    if(typeof CTX!=='undefined'&&CTX==='exam')return;
    const part=host.classList.contains('st-item'),ix=host.querySelector(':scope > .ix'); if(!ix)return;
    const seen=new Set(),p=host.querySelector(':scope > .txt'),h2=host.querySelector(':scope > h2');
    link(h2,seen);link(p,seen); const words=extra(it,seen),hint=it.hint&&it.type!=='steps';
    if(part&&!hint&&!words.length)return;
    const row=document.createElement('div');row.className='help';
    row.innerHTML=(hint?'<button type="button" class="hp hp-h" data-hint aria-expanded="false">Hint</button>':'')+(part?'':'<button type="button" class="hp" data-look>Look up</button>')+
      words.map(t=>'<button type="button" class="gl" data-term="'+t.id+'">'+esc(t.term)+'</button>').join('');
    ix.before(row);
    if(hint)row.querySelector('[data-hint]').onclick=e=>{const b=e.currentTarget;let box=row.nextElementSibling;
      if(box&&box.classList.contains('hintbox')){box.remove();b.setAttribute('aria-expanded','false');return;}
      box=document.createElement('div');box.className='hintbox';box.setAttribute('role','status');box.innerHTML=fmt(it.hint);link(box,new Set(seen));row.after(box);b.setAttribute('aria-expanded','true');};
  }
  /* ---------- the sheet that slides up ---------- */
  function close(){const s=document.getElementById('hs');if(s)s.remove();if(last&&document.contains(last))last.focus({preventScroll:true});last=null;}
  function open(html,label){
    const old=document.getElementById('hs'); if(old)old.remove(); else last=document.activeElement;
    const s=document.createElement('div');s.id='hs';s.className='hs';
    s.innerHTML='<div class="hs-back" data-hsx></div><section class="hs-box" role="dialog" aria-modal="true" aria-label="'+esc(label)+'" tabindex="-1">'+html+'</section>';
    document.body.appendChild(s);s.querySelector('.hs-box').focus({preventScroll:true});
  }
  const head=t=>'<div class="hs-h"><h2>'+fmt(t)+'</h2><button type="button" class="hs-x" data-hsx aria-label="Close">✕</button></div>';
  function word(id){const t=term(id);if(!t)return;
    open(head(t.term)+'<p class="txt">'+fmt(t.def)+'</p>'+(t.graph?'<div class="gwrap">'+plot(t.graph,false).svg+'</div>':'')+'<button type="button" class="link" data-look="words">See all the words</button>',t.term);}
  const sheetHTML=(s,on)=>'<details class="hs-s"'+(on?' open':'')+'><summary>'+esc(s.title)+'</summary><div class="hs-rows">'+s.rows.map(([n,f,note])=>'<div class="hs-r">'+(n?'<b>'+fmt(n)+'</b>':'')+(f?'<span class="hs-f">'+math(f)+'</span>':'')+(note?'<span class="hs-n">'+fmt(note)+'</span>':'')+'</div>').join('')+'</div></details>';
  function look(tab){
    const d=DECK&&DECK.id,mine=G.sheets.filter(s=>d&&s.decks.includes(d)),rest=G.sheets.filter(s=>!mine.includes(s)),W=tab==='words';
    open(head('Look up')+'<div class="hs-tabs"><button type="button" data-look="formulas" aria-pressed="'+!W+'">Formulas</button><button type="button" data-look="words" aria-pressed="'+W+'">Words</button></div>'+
      (W?'<input class="hs-q" type="search" placeholder="Find a word" aria-label="Find a word" autocomplete="off"><dl class="hs-w">'+[...G.terms].sort((a,b)=>a.term.replace(/^\W+/,'').localeCompare(b.term.replace(/^\W+/,''))).map(t=>'<div data-w="'+esc((t.term+' '+(t.match||[]).join(' ')).toLowerCase())+'"><dt>'+esc(t.term)+'</dt><dd>'+fmt(t.def)+(t.graph?' <button type="button" class="link" data-term="'+t.id+'">Picture</button>':'')+'</dd></div>').join('')+'</dl><p class="tiny hs-none" hidden>No word like that here.</p>'
        :(mine.length?'<p class="eyebrow">For this stop</p>'+mine.map((s,i)=>sheetHTML(s,i===0)).join('')+'<p class="eyebrow">Everything else</p>':'')+rest.map(s=>sheetHTML(s,false)).join('')),'Look up');
    const q=document.querySelector('#hs .hs-q');
    if(q)q.oninput=()=>{const v=q.value.trim().toLowerCase();let n=0;document.querySelectorAll('#hs [data-w]').forEach(r=>{r.hidden=!r.dataset.w.includes(v);if(!r.hidden)n++;});document.querySelector('#hs .hs-none').hidden=n>0;};
  }
  document.addEventListener('click',e=>{
    const t=e.target.closest('[data-term]'),l=e.target.closest('[data-look]');
    if(t){e.preventDefault();word(t.dataset.term);}
    else if(l)look(l.dataset.look);
    else if(e.target.closest('[data-hsx]'))close();
  });
  document.addEventListener('keydown',e=>{if(document.getElementById('hs')){if(e.key==='Escape')close();e.stopImmediatePropagation();}},true);
  /* for the deck test */
  function validate(){
    const out=[],add=(l,m)=>out.push({l,m:'Words · '+m}),ids=new Set();
    G.terms.forEach(t=>{const er=[];if(!t.id||ids.has(t.id))er.push('id is missing or used twice');ids.add(t.id);if(!t.term||!t.def)er.push('needs a term and a def');
      if(String(t.def).split('$').length%2===0)er.push('unmatched $ in def');
      [].concat(t.only||[],t.skip||[]).forEach(d=>{if(!DECKS[d])er.push('deck "'+d+'" does not exist');});
      try{if(t.raw)new RegExp(t.raw);if(t.graph)plot(t.graph,false);}catch(x){er.push(x.message);}
      er.forEach(m=>add('fail',(t.term||t.id)+': '+m));if(!er.length)add('pass',t.term);});
    G.sheets.forEach(s=>{const er=[];(s.decks||[]).forEach(d=>{if(!DECKS[d])er.push('deck "'+d+'" does not exist');});
      (s.rows||[]).forEach((r,i)=>{if(!Array.isArray(r)||r.length!==3)er.push('row '+(i+1)+' needs [name, formula, note]');else if(r.some((c,k)=>k!==1&&c.split('$').length%2===0))er.push('unmatched $ in row '+(i+1));});
      er.forEach(m=>add('fail',s.title+': '+m));if(!er.length)add('pass','Sheet: '+s.title);});
    return out;
  }
  return {setData,decorate,link,close,validate,terms:()=>G.terms,sheets:()=>G.sheets};
})();

/* cards (lesson): a list the student can see whole; each card opens to show an example. Done when all are open. */
function mountCards(it,ix,onChange){
  const open=new Set();
  ix.innerHTML='<div class="lcards">'+it.cards.map(([n,f,x],i)=>'<button type="button" class="lcard" data-c="'+i+'" aria-expanded="false"><b>'+fmt(n)+'</b><span class="lc-f">'+math(f)+'</span><span class="lc-x" hidden>'+fmt(x)+'</span></button>').join('')+'</div><p class="tiny lc-n"></p>';
  const say=()=>{$('.lc-n',ix).textContent=open.size>=it.cards.length?'That is all of them.':open.size+' of '+it.cards.length+' opened';};say();
  ix.addEventListener('click',e=>{const b=e.target.closest('.lcard');if(!b)return;const i=+b.dataset.c,x=$('.lc-x',b),on=x.hidden;x.hidden=!on;b.setAttribute('aria-expanded',on);if(on)open.add(i);say();onChange();});
  return {kind:'pass',canGo:()=>open.size>=it.cards.length};
}
