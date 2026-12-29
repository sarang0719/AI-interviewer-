import { useEffect, useState } from 'react';
import type { CommunicationResult } from '../services/api';
export type Recording = { result:CommunicationResult; audio:Blob };
function AnswerReport({entry,prompt}:{entry:Recording;prompt:string}) {
  const [url,setUrl]=useState('');
  useEffect(()=>{
    const source=URL.createObjectURL(entry.audio);
    setUrl(source);
    return ()=>URL.revokeObjectURL(source);
  },[entry.audio]);
  const {result}=entry;
  const ranked=Object.entries(result.scores).filter(([,item])=>item.score!==null)
    .sort((a,b)=>(b[1].score??0)-(a[1].score??0));
  return <article className="lab-review space-y-3"><h3>{prompt}</h3>
    <b>Communication · {result.overall===null?'Partial assessment':result.overall.toFixed(1)+' / 10'}</b>
    {ranked.length>1 && <p><b>Strongest signal</b> · {ranked[0][0]} &nbsp; <b>Practice focus</b> · {ranked[ranked.length-1][0]}</p>}
    {url && <audio controls src={url} aria-label="Original recording"/>}
    <details><summary>Transcript used for analysis</summary><p>{result.transcript}</p></details>
    <div className="grid sm:grid-cols-2 gap-3">{Object.entries(result.scores).map(([name,item])=><div className="lab-lesson" key={name}>
      <h4><b>{name}</b> · {item.score===null?'Insufficient evidence':item.score.toFixed(1)+' / 10'}</h4>
      {item.score!==null && <progress aria-label={name} className="lab-progress" max={10} value={item.score}/>}
      <p>{item.feedback}</p></div>)}</div>
    {result.words.length>0 && <div><h4><b>Sounds to review</b></h4><p>Replay these approximate timestamps. ARPAbet shows a dictionary pronunciation. Accent and recording differences can produce a mismatch.</p>
    {result.words.map(w=><p key={w.start+'-'+w.word}>{w.start.toFixed(1)}–{w.end.toFixed(1)} s · <b>{w.word}</b> · {w.phones} · {w.syllables} syllable(s)</p>)}</div>}
  </article>;
}
export function CommunicationReport({recordings,prompts}:{recordings:Record<number,Recording>;prompts:string[]}) {
  const entries=Object.entries(recordings);
  return <section className="space-y-3" aria-label="Communication Skills Report"><h2>Communication Skills Report</h2>
    <p>{entries.length?'Each recording receives six equally weighted coaching estimates. An overall score requires all six.':'Record and analyze a behavioral answer to receive communication feedback here.'}</p>
    {entries.map(([i,entry])=><AnswerReport key={i} entry={entry} prompt={prompts[Number(i)]}/>)}</section>;
}
