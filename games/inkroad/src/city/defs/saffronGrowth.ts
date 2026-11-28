import type { GrowthDef, GrowthTargets, LotDef, NeedStep } from '../../sim/types';
import { CAPITAL_GATE, LOTS, PORT_WORKS } from './saffronMap';

/**
 * Saffron Bay's chain of needs (docs/inkroad-design.md "Why each building is here", sources in
 * docs/inkroad-growth-research.md). Each step: what appears, who builds it, the count that opens it, its real basis.
 * Counts are real people or vehicles a day; *est.* in the design are our estimates. Part 1 builds steps 1 to 8; the
 * rest are data part 2 tunes. The yearly landmarks keep the survey's years (the Council announces each a year ahead).
 */
const step = (s: Omit<NeedStep, 'district'> & { readonly district?: string }): NeedStep => ({ district: 'Saffron Bay', ...s });

const CHAIN: readonly NeedStep[] = [
  step({ id: 'camp', name: "Contractors' Camp", kind: 'port', w: 4, h: 2, look: 'camp', maxLevel: 1, builder: 'contractors', who: 'The port contractors', measure: 'start', at: 0, year: 1, near: 'gate', sand: true, district: 'Port',
    why: 'Opened because the port works need {n} workers on site every day', basis: "Jebel Ali contractors' village, 1977; the Duqm camps" }),
  step({ id: 'karak', name: 'Karak Van', kind: 'food', w: 2, h: 2, look: 'karak', maxLevel: 1, builder: 'owner', who: 'An owner-driver with a tea van', measure: 'workers', at: 150, year: 1, near: 'gate', sand: true, district: 'Port',
    why: 'Opened because {n} workers pass the site gate every morning', basis: 'Gulf roadside cafeterias' }),
  step({ id: 'petrol', name: 'Port Road Petrol', kind: 'fuel', w: 4, h: 2, level: 2, maxLevel: 2, builder: 'business', who: 'A fuel company', measure: 'vehicles', at: 300, year: 1, near: 'road', linked: true, replaces: 'karak', district: 'Port',
    why: 'Opened because {n} vehicles a day pass on your port road; the karak van moved into its cafeteria', basis: 'Abu Dhabi planning standards; ADNOC and ENOC highway stations' }),
  step({ id: 'campServices', name: 'Camp Services', kind: 'office', w: 2, h: 2, look: 'camp', maxLevel: 1, builder: 'council', who: 'The Council', measure: 'camp', at: 500, year: 1, near: 'camp', sand: true, district: 'Port',
    why: 'Opened because the camp sleeps {n}: water, power, a first-aid post and a prayer room', basis: 'Jubail, Duqm' }),
  step({ id: 'campShops', name: 'Camp Corner Shops', kind: 'shops', w: 2, h: 2, maxLevel: 2, builder: 'owner', who: 'Small owners', measure: 'camp', at: 1000, year: 1, near: 'camp', sand: true, district: 'Port',
    why: 'Opened because {n} people live at the camp: cafeterias, a grocery, a laundry and a phone shop', basis: 'Abu Dhabi standards: a neighbourhood shop for 1,000 to 2,000 residents' }),
  step({ id: 'mosque', name: 'Small Mosque', kind: 'landmark', w: 2, h: 2, maxLevel: 1, builder: 'council', who: 'The Council', measure: 'residents', at: 1000, year: 1, near: 'homes',
    why: 'Opened because {n} people live here: every home within 350 m of a mosque', basis: 'Abu Dhabi mosque rules' }),
  step({ id: 'staff', name: 'Port Staff Housing', kind: 'home', w: 4, h: 2, maxLevel: 3, builder: 'port', who: 'The port company', measure: 'timetable', at: 0, year: 1, near: 'road', linked: true, district: 'Port',
    why: 'Opened because the port opens next year and its permanent staff need homes near it', basis: 'Ruwais, 1980: housing a year before the plant' }),
  step({ id: 'warehouses', name: 'Port Warehouses', kind: 'office', w: 4, h: 2, level: 2, maxLevel: 4, builder: 'port', who: 'The port and the Council', measure: 'timetable', at: 0, year: 2, near: 'port', district: 'Port',
    why: 'Opened because the port opened: container yard, customs, warehouses and workshops', basis: 'Jebel Ali, 1979' }),
  // Later steps: data for part 2 to tune.
  step({ id: 'supermarket', name: 'Saffron Supermarket', kind: 'shops', w: 4, h: 2, maxLevel: 3, builder: 'business', who: 'A shop owner', measure: 'residents', at: 3000, year: 2, near: 'homes',
    why: 'Opened because {n} people live here now', basis: 'Abu Dhabi standards' }),
  step({ id: 'cafe', name: 'Cardamom Kitchen', kind: 'food', w: 2, h: 2, maxLevel: 1, builder: 'business', who: 'A restaurant owner', measure: 'residents', at: 3000, year: 2, near: 'homes',
    why: 'Opened because {n} people live here and eat out', basis: 'Abu Dhabi standards' }),
  step({ id: 'souk', name: 'Pepper Market', kind: 'market', w: 4, h: 3, level: 1, maxLevel: 4, builder: 'council', who: 'The Council, for the traders', measure: 'timetable', at: 0, year: 2, near: 'road', district: 'Market',
    why: 'Opened because the port is open and cheap imports flow: shoppers come from other cities by the highway', basis: 'Deira souks, the re-export trade' }),
  step({ id: 'nursery', name: 'Little Dates Nursery', kind: 'nursery', w: 2, h: 2, maxLevel: 1, builder: 'developer', who: 'A developer', measure: 'residents', at: 5000, year: 3, near: 'homes',
    why: 'Opened because {n} people live here, with small children', basis: 'Abu Dhabi standards: a nursery for 5,000 to 10,000' }),
  step({ id: 'clinic', name: 'Palm Clinic', kind: 'office', w: 2, h: 2, maxLevel: 1, builder: 'council', who: 'The Council', measure: 'residents', at: 4000, year: 3, near: 'homes',
    why: 'Opened because {n} people live here: a clinic from 4,000', basis: 'Abu Dhabi standards' }),
  step({ id: 'school', name: 'Saffron School', kind: 'school', w: 4, h: 3, level: 1, maxLevel: 2, builder: 'council', who: 'The Council', measure: 'timetable', at: 0, year: 3, near: 'homes',
    why: 'Opened because the families brought their children: about 500 of school age', basis: "School sizes in Abu Dhabi standards; Ruwais' eight schools" }),
  step({ id: 'carpet', name: 'Carpet Market', kind: 'market', w: 4, h: 3, level: 2, maxLevel: 4, builder: 'council', who: 'The Council, for the traders', measure: 'timetable', at: 0, year: 3, near: 'road', district: 'Market',
    why: 'Opened because the souk is full: the market doubles', basis: 'Deira souks' }),
  step({ id: 'hotel', name: 'Gateway Hotel', kind: 'office', w: 2, h: 2, level: 2, maxLevel: 4, builder: 'developer', who: 'A developer', measure: 'timetable', at: 0, year: 4, near: 'port',
    why: 'Opened because the free zone firms bring business visitors', basis: 'Jebel Ali Hotel, 1981; JAFZA, 1985' }),
  step({ id: 'hospital', name: 'Bay Hospital', kind: 'hospital', w: 4, h: 3, maxLevel: 1, builder: 'ministry', who: 'The Ministry of Health', measure: 'timetable', at: 0, year: 5, near: 'homes', district: 'South Gardens',
    why: 'Opened because the city needs a hospital of its own', basis: 'Abu Dhabi standards' }),
  step({ id: 'beachHotel', name: 'Pearl Beach Hotel', kind: 'fun', w: 3, h: 2, maxLevel: 1, builder: 'developer', who: 'A developer', measure: 'beach', at: 1, year: 5, near: 'beach',
    why: 'Opened because a beach is reached by street and visitors come on the highway', basis: 'Jebel Ali Beach Hotel' }),
  step({ id: 'highSchool', name: 'Saffron High School', kind: 'school', w: 4, h: 3, maxLevel: 2, builder: 'council', who: 'The Council', measure: 'residents', at: 10000, year: 5, near: 'homes',
    why: 'Opened because {n} people live here: a secondary school from 10,000', basis: 'Abu Dhabi standards' }),
  step({ id: 'stadium', name: 'Moonball Stadium', kind: 'stadium', w: 6, h: 5, maxLevel: 1, builder: 'council', who: 'The Council', measure: 'timetable', at: 0, year: 6, near: 'road', district: 'West Sands',
    why: 'Opened because the city has a team now', basis: 'The survey year 6' }),
  step({ id: 'mall', name: 'The Great Mall', kind: 'mall', w: 6, h: 4, level: 2, maxLevel: 4, builder: 'developer', who: 'A developer', measure: 'timetable', at: 0, year: 8, near: 'road', district: 'West Sands',
    why: 'Opened because 15,000 people and the visitors want one', basis: 'Abu Dhabi standards (15,000 to 80,000)' }),
  step({ id: 'farSchool', name: 'Far Shore School', kind: 'school', w: 4, h: 3, maxLevel: 2, builder: 'council', who: 'The Council', measure: 'timetable', at: 0, year: 9, near: 'homes', district: 'Far Shore',
    why: 'Opened because the far shore has its own children now', basis: 'The survey year 9' }),
  step({ id: 'fair', name: 'The Grand Fair', kind: 'fair', w: 6, h: 5, maxLevel: 1, builder: 'council', who: 'The Council', measure: 'timetable', at: 0, year: 10, near: 'road', district: 'West Sands',
    why: 'Opened because the city has many shops and hotels: the shopping festival', basis: 'Dubai Shopping Festival, 1996' }),
];

