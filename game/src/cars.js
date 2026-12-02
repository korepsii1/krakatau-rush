// The four cars. Each one is a different silhouette drawn from polygons (a low wedge,
// a compact hatch, a wide buggy with exposed wheels, a long-hood muscle car), a
// different colour, and a different handling deal, so picking a car changes how the
// race feels and every car reads apart from the others at a glance, even shrunk to
// a contact sheet.
export const CARS = [
  {
    id: 'garuda',
    name: 'Garuda GT',
    tagline: 'Top speed 258 km/h — loose tail, rewards brave braking',
    color: '#e8442e',
    dark: '#8f1d10',
    accent: '#ffd23e',
    /** Multiplier on top speed. */
    topSpeed: 1.0,
    /** Multiplier on acceleration. */
    accel: 0.94,
    /** Multiplier on road grip (lower = slides more). */
    grip: 0.86,
    /** Multiplier on steering response. */
    steer: 1.0,
    /** Silhouette: long low wedge with a swept nose. */
    shape: 'wedge',
    number: 7,
  },
  {
    id: 'komodo',
    name: 'Komodo K1',
    tagline: 'Balanced — the safe pick that forgives a late brake',
    color: '#f5a623',
    dark: '#9a6208',
    accent: '#1c2733',
    topSpeed: 0.94,
    accel: 1.0,
    grip: 1.0,
    steer: 1.05,
    /** Silhouette: compact hatch with a square tail. */
    shape: 'hatch',
    number: 12,
  },
  {
    id: 'banteng',
    name: 'Banteng Buggy',
    tagline: 'Grips like a goat, launches hard — tops out early',
    color: '#2ec4b6',
    dark: '#0f6e64',
    accent: '#ffffff',
    topSpeed: 0.87,
    accel: 1.12,
    grip: 1.18,
    steer: 0.94,
    /** Silhouette: wide buggy, exposed wheels, roll bar. */
    shape: 'buggy',
    number: 33,
  },
  {
    id: 'merapi',
    name: 'Merapi M2',
    tagline: 'Muscle car — long hood, big pull out of slow corners',
    color: '#7c5cff',
    dark: '#3d2499',
    accent: '#ffd23e',
    topSpeed: 0.97,
    accel: 0.97,
    grip: 0.92,
    steer: 1.0,
    /** Silhouette: long-hood muscle car with a fastback tail. */
    shape: 'muscle',
    number: 88,
  },
];

/** The four grid colours for the AI field (the player takes their car's colour). */
export const FIELD_COLORS = ['#e8442e', '#f5a623', '#2ec4b6', '#7c5cff'];

/** Look a car up by id; the first car is the fallback. */
export function carById(id) {
  return CARS.find((car) => car.id === id) ?? CARS[0];
}
