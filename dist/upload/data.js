// All game content and balance numbers live here.

// Keep this false until CrazyGames invites the game to Full Launch: ads are not allowed before that.
export const ADS_ENABLED = false;

export const WORKERS = [
  { id: 'crab',       name: 'Coin Crab',      base: 12,     pps: 0.3,    desc: 'Pinches pearls off the beach' },
  { id: 'gull',       name: 'Gull Courier',   base: 110,    pps: 1.6,      desc: 'Air mail, mostly pearls' },
  { id: 'palm',       name: 'Pearl Palm',     base: 1100,   pps: 8,     desc: 'Grows pearls, not coconuts' },
  { id: 'penguin',    name: 'Penguin Angler', base: 13e3,   pps: 42,    desc: 'Patient. Very patient' },
  { id: 'tug',        name: 'Tiny Tugboat',   base: 150e3,  pps: 210,    desc: 'Hauls pearls by the crate' },
  { id: 'mill',       name: 'Breeze Mill',    base: 1.9e6,  pps: 1150,   desc: 'Polishes pearls with sea wind' },
  { id: 'lighthouse', name: 'Lighthouse',     base: 26e6,   pps: 6500,   desc: 'Guides lost treasure home' },
  { id: 'sub',        name: 'Pocket Sub',     base: 380e6,  pps: 38e3,  desc: 'Scoops up the deep stuff' },
  { id: 'balloon',    name: 'Cloud Balloon',  base: 6e9,    pps: 220e3,    desc: 'Finds pearls above the rain' },
  { id: 'castle',     name: 'Sky Castle',     base: 100e9,  pps: 1.3e6,   desc: 'Royalty pays very well' },
];
export const COST_GROWTH = 1.15;
// Owning this many of a worker doubles its output.
export const MILESTONES = [10, 25, 50, 100, 150, 200, 250, 300, 400, 500];

const TIER_NAMES = {
  crab: ['Shiny Claws', 'Crab Rave', 'Double Pinch', 'Golden Shells'],
  gull: ['Bigger Satchels', 'Tailwind', 'Express Delivery', 'Jet Feathers'],
  palm: ['Sea Fertiliser', 'Tropical Rain', 'Giant Seeds', 'Pearl Blossoms'],
  penguin: ['Better Bait', 'Warm Scarves', 'Two Rods Each', 'Legendary Lures'],
  tug: ['Louder Horns', 'Bigger Crates', 'Turbo Paddles', 'Gold Anchors'],
  mill: ['Silk Sails', 'Smooth Gears', 'Storm Season', 'Diamond Polish'],
  lighthouse: ['Brighter Bulbs', 'Mirror Maze', 'Rainbow Beam', 'Tiny Sun'],
  sub: ['Stretchy Periscope', 'Sonar Ping', 'Robo Arms', 'Abyss Engine'],
  balloon: ['Hotter Air', 'Cloud Nets', 'Star Maps', 'Comet Tether'],
  castle: ['Royal Decree', 'Pearl Tax', 'Golden Towers', 'Endless Banquet'],
};
const TIER_AT = [5, 20, 45, 90];

export const UPGRADES = [];
for (const w of WORKERS) {
  TIER_AT.forEach((n, i) => UPGRADES.push({
    id: `${w.id}${i}`, icon: w.id, name: TIER_NAMES[w.id][i], kind: 'worker', worker: w.id, mult: 2,
    cost: w.base * Math.pow(COST_GROWTH, n) * 7, need: n,
    desc: `${w.name}s earn x2`,
  }));
}
[
  ['Softer Feathers', 100, 2], ['Wiggly Fingers', 1500, 2], ['Ticklish Spots', 30e3, 2], ['Giggle Training', 600e3, 2],
  ['Feather Duster', 15e6, 2], ['Belly Rubs', 500e6, 2], ['Master Tickler', 30e9, 2], ['Legendary Tickle', 2e12, 2],
].forEach(([name, cost, mult], i) => UPGRADES.push({ id: `click${i}`, icon: 'hand', name, kind: 'click', mult, cost, desc: 'Tickles earn x2' }));
[
  ['Echo Giggles', 8e3], ['Teamwork', 250e3], ['Town Parade', 8e6], ['Pearl Festival', 400e6], ['Whale Anthem', 40e9],
].forEach(([name, cost], i) => UPGRADES.push({ id: `share${i}`, icon: 'hand', name, kind: 'share', add: 0.01, cost, desc: 'Each tickle also earns +1% of your pearls per second' }));
[
  ['Town Bakery', 50e3], ['Tiny School', 3e6], ['Street Lamps', 150e6], ['Music Hall', 10e9], ['Grand Harbour', 800e9], ['Golden Statue', 60e12],
].forEach(([name, cost], i) => UPGRADES.push({ id: `town${i}`, icon: 'pearl', name, kind: 'all', mult: 1.25, cost, desc: 'Everything earns +25%' }));
UPGRADES.sort((a, b) => a.cost - b.cost);

