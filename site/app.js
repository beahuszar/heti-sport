const SPORTS = [
  { id: 'kezilabda', name: 'Kézilabda', icon: '🤾', note: 'válogatott és magyar klubok' },
  { id: 'vizilabda', name: 'Vízilabda', icon: '🤽', note: 'válogatott és magyar klubok' },
  { id: 'foci', name: 'Foci', icon: '⚽', note: 'BL, EL, KL, vb, Eb' },
  { id: 'tenisz', name: 'Tenisz', icon: '🎾' },
  { id: 'atletika', name: 'Atlétika', icon: '🏃' },
  { id: 'kerekpar', name: 'Kerékpár', icon: '🚴' },
  { id: 'mukorcsolya', name: 'Műkorcsolya', icon: '⛸️' },
  { id: 'uszas', name: 'Úszás', icon: '🏊' },
  { id: 'torna', name: 'Torna', icon: '🤸' },
];
const SPORT_BY_ID = Object.fromEntries(SPORTS.map((s) => [s.id, s]));
const STORAGE_KEY = 'heti-sport:filter';

const TZ = 'Europe/Budapest';
const weekdayFmt = new Intl.DateTimeFormat('hu-HU', { timeZone: TZ, weekday: 'long' });
const timeFmt = new Intl.DateTimeFormat('hu-HU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const dateFmt = new Intl.DateTimeFormat('hu-HU', { timeZone: TZ, month: 'long', day: 'numeric' });
const dayLabel = (d) => {
  const w = weekdayFmt.format(d);
  return `${w[0].toUpperCase()}${w.slice(1)}, ${dateFmt.format(d)}`;
};
const ymd = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
const noon = (day) => new Date(`${day}T12:00:00Z`);
const addDays = (day, n) => {
  const d = noon(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children.filter((c) => c != null));
  return node;
};

function row(e) {
  const start = new Date(e.start);
  const sport = SPORT_BY_ID[e.sport];
  const label = e.competition ?? e.title;
  const showSub = e.subtitle && !label.includes(e.subtitle);
  const title = e.url ? el('a', { href: e.url, target: '_blank', rel: 'noopener' }, label) : label;
  const tags = [...(e.tags ?? []), ...(e.teamsUnknown ? ['csapatok még nem ismertek'] : [])];
  return el(
    'li',
    { class: start < new Date() ? 'past' : '' },
    el('span', { class: 'time' }, timeFmt.format(start)),
    el('span', { class: 'sport', title: sport.name, 'aria-label': sport.name }, sport.icon),
    el('span', { class: 'channel' }, e.channel),
    el(
      'span',
      { class: 'title' },
      e.live ? el('span', { class: 'live' }, 'ÉLŐ') : null,
      title,
      showSub ? el('small', {}, e.subtitle) : null,
      tags.length ? el('span', { class: 'tags' }, ...tags.map((t) => el('span', { class: 'tag' }, t))) : null,
    ),
  );
}

function loadFilter(available) {
  try {
    const ids = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return new Set(ids.filter((id) => available.has(id)));
  } catch {
    return new Set();
  }
}

async function main() {
  const res = await fetch('data/week.json', { cache: 'no-store' });
  const data = await res.json();
  const app = document.getElementById('app');
  const nav = document.getElementById('nav');

  document.getElementById('range').textContent = `${dateFmt.format(noon(data.from))} – ${dateFmt.format(noon(data.to))}`;
  document.getElementById('updated').textContent =
    `Frissítve: ${new Intl.DateTimeFormat('hu-HU', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(data.updatedAt))}`;

  const counts = Object.fromEntries(SPORTS.map((s) => [s.id, data.events.filter((e) => e.sport === s.id).length]));
  const available = new Set(SPORTS.filter((s) => counts[s.id]).map((s) => s.id));
  // Empty set = every sport is shown.
  let selected = loadFilter(available);

  const days = [];
  for (let day = data.from; day <= data.to; day = addDays(day, 1)) days.push(day);
  const byDay = Object.fromEntries(days.map((d) => [d, data.events.filter((e) => ymd(new Date(e.start)) === d)]));

  function chip(label, pressed, onClick, attrs = {}) {
    const b = el('button', { type: 'button', 'aria-pressed': String(pressed), ...attrs }, ...label);
    b.addEventListener('click', onClick);
    return b;
  }

  function setFilter(next) {
    selected = next;
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...selected]));
    render();
  }

  function render() {
    const visible = (e) => selected.size === 0 || selected.has(e.sport);

    nav.replaceChildren(
      chip(['Mind'], selected.size === 0, () => setFilter(new Set())),
      ...SPORTS.map((s) => {
        const toggle = () => {
          const next = new Set(selected);
          next.has(s.id) ? next.delete(s.id) : next.add(s.id);
          setFilter(next);
        };
        const attrs = { title: s.note ?? s.name };
        if (!counts[s.id]) Object.assign(attrs, { disabled: '', title: 'Ezen a héten nincs közvetítés' });
        return chip(
          [`${s.icon} ${s.name}`, el('span', { class: 'count' }, String(counts[s.id]))],
          selected.has(s.id),
          toggle,
          attrs,
        );
      }),
    );

    app.replaceChildren(
      ...days.map((day) => {
        const events = byDay[day].filter(visible);
        return el(
          'section',
          { id: `nap-${day}` },
          el('h2', {}, dayLabel(noon(day)), day === ymd(new Date()) ? el('small', {}, 'ma') : null),
          events.length
            ? el('ul', {}, ...events.map(row))
            : el('p', { class: 'muted empty' }, 'Nincs a szűrésnek megfelelő közvetítés.'),
        );
      }),
    );
  }

  render();
}

main().catch(() => {
  document.getElementById('app').innerHTML = '<p class="muted">Nem sikerült betölteni a műsort.</p>';
});
