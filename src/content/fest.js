// Everything the site says about the fest. Dates, events, prizes and times come from the current Technovate site
// (technovate-chi.vercel.app, read 1 January 2027), which took them from Technovate 7.0. CONFIRM BEFORE LAUNCH.
export const fest = {
  name: 'Technovate 8.0', college: 'IIIT Naya Raipur', dates: '11 to 13 March 2027', begins: '2027-03-11T10:00:00+05:30',
  address: 'Sector 24, Atal Nagar, Nava Raipur, Chhattisgarh 493661', email: 'technovate@iiitnr.ac.in',
  registration: null,                       // put the form's address here when it exists
  social: [
    { name: 'Instagram', url: 'https://instagram.com/technovate_iiitnr' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/company/technovate_iiitnr/' },
  ],
};
export const kinds = [
  { id: 'code', name: 'Code', jp: 'コード', neon: '#37d6ff' },
  { id: 'machines', name: 'Machines', jp: '機械', neon: '#ff8a2a' },
  { id: 'stage', name: 'Stage', jp: '舞台', neon: '#ff3d7f' },
  { id: 'arts', name: 'Arts', jp: '芸術', neon: '#ffd23f' },
  { id: 'sports', name: 'Sports', jp: '運動', neon: '#5dff9b' },
  { id: 'games', name: 'Games', jp: '遊戯', neon: '#b07bff' },
];
export const days = [
  { number: 1, name: 'Thursday', date: '11 March' }, { number: 2, name: 'Friday', date: '12 March' }, { number: 3, name: 'Saturday', date: '13 March' },
];
const SOLO = 'On your own';
export const events = [
  { id: "prompt-coding", kanji: "創", means: "create", name: "Prompt Coding", kind: "code", prize: 60000, team: "1 to 4 people", start: { day: 1, time: "10:00" },
    about: "A 24-hour hackathon with AI at your side. Take an unfamiliar problem, build something that works, then defend it." },
  { id: "cyber-conquest", kanji: "守", means: "defend", name: "Cyber Conquest", kind: "code", prize: 22000, team: "1 to 3 people", start: { day: 1, time: "12:00" },
    about: "A digital forensics case first, then an advanced capture-the-flag round." },
  { id: "clash-of-campus", kanji: "知", means: "know", name: "Clash of Campus", kind: "code", prize: 12000, team: "1 or 2 people", start: { day: 3, time: "15:00" },
    about: "A quiz on science, history, technology and pop culture. Online prelims pick the thirty teams of the final." },
  { id: "coding-speedrun", kanji: "速", means: "speed", name: "Coding Speedrun", kind: "code", prize: 10000, team: SOLO, start: { day: 3, time: "10:00" },
    about: "Three hours of competitive programming on Codeforces. Speed and accuracy decide." },

  { id: "turbo", kanji: "走", means: "run", name: "Turbo", kind: "machines", prize: 30000, team: "2 to 4 people", start: { day: 3, time: "12:00" }, place: "Outdoor basketball court",
    about: "A robot relay in the spirit of a Grand Prix: two robots, five laps, and a baton to hand over." },
  { id: "protomake", kanji: "造", means: "build", name: "Protomake", kind: "machines", prize: 22000, team: "1 to 4 people", start: { day: 2, time: "10:00" },
    about: "An eight-hour hardware hackathon. Design, build and show a device that solves an everyday problem." },
  { id: "cad-a-thon", kanji: "図", means: "drawing", name: "CAD-A-Thon", kind: "machines", prize: 22000, team: "1 or 2 people", start: { day: 2, time: "10:00" },
    about: "Turn a set of engineering requirements into an exact 3D model within eight hours." },
  { id: "save-the-survivor", kanji: "救", means: "rescue", name: "Save the Survivor", kind: "machines", prize: 22000, team: "1 to 4 people", start: { day: 1, time: "15:00" },
    about: "Fly your drone through a five by five metre disaster zone and bring the survivor home." },
  { id: "mechaball", kanji: "球", means: "ball", name: "MechaBall", kind: "machines", prize: 20000, team: "1 to 4 people", start: { day: 1, time: "12:00" }, place: "Old Amphitheatre",
    about: "Football between two remote-controlled cars, five minutes a match." },
  { id: "terracruiser", kanji: "車", means: "wheel", name: "TerraCruiser", kind: "machines", prize: 20000, team: "1 to 4 people", start: { day: 2, time: "15:00" },
    about: "Drive a robot you built across rough ground. The fastest one over the track wins." },

  { id: "sfilata-di-moda", kanji: "装", means: "attire", name: "Sfilata di Moda", kind: "stage", prize: 40000, team: SOLO, start: { day: 2, time: "11:00" },
    about: "The fashion show. Bring your own idea of style and tell its story on the runway." },
  { id: "battle-of-bands", kanji: "音", means: "sound", name: "Battle of Bands", kind: "stage", prize: 25000, team: "3 to 7 people", start: { day: 2, time: "19:00" },
    about: "Live bands, one stage and one night to win the crowd." },
  { id: "sync-and-swing", kanji: "群", means: "crowd", name: "Sync and Swing", kind: "stage", prize: 15000, team: "5 to 15 people", start: { day: 3, time: "11:00" },
    about: "Group dance. Move as one and leave everything on the floor." },
  { id: "dance-your-style", kanji: "踊", means: "dance", name: "Dance Your Style", kind: "stage", prize: 10000, team: SOLO, start: { day: 2, time: "15:00" },
    about: "A freestyle dance battle to music you have not heard before. The crowd picks who goes through." },
  { id: "solo-singing", kanji: "歌", means: "song", name: "Solo Singing", kind: "stage", prize: 10000, team: SOLO, start: { day: 1, time: "11:00" },
    about: "One voice, at most one instrument beside it, and no karaoke." },
  { id: "step-and-shine", kanji: "輝", means: "shine", name: "Step and Shine", kind: "stage", prize: 7000, team: SOLO, start: { day: 1, time: "15:00" },
    about: "Solo dance, any form. The stage is yours alone." },

  { id: "nukkad-natak", kanji: "劇", means: "drama", name: "Nukkad Natak", kind: "arts", prize: 17000, team: "Up to 27 people", start: { day: 2, time: "16:00" },
    about: "Street theatre in the open air, about the things that need saying." },
  { id: "ad-making", kanji: "売", means: "sell", name: "Ad Making", kind: "arts", prize: 17000, team: "3 to 5 people", start: { day: 1, time: "11:00" },
    about: "You get a product on the spot. Write, shoot and cut its advertisement." },
  { id: "comic-expo", kanji: "漫", means: "comic", name: "Comic Expo", kind: "arts", prize: 10000, team: SOLO, start: { day: 1, time: "12:00" },
    about: "Cosplay, a book fair and everything around comics. Come as someone else." },
  { id: "photo-walk", kanji: "写", means: "capture", name: "Photo Walk", kind: "arts", prize: 6000, team: SOLO, start: { day: 1, time: "10:00" },
    about: "Walk the campus for three days and catch the fest as it happens. Your one best picture counts." },

  { id: "badminton", kanji: "羽", means: "feather", name: "Badminton", kind: "sports", prize: 22000, team: "Singles, doubles, mixed",
    about: "Knock-out matches, best of three. Semi-finals and finals go to 21 points." },
  { id: "basketball", kanji: "籠", means: "basket", name: "Basketball", kind: "sports", prize: 15000, team: "5 to 10 people",
    about: "College teams, five a side, with a men's and a women's tournament." },
  { id: "football", kanji: "蹴", means: "kick", name: "Football", kind: "sports", prize: 14000, team: "9 to 14 people",
    about: "Bring your college's team, your shin guards and one captain." },
  { id: "volleyball", kanji: "排", means: "volley", name: "Volleyball", kind: "sports", prize: 8000, team: "6 to 10 people",
    about: "Six on the court, everyone from the same college." },
  { id: "table-tennis", kanji: "卓", means: "table", name: "Table Tennis", kind: "sports", prize: 7000, team: "Singles and doubles",
    about: "Fast rallies, singles and doubles, on all three days." },

  { id: "bgmi", kanji: "戦", means: "battle", name: "BGMI", kind: "games", prize: 5000, team: "4 people and a substitute", place: "Online",
    about: "Classic mode on phones and tablets. The best eight teams go through." },
  { id: "chess", kanji: "棋", means: "board game", name: "Chess", kind: "games", prize: 3000, team: SOLO, place: "Online",
    about: "Rapid games, ten minutes and five seconds a move, in a Swiss tournament." },
  { id: "valorant", kanji: "撃", means: "strike", name: "Valorant", kind: "games", prize: 2500, team: "5 people",
    about: "Five against five. Plant the Spike or stop it." },
];


export const night = { name: 'Pronight', day: 3, time: '20:00' };
export const rupees = (n) => '₹' + n.toLocaleString('en-IN');
export const eventsOf = (kind) => events.filter((e) => e.kind === kind);
export const daysLeft = (now = Date.now()) => Math.max(0, Math.ceil((Date.parse(fest.begins) - now) / 864e5));
