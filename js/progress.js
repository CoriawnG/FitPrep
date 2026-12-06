// Progress dashboard utilities + SVG sparkline charts
export function weightChart(points) {
  // points: [{date, weight}]
  if (points.length < 2) return '<p class="muted small">Log your weight to see the trend.</p>';
  const xs = points.map((_, i) => i);
  const ys = points.map(p => p.weight);
  const minY = Math.min(...ys) - 2, maxY = Math.max(...ys) + 2;
  const w = 300, h = 120, pad = 24;
  const scaleX = (i) => pad + (i / (points.length - 1)) * (w - 2 * pad);
  const scaleY = (v) => h - pad - ((v - minY) / (maxY - minY)) * (h - 2 * pad);
  let d = '';
  points.forEach((p, i) => {
    d += (i === 0 ? 'M' : 'L') + scaleX(i) + ',' + scaleY(p.weight);
  });
  return `<svg width="${w}" height="${h}" class="chart" role="img" aria-label="Weight trend">
    <polyline fill="none" stroke="#38bdf8" stroke-width="2.5" points="${d}" />
    ${points.map((p,i)=>`<circle cx="${scaleX(i)}" cy="${scaleY(p.weight)}" r="3" fill="#38bdf8"/>`).join('')}
  </svg>`;
}

export function strengthChart(liftLogs) {
  // liftLogs: [{exerciseId, date, maxWeight}]
  if (!liftLogs.length) return '<p class="muted small">Log sets to see strength progress.</p>';
  // group by exercise, show latest max per exercise
  const byEx = {};
  liftLogs.forEach(l => { if (!byEx[l.exerciseId]) byEx[l.exerciseId] = []; byEx[l.exerciseId].push(l); });
  const rows = Object.entries(byEx).map(([exId, logs]) => {
    logs.sort((a,b)=> new Date(a.date)-new Date(b.date));
    const last = logs[logs.length-1];
    return `<div class="strength-row"><span class="small muted">${exId}</span><span class="bold">${Number(last.maxWeight).toFixed(1)} kg</span><span class="muted small">(${logs.length} sessions)</span></div>`;
  }).join('');
  return `<div class="strength-list">${rows}</div>`;
}

export function streakChart(checkins) {
  // count consecutive days with check-in
  const dates = [...new Set(checkins.map(c => c.date))].sort();
  let streak = 0, best = 0;
  const today = new Date().toISOString().slice(0,10);
  // simple: count from today backwards
  let d = new Date();
  for (let i = 0; i < 60; i++) {
    const ds = new Date(d).toISOString().slice(0,10);
    if (dates.includes(ds)) streak++; else break;
    d.setDate(d.getDate() - 1);
  }
  return `<div class="stat"><div class="stat-value">${streak}</div><div class="stat-label">day streak</div></div>`;
}

export function formatWeight(v, unit) {
  if (!v) return '-';
  const kg = unit === 'lbs' ? v * 0.453592 : v;
  return unit === 'lbs' ? `${v.toFixed(1)} lb` : `${v.toFixed(1)} kg`;
}