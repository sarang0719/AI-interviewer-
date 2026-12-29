import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { coachingNotes, identifiesAction, newRound, topicAccuracy, topics, type Question } from '../services/generalRound';
import './practice.css';
import { AudioRecorder } from './AudioRecorder';
import { CommunicationReport, type Recording } from './CommunicationReport';

function TopicBenchmarks() {
  return <section aria-labelledby="topic-benchmarks" className="lab-lesson"><h2 id="topic-benchmarks">Model accuracy by topic</h2>
    <p>Behavioral HR measures whether the model recognized a concrete personal action in a written answer. The other rows measure how often it picked the answer key on an unseen question.</p>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Topic','Accuracy','Correct / tested','Training questions'].map(title=><th scope="col" className="p-2" key={title}>{title}</th>)}</tr></thead>
    <tbody>{Object.entries(topicAccuracy).map(([topic,value])=><tr key={topic} className="border-b"><th scope="row" className="p-2">{topic}</th><td className="p-2">{(100*value.correct/value.total).toFixed(2)}%</td><td className="p-2">{value.correct} / {value.total} {topic==='Behavioral HR'?'answers':'questions'}</td><td className="p-2">{value.trainingQuestions}</td></tr>)}</tbody></table></div>
    <details><summary className="cursor-pointer">Dataset and evaluation details</summary><div className="mt-2 space-y-2 text-sm">
      <p>HR uses 24 reported prompts and 96 locally authored, labeled responses. All responses to eight prompts from two themes were held out. Its single action-evidence criterion does not measure overall interview quality.</p>
      <p>Deduction uses synthetic animal-rule stories from bAbI. The model uses features that connect the named individual to a rule. Its result applies to this story format. Trivia uses four options per question; uniform guessing averages 25%. The three smallest tests have just three questions each.</p>
      <p>Scoring uses the official or authored answer key. The fitted model’s selection is shown in the review where available.</p>
      <p>Sources: <a className="underline" href="https://huggingface.co/datasets/landthelab/ai-lab-interview-questions">Land the Lab (CC BY 4.0)</a> · <a className="underline" href="https://huggingface.co/datasets/facebook/babi_qa">bAbI (CC BY 3.0)</a> · <a className="underline" href="https://opentdb.com/api_config.php">Open Trivia DB (CC BY-SA 4.0)</a>.</p>
    </div></details></section>;
}

function Report({questions,answers,onRetry,recordings}:{recordings:Record<number,Recording>;questions:Question[];answers:string[];onRetry:()=>void}) {
  const scored=questions.flatMap((q,i)=>q.type==='choice'?[{q,answer:answers[i]}]:[]);
  const correct=scored.filter(({q,answer})=>q.correct===answer).length;
  const missed=scored.filter(({q,answer})=>q.correct!==answer).map(({q})=>q.topic);
  return <section className="practice-lab"><header className="lab-cover"><div><small>General HR round</small><h1>Round debrief</h1><p>Your results across five knowledge and reasoning questions, plus coaching on your two interview answers.</p></div><div className="lab-score"><strong>{correct}<i> / {scored.length}</i></strong><small>Multiple-choice answers correct</small></div></header>
    <div className="lab-body"><section className="lab-focus"><h2>Your next practice step</h2><p>{missed.length ? 'Review the explanations for '+missed.join(', ')+'. Try explaining each answer in your own words before repeating the round.' : 'You answered every multiple-choice question correctly. Try explaining one solution aloud, then strengthen a written answer with a concrete outcome.'}</p></section>
    <CommunicationReport recordings={recordings} prompts={questions.map(q=>q.prompt)}/><h2>Answer review</h2>{questions.map((q,i)=><article className="lab-review" key={q.prompt}><header><h3>{q.topic}</h3><b>{q.type==='written'?'Coaching':answers[i]===q.correct?'Correct':'Review'}</b></header><p>{q.prompt}</p><blockquote>{answers[i]}</blockquote>
      {q.type==='choice'?<><p><strong>Answer:</strong> {q.correct}</p><p>{q.explanation}</p>{q.prediction && <small>Model selection · {q.prediction}</small>}</>:<><p><strong>Personal action feedback</strong> · {identifiesAction(answers[i])?'The model found wording consistent with a concrete action. Explain what changed after you took it.':'Try naming one thing you personally did, who or what it affected, and the outcome.'}</p><small>This text classifier can misread paraphrases or give credit for an off-topic action.</small>{coachingNotes(q,answers[i]).map(note=><p className="lab-check" key={note.cue}><span><b>{note.similar?'Develop this detail':'Check your answer'}</b> · {note.cue}</span></p>)}</>}
    </article>)}<button className="lab-primary" onClick={onRetry}>Start another round <ArrowRight size={17}/></button></div></section>;
}

