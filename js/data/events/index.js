import early from "./early.js";
import work from "./work.js";
import banking from "./banking.js";
import buyside from "./buyside.js";
import wealth from "./wealth.js";
import corporate from "./corporate.js";
import other from "./othercareers.js";
import money from "./money.js";
import life from "./life.js";
import world from "./world.js";
import story from "./story.js";
import generators from "./generators.js";
import extra from "./extra.js";
import careers2 from "./careers2.js";
import more from "./more.js";
import gen2 from "./gen2.js";
import callbacks from "./callbacks.js";
import traitevents from "./traitevents.js";

export const ALL_EVENTS = [...early, ...work, ...banking, ...buyside, ...wealth, ...corporate, ...other, ...money, ...life, ...world, ...story, ...generators, ...extra, ...careers2, ...more, ...gen2, ...callbacks, ...traitevents];
const ids = new Set();
for (const e of ALL_EVENTS) { if (ids.has(e.id)) console.warn("duplicate event id", e.id); ids.add(e.id); }
