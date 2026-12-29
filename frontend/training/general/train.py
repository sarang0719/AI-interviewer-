"""Rebuild the models and practice bank from the pinned normalized question data."""
import hashlib, json, math, re
from collections import Counter
from pathlib import Path
from sklearn.feature_extraction import DictVectorizer
from sklearn.linear_model import LogisticRegression

root=Path(__file__).resolve().parent
data=json.loads((root/'questions.json').read_text())
def tokens(text):
    return re.findall(r'[a-z0-9]+',text.lower())
def words(text):
    terms=tokens(text)
    return dict.fromkeys(terms+[' '.join(pair) for pair in zip(terms,terms[1:])],1)
def features(row,answer):
    if row['topic']=='Behavioral HR': return words(answer)
    prompt=row['prompt']
    features={'answer:'+k:v for k,v in words(answer).items()}
    features['overlap']=len(set(tokens(prompt)) & set(tokens(answer)))
    features['length']=math.log1p(len(tokens(answer)))
    if row['topic']=='Logical deduction':
        singular={'mice':'mouse','cats':'cat','wolves':'wolf','sheep':'sheep'}
        facts=prompt.lower()
        person=re.search(r'what is (\w+) afraid',facts)[1]
        category=re.search(r'\b'+person+r' is a (\w+)\.',facts)[1]
        for subject,obj in re.findall(r'(\w+) are afraid of (\w+)\.',facts):
            if singular[obj]==answer:
                features['rule targets option']=1
                if singular[subject]==category: features['rule joins queried membership']=1
    else:
        for word in tokens(prompt):
            for a in tokens(answer): features['pair:'+word+' '+a]=1
    return features
models={}; stats={}; exported=[]
for topic in dict.fromkeys(r['topic'] for r in data):
    subset=[r for r in data if r['topic']==topic]
    train=[r for r in subset if r['split']=='train']
    test=[r for r in subset if r['split']=='test']
    assert not {r['group'] for r in train}&{r['group'] for r in test}
    assert len({r['prompt'].casefold() for r in subset})==len(subset)
    X=[]; y=[]
    for r in train:
        examples=r.get('responses') or [dict(text=t,score=int(t==r['correct'])) for t in r['options']]
        for sample in examples:
            X.append(features(r,sample['text'])); y.append(sample['score'])
    vec=DictVectorizer(); clf=LogisticRegression(max_iter=500,random_state=17).fit(vec.fit_transform(X),y)
    weights=dict(zip(vec.get_feature_names_out(),clf.coef_[0]))
    models[topic]={'bias':float(clf.intercept_[0]),'weights':weights}
    def score(r,t):
        return clf.intercept_[0]+sum(weights.get(k,0)*v for k,v in features(r,t).items())
    hits=0; total=0
    for r in subset:
        if topic=='Behavioral HR':
            guesses=[int(score(r,a['text'])>=0) for a in r['responses']]
            if r['split']=='test':
                hits+=sum(g==a['score'] for g,a in zip(guesses,r['responses']));total+=len(guesses)
            exported.append({k:r[k] for k in ['topic','prompt','source']})
        else:
            # Sort by stable hash before ranking to avoid original correct-first ordering.
            options=sorted(r['options'],key=lambda a:hashlib.sha256((r['prompt']+a).encode()).digest())
            predicted=max(options,key=lambda a:score(r,a))
            if r['split']=='test':
                hits+=int(predicted==r['correct']);total+=1
            exported.append(dict(topic=topic,prompt=r['prompt'],options=options,correct=r['correct'],explanation=r['explanation'],prediction=predicted))
    stats[topic]=dict(correct=hits,total=total,trainingQuestions=len(train),testQuestions=len(test))
(root/'models.json').write_text(json.dumps(models,ensure_ascii=False)+'\n')
(root/'generalBank.json').write_text(json.dumps({'items':exported,'hrModel':models['Behavioral HR'],'stats':stats},ensure_ascii=False)+'\n')
print(json.dumps(stats,indent=2))
