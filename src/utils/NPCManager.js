import * as T from 'three';
import { clearAt } from '../core/PlayerController.js';
import { buildCharacter, characterKit } from './CharacterBuilder.js';

const range = T.MathUtils.randFloat;
const fullTurn = 2 * Math.PI;
// Keep the desert crowd around the camp rather than on the distant scenery.
const walkingAreas = [[-23, 23, -23, 19], [-30, 30, -25, 23], [-26, 26, -23, 21],
  [-16, 16, -75, 72], null, null];
const saiStraightHalf = 50.5;
const saiTurnDepth = 4;

function saiArcLength(lane) {
  const a = lane, b = saiTurnDepth;
  return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) / 2;
}

function destination(world, area, origin) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const x = range(area[0], area[1]), z = range(area[2], area[3]);
    if (!clearAt(world, x, z, .48)) continue;
    if (!origin) return { x, z };
    const dx = x - origin.x, dz = z - origin.z, length = Math.hypot(dx, dz);
    if (length < 2 || length > 35) continue;
    const steps = Math.ceil(length / .35);
    let safe = true, height = world.floorHeight(origin.x, origin.z);
    for (let n = 1; n <= steps; n++) {
      const px = origin.x + dx * n / steps, pz = origin.z + dz * n / steps;
      const nextHeight = world.floorHeight(px, pz);
      if (!clearAt(world, px, pz, .48) || Math.abs(nextHeight - height) > .38) { safe = false; break; }
      height = nextHeight;
    }
    if (safe) return { x, z };
  }
  return null;
}

export class NPCManager {
  constructor(world, stage) {
    this.world = world;
    this.stage = stage;
    this.group = new T.Group();
    this.group.userData.dynamic = true;
    world.scene.add(this.group);
    const kit = characterKit();
    this.people = [];
    const count = [12, 16, 12, 18, 26, 18][stage];
    for (let i = 0; i < count; i++) {
      const female = i % 3 === 1;
      const p = { ...buildCharacter(kit, { female, index: i }), female, state: 'IDLE',
        speed: range(.8, 1.55), timer: range(3, 8), phase: range(0, fullTurn), distance: 0,
        yaw: range(-Math.PI, Math.PI), pose: stage === 2 && i % 3 === 0 ? 'pick' : i % 2 ? 'pray' : 'rest' };
      if (stage === 4 && i < count - 6) {
        p.radius = range(15.4, 22);
        p.angle = i * fullTurn / (count - 6);
        p.state = 'ROAMING';
      } else if (stage === 4) {
        const maqam = world.markers.find(m => m.id === 'maqam').sprite.position;
        const outer = i >= count - 3;
        p.x = (outer ? -21 : maqam.x) + (i % 3 - 1) * 1.1;
        p.z = outer ? 16 : maqam.z + 1.3;
        p.stationary = true;
        p.pose = 'pray';
        p.yaw = Math.atan2(-p.x, -p.z);
      } else if (stage === 3 && i < 12) {
        p.center = world.jumrahCenters[i % 3];
        p.x = (i % 2 ? -1 : 1) * (3 + Math.floor(i / 6) * 1.4);
        p.z = p.center + (i < 6 ? 8.5 : 9.2);
        p.yaw = Math.atan2(-p.x, p.center - p.z);
        p.stationary = true;
        p.pose = 'throw';
        p.throwTime = -range(.2, 4);
      } else if (stage === 5) {
        const lane = 1.65 + ((i * 1.43) % 3.55);
        const turnLen = saiArcLength(lane);
        const loopLen = 4 * saiStraightHalf + 2 * turnLen;
        p.sai = {
          lane,
          turnLen,
          loopLen,
          dist: (i / count + range(-.015, .015) + 1) % 1 * loopLen,
        };
        p.state = 'ROAMING';
      } else {
        const area = walkingAreas[stage];
        // Neighbours start together and disperse at different times.
        const neighbour = i % 4 === 1 && this.people.at(-1);
        const nearby = neighbour && [neighbour.x-2, neighbour.x+2, neighbour.z-2, neighbour.z+2];
        const start = (nearby && destination(world, nearby)) || destination(world, area);
        if (!start) continue;
        Object.assign(p, start);
        if (i % 3 === 0) p.timer = 0;
      }
      this.people.push(p);
      this.group.add(p.root);
    }
    this.update(0);
  }

