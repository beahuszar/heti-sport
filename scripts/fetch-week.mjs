import { mkdir, writeFile } from 'node:fs/promises';

const TZ = 'Europe/Budapest';
const OUT = new URL('../site/data/week.json', import.meta.url);

const CHANNELS = {
  'tvchannel-290': 'M4 Sport',
  'tvchannel-320': 'M4 Sport+',
  'tvchannel-90': 'Sport1',
  'tvchannel-44': 'Sport2',
  'tvchannel-94': 'Eurosport 1',
  'tvchannel-37': 'Eurosport 2',
  'tvchannel-305': 'Spíler1 TV',
  'tvchannel-362': 'Spíler2 TV',
  'tvchannel-370': 'Arena4',
  'tvchannel-375': 'Match4',
  'tvchannel-6': 'Duna',
  'tvchannel-1': 'm1',
  'tvchannel-5': 'RTL',
  'tvchannel-3': 'TV2',
};
const SPORT_CHANNELS = new Set(Object.keys(CHANNELS).slice(0, 10));

const HU_TEAMS =
  /Magyarország|NB I|K&H Liga|Magyar Kupa|magyar bajnok|FTC|Fradi|Ferencváros|Győr|Veszprém|Szeged|Pick|OTP Bank|OSC|Vasas|BVSC|Eger|Szolnok|Debrecen|DVSC|Kisvárda|Siófok|Dunaújváros|Érd|Tatabánya|Balatonfüred|Csurgó|Budaörs|Mosonmagyaróvár|Esztergom|Kecskemét|Pécs|PVSK|Honvéd|UVSE|Szentes|Miskolc|Szombathely|Vác|Gyöngyös|Komló|Dabas|Békéscsaba|Kaposvár|Szigetszentmiklós|Orosháza|Hódmezővásárhely/i;

const FOOTBALL_INTL =
  /Bajnokok Ligája|BL\b|Európa[- ]Liga|Konferencia[- ]liga|világbajnokság|vb\b|Európa-bajnokság|Eb\b|Nemzetek Ligája|selejtező|Klub-?világbajnokság|Szuperkupa|Copa América|Afrikai Nemzetek/i;
const OTHER_BALL = /kosárlabda|röplabda|jégkorong|futsal|strandfoci|e-?sport|kézilabda|vízilabda|lövészet/i;

const SKIP =
  /magazin|híradó|összefoglaló|Ez történt|Felvezető|Értékelő|Fradi Tv|Arany pillanatok|Mai helyzet|Sportverda|Szabadidő|esport|All Access|Tisztelt Ász/i;

const TOURNAMENT =
  /Európa-bajnokság|világbajnokság|olimpi|világkupa|Bajnokok Ligája|Európa[- ]Liga|EHF|selejtező|Final Four|Magyar Kupa/i;

// Knockout games are listed before the pairing is known ("1. elődöntő"); keep them until a later run sees the teams.
const teamsUnknown = (t) => TOURNAMENT.test(t) && !/\S - \S/.test(t);
const huOrUnknown = (t) => HU_TEAMS.test(t) || teamsUnknown(t);

const SPORTS = [
  { id: 'vizilabda', test: (t) => /vízilabda/i.test(t) && huOrUnknown(t) },
  { id: 'kezilabda', test: (t) => /kézilabda/i.test(t) && huOrUnknown(t) },
  { id: 'mukorcsolya', test: (t) => /műkorcsolya|jégtánc/i.test(t) },
  { id: 'uszas', test: (t) => /úszás|úszó|rövidpályás/i.test(t) && !/szinkronúsz|műúsz/i.test(t) },
  {
    id: 'torna',
    test: (t) =>
      /szertorna|tornász|^Torna\b|torna[- ]?(vb|Eb|világ|Európa)/i.test(t) &&
      /világkupa|világbajnok|vb\b|Európa-bajnok|Eb\b|olimpi|Grand Prix|Challenge|bajnokság|döntő|selejtező|kupa/i.test(t),
  },
  {
    id: 'tenisz',
    test: (t) =>
      !/asztalitenisz/i.test(t) &&
      /tenisz|Wimbledon|Roland Garros|Australian Open|US Open|ATP|WTA|Davis[- ]kupa|Billie Jean/i.test(t),
  },
  { id: 'atletika', test: (t) => /atlétik|maraton|Gyémánt Liga|mezei fut/i.test(t) },
  { id: 'kerekpar', test: (t) => /kerékpár|Tour de France|Giro d|Vuelta|ciklokrossz|országúti/i.test(t) },
  {
    id: 'foci',
    test: (t) =>
      !OTHER_BALL.test(t) && /labdarúg|foci|UEFA|FIFA/i.test(t) && FOOTBALL_INTL.test(t),
  },
];

