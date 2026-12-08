import * as T from 'three';
import { clearAt } from '../core/PlayerController.js';
import { buildCharacter, characterKit } from './CharacterBuilder.js';

const range = T.MathUtils.randFloat;
const fullTurn = 2 * Math.PI;
// Keep the desert crowd around the camp rather than on the distant scenery.
const walkingAreas = [[-23, 23, -23, 19], [-30, 30, -25, 23], [-26, 26, -23, 21],
  [-16, 16, -75, 72], null, [-11, 11, -53, 53]];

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
    const count = [12, 16, 12, 18, 26, 24][stage];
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
      } else if (stage === 5) {
        // Sa'i satu arah: lajur timur (x > 0) menuju Marwah, lajur barat (x < 0) kembali ke Shafa.
        const pairs = Math.ceil(count / 2);
        p.dir = i % 2 ? 1 : -1;
        p.lane = range(1.35, 5.6);
        p.x = -p.dir * p.lane;
        p.z = -50 + (Math.floor(i / 2) + range(.1, .8)) * 100 / pairs;
        p.speed = range(1, 1.32);
        p.sai = 'walk';
        p.state = 'ROAMING';
        p.pose = 'walk';
        p.yaw = p.dir > 0 ? 0 : Math.PI;
      } else if (stage === 3 && i < 12) {
        p.center = world.jumrahCenters[i % 3];
        p.x = (i % 2 ? -1 : 1) * (3 + Math.floor(i / 6) * 1.4);
        p.z = p.center + (i < 6 ? 8.5 : 9.2);
        p.yaw = Math.atan2(-p.x, p.center - p.z);
        p.stationary = true;
        p.pose = 'throw';
        p.throwTime = -range(.2, 4);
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

  // Siklus Sa'i: berjalan di lajur searah -> berhenti berdoa menghadap bukit -> menyeberang ke lajur balik.
  sai(p, dt, speed) {
    p.moved = 0;
    if (p.sai === 'pause') {
      p.timer -= dt;
      if (p.timer > 0) return;
      p.sai = 'cross';
      p.state = 'ROAMING';
      p.pose = 'walk';
    }
    const walk = p.sai === 'walk';
    const tx = (walk ? -p.dir : p.dir) * p.lane;
    const tz = p.dir * (walk ? 55.2 : 56.5);
    const dx = tx - p.x, dz = tz - p.z, length = Math.hypot(dx, dz);
    let step = Math.min(length, speed * dt);
    if (walk) {
      // Jaga jarak dengan jemaah di depan pada lajur yang sama, tanpa saling menembus.
      for (const o of this.people) {
        if (o === p || o.dir !== p.dir || o.sai === 'cross') continue;
        const ahead = (o.z - p.z) * p.dir;
        if (ahead > 0 && ahead < 1.25 && Math.abs(o.x - p.x) < .6) step = Math.min(step, Math.max(0, ahead - .95));
      }
    }
    if (length > 1e-4) {
      p.yaw = Math.atan2(dx, dz);
      p.x += dx * step / length;
      p.z += dz * step / length;
      p.moved = step;
    }
    if (length - step < 1e-4) {
      if (walk) {
        // Tiba di Shafa/Marwah: berhenti, menghadap bukit, mengangkat tangan berdoa.
        p.sai = 'pause';
        p.state = 'IDLE';
        p.pose = 'pray';
        p.timer = range(2.5, 5.5);
        p.yaw = p.dir > 0 ? 0 : Math.PI;
      } else {
        p.dir = -p.dir;
        p.sai = 'walk';
      }
    }
  }

  navigate(p, dt, speed) {
    if (p.sai) {
      this.sai(p, dt, speed);
    } else if (p.radius) {
      p.angle -= speed * dt / p.radius;
      p.x = p.radius * Math.cos(p.angle);
      p.z = p.radius * Math.sin(p.angle);
      p.yaw = Math.PI - p.angle;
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
      const jog = this.stage === 5 && !p.female && p.sai === 'walk' && Math.abs(p.z) < 13.75;
      const speed = p.speed * (jog ? 1.65 : 1);
      this.navigate(p, dt, speed);
      const walking = p.state === 'ROAMING' && (p.moved === undefined || p.moved > 0 || !dt);
      p.phase += dt * 1.95;
      if (walking) p.distance += p.moved ?? dt * speed;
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
