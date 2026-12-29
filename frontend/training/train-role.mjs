// Run from frontend with Node 24: node training/train-role.mjs
import fs from 'node:fs';
import { tracks } from '../src/services/practiceCorpus.ts';
import { fitIndex } from '../src/services/practiceIndex.ts';
const scenarios = Object.values(tracks).flat();
const classes = scenarios.flatMap(s => s.criteria.map(c => ({action:c.action, examples:[c.action, ...c.examples]})));
const rows = file => fs.readFileSync(new URL(file,import.meta.url),'utf8').trim().split(/\r?\n/).map(row => row.split('\t'));
for (const [skill,index,sentence] of rows('additions.tsv')) {
  const scenario = scenarios.find(s => s.skill === skill);
  classes.find(c => c.action === scenario.criteria[Number(index)].action).examples.push(sentence);
}
// Two intact focus-traversal test titles from the collected W3C ARIA-AT CSV.
const keyboard = classes.find(c => c.action === 'Complete the whole form using a keyboard.');
const csv = fs.readFileSync(new URL('modal-tests.csv',import.meta.url),'utf8');
for (const line of csv.split(/\r?\n/)) {
  if (/^navTo(Last|First)FocusableElementModalDialog,/.test(line)) keyboard.examples.push(line.split(',')[1]);
}
const publicAnswers = JSON.parse(fs.readFileSync(new URL('public-answers.json',import.meta.url),'utf8'));
for (const [id,skill,index,phrase] of rows('public-labels.tsv')) {
  const answer = publicAnswers.find(a => String(a.answer_id) === id);
  const plain = answer.answer_html.replace(/<[^>]*>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').toLowerCase();
  if (!plain.includes(phrase.toLowerCase())) throw Error('Check annotation for ' + id);
  const action = scenarios.find(s => s.skill === skill).criteria[Number(index)].action;
  const refs = classes.find(c => c.action === action).examples;
  if (!refs.includes(phrase)) refs.push(phrase);
}
const corpus = classes.flatMap(c => c.examples);
const scores = [];
// Fit the decision threshold using out-of-example scores and the other criterion
// from the same scenario as a hard negative. Held-out responses enter only below.
for (const [index,category] of classes.entries()) {
  for (const sentence of category.examples) {
    const score = fitIndex(corpus.filter(s => s !== sentence));
    scores.push([score(category.examples.filter(s => s !== sentence),sentence),true]);
    scores.push([score(classes[index ^ 1].examples,sentence),false]);
  }
}
let threshold = 0.01, best = -1;
for (let i=1;i<=80;i++) {
  const correct = scores.filter(([score,label]) => (score >= i/100) === label).length;
  if (correct > best) { best=correct; threshold=i/100; }
}
const similarity = fitIndex(corpus);
const holdout = rows('holdout.tsv');
const metrics = { correct:0, total:0, answers:holdout.length, exact:0, tp:0, tn:0, fp:0, fn:0 };
const perRole = Object.fromEntries(Object.keys(tracks).map(role => [role,{correct:0,total:0,exact:0,answers:0}]));
for (const [skill,labels,answer] of holdout) {
  if (corpus.includes(answer)) throw Error('Training overlap');
  const scenario = scenarios.find(s => s.skill === skill);
  const role = Object.keys(tracks).find(name => tracks[name].includes(scenario));
  const stats = perRole[role];
  stats.answers++;
  let exact=true;
  scenario.criteria.forEach(({action},i) => {
    const matched = similarity(classes.find(c => c.action === action).examples,answer) >= threshold;
    const label = labels[i] === '1';
    metrics.total++; stats.total++;
    if (matched === label) { metrics.correct++; stats.correct++; } else exact=false;
    metrics[matched ? (label?'tp':'fp') : (label?'fn':'tn')]++;
  });
  if(exact) { metrics.exact++; stats.exact++; }
}
// Separate diagnostic on complete public posts. Labels were assigned for this
// exercise. Votes and acceptance never act as gold-standard rubric labels.
const publicTest = {answers:0, correct:0, total:0};
const trainingIds = new Set(rows('public-labels.tsv').map(row => row[0]));
for (const [id,skill,labels] of rows('public-holdout.tsv')) {
  if (trainingIds.has(id)) throw Error('Public answer overlap');
  const post = publicAnswers.find(a => String(a.answer_id) === id);
  const text = post.answer_html.replace(/<[^>]*>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  scenarios.find(s => s.skill === skill).criteria.forEach(({action},i) => {
    const refs = classes.find(c => c.action === action).examples;
    if ((similarity(refs,text) >= threshold) === (labels[i] === '1')) publicTest.correct++;
    publicTest.total++;
  });
  publicTest.answers++;
}
const model = { publicTest, classes, threshold, trainingCount:corpus.length, metrics, perRole };
fs.writeFileSync(new URL('../src/services/practiceModel.json',import.meta.url), JSON.stringify(model,null,2)+'\n');
console.log({threshold,trainingCount:corpus.length,metrics});
