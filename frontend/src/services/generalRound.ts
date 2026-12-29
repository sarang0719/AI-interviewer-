import bank from './generalBank.json';
import { fitIndex } from './practiceIndex';

type CoachingPoint = { cue: string; examples: string[] };
type Written = { type:'written'; topic:'Behavioral HR'; prompt:string; points:CoachingPoint[] };
type Choice = { type:'choice'; topic:string; prompt:string; options:string[]; correct:string; explanation:string; prediction?:string };
export type Question = Written | Choice;
const choice = (topic:string, prompt:string, correct:string, others:string[], explanation:string):Choice =>
  ({type:'choice',topic,prompt,correct,options:[correct,...others],explanation});
const point = (cue:string, ...examples:string[]):CoachingPoint => ({cue, examples});
const behavioral: Written[] = [
  {type:'written',topic:'Behavioral HR',prompt:'Tell me about a disagreement with a teammate. What did you do, and what changed afterward?',points:[
    point('Describe how you learned what the other person needed.','I listened to their concerns','I asked for their perspective','We discussed why we disagreed','I asked clarifying questions'),
    point('Describe the agreement you reached and how you checked it worked.','We agreed on a plan','We tested both ideas','We reached a compromise','We checked the result together')]},
  {type:'written',topic:'Behavioral HR',prompt:'Tell me about a mistake you made at work, in school, or on a personal project. How did you respond?',points:[
    point('Describe how you took responsibility and addressed the immediate impact.','I told my team about the mistake','I took responsibility','I corrected the error','I informed the people affected'),
    point('Explain one change you made to prevent it happening again.','I added a checklist','I introduced a review step','I wrote a test','I documented the steps to prevent another mistake')]},
  {type:'written',topic:'Behavioral HR',prompt:'Two important deadlines fell on the same day. How did you decide what came first, and how did you communicate that decision?',points:[
    point('Name the impact or dependency you used to prioritize.','I compared the impact','I checked dependencies','I prioritized the task blocking others','I considered urgency and importance'),
    point('Explain how you aligned expectations with the people affected.','I negotiated a new deadline','I updated the team','I communicated the tradeoff','I agreed on the revised schedule with my manager')]},
  {type:'written',topic:'Behavioral HR',prompt:'Describe a piece of feedback that changed how you worked. What did you try, and how did you tell whether it helped?',points:[
    point('Name one concrete change you made in response to the feedback.','I changed my approach','I started sending shorter updates','I practiced the presentation','I revised my process'),
    point('Explain how you checked the effect of that change.','I asked for feedback again','I compared the results','I measured the improvement','I followed up with my colleague')]}
];
const logic='Logical deduction', numbers='Numerical reasoning', verbal='Verbal reasoning', knowledge='General knowledge', judgment='Workplace judgment';
const groups: Choice[][] = [
  [
    choice(logic,'Every document in folder A was reviewed. One reviewed document is called Delta. What follows?','Delta may or may not be in folder A.',['Delta must be in folder A.','Delta cannot be in folder A.','Every reviewed document is in folder A.'],'Membership in A implies review. Review alone does not establish membership.'),
    choice(logic,'Mira presents before Dev. Dev presents before Lin. Which statement must be true?','Mira presents before Lin.',['Lin presents before Mira.','Dev presents first.','Mira presents immediately before Lin.'],'Following the two ordering constraints puts Mira ahead of Lin, even if other speakers present between them.'),
    choice(logic,'A valid pass always opens the gate, and the gate is working. A pass did not open it. What follows?','The pass was not valid.',['All passes are invalid.','An invalid pass always opens the gate.','The gate opened earlier.'],'If a valid pass always opens a working gate, failure to open rules out a valid pass.')
  ],[
    choice(numbers,'A team handled 80 requests on Monday and 100 on Tuesday. What was the percentage increase?','25%',['20%','80%','125%'],'The increase was 20 requests. Divide 20 by the original 80 to get 25%.'),
    choice(numbers,'Five people each work four hours at the same rate. How many hours would two people need for the same work?','10 hours',['4 hours','8 hours','20 hours'],'The task needs 20 person-hours. Two people working together need 10 hours each.'),
    choice(numbers,'A train travels 90 km in 90 minutes. What is its average speed?','60 km/h',['90 km/h','45 km/h','100 km/h'],'Ninety minutes is 1.5 hours. Divide 90 km by 1.5 hours.')
  ],[
    choice(verbal,'“Attendance rose after the schedule changed, although the survey did not ask why.” Which summary is supported?','Attendance increased, and the cause is unknown.',['The new schedule caused the increase.','Everyone preferred the new schedule.','The survey measured preferences.'],'The statement establishes timing and leaves the cause open.'),
    choice(verbal,'A memo says “Submitting a draft is optional, but final reports are required.” What must every participant do?','Submit a final report.',['Submit both documents.','Choose one document.','Request permission to skip the draft.'],'Only the final report is described as required.'),
    choice(verbal,'A pilot included only weekday commuters. Which conclusion stays within the evidence?','The results describe the weekday commuters who participated.',['All weekend travelers agree.','The sample represents everyone.','Commuters never travel on weekends.'],'The sample gives direct evidence about its participants. Generalizing further requires additional evidence.')
  ],[
    choice(knowledge,'Which instrument measures atmospheric pressure?','Barometer',['Anemometer','Thermometer','Hygrometer'],'A barometer measures pressure. An anemometer measures wind speed and a hygrometer measures humidity.'),
    choice(knowledge,'Which ocean is the largest by surface area?','Pacific Ocean',['Atlantic Ocean','Indian Ocean','Arctic Ocean'],'The Pacific has the largest surface area of the oceans.'),
    choice(knowledge,'In which city is the Colosseum located?','Rome',['Athens','Florence','Istanbul'],'The Colosseum is an ancient amphitheater in Rome.')
  ],[
    choice(judgment,'You discover a material error in a report just after sending it to a colleague who will use it this afternoon. What is the best first response?','Flag the error promptly and explain which figures are affected.',['Wait for the colleague to spot it.','Quietly edit your personal copy.','Send an unrelated update.'],'Early notice lets your colleague pause decisions while you verify and share the correction.'),
    choice(judgment,'An assignment has two plausible interpretations that would produce different deliverables. What should you do first?','Ask the requester a focused question about the intended outcome.',['Build both versions without discussing cost.','Choose an interpretation at random.','Wait until the deadline to raise it.'],'Clarifying the decision early reduces avoidable rework.'),
    choice(judgment,'A dependency slips and your team is likely to miss a milestone. What update helps colleagues plan?','Share the affected milestone, available options and when you will update them.',['Promise the original date without checking.','Wait until the milestone has passed.','Share the delay only after someone asks.'],'People can adjust their plans when they know the impact, choices and next update.')
  ]
];
export const topicAccuracy = bank.stats;
for (const row of bank.items) {
  if (row.topic === 'Behavioral HR') {
    behavioral.push({type:'written',topic:'Behavioral HR',prompt:row.prompt + ' — use a specific example from your experience.',points:[]});
  } else if (row.options && row.correct && row.explanation) {
    const group = groups.find(items => items[0].topic === row.topic);
    if (!group) throw new Error('Unknown practice topic: ' + row.topic);
    group.push({type:'choice',topic:row.topic,prompt:row.prompt,options:row.options,
      correct:row.correct,explanation:row.explanation,prediction:row.prediction});
  }
}