// Permanent perks bought with starfish.
export const PERKS = [
  { id: 'start',   name: 'Head Start',      max: 5, cost: 1, grow: 2,   icon: 'crab',       desc: l => `Begin each journey with ${l * 10} Coin Crabs` },
  { id: 'auto',    name: 'Helping Feather', max: 5, cost: 3, grow: 2.2, icon: 'hand',      desc: l => `Tickles the whale ${l}x per second for you` },
  { id: 'meter',   name: 'Extra Ticklish',  max: 4, cost: 2, grow: 2,   icon: 'splash',     desc: l => `Giggle meter fills ${l * 25}% faster` },
  { id: 'splash',  name: 'Longer Splash',   max: 5, cost: 2, grow: 2,   icon: 'splash',     desc: l => `Splash Time lasts +${l * 2}s` },
  { id: 'fish',    name: 'Golden Tide',     max: 4, cost: 3, grow: 2,   icon: 'goldfish',   desc: l => `Golden fish appear ${l * 20}% more often` },
  { id: 'offtime', name: 'Night Shift',     max: 4, cost: 2, grow: 2,   icon: 'lighthouse', desc: l => `Earn while away for up to ${[2, 4, 8, 12, 24][l]} hours` },
  { id: 'offrate', name: 'Trusty Crew',     max: 5, cost: 2, grow: 2,   icon: 'tug',        desc: l => `Earn ${50 + l * 10}% of normal income while away` },
  { id: 'cheap',   name: 'Bulk Discount',   max: 5, cost: 4, grow: 2.2, icon: 'penguin',    desc: l => `Workers cost ${l * 4}% less` },
  { id: 'star',    name: 'Star Power',      max: 10, cost: 5, grow: 1.9, icon: 'star',      desc: l => `All earnings +${l * 25}%` },
];
export const STAR_BONUS = 0.05;
export const STAR_BASE = 1e7;
export const STAR_POW = 0.2;

export const SEAS = [
  { id: 'tropic', name: 'Sunny Lagoon', dives: 0 },
  { id: 'sunset', name: 'Peach Sunset', dives: 1 },
  { id: 'arctic', name: 'Frosty Fjord', dives: 2 },
  { id: 'candy',  name: 'Bubblegum Bay', dives: 4 },
  { id: 'night',  name: 'Starlight Sea', dives: 6 },
];
export const HATS = [
  { id: 'none',   name: 'No hat', need: 0 },
  { id: 'sailor', name: 'Sailor Cap', need: 4 },
  { id: 'party',  name: 'Party Hat', need: 9 },
  { id: 'flower', name: 'Flower Crown', need: 14 },
  { id: 'pirate', name: 'Pirate Hat', need: 19 },
  { id: 'crown',  name: 'Royal Crown', need: 26 },
];

