"""Writes the "hint" of every drill question (and every part of a multi-part question) from hints1.txt and
hints2.txt. Safe to run again: a hint already in a deck is never replaced, so hand edits are kept.
Use --list to see what still has no hint.   python3 tools/help/apply_hints.py"""
import json,re,sys,os,glob
from fnmatch import fnmatchcase
H=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.join(H,'..','..')
rules,steps,cur={},[],None
for f in('hints1.txt','hints2.txt'):
    for ln in open(os.path.join(H,f),encoding='utf-8'):
        ln=ln.rstrip('\n')
        if not ln.strip(): continue
        if ln.startswith('## '): cur=ln[3:].strip(); continue
        left,hint=ln.split(' :: ',1)
        ids,_,rx=left.partition('~'); rx=re.compile(rx,re.S) if rx else None
        if cur=='*steps':   # s~regex, or s[deck,deck*]~regex for some decks only
            steps.append((rx,hint,[0],[g.strip() for g in re.sub(r'^s\[?|\]$','',ids).split(',') if g.strip()])); continue
        rules.setdefault(cur,[]).append((ids.split(','),rx,hint,[0]))
def raw(q):
    t=(q.get('text') or '')
    if q['type']=='graph': t=(q.get('ask','')+' '+q.get('side','')+' '+t).strip()
    return t.replace('$$','§')
def dump(D,p):
    t=open(p,encoding='utf-8').read(); return t
AUD={}
bytext,missing,n={},[],0
decks={os.path.basename(p)[:-5]:json.load(open(p,encoding='utf-8')) for p in sorted(glob.glob(os.path.join(ROOT,'decks','*.json')))}
def step(st,d):
    t=((st.get('label') or '')+' '+raw(st)).strip()
    for alt in(raw(st),t):
        if not alt: continue
        for rx,h,c,ds in steps:
            if (not ds or any(fnmatchcase(d,g) for g in ds)) and rx.search(alt): c[0]+=1; return h
def setdef(q,h):
    """put the hint just before the explanation, where people edit it"""
    it=list(q.items()); q.clear(); done=False
    for k,v in it:
        if k=='explain' and not done: q['hint']=h; done=True
        q[k]=v
    if not done: q['hint']=h
order=[d for d in decks if not d.startswith('review')]+[d for d in decks if d.startswith('review')]
for d in order:
    for k,dr in decks[d]['drills'].items():
        if dr.get('exam'): continue
        for q in dr['questions']:
            key=json.dumps([raw(q),q.get('graph') and '',q['type']])
            for st in q.get('steps',[]):
                if 'hint' in st or st['type']=='info': continue
                h=step(st,d)
                if h: setdef(st,h); n+=1; AUD.setdefault(h,{}).setdefault(re.sub(r'-?\d+|§.*?§','#',((st.get('label')or'')+' | '+raw(st)),flags=re.S)[:60],d)
                else: missing.append((d,st.get('id'),st['type'],(st.get('label') or '')+' | '+raw(st)))
            if 'hint' in q: bytext.setdefault(key,q['hint']); continue
            if q.get('steps'): continue   # the parts carry the hints
            h=None
            if d.startswith('review') and key in bytext and not q['id'].startswith('W'): h=bytext[key]
            for ids,rx,hh,c in ([] if h else rules.get(d,[])):
                if any(fnmatchcase(q['id'],g.strip()) for g in ids) and (not rx or rx.search(raw(q))): h=hh; c[0]+=1; break
            if h: setdef(q,h); n+=1; bytext.setdefault(key,h)
            else: missing.append((d,q['id'],q['type'],raw(q)))
print(n,'hints written,',len(missing),'still missing')
for m in missing[:400]: print('  ',*[str(x)[:110] for x in m])
if '--list' in sys.argv:
    for d,rs in rules.items():
        for ids,rx,h,c in rs:
            if not c[0]: print('UNUSED',d,ids,rx and rx.pattern)
    for rx,h,c,ds in steps:
        if not c[0]: print('UNUSED step',rx.pattern)
else:
    for d,D in decks.items():
        p=os.path.join(ROOT,'decks',d+'.json'); old=open(p,encoding='utf-8').read()
        m=re.match(r'\{\n( +)',old); ind=len(m.group(1)) if m else None
        s=json.dumps(D,ensure_ascii=False,indent=ind)+('\n' if old.endswith('\n') else '')
        if json.loads(old)!=D: open(p,'w',encoding='utf-8').write(s)
if '--steps' in sys.argv:
    for h,u in AUD.items():
        print('HINT',h)
        for k,d in list(u.items())[:9]: print('      ',d,repr(k))
