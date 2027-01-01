"""One-time pass: the tester's notes of 2026-12-31 (lessons, explanations) and broken formulas found on the way."""
import json,re,sympy as sp
def load(d): return json.load(open(f'decks/{d}.json',encoding='utf-8'))
def put(d,D):
    o=open(f'decks/{d}.json',encoding='utf-8').read(); m=re.match(r'\{\n( +)',o)
    open(f'decks/{d}.json','w',encoding='utf-8').write(json.dumps(D,ensure_ascii=False,indent=len(m.group(1)) if m else None)+('\n' if o.endswith('\n') else ''))
def qs(D,k='practice'): return {q['id']:q for q in D['drills'][k]['questions']}
x=sp.symbols('x')
def S(e): return sp.sympify(re.sub(r'(\d)\(',r'\1*(',re.sub(r'(\d|\))(x|\()',r'\1*\2',e.replace('^','**'))))
def T(e):   # sympy -> deck markup
    s=str(e).replace('**','^'); s=re.sub(r'(\d)\*',r'\1',s); return s.replace(')*(',')(').replace('x*(','x(').replace('*','')
def frac(t): # the frac{..}{..} of a question
    i=t.index('frac{')+5; d=1;j=i
    while d: d+=(t[j]=='{')-(t[j]=='}'); j+=1
    a=t[i:j-1]; k=j+1; d=1; j=k
    while d: d+=(t[j]=='{')-(t[j]=='}'); j+=1
    return a,t[k:j-1]
WHY="The top and the bottom are both heading to 0, and they pull the answer in opposite directions: a tiny top pulls it toward 0, a tiny bottom pulls it toward something huge. $frac{0}{0}$ does not say who wins, so the limit could be any number."

# ---------- Limits: say plainly when a limit does not exist, and what a means ----------
D=load('limits-intro'); L=D['lesson']['slides']; by={s['id']:s for s in L}
by['s07']['explain']+=" We write $lim[x->a] f(x)$ when we mean any spot: **$a$ stands for whatever number $x$ is heading to.** Here $a$ is 2."
by['s12']['after']="From the left the height closes in on 1. From the right it closes in on 3. **When the two sides head to different heights, the two-sided limit does not exist.** We write **DNE** for short."
by['s16']['text']="Same graph. Coming from the left ($x -> 2^-$) it heads to 1. From the right ($x -> 2^+$) it heads to 3. Do the sides agree? Enter the two-sided limit, or DNE if it does not exist.\n$$lim[x->2] f(x)$$"
put('limits-intro',D)

# ---------- Infinite Limits: dividing by something tiny makes something huge ----------
D=load('l-infinite'); L=D['lesson']['slides']
L.insert(0,{"id":"L0","type":"multi","title":"Divide by something tiny","text":"How many pieces of size 0.1 fit in 1? That is what $frac{1}{0.1}$ asks. Keep making the pieces smaller.","parts":[{"label":"$1 ÷ 0.1$ =","answer":10,"tol":0.001},{"label":"$1 ÷ 0.01$ =","answer":100,"tol":0.001},{"label":"$1 ÷ 0.001$ =","answer":1000,"tol":0.001}],"picture":False,"hint":"Ten pieces of size 0.1 make 1. How many pieces of size 0.01 make 1?","explain":"**The smaller the number you divide by, the bigger the answer.** If the bottom keeps shrinking toward 0, the answer grows without end."})
T2=qs(D,'theory')['T2']; T2['text']="You plug in $x = a$ ($a$ is whatever number $x$ is heading to) and get $frac{4}{0}$. The limit is"
T2['explain']="Dividing 4 by something tiny gives something huge. The signs on each side decide whether it is hugely positive or hugely negative."
qs(D,'theory')['T6']['explain']="$tan(x) = frac{sin(x)}{cos(x)}$. Just left of $frac{pi}{2}$, $sin(x)$ is near 1 and $cos(x)$ is a tiny positive number, and 1 divided by a tiny positive number is huge."
for q in qs(D).values():
    if q.get('explain','').startswith('Indeterminate'): q['explain']="Both are heading to 0, so this alone does not tell you the limit: it could turn out to be any number. You rewrite the fraction first, which is what the next stops are about."
    elif q['id'][0]=='P' and q['answer']==1: q['explain']="A nonzero number divided by something tiny is huge, so the limit is $infty$, $-infty$ or DNE. The signs decide which."
put('l-infinite',D)

