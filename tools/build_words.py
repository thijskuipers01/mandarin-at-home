"""Makes src/words.json from words.txt, sentences.txt and starter.txt.
Pinyin comes from CC-CEDICT; tools/overrides.txt settles words with several readings."""
import re,json,sys,pickle,os,collections,unicodedata
from pypinyin import lazy_pinyin,Style
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class U(pickle.Unpickler):
    def find_class(s,m,n): raise Exception('blocked')
D=collections.defaultdict(list)
for l in U(open(sys.argv[1],'rb')).load():
    m=re.match(r'(\S+) (\S+) \[(.+?)\] /(.*)/',l)
    if m and not re.match(r'(old |)variant of|surname ',m[4]): D[m[2]].append((m[3],m[4]))
def mark(s):
    s=s.lower().replace('u:','ü').replace('v','ü');t=s[-1]
    if not t.isdigit(): return s
    s,t=s[:-1],int(t)
    if t==5: return s
    i=next((s.index(c) for c in 'ae' if c in s),None)
    if i is None: i=s.index('o') if 'ou' in s else max(s.rfind(c) for c in 'iouü')
    return unicodedata.normalize('NFC',s[:i+1]+' \u0304\u0301\u030c\u0300'[t]+s[i+1:])
def tone(s):
    d=unicodedata.normalize('NFD',s)
    return next((n for n,c in enumerate('\u0304\u0301\u030c\u0300',1) if c in d),0)
OV=dict(l.strip().split('=') for l in open(R+'/tools/overrides.txt') if '=' in l)
han=lambda s:''.join(re.findall('[\u4e00-\u9fff]',s))
warn=[]
def word(w):
    if w in OV: return OV[w].split()
    c={p.lower() for p,g in D.get(w,[]) if len(p.split())==len(w)}
    if len(c)>1: warn.append((w,[(p,g[:40]) for p,g in D[w]]))
    if c: return [mark(x) for x in sorted(c)[0].split()]
TOK=[]
def seg(s):
    """longest match, left to right; my own words and overrides win"""
    o=[];i=0;TOK.clear()
    while i<len(s):
        for n in range(min(7,len(s)-i),0,-1):
            w=s[i:i+n]
            if w in OV or w in PY or (n>1 and word(w)): o+= (OV[w].split() if w in OV else PY.get(w) or word(w));TOK.append(w);i+=n;break
        else: o+=lazy_pinyin(s[i],style=Style.TONE);i+=1
    return o
def sandhi(h,p):
    p=list(p)
    for i in range(1,len(h)-1):  # 看一看: the 一 is light
        if h[i]=='一' and h[i-1]==h[i+1]: p[i]='yi'
    for i,c in enumerate(h[:-1]):
        t=tone(p[i+1])
        if c=='不' and p[i]=='bù' and t==4: p[i]='bú'
        if c=='一' and p[i]=='yī' and h[i+1] not in '月楼二三百千万数加是' and not(i and h[i-1] in '第十期'): p[i]='yí' if t==4 or h[i+1]=='个' else 'yì'
        if c=='一' and p[i]=='yī' and h[i+1] in '百千': p[i]='yì'
        if c=='一' and p[i]=='yī' and h[i+1]=='万': p[i]='yí'
    return p
decks=[];words={};S=[];PY={}
def read(f):
    d=None
    for l in open(R+'/src/'+f):
        l=l.rstrip('\n')
        if not l: continue
        if l[0]=='@':
            a=l[1:].split('|');d=a[0]
            if d not in [x['id'] for x in decks]: decks.append(dict(id=d,zh=a[1],en=a[2]))
        else: yield d,l
for d,l in read('starter.txt'):
    f=l.split('|');words[f[0]]=dict(h=f[0],p=f[1],e=f[2],l=f[3],d=d);PY[f[0]]=f[1].split();S.append((f[4],f[5],f[6],f[0],set()))
new=[]
for d,l in read('words.txt'):
    for x in re.split(r';(?=[A-Z]?[\u4e00-\u9fff]+=)',l):
        h,e=x.split('=',1)
        if h in words: warn.append(('DUP '+h,words[h]['d'],d));continue
        words[h]=dict(h=h,e=e,l='',d=d);new.append(h)
raw={}
for h in new:
    p=word(h)
    if p: PY[h]=p
for h in sorted((h for h in new if h not in PY),key=len):
    p=seg(han(h)); PY[h]=p; warn.append(('SEG',h,' '.join(p)))
for h in new:
    p=sandhi(han(h),PY[h])
    assert len(p)==len(han(h)),h
    words[h]['p']=' '.join(p)
    q=lazy_pinyin(han(h),style=Style.TONE)
    if h in OV or any(a!=b for a,b in zip(PY[h],q)): warn.append(('CMP',h,words[h]['p'],' '.join(q)))
def pin(s,w=None):
    """pinyin for a whole sentence, and its words; w (the word it belongs to) keeps its own reading"""
    p=[];t=set()
    if w: s=s.replace(w,'|'+w+'|')
    for clause in re.split(r'[^\u4e00-\u9fff|]+',s):  # tones only change inside a clause
        q=[]
        for part in clause.split('|'):  # a | in the source files forces a word boundary
            if part: q+=PY[w] if part==w else seg(part);t|=set(TOK)
        p+=sandhi(clause.replace('|',''),q)
    assert len(p)==len(han(s)),s
    return ' '.join(p),t
for l in open(R+'/src/word_sentences.txt'):
    w,*s,e=l.rstrip('\n').split('|');s='|'.join(s);S.append((s.replace('|',''),pin(s,w)[0],e,w,set()))
stories=[];k=None
for l in open(R+'/src/stories.txt'):
    l=l.rstrip('\n')
    if not l: continue
    if l[0]=='@': k=l[1:]
    elif l[0]=='#': h,e=l[1:].split('|');stories.append(dict(d=k,h=h,p=pin(h)[0],e=e,t=[[]]))
    elif l=='-': stories[-1]['t'].append([])
    else: h,e=l.split('=');stories[-1]['t'][-1].append([h.replace('|',''),pin(h)[0],e])
for l in open(R+'/src/sentences.txt'):
    if '=' not in l: continue
    s,e=l.strip().split('=',1);p,t=pin(s);s=s.replace('|','')
    S.append((s,p,e,None,t))
sent=[dict(h=a,p=b,e=c) for a,b,c,*_ in S]
used=0
for h,w in words.items():
    own=[i for i,s in enumerate(S) if s[3]==h]
    if own: w['s']=own[0]
    else:
        c=[i for i,s in enumerate(S) if (h in s[4] or len(h)>1 and h in s[0]) and han(s[0])!=h]
        if c: w['s']=min(c,key=lambda i:(S[i][3] is not None,len(S[i][0])))
    used+='s' in w
json.dump(dict(decks=decks,words=list(words.values()),sentences=sent,stories=stories),open(R+'/src/words.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(words),'words',len(decks),'topics',used,'with sentence',len(stories),'stories')
if '-v' in sys.argv:
    for w in warn: print(*w)
if '-s' in sys.argv:  # every syllable where a second dictionary disagrees
    for a,b in [(x[0],x[1]) for x in S]+[(l[0],l[1]) for t in stories for q in t['t'] for l in q]+[(t['h'],t['p']) for t in stories]:
        h=han(a);q=sandhi(h,lazy_pinyin(h,style=Style.TONE));d=[c+x+'/'+y for c,x,y in zip(h,b.split(),q) if x!=y]
        if d: print(a,*d)
