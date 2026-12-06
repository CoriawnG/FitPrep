// Calendar export (.ics) of workout schedule
export function generateICS(events, calName = 'FitPrep Workouts') {
  const lines = [];
  lines.push('BEGIN:VCALENDAR');
  lines.push('VERSION:2.0');
  lines.push('PRODID:-//FitPrep//Workout Schedule//EN');
  lines.push('X-WR-CALNAME:' + calName);
  for (const ev of events) {
    lines.push('BEGIN:VEVENT');
    lines.push('UID:' + ev.uid + '@fitprep.app');
    lines.push('DTSTAMP:' + formatICSTime(new Date()));
    lines.push('DTSTART:' + formatICSTime(ev.start));
    lines.push('DTEND:' + formatICSTime(ev.end));
    lines.push('SUMMARY:' + escapeICSText(ev.title));
    if (ev.description) lines.push('DESCRIPTION:' + escapeICSText(ev.description));
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadICS(content, filename = 'fitprep-workouts.ics') {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.style.display = 'none';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatICSTime(d) {
  const pad = (n) => String(n).padStart(2,'0');
  const isUTC = false;
  // floating time (no timezone) - local
  return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}
function escapeICSText(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}