const APPARATUS = [
  ['Talaj', /talaj/i],
  ['Lólengés', /lóleng/i],
  ['Gyűrű', /gyűrű/i],
  ['Ugrás', /ugrás/i],
  ['Felemás korlát', /felemás/i],
  ['Korlát', /(?<!felemás )korlát/i],
  ['Nyújtó', /nyújtó/i],
  ['Gerenda', /gerenda/i],
  ['Egyéni összetett', /összetett/i],
  ['Csapat', /csapat/i],
];

function gymnasticsDetails(title, subtitle) {
  const text = `${title} ${subtitle ?? ''}`;
  const gender = [/női|nők/i.test(text) && 'Női', /férfi/i.test(text) && 'Férfi'].filter(Boolean);
  return {
    competition: title.replace(/^(Szer)?torna:\s*/i, ''),
    tags: [...gender, ...APPARATUS.filter(([, re]) => re.test(text)).map(([name]) => name)],
  };
}

function portUrl(path) {
  if (!path) return null;
  const url = new URL(path, 'https://port.hu');
  return url.origin === 'https://port.hu' ? url.href : null;
}

const ymd = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
const weekday = (d) => new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(d);
const addDays = (s, n) => {
  const d = new Date(`${s}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Today until this Sunday; on Sunday also the whole next week.
function weekRange(now = new Date()) {
  const today = ymd(now);
  const order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const idx = order.indexOf(weekday(now));
  return { from: today, to: addDays(today, idx === 6 ? 7 : 6 - idx) };
}

async function fetchDay(day) {
  const params = new URLSearchParams({ i_datetime_from: day, i_datetime_to: day });
  for (const id of Object.keys(CHANNELS)) params.append('channel_id[]', id);
  const res = await fetch(`https://port.hu/tvapi?${params}`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`port.hu ${day}: HTTP ${res.status}`);
  return res.json();
}

async function main() {
  const { from, to } = weekRange();
  const events = new Map();

  for (let day = from; day <= to; day = addDays(day, 1)) {
    const data = await fetchDay(day);
    for (const block of Object.values(data)) {
      for (const ch of block.channels ?? []) {
        for (const p of ch.programs ?? []) {
          const start = p.start_datetime;
          const startDay = ymd(new Date(start));
          if (startDay < from || startDay > to) continue;
          if (p.is_repeat || p.is_child_event) continue;
          const category = p.restriction?.category ?? '';
          if (!SPORT_CHANNELS.has(ch.id) && !category.startsWith('sport')) continue;
          if (category.includes('dokumentum')) continue;

          const text = [p.title, p.episode_title].filter(Boolean).join(' | ');
          if (SKIP.test(text) || /magazin/i.test(p.short_description ?? '')) continue;
          const sport = SPORTS.find((s) => s.test(text));
          if (!sport) continue;

          events.set(p.id, {
            sport: sport.id,
            start,
            end: p.end_datetime,
            channel: CHANNELS[ch.id],
            title: p.title,
            subtitle: p.episode_title || null,
            live: Boolean(p.is_live_mp),
            ...(['kezilabda', 'vizilabda'].includes(sport.id) && !HU_TEAMS.test(text) && { teamsUnknown: true }),
            ...(sport.id === 'torna' && gymnasticsDetails(p.title, p.episode_title)),
            url: portUrl(p.film_url),
          });
        }
      }
    }
  }

  const list = [...events.values()].sort((a, b) => a.start.localeCompare(b.start));
  await mkdir(new URL('.', OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ from, to, updatedAt: new Date().toISOString(), events: list }, null, 2));
  console.log(`${from} – ${to}: ${list.length} esemény`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