# ---------- Vertical Asymptotes: factor the bottom first, and why a canceled factor leaves a hole ----------
D=load('l-vasym'); D['lesson']['slides']=[
 {"id":"L1","type":"mc","text":"A rational function (a polynomial over a polynomial) has a **vertical asymptote** where the bottom is 0 and the top is not. Where is the vertical asymptote of\n$$f(x) = frac{x + 1}{x - 3}$$","options":["$x = 3$","$x = -1$","$x = 1$","there is none"],"answer":0,"hint":"Set the bottom equal to 0.","explain":"$x - 3 = 0$ at $x = 3$, and the top is 4 there. Dividing 4 by something tiny gives something huge."},
 {"id":"L3","type":"steps","text":"When the bottom is not already factored, **factor it first**. Then you can see where it is 0.\n$$f(x) = frac{x + 5}{x^2 - x - 6}$$","steps":[
   {"id":"L3.1","type":"expr","text":"Factor the bottom, $x^2 - x - 6$. Fill in the missing factor.","answer":"x + 2","vars":["x"],"label":"$(x - 3)·($","post":"$)$","show":"$x + 2$","hint":"Two numbers that multiply to $-6$ and add to $-1$: one is $-3$.","work":"bottom: $(x - 3)(x + 2)$"},
   {"id":"L3.2","type":"crit","text":"List every $x$ that makes the bottom 0.","answers":[3,-2],"var":"x","label":"Asymptote at $x$ =","noneText":"There are none","hint":"A product is 0 when one of its factors is 0.","explain":"The top is not 0 at either one, so both are vertical asymptotes.","work":"asymptotes: $x = 3$ and $x = -2$"}]},
 {"id":"L4","type":"multi","title":"What if the top is 0 too?","text":"At $x = 2$ this one is $frac{0}{0}$. Does it blow up there? Check close to 2.\n$$f(x) = frac{x^2 - 4}{x - 2} = frac{(x - 2)(x + 2)}{x - 2}$$","parts":[{"label":"$f(1.99)$ =","answer":3.99,"tol":0.0005},{"label":"$f(2.01)$ =","answer":4.01,"tol":0.0005}],"picture":False,"hint":"Away from 2, the $(x - 2)$ cancels and leaves $x + 2$.","explain":"No blow-up: the heights close in on 4. But $f(2)$ itself is $frac{0}{0}$, which is undefined, so the graph is missing that one point. A single missing point is called a **hole**."},
 {"id":"L2","type":"mc","text":"So the top **and** the bottom of $f(x) = frac{x^2 - 4}{x - 2}$ are 0 at $x = 2$, and the $(x - 2)$ cancels completely. At $x = 2$ there is","options":["a hole, not an asymptote","a vertical asymptote","a jump","nothing at all"],"answer":0,"hint":"Do the heights near $x = 2$ blow up, or is just one point missing?","explain":"A factor that cancels completely leaves a hole. A factor that is still on the bottom after canceling makes an asymptote."},
 {"id":"L5","type":"crit","text":"Put it together: factor, cancel, then look at what is left on the bottom. List every vertical asymptote of\n$$f(x) = frac{x - 1}{x^2 + 2x - 3}$$","answers":[-3],"var":"x","label":"Asymptote at $x$ =","noneText":"There are none","hint":"$x^2 + 2x - 3 = (x - 1)(x + 3)$. Which factor cancels?","explain":"$frac{x - 1}{(x - 1)(x + 3)}$: the $(x - 1)$ cancels, so there is a hole at $x = 1$. The $(x + 3)$ stays, so there is an asymptote at $x = -3$."}]
for q in qs(D).values():
    if q['id'][0] not in 'AH': continue
    a,b=frac(q['text']); A,B=S(a),S(b); g=sp.gcd(A,B); left=sp.factor(sp.cancel(B/g))
    roots=sorted(set(sp.real_roots(sp.Poly(B,x))) if B.has(x) else [],key=float); va=[r for r in roots if left.subs(x,r)==0]; ho=[r for r in roots if r not in va]
    if q['id'][0]=='A': assert sorted(map(float,va))==sorted(map(float,q['answers'])),q
    fb=T(sp.factor(B)); s=f"The bottom factors as ${fb}$. " if fb.replace(' ','')!=T(B).replace(' ','') and sp.factor(B)!=B else ''
    if not roots: e=f"${b} = 0$ has no real solution: the bottom is never 0."
    else:
        e=s
        if ho: 
            e+=f"The factor that is 0 at "+' and '.join(f'$x = {r}$' for r in ho)+" cancels with the top, so there is a hole there. "
        if va:
            e+=("What is left on the bottom" if ho else "The bottom")+" is 0 at "+' and '.join(f'$x = {r}$' for r in va)+(", so the graph blows up there." )
            if any(A.subs(x,r)==0 for r in va): e+=" (The top is 0 there too, but canceling does not use up the whole factor.)"
        else: e+="Nothing is left on the bottom to make an asymptote."
    if q['id'][0]=='H':
        at=sp.Rational(re.search(r'x = (-?\d+)',q['text']).group(1)); assert (at in va)==(q['options'][q['answer']]=='a vertical asymptote'),q
        e=(s+f"At $x = {at}$ the top and the bottom are both 0, and the factor cancels completely. One point is missing: a hole.") if at in ho else (s+f"At $x = {at}$ the bottom is 0 and nothing cancels it, so the graph blows up: an asymptote.")
    q['explain']=e
