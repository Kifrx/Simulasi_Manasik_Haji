import * as T from 'three';
import { buildCharacter, characterKit } from './CharacterBuilder.js';

const turn = 2 * Math.PI;
const simpleRoutes = {
  0: [[-16, 11], [-7, 11], [-5, 16], [-17, 16]],
  1: [[-18, 10], [-14, 12], [3, 12], [5, 4], [-7, -4], [-17, 2]],
  2: [[0, 10], [7, 10], [8, 5], [10, 1], [3, -1], [-1, 4]],
};

function walkRoute(points) {
  const legs = points.map(([x, z], i) => {
    const [nextX, nextZ] = points[(i + 1) % points.length];
    return { x, z, dx: nextX - x, dz: nextZ - z, length: Math.hypot(nextX - x, nextZ - z) };
  });
  const length = legs.reduce((sum, leg) => sum + leg.length, 0);
  return (distance, state) => {
    let rest = distance % length;
    const leg = legs.find(item => {
      if (rest < item.length) return true;
      rest -= item.length;
      return false;
    });
    state.x = leg.x + leg.dx * rest / leg.length;
    state.z = leg.z + leg.dz * rest / leg.length;
    state.yaw = Math.atan2(leg.dx, leg.dz);
  };
}

export class NPCManager {
  constructor(world, stage) {
    this.world = world;
    this.stage = stage;
    this.group = new T.Group();
    this.group.userData.dynamic = true;
    world.scene.add(this.group);
    const kit = characterKit();
    const count = [8, 12, 9, 12, 22, 14][stage];
    this.people = Array.from({ length: count }, (_, i) => {
      const female = i % 3 === 1;
      const person = buildCharacter(kit, { female, index: i });
      const state = { ...person, female, i, distance: i * 5.73, phase: i * 1.7 };
      const sign = i % 2 ? -1 : 1;
      const lane = sign * (4.7 + (i % 4) * .55);
      if (stage === 4) {
        const radius = 15.6 + (i % 4) * 1.65;
        state.distance = radius * turn * i / count;
        state.route = (distance, s) => {
          const angle = -distance / radius;
          s.x = radius * Math.cos(angle);
          s.z = radius * Math.sin(angle);
          s.yaw = Math.PI - angle;
        };
      } else if (stage === 5) {
        state.route = walkRoute([[lane, sign * 53], [lane, -sign * 53],
          [-lane, -sign * 53], [-lane, sign * 53]]);
        state.distance = i * 219 / count;
      } else if (stage === 3) {
        const center = [44, -5, -54][i % 3];
        state.action = 'throw';
        state.actionAt = s => Math.abs(s.z - center - 7) < 1 && Math.abs(s.x) <= 5.4;
        state.face = s => Math.atan2(-s.x, center - s.z);
        state.route = walkRoute([[sign * 13, center + 17], [sign * 12, center + 7],
          [sign * 5, center + 7], [sign * 5, center + 10], [sign * 13, center + 13]]);
      } else {
        state.route = walkRoute(simpleRoutes[stage]);
        if (stage === 1 && i % 3 === 0) {
          state.action = 'pray';
          state.actionAt = () => true;
          state.face = () => -1.2;
          state.route = (_, s) => { s.x = 8.5 + (i % 4) * 1.25; s.z = -8.8 + Math.floor(i / 4) * 1.2; };
        }
        if (stage === 2 && i % 3 === 0) {
          state.action = 'pick';
          state.actionAt = () => true;
          state.face = s => Math.atan2(5.8 - s.x, 4.3 - s.z);
          const angle = i * 2;
          state.route = (_, s) => { s.x = 5.8 + 1.85 * Math.cos(angle); s.z = 4.3 + 1.85 * Math.sin(angle); };
        }
      }
      this.group.add(person.root);
      return state;
    });
    this.update(0);
  }

  update(delta) {
    for (const person of this.people) {
      const { root, body, arms, elbows, legs, knees, route, actionAt, face, action, i } = person;
      route(person.distance, person);
      const performing = actionAt?.(person);
      const jogging = this.stage === 5 && !person.female && Math.abs(person.z) < 13.75;
      const speed = (jogging ? 2.1 : 1.14) + (i % 3) * .09;
      const gait = Math.sin(person.distance * 5);
      const gesture = .5 + .5 * Math.sin(person.phase);
      person.phase += delta * (action === 'throw' ? 4 : 1.95);
      person.distance += speed * delta * (performing && action === 'throw' ? .22 : 1);
      const ground = this.world.floorHeight(person.x, person.z);
      root.position.set(person.x, ground + (performing ? 0 : Math.abs(gait) * .025), person.z);
      const yaw = performing ? face(person) : person.yaw;
      const quarterTurn = Math.atan2(Math.sin(yaw - root.rotation.y), Math.cos(yaw - root.rotation.y));
      root.rotation.y += quarterTurn * (delta ? Math.min(1, delta * 8) : 1);
      body.rotation.x = performing && action === 'pick' ? gesture * .78 : 0;
      for (let side = 0; side < 2; side++) {
        const swing = gait * (side ? 1 : -1) * (jogging ? .55 : .29);
        arms[side].rotation.x = performing ? 0 : swing;
        elbows[side].rotation.x = -.12;
        legs[side].rotation.x = performing ? 0 : -swing;
        knees[side].rotation.x = performing ? 0 : Math.max(0, swing);
      }
      if (performing && action === 'pray') {
        arms[0].rotation.x = arms[1].rotation.x = -.68 + gesture * .09;
        elbows[0].rotation.x = elbows[1].rotation.x = -1.07;
      } else if (performing && action === 'throw') {
        arms[1].rotation.x = .32 - gesture ** 3 * 2.25;
        elbows[1].rotation.x = -.52 + gesture * .44;
      } else if (performing && action === 'pick') {
        arms[1].rotation.x = -gesture * .42;
        knees[0].rotation.x = knees[1].rotation.x = gesture * .18;
      }
    }
  }
}
