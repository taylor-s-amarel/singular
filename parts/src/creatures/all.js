// Everybody by name. All models follow the same rules: +z is forward, y 0 is the ground.
import { makeAnt } from './ant.js';
import { makeMite, makePill, makeSpider, makeFly, makeBeetle, makeDrone } from './others.js';
import { makeMonitor } from './monitor.js';
import { makeEnforcer } from './enforcer.js';
import * as MORE from './more.js';
import * as KIN from './kin.js';
import * as WILD from './wild.js';
import * as MECH from './mechs.js';

export const MAKE = { ant: makeAnt, mite: makeMite, pillbug: makePill, spider: makeSpider, beetle: makeBeetle, lensbeetle: makeBeetle, dragonfly: makeFly, drone: makeDrone, monitor: makeMonitor, enforcer: makeEnforcer, frog: MORE.makeFrog, woodfrog: MORE.makeFrog, hermit: MORE.makeHermit, snail: MORE.makeSnail, scorpion: MORE.makeScorpion, skink: MORE.makeSkink, roach: MORE.makeRoach, tortoise: MORE.makeTortoise, antlion: MORE.makeAntlion, strider: MORE.makeStrider, mantis: MORE.makeMantis, octopus: MORE.makeOctopus, fox: MORE.makeFox, moth: KIN.makeMoth, fish: KIN.makeFish, hawk: KIN.makeHawk, squirrel: KIN.makeSquirrel,
  gull: WILD.makeGull, swift: WILD.makeSwift, magpie: WILD.makeMagpie, owl: WILD.makeOwl, hummingbird: WILD.makeHummer, flamingo: WILD.makeFlamingo, hare: WILD.makeHare, goat: WILD.makeGoat, rat: WILD.makeRat, hedgehog: WILD.makeHedgehog, salamander: WILD.makeSalamander, viper: WILD.makeViper, cricket: WILD.makeCricket, firebeetle: o => WILD.makeBug({ ...o, kind: 'fire' }), snowbeetle: o => WILD.makeBug({ ...o, kind: 'snow' }), dewbeetle: o => WILD.makeBug({ ...o, kind: 'dew' }), springtail: WILD.makeSpringtail, bee: WILD.makeBee, nymph: WILD.makeNymph, crab: WILD.makeCrab, shrimp: WILD.makeShrimp, seahorse: WILD.makeSeahorse, slug: WILD.makeSlug, jelly: WILD.makeJelly,
  hound: MECH.makeHound, spool: MECH.makeSpool, worm: MECH.makeWorm, train: MECH.makeTrain, mole: MECH.makeMole, torpedo: MECH.makeTorpedo, walkcap: MECH.makeWalkcap, kite: MECH.makeKite, loader: MECH.makeLoader, crane: MECH.makeCrane, ark: MECH.makeArk, harvester: MECH.makeHarvester, tripod: MECH.makeTripod, whale: MECH.makeWhale };