put('l-vasym',D)

# ---------- Limit Laws: all the laws on the first screen, in words and with numbers ----------
D=load('l-laws'); L=D['lesson']['slides']; by={s['id']:s for s in L}
by['L1'].update(text="**Limits split apart** means this: to find the limit of something built from pieces, find the limit of each piece by itself, then put the answers back together. It works when $lim[x->a] f(x)$ and $lim[x->a] g(x)$ both **exist**. Match each limit to its split-apart version.",hint="Look at how the pieces are joined: a plus stays a plus, and a times stays a times.")
by['L4']['text']="Split a **polynomial** apart with the laws and every piece is easy, so you can just plug in. Find\n$$lim[x->2] (x^3 - 2x + 1)$$"
by['L5']['explain']=WHY+" Algebra (factor, conjugate, combine) rewrites the fraction so you can see the answer."
by['L5']['hint']="The top wants to make the answer 0 and the bottom wants to make it huge. Can you tell who wins just from $frac{0}{0}$?"
L.insert(0,{"id":"L0","type":"cards","title":"The limit laws","text":"Here they all are. Say $f$ is heading to 6 and $g$ is heading to 2. Tap each law to see it with those numbers. (They stay under **Look up** whenever you need them.)","cards":[
 ["Sum","lim (f + g) = lim f + lim g","Add the two limits: $6 + 2 = 8$."],
 ["Difference","lim (f - g) = lim f - lim g","Subtract the two limits: $6 - 2 = 4$."],
 ["Constant multiple","lim (c·f) = c·lim f","A number in front waits outside. With $c = 5$: $5·6 = 30$."],
 ["Product","lim (f·g) = (lim f)(lim g)","Multiply the two limits: $6·2 = 12$."],
 ["Quotient","lim frac{f}{g} = frac{lim f}{lim g}","Divide the two limits: $frac{6}{2} = 3$. Only when the bottom's limit is not 0."],
 ["Power and root","lim f^n = (lim f)^n","Take the limit first, then the power: $6^2 = 36$. Roots work the same way, as long as the root makes sense."]]})
L.append({"id":"L6","type":"match","title":"Why 0/0 could be anything","text":"Plug $x = 0$ into each of these and you get $frac{0}{0}$ every time. Simplify each one, then match it to its limit as $x -> 0$.","pairs":[["$frac{5x}{x}$","5"],["$frac{x^2}{x}$","0"],["$frac{x}{x^3}$","$infty$"]],"hint":"Cancel an $x$ from the top and bottom of each one first.","explain":"Same $frac{0}{0}$, three different answers: 5, 0 and $infty$. That is why $frac{0}{0}$ is never the answer, only a sign that there is more to do."})
P=qs(D)
for q in P.values():
    if q['id'][0]!='K': continue
    o=q['options'][q['answer']]
    a,b=frac(q['text'])
    if o.startswith('0 over 0'):
        q['explain']=WHY+(" Here you would use the special trig limit $frac{sin(x)}{x} -> 1$." if 'sin' in a else f" The algebra here is to factor and cancel: ${a} = {T(sp.factor(S(a)))}$.")
    elif o.startswith('a nonzero'): q['explain']="Only the bottom is heading to 0. A nonzero number divided by something tiny is huge, so the limit is $infty$, $-infty$ or DNE."
    else: q['explain']="The bottom is not 0, so nothing goes wrong. The number you get is the limit."
T_=qs(D,'theory'); T_['T4']['explain']="As $x -> 0$, $frac{5x}{x}$ and $frac{x^2}{x}$ are both $frac{0}{0}$, but their limits are 5 and 0. $frac{0}{0}$ does not decide the answer, so the limit might be any number, or might not exist."
T_['T3']['explain']="A **polynomial** is made of whole-number powers of $x$ with numbers in front, added together, like $x^3 - 2x + 1$. Its graph has no holes or breaks, so the limit is the value you get by plugging in."
put('l-laws',D)

