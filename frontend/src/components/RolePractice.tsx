import { useState } from 'react';
import { ArrowUpRight, ArrowRight, Check, Circle, Layers, CircuitBoard, Database, Workflow, Code2, BookOpen } from 'lucide-react';
import { evaluate, tracks, model } from '../services/rolePractice';
import { curriculum } from '../services/courseLibrary';
import './practice.css';

const roles = Object.keys(tracks);
const icons = [Layers, CircuitBoard, Database, Workflow, Code2];
const metrics = model.metrics;
const accuracy = (100 * metrics.correct / metrics.total).toFixed(2);

function ModelDetails() {
  return <details className="lab-details"><summary>Model accuracy &amp; training data · {accuracy}%</summary>
    <p>The local example-matching model was fitted on {model.trainingCount} labeled examples, from the coaching corpus, ARIA-AT test titles and annotated Stack Overflow answer excerpts. It learned its decision threshold from training examples only.</p>
    <p>On {metrics.answers} separately authored practice answers, it correctly classified {metrics.correct} of {metrics.total} criteria ({accuracy}%). Both labels were right for {metrics.exact} of {metrics.answers} answers. It missed {metrics.fn} positive criteria and marked {metrics.fp} extra matches. Real interview accuracy is unknown. Similar wording, including a negated action, can trigger a match.</p>
    <p>Six new scenarios adapt reported questions for this practice track. The source archive includes 2,322 question records and 171 community answers from 12 threads. Community votes are stored as metadata. The scorer learns only from examples mapped to its rubric.</p>
    <p>Public-answer check for Algorithms Engineer: {model.publicTest.correct}/{model.publicTest.total} correct criterion decisions on {model.publicTest.answers} held-out community posts, including code. Labels were assigned for this exercise. Interviewer-rated candidate accuracy is unmeasured for all five roles.</p>
    <p><a href="https://huggingface.co/datasets/landthelab/ai-lab-interview-questions" target="_blank" rel="noreferrer">Land the Lab question records (CC BY 4.0)</a> · <a href="https://stackoverflow.com/q/2553522" target="_blank" rel="noreferrer">Example scored discussion</a></p>
    <a href="https://github.com/w3c/aria-at/tree/master/tests/apg/modal-dialog/data" target="_blank" rel="noreferrer">Public W3C test data ↗</a>
  </details>;
}
function Course({skill}: {skill: string}) {
  const course = curriculum[skill];
  return <a className="lab-course" href={course.url} target="_blank" rel="noreferrer"><BookOpen size={18}/><span><small>{course.provider}</small><b>{course.title}</b></span><ArrowUpRight size={16}/></a>;
}
export function RolePractice() {
  const [role,setRole] = useState(roles[0]);
  const [step,setStep] = useState(-1);
  const [answers,setAnswers] = useState<string[]>([]);
  const questions = tracks[role];
  const start = () => { setAnswers(questions.map(() => '')); setStep(0); };
  if (step === questions.length) {
    const results = questions.map((q,i) => ({q, answer:answers[i], criteria:evaluate(q,answers[i])}));
    const matched = results.flatMap(r => r.criteria).filter(c => c.matched).length;
    const priorities = [...results].sort((a,b) => a.criteria.filter(c=>c.matched).length - b.criteria.filter(c=>c.matched).length);
    const focus = priorities[0].q.skill;
    return <section className="practice-lab">
      <header className="lab-cover"><div><small>Interview debrief / {role}</small><h1>Your practice report</h1><p>{matched === 6 ? 'Build on your answers with an applied exercise.' : 'Start with the skill that showed the least evidence in your answers.'}</p></div><div className="lab-score"><strong>{matched}<i>/ 6</i></strong><small>Criteria demonstrated</small></div></header>
      <div className="lab-body"><div className="lab-focus"><small>{matched === 6 ? 'Extension exercise' : 'First coaching priority'}</small><h2>{focus}</h2><p>{curriculum[focus].exercise}</p><Course skill={focus}/></div>
      <h2>Answer review</h2>{results.map(({q,answer,criteria}) => <article className="lab-review" key={q.skill}><header><h3>{q.skill}</h3><b>{criteria.filter(c=>c.matched).length} / {criteria.length}</b></header><p>{q.question}</p><blockquote>{answer}</blockquote>{criteria.map(c => <div className="lab-check" key={c.action}>{c.matched ? <Check size={17}/> : <Circle size={16}/>}<span><b>{c.matched ? 'Matched' : 'Practice next'}</b> · {c.action}</span></div>)}</article>)}
      <h2>Your learning plan</h2><div className="lab-grid">{priorities.map(({q}) => <article className="lab-lesson" key={q.skill}><h3>{q.skill}</h3><p>{curriculum[q.skill].exercise}</p><Course skill={q.skill}/></article>)}</div>
      <button className="lab-primary" onClick={()=>setStep(-1)}>Practice again <ArrowRight size={17}/></button><ModelDetails/></div></section>;
  }
  return <section className="practice-lab"><header className="lab-cover"><div><small>AI Models / Role practice</small><h1>Interview studio</h1><p>Work through three workplace decisions and get a learning plan built from your answers.</p></div><div aria-hidden="true" className="lab-art"><i/><i/><i/></div></header>
    <div className="lab-body">{step < 0 ? <>
      <h2>Choose your role</h2><div className="lab-grid">{roles.map((name,i) => {const Icon=icons[i]; return <button className="lab-role" key={name} aria-pressed={role===name} onClick={()=>setRole(name)}><span><Icon/>{role===name && <Check size={18}/>}</span><b>{name}</b><small>{tracks[name].map(q=>q.skill).join(' · ')}</small></button>;})}</div>
      <button className="lab-primary" onClick={start}>Start interview <ArrowRight size={17}/></button>
      <section aria-labelledby="role-accuracy"><h2 id="role-accuracy">Accuracy by role</h2><p className="mb-3">Held-out practice answers · two rubric decisions per answer. Each track was tested on the three scenarios it teaches.</p>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Role','Criteria correct','Accuracy','Both criteria correct'].map(title=><th key={title} className="p-2" scope="col">{title}</th>)}</tr></thead><tbody>{Object.entries(model.perRole).map(([name,stats])=><tr key={name} className="border-b"><th scope="row" className="p-2">{name}</th><td className="p-2">{stats.correct}/{stats.total}</td><td className="p-2">{(100*stats.correct/stats.total).toFixed(2)}%</td><td className="p-2">{stats.exact}/{stats.answers} answers</td></tr>)}</tbody></table></div></section>
      <h2>Role reading list</h2><div className="lab-grid">{questions.map(q=><Course key={q.skill} skill={q.skill}/>)}</div>
    </> : <>
      <small>{role} / Scenario {step+1} of {questions.length}</small><progress className="lab-progress" max={questions.length} value={step+1}/>
      <h2>{questions[step].skill}</h2><label className="lab-question" htmlFor="role-answer">{questions[step].question}</label>
      {questions[step].source && <a className="underline text-sm" href={questions[step].source} target="_blank" rel="noreferrer">Reported interview question ↗</a>}
      <textarea id="role-answer" rows={5} maxLength={4000} value={answers[step]} onChange={e=>setAnswers(answers.map((a,i)=>i===step?e.target.value:a))}/>
      <div className="lab-actions"><button onClick={()=>setStep(step-1)}>Back</button><button className="lab-primary" disabled={!answers[step]?.trim()} onClick={()=>setStep(step+1)}>{step===2?'View my report':'Next scenario'} <ArrowRight size={17}/></button></div>
    </>}<ModelDetails/></div></section>;
}