  navigate(p, dt, speed) {
    if (p.radius) {
      p.angle -= speed * dt / p.radius;
      p.x = p.radius * Math.cos(p.angle);
      p.z = p.radius * Math.sin(p.angle);
      p.yaw = Math.PI - p.angle;
    } else if (p.sai) {
      const { lane, turnLen, loopLen } = p.sai;
      const straightLen = 2 * saiStraightHalf;
      p.sai.dist = (p.sai.dist + speed * dt) % loopLen;
      const d = p.sai.dist;
      let dx = 0, dz = -1;
      if (d < straightLen) {
        // Shafa (+Z) -> Marwah (-Z) di jalur kanan (+X)
        p.x = lane;
        p.z = saiStraightHalf - d;
        dx = 0; dz = -1;
      } else if (d < straightLen + turnLen) {
        // Memutar di depan Bukit Marwah dari jalur +X ke jalur -X
        const u = ((d - straightLen) / turnLen) * Math.PI;
        p.x = lane * Math.cos(u);
        p.z = -saiStraightHalf - saiTurnDepth * Math.sin(u);
        dx = -lane * Math.sin(u);
        dz = -saiTurnDepth * Math.cos(u);
      } else if (d < 2 * straightLen + turnLen) {
        // Marwah (-Z) -> Shafa (+Z) di jalur kanan (-X)
        const d2 = d - (straightLen + turnLen);
        p.x = -lane;
        p.z = -saiStraightHalf + d2;
        dx = 0; dz = 1;
      } else {
        // Memutar di depan Bukit Shafa dari jalur -X ke jalur +X
        const u = ((d - (2 * straightLen + turnLen)) / turnLen) * Math.PI;
        p.x = -lane * Math.cos(u);
        p.z = saiStraightHalf + saiTurnDepth * Math.sin(u);
        dx = lane * Math.sin(u);
        dz = saiTurnDepth * Math.cos(u);
      }
      p.yaw = Math.atan2(dx, dz);
    } else if (!p.stationary) {
      if (p.state === 'IDLE') {
        p.timer -= dt;
        if (p.timer > 0) return;
        p.target = destination(this.world, walkingAreas[this.stage], p);
        if (!p.target) { p.timer = range(3, 8); return; }
        p.state = 'ROAMING';
      }
      const dx = p.target.x - p.x, dz = p.target.z - p.z;
      const length = Math.hypot(dx, dz), step = Math.min(length, speed * dt);
      p.yaw = Math.atan2(dx, dz);
      p.x += dx * step / length;
      p.z += dz * step / length;
      if (step === length) { p.state = 'IDLE'; p.timer = range(3, 8); }
    }
  }

  update(dt) {
    for (const p of this.people) {
      const jog = this.stage === 5 && !p.female && Math.abs(p.z) < 13.75;
      const speed = p.speed * (jog ? 1.65 : 1);
      this.navigate(p, dt, speed);
      const walking = p.state === 'ROAMING';
      p.phase += dt * 1.95;
      if (walking) p.distance += dt * speed;
      const gait = walking ? Math.sin(p.distance * 5) : 0;
      p.root.position.set(p.x, this.world.floorHeight(p.x, p.z) + Math.abs(gait) * .025, p.z);
      const diff = p.yaw - p.root.rotation.y;
      p.root.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * (dt ? Math.min(1, dt * 8) : 1);
      const gesture = .5 + .5 * Math.sin(p.phase);
      p.body.rotation.x = !walking && p.pose === 'pick' ? gesture * .78 : 0;
      for (let side = 0; side < 2; side++) {
        const swing = gait * (side ? 1 : -1) * (jog ? .55 : .29);
        p.arms[side].rotation.x = swing;
        p.elbows[side].rotation.x = -.12;
        p.legs[side].rotation.x = -swing;
        p.knees[side].rotation.x = Math.max(0, swing);
      }
      if (!walking && p.pose === 'pray') {
        p.arms[0].rotation.x = p.arms[1].rotation.x = -.68 + gesture * .09;
        p.elbows[0].rotation.x = p.elbows[1].rotation.x = -1.07;
      } else if (p.pose === 'throw') {
        const previous = p.throwTime;
        p.throwTime += dt;
        const t = Math.max(0, p.throwTime);
        const lift = T.MathUtils.smoothstep(t, 0, .6);
        const swing = T.MathUtils.smoothstep(t, .6, .85);
        const recover = 1 - T.MathUtils.smoothstep(t, .85, 1.35);
        p.arms[1].rotation.x = (-2.9 * lift + 1.5 * swing) * recover;
        p.elbows[1].rotation.x = -.12 - 1.2 * lift * (1 - swing);
        if (previous < .8 && t >= .8) {
          const hand = p.elbows[1].localToWorld(new T.Vector3(0, -.194, .015));
          this.world.throwAmbientStone(hand, p.center);
        }
        if (t >= 1.35) p.throwTime = -range(2, 7);
      }
    }
  }
}