# ---------- Factor: why the fraction is 0/0, the cubes pattern, and clearer endings ----------
D=load('l-factor'); by={s['id']:s for s in D['lesson']['slides']}
by['L1']['explain']="That shared factor is what makes both of them 0. Cancel it and the $frac{0}{0}$ is gone."
P=qs(D); CUBE="**Cubes pattern:** $a^3 - b^3 = (a - b)(a^2 + ab + b^2)$ and $a^3 + b^3 = (a + b)(a^2 - ab + b^2)$. "
SQ="**Difference of squares:** $a^2 - b^2 = (a - b)(a + b)$. "
for q in P.values():
    t=q['text']; cube=re.search(r'x\^3 ([-+]) (8|1)(?!\d)',t); sq=re.search(r'x\^2 - (1|4|9|16)(?!\d)(?!x)',t)
    which=CUBE+("Here $b$ is 2, because $2^3 = 8$." if cube and cube.group(2)=='8' else "Here $b$ is 1, because $1^3 = 1$.") if cube else None
    if cube:
        for o in [q]+q.get('steps',[]):
            if o is q and q.get('steps'): continue
            if o is q or 'Factor' in o.get('text',''): o['hint']=which
    elif 'x^3 - x' in t:
        for o in [q]+q.get('steps',[]):
            if (o is q and not q.get('steps')) or 'Factor' in o.get('text',''): o['hint']="Pull out an $x$ first. What is left is a difference of squares."
    elif sq:
        for o in [q]+q.get('steps',[]):
            if (o is q and not q.get('steps')) or 'Factor' in o.get('text',''): o['hint']=SQ+"Use it on the piece that looks like $x^2$ minus a number, then factor anything else."
P['C17']['explain']="$frac{x - 1}{(x - 1)(x + 2)}$: cancel the common factor to get $frac{1}{x + 2}$."
P['X47']['explain']="$frac{x - 2}{(x - 2)^2} = frac{1}{x - 2}$. That goes to $-infty$ on the left of 2 and $infty$ on the right, so the limit does not exist."
P['X48']['explain']="$frac{x + 1}{(x + 1)^2} = frac{1}{x + 1}$. That goes to $-infty$ on the left of $-1$ and $infty$ on the right, so the limit does not exist."
P['X49']['explain']="$frac{(x - 1)(x + 1)}{(x - 1)^3} = frac{x + 1}{(x - 1)^2}$. The top is near 2 and the bottom is tiny and positive on both sides, so the limit is $infty$."
P['X50']['explain']="$frac{x}{x^3} = frac{1}{x^2}$. The bottom is tiny and positive on both sides, so the limit is $infty$."
T_=qs(D,'theory'); T_['T1']['explain']="$frac{0}{0}$ could turn out to be anything, so you are not done. Both parts are 0 at the same number, which means they share a factor. Cancel it and try again."
put('l-factor',D)

# ---------- Limits at Infinity: finish explanations that showed raw answers ----------
D=load('l-atinf'); P=qs(D)
for k,v in {'E53':"The graph of $e^x$ climbs faster and faster, so the limit is $infty$.",'E54':"$e^(-10) = frac{1}{e^10}$ is already tiny. Far to the left the graph hugs height 0.",'E55':"$e^(-x) = frac{1}{e^x}$: 1 divided by something huge heads to 0.",'E56':"$ln(x)$ climbs slowly, but it never stops, so the limit is $infty$.",'E57':"The graph of $arctan(x)$ levels off at height $frac{pi}{2} ≈ 1.571$.",'E58':"Far to the left the graph of $arctan(x)$ levels off at height $-frac{pi}{2} ≈ -1.571$.",'E61':"The top stays between $-1$ and 1 while the bottom gets huge, so the fraction heads to 0.",'E62':"$frac{1}{x}$ heads to 0, which leaves 2."}.items(): P[k]['explain']=v
P['R41']['explain']="For huge $x$, $e^x$ is far bigger than the other terms, so compare $frac{3e^x}{-5e^x} = -frac{3}{5}$."
put('l-atinf',D)

# ---------- the same 0/0 idea wherever it comes back ----------
D=load('l-combo')
by={q['id']:q for q in D['drills']['theory']['questions']}
by['T2']['explain']="$frac{0}{0}$ does not decide the answer. As $x -> 0$, $frac{5x}{x}$ heads to 5 and $frac{x^2}{x}$ heads to 0. The limit might be any number, or might not exist."
by['T4'].setdefault('explain','')
put('l-combo',D)
D=load('l-trig')
for q in qs(D).values():
    if 'explain' in q: q['explain']=re.sub(r'(?<!\d)1x','x',q['explain'])
put('l-trig',D)

# ---------- formulas that had lost a letter (x^2 shown as ^2, ln x as n x, e^x as ^x) ----------
n=0
for d in('intercepts','asym','curve','review3'):
    D=load(d)
    for dr in D['drills'].values():
        for q in dr['questions']:
            t=q.get('text','')
            u=re.sub(r'(= )\^(\d)',r'\1x^\2',t); u=re.sub(r'(= )n x',r'\1ln x',u); u=re.sub(r'(= )\^(x|\(-x\))',r'\1e^\2',u)
            if u!=t: q['text']=u; n+=1; print(d,q['id'],u[-60:],q['answers'],q.get('explain','')[:70])
    put(d,D)
print(n,'formulas repaired')