const W = Object.fromEntries(WORKERS.map(w => [w.id, w]));
const own = (id, n, text) => ({ text: text || `Own ${n} ${W[id].name}${n > 1 ? 's' : ''}`, n, get: s => s.workers[id] || 0 });
const upg = n => ({ text: `Buy ${n} upgrade${n > 1 ? 's' : ''}`, n, get: s => s.stats.upgrades });
// One goal at a time, so the player always knows what to do next.
export const GOALS = [
  { text: 'Tickle the whale 10 times', n: 10, get: s => s.stats.clicks },
  own('crab', 1, 'Hire your first Coin Crab'),
  own('crab', 5),
  { text: 'Fill the giggle meter', n: 1, get: s => s.stats.splashes },
  upg(1),
  own('gull', 1, 'Hire a Gull Courier'),
  { text: 'Reach friendship level 2', n: 2, get: s => s.bond.lvl },
  { text: 'Use a whale power', n: 1, get: s => s.stats.powers },
  own('gull', 5),
  upg(3),
  own('palm', 1, 'Plant a Pearl Palm'),
  { text: 'Tap a golden fish', n: 1, get: s => s.stats.fish },
  own('palm', 5),
  own('gull', 15),
  own('penguin', 1, 'Invite a Penguin Angler'),
  upg(8),
  { text: 'Chase off a pirate ship', n: 1, get: s => s.stats.pirates },
  own('penguin', 10),
  own('tug', 1, 'Launch a Tiny Tugboat'),
  { text: 'Tickle the whale 500 times', n: 500, get: s => s.stats.clicks },
  own('tug', 10),
  { text: 'Find 3 treasures', n: 3, get: s => Object.keys(s.treasures).length },
  own('mill', 1, 'Build a Breeze Mill'),
  { text: 'Trigger Splash Time 10 times', n: 10, get: s => s.stats.splashes },
  own('mill', 10),
  own('lighthouse', 1, 'Build a Lighthouse'),
  upg(20),
  { text: 'Take your first Deep Dive', n: 1, get: s => s.dives },
  { text: 'Buy a starfish perk', n: 1, get: s => s.stats.perks },
  own('lighthouse', 10),
  own('sub', 1, 'Launch a Pocket Sub'),
  own('sub', 10),
  { text: 'Tap 10 golden fish', n: 10, get: s => s.stats.fish },
  own('balloon', 1, 'Fly a Cloud Balloon'),
  { text: 'Complete 3 Deep Dives', n: 3, get: s => s.dives },
  own('balloon', 10),
  own('castle', 1, 'Raise a Sky Castle'),
  own('castle', 10),
  { text: 'Complete 6 Deep Dives', n: 6, get: s => s.dives },
  own('castle', 50),
  { text: 'Complete 10 Deep Dives', n: 10, get: s => s.dives },
];

// Friendship with the whale: it grows with every tickle and is never lost.
export const BOND_EARN = 0.02;
export const bondNeed = lvl => Math.round(100 * Math.pow(1.45, lvl - 1));
/** Powers unlocked by friendship. time = seconds active, cool = seconds to recharge. */
export const POWERS = [
  { id: 'party', lvl: 2, name: 'Bubble Party', time: 10, cool: 75, desc: 'Bubbles tickle the whale for you, 12 times a second' },
  { id: 'rain', lvl: 4, name: 'Pearl Rain', time: 0, cool: 180, desc: 'Collect 60 seconds of income at once' },
  { id: 'song', lvl: 6, name: 'Whale Song', time: 20, cool: 300, desc: 'The whole crew earns x3' },
];
/** Treasures come from pirates, golden fish and Deep Dives. */
export const TREASURES = [
  { id: 'conch', name: 'Singing Conch', set: 0 }, { id: 'bottle', name: 'Lost Letter', set: 0 }, { id: 'compass', name: 'Lucky Compass', set: 0 }, { id: 'anchor', name: 'Tiny Anchor', set: 0 },
  { id: 'ring', name: 'Mermaid Ring', set: 1 }, { id: 'goblet', name: 'Royal Goblet', set: 1 }, { id: 'coins', name: 'Pirate Gold', set: 1 }, { id: 'mask', name: 'Jade Mask', set: 1 },
  { id: 'trident', name: 'Sea Trident', set: 2 }, { id: 'music', name: 'Music Box', set: 2 }, { id: 'globe', name: 'Star Globe', set: 2 }, { id: 'egg', name: 'Dragon Egg', set: 2 },
];
export const TREASURE_SETS = ['Beachcomber', 'Treasure Hunter', 'Legends of the Sea'];
export const TREASURE_BONUS = 0.03;
export const SET_BONUS = 0.15;

