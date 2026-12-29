import { tracks, type Scenario } from './practiceCorpus';
import { fitIndex } from './practiceIndex';
import model from './practiceModel.json';
export { tracks, model };
const similarity = fitIndex(model.classes.flatMap(c => c.examples));
export function evaluate(scenario: Scenario, answer: string) {
  return scenario.criteria.map(({action}) => {
    const category = model.classes.find(c => c.action === action)!;
    return { action, matched: similarity(category.examples, answer) >= model.threshold };
  });
}
