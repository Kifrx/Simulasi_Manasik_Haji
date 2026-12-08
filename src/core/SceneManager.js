import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MiqatScene } from '../scenes/MiqatScene.js';
import { ArafahScene } from '../scenes/ArafahScene.js';
import { MuzdalifahScene } from '../scenes/MuzdalifahScene.js';
import { JamaratScene } from '../scenes/JamaratScene.js';
import { TawafScene } from '../scenes/TawafScene.js';
import { SaiScene } from '../scenes/SaiScene.js';
import { NPCManager } from '../utils/NPCManager.js';

const builders = [MiqatScene, ArafahScene, MuzdalifahScene, JamaratScene, TawafScene, SaiScene];
export const nextStage = index => index + 1 < builders.length ? index + 1 : null;

function batchScenery(w) {
  if (w.unbatched) return;
  const excluded = new Set([...w.targets.map(x => x.target), ...w.blockers, ...w.markers.map(x => x.light), ...w.scene.children.filter(o => o.userData.dynamic)]);
  const byMaterial = new Map();
  const p = new T.Vector3();
  w.scene.updateMatrixWorld(true);
  w.scene.traverse(object => {
    if (!object.isMesh || !object.visible || object.material.transparent || object.material.isShaderMaterial || Array.isArray(object.material)) return;
    for (let node = object; node; node = node.parent) if (excluded.has(node) || node.userData.dynamic) return;
    const geometry = object.geometry;
    const attributes = Object.keys(geometry.attributes).sort().join();
    if (attributes !== 'normal,position,uv') return;
    object.getWorldPosition(p);
    if (!byMaterial.has(object.material)) byMaterial.set(object.material, new Map());
    const chunk = [Math.floor(p.x / 22), Math.floor(p.z / 22), Number(object.castShadow), Number(object.receiveShadow)].join(',');
    const chunks = byMaterial.get(object.material);
    if (!chunks.has(chunk)) chunks.set(chunk, []);
    chunks.get(chunk).push(object);
  });
  const removed = new Set();
  for (const [material, chunks] of byMaterial) for (const objects of chunks.values()) {
    if (objects.length < 3) continue;
    const copies = objects.map(({ geometry, matrixWorld }) => (geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(matrixWorld));
    const merged = mergeGeometries(copies, false);
    copies.forEach(geo => geo.dispose());
    if (!merged) continue;
    const batch = new T.Mesh(merged, material);
    batch.castShadow = objects[0].castShadow; batch.receiveShadow = objects[0].receiveShadow;
    w.scene.add(batch);
    for (const object of objects) {
      removed.add(object.geometry);
      object.removeFromParent();
    }
  }
  w.scene.traverse(object => removed.delete(object.geometry));
  removed.forEach(geo => geo.dispose());
  w.scene.updateMatrixWorld(true);
}

export class SceneManager {
  constructor() {
    this.current = null;
    this.sequence = 0;
  }

  async init(index, onProgress, options = {}) {
    const sequence = ++this.sequence;
    const next = await builders[index](progress => {
      if (sequence === this.sequence) onProgress?.(progress);
    }, options);
    if (sequence !== this.sequence) {
      this.dispose(next);
      return null;
    }
    batchScenery(next);
    next.pilgrims = next.customNPCs ? { update() {} } : new NPCManager(next, index);
    this.dispose(this.current);
    this.current = next;
    return next;
  }

  update(dt, time, context) {
    const world = this.current;
    if (!world) return;
    for (const m of world.markers) {
      const visible = Boolean(context) && m.enabled();
      m.sprite.visible = m.light.visible = visible;
      m.sprite.position.y = m.y + Math.sin(time * 1.76 + m.phase) * .095;
      m.light.position.y = m.sprite.position.y - .63;
    }
    world.ambient(time);
    world.pilgrims.update(dt);
    if (context) world.update(dt, context);
  }

  clear() {
    this.sequence++;
    this.dispose();
  }

  dispose(w = this.current) {
    if (!w) return;
    const geometries = new Set(), materials = new Set(), textures = new Set(), sources = new Set();
    w.scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      for (const m of [].concat(object.material || [])) materials.add(m);
      if (object.isLight) object.shadow?.dispose();
    });
    for (const m of materials) for (const value of Object.values(m)) if (value?.isTexture) textures.add(value);
    for (const t of textures) {
      t.dispose();
      if (typeof t.source?.data?.close === 'function') sources.add(t.source.data);
    }
    sources.forEach(bitmap => bitmap.close());
    materials.forEach(m => m.dispose());
    geometries.forEach(g => g.dispose());
    w.dispose?.();
    w.scene.clear();
    if (w === this.current) this.current = null;
  }
}
