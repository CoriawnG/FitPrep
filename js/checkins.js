// Daily check-in + rules-based coach adjustments
export const CHECKIN_FIELDS = ['sleep','soreness','energy','mood']; // 1-5 each

export function createCheckin(date, values) {
  return {
    id: 'ci_' + date + '_' + Date.now(),
    date, // YYYY-MM-DD
    values, // {sleep, soreness, energy, mood} each 1-5
    createdAt: new Date().toISOString(),
  };
}

export function checkinScore(values) {
  // higher = better. soreness inverted.
  const { sleep, soreness, energy, mood } = values;
  return Math.round(((sleep + (6 - soreness) + energy + mood) / 20) * 100);
}

export function coachAdjustment(values, todaysWorkout) {
  // returns {type: 'keep'|'lighten'|'rest', reason, msg}
  const score = checkinScore(values);
  const sore = values.soreness >= 4;
  const tired = values.energy <= 2 || values.sleep <= 2;
  const lowMood = values.mood <= 2;
  if (tired || (sore && lowMood) || score <= 35) {
    return { type: 'rest', reason: 'low_score', msg: 'Your check-in scores are low today. Take a rest or light recovery day.' };
  }
  if (sore || values.energy <= 3) {
    return { type: 'lighten', reason: 'soreness', msg: 'You feel sore or low-energy. Consider lighter weights or fewer sets.' };
  }
  return { type: 'keep', reason: 'ok', msg: 'You feel good — proceed with today\'s session.' };
}