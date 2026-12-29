const stop = new Set('a an and are as at be by for from how i in into is it my of on or our that the then this to using we will with would'.split(' '));
function features(text: string) {
  const words = (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(w => !stop.has(w));
  return [...new Set([...words, ...words.slice(1).map((w,i) => words[i] + ' ' + w)])];
}
export function fitIndex(examples: string[]) {
const frequency = new Map<string, number>();
for (const sentence of examples) {
  for (const term of features(sentence)) frequency.set(term, (frequency.get(term) ?? 0) + 1);
}
function vector(sentence: string) {
  const weights = new Map(features(sentence).map(term => [term, 1 + Math.log((1 + examples.length) / (1 + (frequency.get(term) ?? 0)))]));
  const norm = Math.hypot(...weights.values()) || 1;
  return new Map([...weights].map(([term, weight]) => [term, weight / norm]));
}
const vectors = new Map(examples.map(s => [s, vector(s)]));
return function similarity(references: string[], answer: string) {
  const passages = answer.split(/[.!?;,\n]+|\b(?:and then|but)\b/i).filter(s => s.trim()).map(vector);

    let best = 0;
    for (const sentence of references) {
      const reference = vectors.get(sentence)!;
      for (const passage of passages) {
        const common = [...reference].filter(([term]) => passage.has(term));
        if (common.filter(([term]) => !term.includes(' ')).length < 2) continue;
        const similarity = common.reduce((sum, [term, weight]) => sum + weight * passage.get(term)!, 0);
        best = Math.max(best, similarity);
      }
    }
    return best;
  };
}
