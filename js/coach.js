// Coach service interface. Future AI provider can implement the same shape.
// Currently backed by RulesCoach. Designed so an AI provider can be plugged in later.
export class CoachService {
  async tips(profile, context) { throw new Error('not implemented'); }
  async swapSuggestion(exerciseId, availableEquipment, injuries, exercises) { throw new Error('not implemented'); }
  async faq(query) { throw new Error('not implemented'); }
}

export class RulesCoach extends CoachService {
  constructor(exercises) { super(); this.exercises = exercises || []; }
  setExercises(exercises) { this.exercises = exercises; }

  async tips(profile, context) {
    const tips = [];
    const injuries = profile.injuries || [];
    if (injuries.includes('lower back')) tips.push('Keep a neutral spine. Swap deadlifts for glute bridges if your back feels sore.');
    if (injuries.includes('knees')) tips.push('Avoid deep lunges. Try wall sits or seated leg extensions instead.');
    if (injuries.includes('shoulders')) tips.push('Skip overhead pressing. Use lateral raises or band pull-aparts.');
    if (context.lowEnergy) tips.push('Low energy detected. Choose a lighter session or a rest day.');
    if (context.missedWorkouts > 0) tips.push('You missed a session this week — no problem, the plan reshuffles automatically.');
    if (tips.length === 0) tips.push('Keep it up! Consistency beats intensity.');
    return tips;
  }

  async swapSuggestion(exerciseId, availableEquipment, injuries) {
    const ex = this.exercises.find((e) => e.id === exerciseId);
    if (!ex) return null;
    const injSet = new Set(injuries.filter(i => i !== 'none'));
    const have = new Set(availableEquipment); have.add('bodyweight only');
    const cands = this.exercises.filter((e) => {
      if (e.id === exerciseId) return false;
      if (e.muscle !== ex.muscle) return false;
      if (e.contraindications.some(c => injSet.has(c))) return false;
      return e.equipment.every(q => have.has(q));
    });
    cands.sort((a,b) => a.difficulty.localeCompare(b.difficulty));
    return cands.slice(0, 3);
  }

  async faq(query) {
    const q = (query || '').toLowerCase();
    const faqs = [
      { q: 'no barbell today', a: 'Use dumbbells, resistance bands, or bodyweight versions of the same movement.' },
      { q: 'no gym', a: 'All plans work with bodyweight only, dumbbells, or bands. Pick "home" in Settings.' },
      { q: 'sore muscles', a: 'Take a rest day or do light cardio/stretching. Don\'t train through sharp pain.' },
      { q: 'missed workout', a: 'No failure — the plan reshuffles the week instead of marking failure.' },
      { q: 'calories too low', a: 'Targets never drop below 1,200 kcal/day. Add a snack if you feel weak.' },
      { q: 'budget meals', a: 'Turn on "Budget-friendly meals" in Settings to prioritize low-cost recipes.' },
    ];
    const match = faqs.find((f) => q.includes(f.q) || f.q.split(' ').some(w => q.includes(w)));
    if (match) return match.a;
    return 'Try asking about equipment swaps, missed workouts, soreness, or budget meals.';
  }
}