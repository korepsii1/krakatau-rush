// Everything the eye sees: the pre-rendered circuit (grass, road, curbs, volcano,
// grandstand, trees), the cars with their own silhouettes, the particles, and the
// interface — lap counter, position, speed readout, standings, countdown lights and
// the menus. The camera shows the whole track at once and leans gently toward the
// player's car, opening a little with speed, so one screenshot holds the race.

import { VIEW, COLORS, CAR, RACE } from './config.js';
import { WORLD, TRACKS } from './tracks.js';
import { CARS } from './cars.js';
import { RACE_COUNTDOWN, RACE_FINISHED, formatTime, playerLap, playerPosition, standings } from './race.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_RESULTS = 3;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  /** The static circuit painting, rebuilt when the track changes. */
  let backdrop = null;
  let backdropTrackId = '';
  /** Clickable regions the input module reads; rebuilt every draw. */
  let regions = [];

  /** Paint the static circuit once, for `track` on `geometry`, from `seed`. */
  function setTrack(track, geometry, seed) {
    if (backdrop && backdropTrackId === track.id) return;
    backdropTrackId = track.id;
    backdrop = document.createElement('canvas');
    backdrop.width = WORLD.width;
    backdrop.height = WORLD.height;
    paintBackdrop(backdrop.getContext('2d'), track, geometry, createRandom(seed));
  }

  /** The camera: the whole track fits, leaning toward the player, wider with speed. */
  function cameraTransform(race) {
    const base = Math.min(VIEW.width / WORLD.width, VIEW.height / WORLD.height);
    let cx = WORLD.width / 2;
    let cy = WORLD.height / 2;
    let zoom = base;
    if (race) {
      const player = race.cars[0];
      cx += (player.x - cx) * 0.16;
      cy += (player.y - cy) * 0.16;
      zoom = base * (1 + Math.min(1, player.speed / (CAR.topSpeed * 1.1)) * 0.07);
    }
    return { cx, cy, zoom };
  }

  function draw(view) {
    regions = [];
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    if (view.screen === SCREEN_TITLE) {
      drawTitle(view);
      return;
    }
    const race = view.race;
    const { cx, cy, zoom } = cameraTransform(race);
    ctx.save();
    ctx.translate(VIEW.width / 2, VIEW.height / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);
    if (backdrop) ctx.drawImage(backdrop, 0, 0);
    drawSkids(view.particles);
    drawPuffs(view.particles);
    for (let i = 0; i < race.cars.length; i += 1) drawCar(race.cars[i], i === 0);
    drawSparks(view.particles);
    ctx.restore();
    drawSpeedLines(race);
    drawHud(view);
    if (race.phase === RACE_COUNTDOWN) drawCountdown(race);
    if (view.screen === SCREEN_PAUSED) drawPaused();
    if (view.screen === SCREEN_RESULTS) drawResults(view);
  }

  // ---- the static circuit ----

  function paintBackdrop(g, track, geometry, random) {
    const { samples } = geometry;
    // Grass: two greens in wide mowed stripes, then scattered darker patches.
    g.fillStyle = COLORS.grassA;
    g.fillRect(0, 0, WORLD.width, WORLD.height);
    g.fillStyle = COLORS.grassB;
    for (let x = -WORLD.height; x < WORLD.width + WORLD.height; x += 120) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 60, 0);
      g.lineTo(x + 60 + WORLD.height, WORLD.height);
      g.lineTo(x + WORLD.height, WORLD.height);
      g.closePath();
      g.fill();
    }
    for (let i = 0; i < 260; i += 1) {
      g.fillStyle = random() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.04)';
      g.beginPath();
      g.arc(random() * WORLD.width, random() * WORLD.height, 8 + random() * 26, 0, Math.PI * 2);
      g.fill();
    }

    // The volcano in the infield: a brown cone, a dark crater, a wisp of smoke.
    const volcano = { x: 780, y: 430, radius: 150 };
    const cone = g.createRadialGradient(volcano.x - 40, volcano.y - 50, 20, volcano.x, volcano.y, volcano.radius);
    cone.addColorStop(0, '#8a5f47');
    cone.addColorStop(0.7, COLORS.volcano);
    cone.addColorStop(1, '#54382c');
    g.fillStyle = cone;
    g.beginPath();
    g.arc(volcano.x, volcano.y, volcano.radius, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = COLORS.volcanoCrater;
    g.beginPath();
    g.arc(volcano.x, volcano.y, 52, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ff9a3c';
    g.beginPath();
    g.arc(volcano.x, volcano.y, 26, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(226,226,226,0.55)';
    g.beginPath();
    g.arc(volcano.x - 34, volcano.y - 82, 26, 0, Math.PI * 2);
    g.arc(volcano.x - 8, volcano.y - 96, 32, 0, Math.PI * 2);
    g.arc(volcano.x + 22, volcano.y - 84, 24, 0, Math.PI * 2);
    g.fill();

    // Trees outside the road: green crowns with a darker rim.
    for (let i = 0; i < 90; i += 1) {
      const x = random() * WORLD.width;
      const y = random() * WORLD.height;
      if (nearRoad(geometry, x, y, 95)) continue;
      if (Math.hypot(x - volcano.x, y - volcano.y) < volcano.radius + 20) continue;
      const radius = 10 + random() * 12;
      g.fillStyle = '#1f5c22';
      g.beginPath();
      g.arc(x, y, radius, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = random() < 0.5 ? '#2f7a33' : '#3a8f3e';
      g.beginPath();
      g.arc(x - radius * 0.2, y - radius * 0.2, radius * 0.8, 0, Math.PI * 2);
      g.fill();
    }

    // The road: white edge, asphalt, then a dashed centre line.
    traceCentreline(g, samples);
    g.strokeStyle = COLORS.roadEdge;
    g.lineWidth = geometry.halfWidth * 2 + 8;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.stroke();
    g.strokeStyle = COLORS.road;
    g.lineWidth = geometry.halfWidth * 2;
    g.stroke();
    g.strokeStyle = COLORS.centreDash;
    g.lineWidth = 3;
    g.setLineDash([26, 30]);
    g.stroke();
    g.setLineDash([]);

    // Red-and-white curbs on the outside of the corners.
    for (let i = 0; i < samples.length; i += 8) {
      const sample = samples[i];
      if (Math.abs(sample.curvature) < 0.0009) continue;
      const side = sample.curvature > 0 ? 1 : -1;
      const nx = -sample.tangentY * side;
      const ny = sample.tangentX * side;
      g.fillStyle = (Math.floor(i / 8) % 2 === 0 ? COLORS.curbRed : COLORS.curbWhite);
      g.save();
      g.translate(sample.x + nx * (geometry.halfWidth + 2), sample.y + ny * (geometry.halfWidth + 2));
      g.rotate(Math.atan2(sample.tangentY, sample.tangentX));
      g.fillRect(-7, -4, 14, 8);
      g.restore();
    }

    // The start/finish line: a checkered band across the road, plus grid boxes.
    const start = samples[0];
    const angle = Math.atan2(start.tangentY, start.tangentX);
    g.save();
    g.translate(start.x, start.y);
    g.rotate(angle);
    const rows = 4;
    const cols = 8;
    const cell = (geometry.halfWidth * 2) / cols;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        g.fillStyle = (row + col) % 2 === 0 ? '#ffffff' : '#111111';
        g.fillRect(-16 + row * 8, -geometry.halfWidth + col * cell, 8, cell);
      }
    }
    // Grid boxes behind the line.
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 2;
    for (let slot = 0; slot < 4; slot += 1) {
      const back = -30 - Math.floor(slot / 2) * 46;
      const side = (slot % 2 === 0 ? -1 : 1) * 26;
      g.strokeRect(back - 20, side - 11, 40, 22);
    }
    g.restore();

    // The finish gantry: two posts and a checkered banner that says FINISH.
    g.save();
    g.translate(start.x, start.y);
    g.rotate(angle);
    g.fillStyle = '#20242a';
    g.fillRect(-6, -geometry.halfWidth - 16, 12, 14);
    g.fillRect(-6, geometry.halfWidth + 2, 12, 14);
    g.fillStyle = '#ffd23e';
    g.fillRect(-4, -geometry.halfWidth - 14, 8, geometry.halfWidth * 2 + 28);
    g.fillStyle = '#111111';
    g.font = 'bold 16px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.save();
    g.translate(0, 0);
    g.rotate(Math.PI / 2);
    g.fillText('FINISH', 0, 0);
    g.restore();
    g.restore();

    // Tyre stacks at the heaviest braking zones, a few only.
    let stacks = 0;
    for (let i = 0; i < samples.length && stacks < 10; i += 6) {
      const sample = samples[i];
      if (Math.abs(sample.curvature) < 0.0016) continue;
      stacks += 1;
      const side = sample.curvature > 0 ? -1 : 1;
      const x = sample.x + -sample.tangentY * side * (geometry.halfWidth + 26);
      const y = sample.y + sample.tangentX * side * (geometry.halfWidth + 26);
      g.fillStyle = '#1c1e22';
      g.beginPath();
      g.arc(x, y, 11, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = stacks % 2 === 0 ? '#e8442e' : '#f5f5f5';
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
    }

    // The grandstand beside the start straight: rows of coloured dots for a crowd.
    g.fillStyle = '#3a3f46';
    g.fillRect(430, 858, 640, 34);
    const crowdColors = ['#ff5a5a', '#ffd23e', '#7cc7ff', '#ffffff', '#8dff6e'];
    for (let row = 0; row < 3; row += 1) {
      for (let seat = 0; seat < 64; seat += 1) {
        g.fillStyle = crowdColors[Math.floor(random() * crowdColors.length)];
        g.fillRect(436 + seat * 10, 862 + row * 10, 6, 6);
      }
    }
  }

  function traceCentreline(g, samples) {
    g.beginPath();
    g.moveTo(samples[0].x, samples[0].y);
    for (let i = 1; i < samples.length; i += 1) g.lineTo(samples[i].x, samples[i].y);
    g.closePath();
  }

  /** True when (x, y) is within `margin` of the centreline (coarse, every 6th sample). */
  function nearRoad(geometry, x, y, margin) {
    const { samples } = geometry;
    for (let i = 0; i < samples.length; i += 6) {
      const dx = x - samples[i].x;
      const dy = y - samples[i].y;
      const limit = geometry.halfWidth + margin;
      if (dx * dx + dy * dy < limit * limit) return true;
    }
    return false;
  }

  // ---- cars and particles, in world space ----

  function drawCar(car, isPlayer) {
    const def = car.def;
    ctx.save();
    ctx.translate(car.x, car.y);
    // The player's car wears a gold ring, so it reads at a glance even shrunk.
    if (isPlayer) {
      ctx.strokeStyle = 'rgba(255,210,62,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, Math.PI * 2);
      ctx.stroke();
    }
    // A soft shadow, offset down-right.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(3, 4, CAR.length / 2 + 2, CAR.width / 2 + 2, car.angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(car.angle);
    // Wheels: four dark blocks; the buggy shows them outside the body.
    ctx.fillStyle = '#14161a';
    const wheelOut = def.shape === 'buggy' ? 12 : 9;
    const wheelBack = 12;
    for (const [wx, wy] of [[wheelBack, -wheelOut], [wheelBack, wheelOut], [-wheelBack, -wheelOut], [-wheelBack, wheelOut]]) {
      ctx.fillRect(wx - 6, wy - 3.5, 12, 7);
    }
    // The body, by silhouette.
    ctx.fillStyle = def.color;
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (def.shape === 'wedge') {
      ctx.moveTo(19, 0);
      ctx.lineTo(10, -8);
      ctx.lineTo(-12, -9);
      ctx.lineTo(-17, -6);
      ctx.lineTo(-17, 6);
      ctx.lineTo(-12, 9);
      ctx.lineTo(10, 8);
    } else if (def.shape === 'hatch') {
      ctx.moveTo(16, -7);
      ctx.lineTo(18, 0);
      ctx.lineTo(16, 7);
      ctx.lineTo(-14, 9);
      ctx.lineTo(-18, 6);
      ctx.lineTo(-18, -6);
      ctx.lineTo(-14, -9);
    } else if (def.shape === 'muscle') {
      ctx.moveTo(20, -6);
      ctx.lineTo(21, 0);
      ctx.lineTo(20, 6);
      ctx.lineTo(2, 9);
      ctx.lineTo(-15, 9);
      ctx.lineTo(-18, 5);
      ctx.lineTo(-18, -5);
      ctx.lineTo(-15, -9);
      ctx.lineTo(2, -9);
    } else {
      ctx.moveTo(15, -8);
      ctx.lineTo(18, 0);
      ctx.lineTo(15, 8);
      ctx.lineTo(-13, 9);
      ctx.lineTo(-16, 5);
      ctx.lineTo(-16, -5);
      ctx.lineTo(-13, -9);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cockpit and roof, then the racing number.
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.ellipse(-1, 0, 7, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(def.number), -1, 0.5);
    // A spoiler on the wedge, a roll bar on the buggy.
    if (def.shape === 'wedge') {
      ctx.fillStyle = def.dark;
      ctx.fillRect(-19, -10, 4, 20);
    } else if (def.shape === 'buggy') {
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -9);
      ctx.lineTo(-4, 9);
      ctx.stroke();
    }
    // Brake lights flare while braking.
    if (car.braking) {
      ctx.fillStyle = '#ff2e1f';
      ctx.shadowColor = '#ff2e1f';
      ctx.shadowBlur = 12;
      ctx.fillRect(-19, -8, 3, 5);
      ctx.fillRect(-19, 3, 3, 5);
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  function drawSkids(particles) {
    ctx.lineCap = 'round';
    for (const skid of particles.skids) {
      ctx.strokeStyle = `rgba(15,15,18,${0.55 * skid.life})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(skid.x - Math.cos(skid.angle) * 9, skid.y - Math.sin(skid.angle) * 9);
      ctx.lineTo(skid.x + Math.cos(skid.angle) * 9, skid.y + Math.sin(skid.angle) * 9);
      ctx.stroke();
    }
  }

  function drawPuffs(particles) {
    for (const puff of particles.puffs) {
      ctx.fillStyle = puff.dust
        ? `rgba(201,168,106,${0.45 * puff.life})`
        : `rgba(235,235,235,${0.5 * puff.life})`;
      ctx.beginPath();
      ctx.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSparks(particles) {
    ctx.lineCap = 'round';
    for (const spark of particles.sparks) {
      ctx.strokeStyle = `rgba(255,214,64,${spark.life})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(spark.x, spark.y);
      ctx.lineTo(spark.x - spark.vx * 0.03, spark.y - spark.vy * 0.03);
      ctx.stroke();
    }
  }

  // ---- screen-space effects and HUD ----

  /** Streaks at the frame's edges while the player is flat out. */
  function drawSpeedLines(race) {
    if (!race) return;
    const player = race.cars[0];
    const ratio = Math.max(0, (player.speed - 160) / (CAR.topSpeed - 160));
    if (ratio <= 0) return;
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * ratio})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      const edge = i % 4;
      const along = ((i * 97 + player.distanceAlong * 0.35) % 700) / 700;
      let x1;
      let y1;
      let x2;
      let y2;
      if (edge === 0) { x1 = along * VIEW.width; y1 = 0; x2 = x1; y2 = 46 + ratio * 40; }
      else if (edge === 1) { x1 = along * VIEW.width; y1 = VIEW.height; x2 = x1; y2 = VIEW.height - 46 - ratio * 40; }
      else if (edge === 2) { x1 = 0; y1 = along * VIEW.height; x2 = 46 + ratio * 40; y2 = y1; }
      else { x1 = VIEW.width; y1 = along * VIEW.height; x2 = VIEW.width - 46 - ratio * 40; y2 = y1; }
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function panel(x, y, width, height) {
    ctx.fillStyle = COLORS.hudPanel;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 10);
    ctx.fill();
  }

  function drawHud(view) {
    const race = view.race;
    const player = race.cars[0];
    const kmh = Math.round(player.speed * RACE.kmhPerUnit);
    const position = playerPosition(race);
    const lap = playerLap(race);

    // Top-left: position and lap.
    panel(16, 14, 210, 92);
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`P${position}`, 30, 56);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`/ ${race.cars.length}`, 92, 56);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`LAP ${lap}/${RACE.laps}`, 30, 90);

    // Standings tower under the position panel.
    const order = standings(race);
    panel(16, 116, 210, 26 + order.length * 26);
    ctx.font = 'bold 15px sans-serif';
    for (let rank = 0; rank < order.length; rank += 1) {
      const index = order[rank];
      const car = race.cars[index];
      const y = 138 + rank * 26;
      ctx.fillStyle = car.def.color;
      ctx.beginPath();
      ctx.arc(32, y - 5, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = index === 0 ? COLORS.hudAccent : COLORS.hudText;
      ctx.fillText(`P${rank + 1}  ${car.def.name}`, 46, y);
      if (index === 0) {
        ctx.strokeStyle = COLORS.hudAccent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(20, y - 20, 202, 24, 6);
        ctx.stroke();
      }
    }

    // Top-centre: race time and best lap.
    panel(VIEW.width / 2 - 130, 14, 260, 62);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(formatTime(race.time), VIEW.width / 2, 44);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#c8d2dc';
    ctx.fillText(`BEST ${formatTime(race.bestLap[0])}   ${view.track.name.toUpperCase()}`, VIEW.width / 2, 66);

    // Top-right: the speed readout.
    panel(VIEW.width - 226, 14, 210, 92);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText(String(kmh), VIEW.width - 66, 62);
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#c8d2dc';
    ctx.fillText('km/h', VIEW.width - 28, 62);
    // Speed bar under the number.
    const barWidth = 178;
    const ratio = Math.min(1, player.speed / (CAR.topSpeed * player.def.topSpeed));
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(VIEW.width - 210, 78, barWidth, 10);
    ctx.fillStyle = ratio > 0.85 ? '#ff5a3c' : COLORS.hudAccent;
    ctx.fillRect(VIEW.width - 210, 78, barWidth * ratio, 10);

    // Bottom-left: car and track, and the controls reminder, on a dark plate so
    // the text never fights the road, the grid boxes or the grandstand.
    ctx.fillStyle = 'rgba(10, 14, 20, 0.66)';
    ctx.beginPath();
    ctx.roundRect(10, VIEW.height - 56, 430, 48, 8);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`${player.def.name}  •  ${view.track.name}  •  ${view.track.lengthNote}`, 18, VIEW.height - 38);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '14px sans-serif';
    ctx.fillText('Arrows / WASD drive  •  Space drift  •  P pause  •  M sound', 18, VIEW.height - 16);

    // Drift callout and centre messages.
    if (player.drifting) {
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.hudAccent;
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('DRIFT!', VIEW.width / 2, VIEW.height - 120);
    }
    if (race.message && race.messageTimer > 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.hudAccent;
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText(race.message, VIEW.width / 2, VIEW.height / 2 - 140);
    }
  }

  function drawCountdown(race) {
    const step = Math.ceil(race.countdown);
    const lit = RACE.countdownSeconds - step;
    ctx.textAlign = 'center';
    for (let i = 0; i < RACE.countdownSeconds; i += 1) {
      ctx.fillStyle = i < lit ? '#ff3b30' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(VIEW.width / 2 - 56 + i * 56, 150, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(step > 0 ? String(step) : 'GO!', VIEW.width / 2, 240);
  }

  function drawPaused() {
    dimScreen();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
    ctx.font = '20px sans-serif';
    ctx.fillText('P or Enter to keep racing  •  T for the title screen', VIEW.width / 2, VIEW.height / 2 + 32);
  }

  function drawResults(view) {
    const race = view.race;
    dimScreen();
    const order = standings(race);
    panel(VIEW.width / 2 - 280, 120, 560, 150 + order.length * 40);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(playerPosition(race) === 1 ? 'YOU WIN!' : 'RACE COMPLETE', VIEW.width / 2, 178);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '20px sans-serif';
    ctx.fillText(
      `You finished P${playerPosition(race)} in ${formatTime(race.finishTimes[0])} — best lap ${formatTime(race.bestLap[0])}`,
      VIEW.width / 2, 214,
    );
    ctx.textAlign = 'left';
    for (let rank = 0; rank < order.length; rank += 1) {
      const index = order[rank];
      const car = race.cars[index];
      const y = 252 + rank * 40;
      ctx.fillStyle = car.def.color;
      ctx.beginPath();
      ctx.arc(VIEW.width / 2 - 240, y - 6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.hudText;
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText(`P${rank + 1}  ${car.def.name}${index === 0 ? '  (YOU)' : ''}`, VIEW.width / 2 - 220, y);
      ctx.textAlign = 'right';
      ctx.fillText(formatTime(race.finishTimes[index]), VIEW.width / 2 + 240, y);
      ctx.textAlign = 'left';
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c8d2dc';
    ctx.font = '17px sans-serif';
    ctx.fillText('Enter — race again    •    T — change track or car', VIEW.width / 2, 252 + order.length * 40 + 16);
    regions.push({ x: VIEW.width / 2 - 110, y: 252 + order.length * 40 + 34, width: 220, height: 40, id: 'again' });
    ctx.fillStyle = COLORS.hudAccent;
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - 110, 252 + order.length * 40 + 34, 220, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('RACE AGAIN', VIEW.width / 2, 252 + order.length * 40 + 60);
  }

  function dimScreen() {
    ctx.fillStyle = 'rgba(8, 10, 14, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  // ---- the title screen ----

  function drawTitle(view) {
    // A live backdrop: the hero track with cars parked on the grid.
    const race = view.demoRace;
    if (race) {
      const { cx, cy, zoom } = cameraTransform(race);
      ctx.save();
      ctx.translate(VIEW.width / 2, VIEW.height / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-cx, -cy);
      if (backdrop) ctx.drawImage(backdrop, 0, 0);
      for (const car of race.cars) drawCar(car, false);
      ctx.restore();
      dimScreen();
    } else {
      ctx.fillStyle = '#12261a';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('KRAKATAU RUSH', VIEW.width / 2, 118);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '20px sans-serif';
    ctx.fillText('Three laps. Four cars. One volcano. No brakes until the hairpin.', VIEW.width / 2, 152);

    // Track cards.
    ctx.font = 'bold 17px sans-serif';
    ctx.fillStyle = '#c8d2dc';
    ctx.textAlign = 'left';
    ctx.fillText('PICK A TRACK', 90, 196);
    TRACKS.forEach((track, i) => {
      const x = 90 + i * 380;
      const y = 210;
      const selected = i === view.trackIndex;
      ctx.fillStyle = selected ? 'rgba(255,210,62,0.20)' : COLORS.hudPanel;
      ctx.beginPath();
      ctx.roundRect(x, y, 360, 108, 12);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = COLORS.hudAccent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.fillStyle = COLORS.hudText;
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(track.name, x + 18, y + 36);
      ctx.fillStyle = '#c8d2dc';
      ctx.font = '15px sans-serif';
      ctx.fillText(track.tagline, x + 18, y + 64, 324);
      ctx.fillText(`${track.lengthNote}  •  3 laps  •  4 cars`, x + 18, y + 90);
      regions.push({ x, y, width: 360, height: 108, id: `track-${i}` });
    });

    // Car cards: four across.
    ctx.font = 'bold 17px sans-serif';
    ctx.fillStyle = '#c8d2dc';
    ctx.fillText('PICK YOUR CAR', 60, 356);
    CARS.forEach((car, i) => {
      const x = 60 + i * 300;
      const y = 370;
      const selected = i === view.carIndex;
      ctx.fillStyle = selected ? 'rgba(255,210,62,0.20)' : COLORS.hudPanel;
      ctx.beginPath();
      ctx.roundRect(x, y, 280, 108, 12);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = COLORS.hudAccent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.arc(x + 34, y + 54, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111111';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(car.number), x + 34, y + 60);
      ctx.textAlign = 'left';
      ctx.fillStyle = COLORS.hudText;
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(car.name, x + 68, y + 42);
      ctx.fillStyle = '#c8d2dc';
      ctx.font = '13px sans-serif';
      ctx.fillText(car.tagline, x + 68, y + 66, 200);
      regions.push({ x, y, width: 280, height: 108, id: `car-${i}` });
    });

    // The start button and the controls.
    regions.push({ x: VIEW.width / 2 - 180, y: 516, width: 360, height: 62, id: 'start' });
    ctx.fillStyle = COLORS.hudAccent;
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - 180, 516, 360, 62, 12);
    ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('START RACE  ▶', VIEW.width / 2, 556);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '16px sans-serif';
    ctx.fillText('Arrows / WASD to drive  •  Space to drift  •  P pause  •  M sound  •  Enter starts', VIEW.width / 2, 616);
    ctx.fillText('Beat the field over 3 laps — the AI rubber-bands, so it stays close to the flag.', VIEW.width / 2, 642);
  }

  /** The clickable regions drawn this frame, for the input module. */
  function takeRegions() {
    return regions;
  }

  return { draw, setTrack, takeRegions };
}
