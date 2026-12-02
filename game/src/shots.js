// The staged screenshot scenes behind ?shot=start|race|overtake|finish. Each one
// plays the real race forward from a fresh start for a fixed number of steps, with
// the autopilot driving the player's car, so the frame is what a real race looks
// like and the same seed always gives the same frame. The cover is the race scene:
// lap 2, the field sliding through the S-curves with tyre smoke and skid marks.

import { STEP } from './config.js';
import { createRace, stepRace, RACE_RUNNING } from './race.js';
import { driveAutopilot } from './aiDriver.js';
import { emitCarParticles } from './particles.js';

/** Seconds each scene runs before its frame is taken. */
const SCENE_SECONDS = {
  start: 3.4,
  race: 29,
  overtake: 26,
  finish: 96,
};

/**
 * Stage `name` on a fresh race and return the race plus the particles it made, so
 * the renderer draws the scene exactly as a played race would show it.
 */
export function stageShot(name, geometry, track, playerCar, aiCars, seed, secondsOverride) {
  const race = createRace(geometry, playerCar, aiCars, seed);
  const particles = { random: race.random, skids: [], puffs: [], sparks: [] };
  const seconds = secondsOverride ?? SCENE_SECONDS[name] ?? SCENE_SECONDS.race;
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (race.phase === RACE_RUNNING) {
      // The autopilot drives the player's car; the AI drives the rest.
      const drive = driveAutopilot(race.cars[0], geometry, race.random);
      stepRace(race, drive, STEP);
      for (const car of race.cars) emitCarParticles(particles, car);
    } else {
      stepRace(race, { throttle: 0, steer: 0, handbrake: false }, STEP);
    }
    stepParticlesLocal(particles);
  }
  // The finish scene wants the flag moment: rewind is impossible, so if the
  // autopilot already finished, the frame still shows the results table.
  return { race, particles, screen: race.phase === 2 ? 'results' : 'play' };
}

/** The same ageing the live game applies, kept local so shots stay deterministic. */
function stepParticlesLocal(particles) {
  for (const skid of particles.skids) skid.life -= STEP * 0.05;
  particles.skids = particles.skids.filter((skid) => skid.life > 0);
  for (const puff of particles.puffs) {
    puff.x += puff.vx * STEP;
    puff.y += puff.vy * STEP;
    puff.radius += 26 * STEP;
    puff.life -= STEP * 1.4;
  }
  particles.puffs = particles.puffs.filter((puff) => puff.life > 0);
  for (const spark of particles.sparks) {
    spark.x += spark.vx * STEP;
    spark.y += spark.vy * STEP;
    spark.vx *= 1 - 3 * STEP;
    spark.vy *= 1 - 3 * STEP;
    spark.life -= STEP * 3.2;
  }
  particles.sparks = particles.sparks.filter((spark) => spark.life > 0);
}

/** The four shots and their file names, in dossier order (the first is the cover). */
export const SHOTS = [
  { name: '1-race.jpg', query: '?shot=race&seed=7' },
  { name: '2-start.jpg', query: '?shot=start&seed=7' },
  // The overtake runs on the second circuit with the fastest car, so the set shows
  // more than one track and one car of the three tracks and four cars in the game.
  { name: '3-overtake.jpg', query: '?shot=overtake&seed=7', trackId: 'komodo', carId: 'garuda' },
  { name: '4-finish.jpg', query: '?shot=finish&seed=7' },
];