const areaOf = (l: LotDef): number => (l.garden ? (l.w * l.h) / 2 : l.w * l.h);
const sumBy = (year: number, kind: string): number => LOTS.filter((l) => l.kind === kind && l.opensYear <= year).reduce((n, l) => n + areaOf(l), 0);
/** Year 1 is the desert: the port's staff and the first villas only. */
const FIRST_YEAR: GrowthTargets = { homes: 16, shops: 0, offices: 0 };

/** Cells of homes, shops and offices by year, as the survey opened them (so each year's demand stays about the same). */
const TARGETS: readonly GrowthTargets[] = Array.from({ length: 10 }, (_, i) => (i === 0 ? FIRST_YEAR : {
  homes: sumBy(i + 1, 'home'), shops: sumBy(i + 1, 'shops'), offices: sumBy(i + 1, 'office'),
}));

export const SAFFRON_GROWTH: GrowthDef = {
  gate: CAPITAL_GATE.id,
  works: {
    lot: PORT_WORKS.name,
    opens: 2,
    routine: {
      buses: { kind: 'bus', count: 5, arrive: [5.6, 6.6], leave: [17, 18.2] }, seats: 45,
      lorries: { perHour: 1.6, hours: [7, 16], stay: [0.4, 1.2] },
    },
    camp: [0, 300, 700, 1100],
  },
  needs: CHAIN,
  targets: TARGETS,
  scale: 0.8,
};