// This tokenizer and binary feature representation match train.py.
export function identifiesAction(answer:string) {
  const words=answer.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const features=new Set([...words,...words.slice(1).map((word,i)=>words[i]+' '+word)]);
  const weights:Record<string,number>=bank.hrModel.weights;
  let score=bank.hrModel.bias;
  for (const feature of features) score+=Object.hasOwn(weights,feature)?weights[feature]:0;
  return score>=0;
}
export const topics = ['Behavioral HR',...groups.map(group=>group[0].topic)];
function shuffled<T>(items:T[]):T[] {
  const result=[...items];
  for(let i=result.length-1;i>0;i--) {
    const index=Math.floor(Math.random()*(i+1));
    [result[i],result[index]]=[result[index],result[i]];
  }
  return result;
}
export function newRound(): Question[] {
  const [opening,closing]=shuffled(behavioral);
  const middle=shuffled(groups).map(group=>{
    const question=shuffled(group)[0];
    return {...question,options:shuffled(question.options)};
  });
  return [opening,...middle,closing];
}
const similarity=fitIndex(behavioral.flatMap(q=>q.points.flatMap(p=>p.examples)));
export function coachingNotes(q:Written, answer:string) {
  return q.points.map(point=>({cue:point.cue, similar:similarity(point.examples,answer)>=0.24}));
}
