import type { GrowthDef, NeedStep, PeopleDef, VisitorsDef } from '../../sim/types';
import { CAPITAL_GATE, PETROL_SERVICE, PORT_GATE, PORT_WORKS, WORKS_JUNCTION, YARD_GATE } from './saffronMap';

/**
 * Saffron Bay's chain of needs (docs/inkroad-design.md "Why each building is here", sources in
 * docs/inkroad-growth-research.md). Each step: what appears, who builds it, the count that opens it, its real basis.
 * Counts are real people or vehicles a day; *est.* in the design are our estimates. The yearly landmarks keep the survey's years (the Council announces each a year ahead).
 */
/**
 * The trip scale (docs/inkroad-design.md "Two scales"): one drawn works lorry stands for five real loads. The chain's
 * vehicle counts are real vehicles a day, so a drawn lorry counts five and a works bus one (it carries a real bus's crew).
 */
export const LORRY_LOADS = 5;

const step = (s: Omit<NeedStep, 'district'> & { readonly district?: string }): NeedStep => ({ district: 'Saffron Bay', ...s });

const CHAIN: readonly NeedStep[] = [
  step({ id: 'camp', name: "Contractors' Camp", kind: 'port', w: 4, h: 2, look: 'camp', maxLevel: 1, builder: 'contractors', who: 'The port contractors', measure: 'workers', at: 400, year: 1, near: 'gate', sand: true, opposite: true, district: 'Port',
    why: 'Opened because {n} workers ride two hours each way from the capital', basis: "Jebel Ali contractors' village, 1977; the Duqm camps" }),
  step({ id: 'karak', name: 'Karak Van', kind: 'food', w: 2, h: 2, look: 'karak', maxLevel: 1, builder: 'owner', who: 'An owner-driver with a tea van', measure: 'workers', at: 150, year: 1, near: 'gate', sand: true, district: 'Port',
    why: 'Opened because {n} workers pass the site gate every morning', basis: 'Gulf roadside cafeterias' }),
  step({ id: 'petrol', name: 'Port Road Petrol', kind: 'fuel', w: 4, h: 2, level: 2, maxLevel: 2, builder: 'business', who: 'A fuel company', measure: 'vehicles', at: 60, year: 1, near: 'road', linked: true, replaces: 'karak', service: true, district: 'Port',
    why: 'Opened because {n} vehicles a day pass on your port road; the karak van moved into its cafeteria', basis: 'Abu Dhabi planning standards; ADNOC and ENOC highway stations' }),
  step({ id: 'campServices', name: 'Camp Services', kind: 'office', w: 2, h: 2, look: 'camp', maxLevel: 1, builder: 'council', who: 'The Council', measure: 'camp', at: 500, year: 1, near: 'camp', sand: true, district: 'Port',
    why: 'Opened because the camp sleeps {n}: water, power, a first-aid post and a prayer room', basis: 'Jubail, Duqm' }),
  step({ id: 'campShops', name: 'Camp Corner Shops', kind: 'shops', w: 2, h: 2, maxLevel: 2, builder: 'owner', who: 'Small owners', measure: 'camp', at: 1000, year: 1, near: 'camp', sand: true, district: 'Port',
    why: 'Opened because {n} people live at the camp: cafeterias, a grocery, a laundry and a phone shop', basis: 'Abu Dhabi standards: a neighbourhood shop for 1,000 to 2,000 residents' }),
  step({ id: 'mosque', name: 'Small Mosque', kind: 'landmark', w: 2, h: 2, maxLevel: 1, look: 'mosque', builder: 'council', who: 'The Council', measure: 'residents', at: 1000, year: 1, near: 'homes',
    why: 'Opened because {n} people live here: every home within 350 m of a mosque', basis: 'Abu Dhabi mosque rules' }),
  step({ id: 'staff', name: 'Port Staff Housing', kind: 'home', w: 4, h: 2, maxLevel: 3, builder: 'port', who: 'The port company', measure: 'timetable', at: 0, year: 1, near: 'road', linked: true, district: 'Port',
    why: 'Opened because the port opens next year and its permanent staff need homes near it', basis: 'Ruwais, 1980: housing a year before the plant' }),
  step({ id: 'warehouses', name: 'Port Warehouses', kind: 'office', w: 4, h: 2, level: 2, maxLevel: 4, builder: 'port', who: 'The port and the Council', measure: 'timetable', at: 0, year: 2, near: 'port', district: 'Port',
    why: 'Opened because the port opened: container yard, customs, warehouses and workshops', basis: 'Jebel Ali, 1979' }),
  // Later steps: each opens when its count is reached (or on its year).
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

/**
 * The people the port brings, by year (real numbers; *est.* where docs/inkroad-growth-research.md found no source).
 * The port's jobs: about 700 staff hired the year before it opens (Ruwais housed its staff a year ahead), then the
 * port and its logistics grow (a few hundred to about 2,000 direct jobs, two to three times that in trucking and
 * warehouses). Free-zone firms from year 4 (Jebel Ali's opened with 19), about 80 jobs each. Single workers first, 1.3
 * residents a job, then families (2 a job by year 7); residents make a fifth of a job each for one another.
 */
const PEOPLE: PeopleDef = {
  portJobs: [700, 2600, 3600, 3900, 4800, 5600, 6900, 9100, 11200, 13500],
  firms: [0, 0, 0, 14, 20, 28, 30, 32, 36, 38], jobsPerFirm: 80,
  perJob: [1.3, 1.4, 1.6, 1.7, 1.8, 1.9, 2, 2, 2, 2],
  service: 0.2,
  crewHomes: 0.4,
  shopCells: 4.5,
  cellsPerFirm: 2,
};

/**
 * Who comes in by the gates for what the city has: shoppers from the capital for the souk (the Deira re-export
 * trade), the free zone's commuters, the port's visitors and hotel guests. A desert with a building site draws a few.
 */
const VISITORS: VisitorsDef = {
  perCell: { market: 0.35, office: 0.08, port: 0.1, fun: 0.3, mall: 0.25, stadium: 0.04, fair: 0.2 },
  perNeed: { hotel: 0.3, beachHotel: 0.3 },
  throughFull: 14,
};

export const SAFFRON_GROWTH: GrowthDef = {
  // 2: the highway and the port gate on row 11, clear of the beach (November 29). 3: the port at its natural size with
  // its landside entrance, the highway row's reserve band. 4: no fixed port road, the player builds the port's street.
  // Raise it whenever the start moves.
  layout: 4,
  gate: CAPITAL_GATE.id,
  works: {
    lot: PORT_WORKS.name,
    opens: 2,
    routine: {
      // The shift ends about five; deliveries come through the day once the buses are in, the last by three, each
      // unloaded in 20 to 40 minutes: everything is off the map by eight, and nothing stands on the sand at night.
      buses: { kind: 'bus', count: 5, arrive: [5.6, 6.6], leave: [11.75, 12.25] }, seats: 45,
      lorries: { perHour: 1.2, hours: [5.5, 10.5], stay: [0.33, 0.67] },
      // The open port before its street: a trickle of cars set down at its gate over the sand (it works slower: its
      // jobs bring nobody to live here until a street reaches it), all gone by dusk.
      bySand: { perHour: 1.5, hours: [7, 12.5], taxis: 0.3 },
    },
    // The works grow through the first year; the camp (step 1a) opens once about 400 ride in daily, then fills.
    crew: [225, 400, 900, 1300],
    camp: [0, 300, 700, 1100],
    lorryLoads: LORRY_LOADS,
    junction: WORKS_JUNCTION,
    portGate: PORT_GATE,
    yardGate: YARD_GATE,
    service: PETROL_SERVICE,
  },
  needs: CHAIN,
  people: PEOPLE,
  // The street grid starts on the highway row, by the works' junction (below the terminal's gate).
  grid: { origin: [PORT_WORKS.gx + 1, WORKS_JUNCTION[1]], module: 2, streets: 8 },
  visitors: VISITORS,
  scale: 0.8,
};