// Three of these are picked each day. `key` is the counter that is measured.
export const QUESTS = [
  { id: 'tickle', key: 'clicks', n: 300, text: 'Tickle the whale 300 times', icon: 'hand' },
  { id: 'splash', key: 'splashes', n: 4, text: 'Trigger Splash Time 4 times', icon: 'splash' },
  { id: 'fish', key: 'fish', n: 3, text: 'Tap 3 golden fish', icon: 'goldfish' },
  { id: 'hire', key: 'hired', n: 40, text: 'Hire 40 crew', icon: 'crab' },
  { id: 'upgrade', key: 'upgrades', n: 6, text: 'Buy 6 upgrades', icon: 'upgrade' },
  { id: 'pirate', key: 'pirates', n: 1, text: 'Chase off a pirate ship', icon: 'pirate' },
  { id: 'power', key: 'powers', n: 3, text: 'Use 3 whale powers', icon: 'party' },
];
export const QUEST_STARS = 2;

const A = (id, name, desc, test) => ({ id, name, desc, test });
export const AWARDS = [
  A('c1', 'First Giggle', 'Tickle the whale', s => s.stats.clicks >= 1),
  A('c2', 'Ticklish!', 'Tickle 100 times', s => s.stats.clicks >= 100),
  A('c3', 'Belly Laughs', 'Tickle 1,000 times', s => s.stats.clicks >= 1000),
  A('c4', 'Tickle Machine', 'Tickle 10,000 times', s => s.stats.clicks >= 10000),
  A('e1', 'Pocket Money', 'Earn 1,000 pearls', s => s.earned >= 1e3),
  A('e2', 'Pearl Jam', 'Earn 1 million pearls', s => s.earned >= 1e6),
  A('e3', 'Whaley Rich', 'Earn 1 billion pearls', s => s.earned >= 1e9),
  A('e4', 'Ocean Tycoon', 'Earn 1 trillion pearls', s => s.earned >= 1e12),
  A('e5', 'Deep Pockets', 'Earn 1 quadrillion pearls', s => s.earned >= 1e15),
  A('e6', 'All the Pearls', 'Earn 1 quintillion pearls', s => s.earned >= 1e18),
  ...WORKERS.map(w => A('w_' + w.id, `${w.name} Crew`, `Own 25 ${w.name}s at once`, s => (s.workers[w.id] || 0) >= 25)),
  A('t1', 'Tiny Town', 'Own 50 workers at once', s => total(s) >= 50),
  A('t2', 'Busy Town', 'Own 200 workers at once', s => total(s) >= 200),
  A('t3', 'Whale City', 'Own 500 workers at once', s => total(s) >= 500),
  A('s1', 'Splash Zone', 'Trigger Splash Time', s => s.stats.splashes >= 1),
  A('s2', 'Soaked', 'Trigger Splash Time 25 times', s => s.stats.splashes >= 25),
  A('f1', 'Gone Fishing', 'Tap a golden fish', s => s.stats.fish >= 1),
  A('f2', 'Golden Touch', 'Tap 25 golden fish', s => s.stats.fish >= 25),
  A('d1', 'Deep Diver', 'Take a Deep Dive', s => s.dives >= 1),
  A('d2', 'World Traveller', 'Take 5 Deep Dives', s => s.dives >= 5),
  A('b1', 'Good Friends', 'Reach friendship level 5', s => s.bond.lvl >= 5),
  A('b2', 'Soulmates', 'Reach friendship level 15', s => s.bond.lvl >= 15),
  A('p1', 'Not Today!', 'Chase off a pirate ship', s => s.stats.pirates >= 1),
  A('p2', 'Terror of Pirates', 'Chase off 15 pirate ships', s => s.stats.pirates >= 15),
  A('r1', 'Collector', 'Find 6 treasures', s => Object.keys(s.treasures).length >= 6),
  A('r2', 'Museum of the Sea', 'Find every treasure', s => Object.keys(s.treasures).length >= 12),
  A('g1', 'Regular Visitor', 'Open 3 daily gifts', s => s.stats.gifts >= 3),
  A('g2', 'Best Friends', 'Open 7 daily gifts', s => s.stats.gifts >= 7),
];
function total(s) { let n = 0; for (const k in s.workers) n += s.workers[k]; return n; }
export const AWARD_BONUS = 0.02;
