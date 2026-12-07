from collections import defaultdict
def vwords(chars, gap=2.5):
    """Mots verticaux (texte tourné) : liste de dict(text,xc,top,bottom)."""
    rot=[c for c in chars if abs(c.get('matrix',(1,0,0,1))[0])<1e-6 and c['text'].strip()]
    g=defaultdict(list)
    for c in rot: g[round(c['x0'])].append(c)
    out=[]
    for x,v in g.items():
        v.sort(key=lambda c:c['top'])
        run=[v[0]]
        def flush(run):
            up=run[0]['matrix'][1]>0   # texte de bas en haut
            rr=sorted(run,key=lambda c:-c['top']) if up else run
            out.append(dict(text=''.join(c['text'] for c in rr),xc=(min(c['x0'] for c in run)+max(c['x1'] for c in run))/2,
                            top=min(c['top'] for c in run),bottom=max(c['bottom'] for c in run)))
        for c in v[1:]:
            if c['top']-run[-1]['bottom']>gap: flush(run); run=[c]
            else: run.append(c)
        flush(run)
    return out
