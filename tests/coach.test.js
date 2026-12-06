// Coach rules tests + check-in scoring
import { RulesCoach } from '../js/coach.js';
import { checkinScore, coachAdjustment } from '../js/checkins.js';

let pass = 0, fail = 0;
function assert(cond, msg) { if (cond) pass++; else { fail++; console.error('FAIL:', msg); } }

(async () => {
  const exercises = [
    { id: 'a', name: 'Barbell Curl', muscle: 'arms', difficulty: 'beginner', contraindications: [], equipment: ['barbell + plates'] },
    { id: 'b', name: 'Dumbbell Curl', muscle: 'arms', difficulty: 'beginner', contraindications: [], equipment: ['dumbbells'] },
    { id: 'c', name: 'Bench Press', muscle: 'chest', difficulty: 'intermediate', contraindications: ['shoulders'], equipment: ['barbell + plates','bench'] },
  ];
  const coach = new RulesCoach(exercises);

  // tips
  const tips = await coach.tips({ injuries: ['lower back'] }, {});
  assert(tips.length > 0, 'tips returned');
  assert(tips.some(t => t.toLowerCase().includes('spine')), 'back tip present');

  // swap: barbell curl -> dumbbell curl available
  const swaps = await coach.swapSuggestion('a', ['dumbbells'], []);
  assert(swaps && swaps.length > 0, 'swap suggestion returned');
  assert(swaps.some(s => s.id === 'b'), 'dumbbell curl suggested');

  // swap respects contraindication: shoulders injury -> skip bench press
  const swaps2 = await coach.swapSuggestion('c', ['dumbbells','barbell + plates','bench'], ['shoulders']);
  assert(swaps2.every(s => !s.contraindications.includes('shoulders')), 'swap avoids contraindication');

  // faq
  const a = await coach.faq('no barbell today what instead');
  assert(a.length > 0, 'faq answered');

  // checkin score
  assert(checkinScore({ sleep:5, soreness:1, energy:5, mood:5 }) === 100, 'perfect score');
  assert(checkinScore({ sleep:1, soreness:5, energy:1, mood:1 }) === 20, 'worst score');

  // coach adjustment: low energy -> rest
  const adj = coachAdjustment({ sleep:1, soreness:5, energy:1, mood:1 }, {});
  assert(adj.type === 'rest', 'low score => rest');

  console.log(`coach tests: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();