export function GeneralRound() {
  const [questions,setQuestions]=useState<Question[]>([]);
  const [answers,setAnswers]=useState<string[]>([]);
  const [step,setStep]=useState(0);
  const [voiceBusy,setVoiceBusy]=useState(false);
  const [recordings,setRecordings]=useState<Record<number,Recording>>({});
  function start() {
    setRecordings({});
    const round=newRound();
    setQuestions(round); setAnswers(round.map(()=>'')); setStep(0);
  }
  function respond(value:string) { setAnswers(previous=>previous.map((a,i)=>i===step?value:a)); }
  const q=questions[step];
  if(questions.length && !q) return <Report recordings={recordings} questions={questions} answers={answers} onRetry={start}/>;
  return <section className="practice-lab"><header className="lab-cover"><div><small>AI Models / Interview practice</small><h1>General HR round</h1><p>Practice how you communicate, solve problems and make decisions in everyday situations.</p></div><div aria-hidden="true" className="lab-art"><i/><i/><i/></div></header>
    <div className="lab-body">{!q?<><h2>Inside this round</h2><p>Type or record two behavioral answers and five multiple-choice questions. Analyze each recording before continuing to include communication feedback in your debrief.</p><div className="lab-grid">{topics.map(topic=><div className="lab-lesson" key={topic}><h3>{topic}</h3></div>)}</div><button className="lab-primary" onClick={start}>Start general round <ArrowRight size={17}/></button><TopicBenchmarks/></>:<>
      <small>Question {step+1} of {questions.length} · {q.topic}</small><progress className="lab-progress" aria-label="Round progress" value={step+1} max={questions.length}/>
      {q.type==='written'?<><label className="lab-question" htmlFor="hr-response">{q.prompt}</label>
      <AudioRecorder onBusyChange={setVoiceBusy} key={step} communicationQuestion={q.prompt} onTranscriptReady={respond}
        onRecordingChange={()=>setRecordings(prev=>{const updated={...prev};delete updated[step];return updated;})}
        onAssessment={(result,audio)=>setRecordings(prev=>({...prev,[step]:{result,audio}}))}/>
      <p>{recordings[step]?'Voice feedback is based on your original recording. You can edit the interview answer below.':'Record up to two minutes and choose Analyze recording, or type your answer below.'}</p><textarea id="hr-response" rows={5} maxLength={4000} value={answers[step]} onChange={e=>respond(e.target.value)}/></>:
      <fieldset className="grid gap-2"><legend className="lab-question mb-4">{q.prompt}</legend>{q.options.map(option=><label key={option} className="lab-course cursor-pointer"><input name="response" type="radio" checked={answers[step]===option} onChange={()=>respond(option)}/>{option}</label>)}</fieldset>}
      <div className="lab-actions"><button disabled={step===0 || voiceBusy} onClick={()=>setStep(step-1)}>Back</button><button className="lab-primary" disabled={voiceBusy || !answers[step].trim()} onClick={()=>setStep(step+1)}>{step===questions.length-1?'View my debrief':'Next question'} <ArrowRight size={17}/></button></div>
    </>}</div></section>;
}
