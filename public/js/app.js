const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
let lat, lon, calDate;

// --- Location ---
function getLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      pos => { lat = pos.coords.latitude; lon = pos.coords.longitude; init(); },
      () => { lat = 40.7128; lon = -74.0060; init(); } // fallback NYC
    );
  } else { lat = 40.7128; lon = -74.0060; init(); }
}

async function init() {
  const today = new Date().toISOString().split('T')[0];
  const res = await fetch(`/api/timings/${today}?lat=${lat}&lon=${lon}`);
  const data = await res.json();
  const d = data.data;

  // Dates
  document.getElementById('hijriDate').textContent =
    `${d.hijri.day} ${d.hijri.month.english} ${d.hijri.year} AH`;
  document.getElementById('gregorianDate').textContent =
    new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  document.getElementById('location').textContent = `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;

  // Prayer times
  const times = {};
  for (const p of PRAYERS) {
    const raw = d.timings[p]; // "04:32" or "04:32 (GMT-5)"
    const t = raw.split(' ')[0];
    times[p] = t;
    document.getElementById(p.toLowerCase()).textContent = t;
  }

  // Countdown
  startCountdown(times);

  // Calendar
  calDate = new Date();
  renderCalendar();
}

function startCountdown(times) {
  const now = new Date();
  let nextName = null, nextTime = null;

  for (const p of PRAYERS) {
    const [h, m] = times[p].split(':').map(Number);
    const target = new Date(now);
    target.setHours(h, m, 0, 0);
    if (target > now) { nextName = p; nextTime = target; break; }
  }
  if (!nextName) { nextName = 'Fajr'; const [h, m] = times.Fajr.split(':').map(Number); nextTime = new Date(now); nextTime.setDate(nextTime.getDate() + 1); nextTime.setHours(h, m, 0, 0); }

  document.getElementById('nextPrayerName').textContent = `Next: ${nextName}`;
  document.querySelector(`[data-prayer="${nextName}"]`).classList.add('active');

  setInterval(() => {
    const diff = nextTime - new Date();
    if (diff <= 0) { location.reload(); return; }
    const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
    const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
    const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
    document.getElementById('countdown').textContent = `${h}:${m}:${s}`;
  }, 1000);
}

// --- Calendar ---
async function renderCalendar() {
  const y = calDate.getFullYear(), m = calDate.getMonth();
  document.getElementById('calTitle').textContent = calDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const first = new Date(y, m, 1);
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const startDay = first.getDay();
  const today = new Date().toISOString().split('T')[0];

  let html = '';
  for (let i = 0; i < startDay; i++) html += '<td></td>';
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const cls = dateStr === today ? 'today' : '';
    html += `<td class="${cls}">${d}</td>`;
  }
  document.getElementById('calBody').innerHTML = html;
}

document.getElementById('prevMonth').onclick = () => { calDate.setMonth(calDate.getMonth() - 1); renderCalendar(); };
document.getElementById('nextMonth').onclick = () => { calDate.setMonth(calDate.getMonth() + 1); renderCalendar(); };

getLocation();   