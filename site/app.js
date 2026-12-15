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

const TZ = 'Europe/Budapest';
const dayFmt = new Intl.DateTimeFormat('hu-HU', { timeZone: TZ, weekday: 'long', month: 'short', day: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('hu-HU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const dateFmt = new Intl.DateTimeFormat('hu-HU', { timeZone: TZ, month: 'long', day: 'numeric' });

const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children.filter((c) => c != null));
  return node;
};

function row(e) {
  const start = new Date(e.start);
  const label = e.competition ?? e.title;
  const showSub = e.subtitle && !label.includes(e.subtitle);
  const title = e.url ? el('a', { href: e.url, target: '_blank', rel: 'noopener' }, label) : label;
  return el(
    'li',
    { class: start < new Date() ? 'past' : '' },
    el('span', { class: 'day' }, dayFmt.format(start)),
    el('span', { class: 'time' }, timeFmt.format(start)),
    el('span', { class: 'channel' }, e.channel),
    el(
      'span',
      { class: 'title' },
      e.live ? el('span', { class: 'live' }, 'ÉLŐ') : null,
      title,
      showSub ? el('small', {}, e.subtitle) : null,
      e.tags?.length ? el('span', { class: 'tags' }, ...e.tags.map((t) => el('span', { class: 'tag' }, t))) : null,
      e.teamsUnknown ? el('span', { class: 'tags' }, el('span', { class: 'tag' }, 'csapatok még nem ismertek')) : null,
    ),
  );
}

async function main() {
  const res = await fetch('data/week.json', { cache: 'no-store' });
  const data = await res.json();
  const app = document.getElementById('app');
  const nav = document.getElementById('nav');

  document.getElementById('range').textContent =
    `${dateFmt.format(new Date(`${data.from}T12:00:00`))} – ${dateFmt.format(new Date(`${data.to}T12:00:00`))}`;
  document.getElementById('updated').textContent =
    `Frissítve: ${new Intl.DateTimeFormat('hu-HU', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(data.updatedAt))}`;

  app.replaceChildren(
    ...SPORTS.map((s) => {
      const events = data.events.filter((e) => e.sport === s.id);
      nav.append(el('a', { href: `#${s.id}` }, `${s.icon} ${s.name}`, el('span', { class: 'count' }, String(events.length))));
      return el(
        'section',
        { id: s.id },
        el('h2', {}, el('span', { class: 'icon' }, s.icon), s.name, s.note ? el('small', {}, s.note) : null),
        events.length
          ? el('ul', {}, ...events.map(row))
          : el('p', { class: 'muted empty' }, 'Ezen a héten nincs magyar közvetítés.'),
      );
    }),
  );
}

main().catch(() => {
  document.getElementById('app').innerHTML = '<p class="muted">Nem sikerült betölteni a műsort.</p>';
});
