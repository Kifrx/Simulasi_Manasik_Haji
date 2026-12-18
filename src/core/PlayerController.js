import * as T from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

// Daftar tombol gerak, titik tengah layar untuk raycast, radius tabrakan pemain, dan batas geser pointer
const movement = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Numpad4', 'Numpad6', 'Numpad8', 'Numpad2']);
const center = new T.Vector2(0, 0);
const radius = .29;
const dragThreshold = 4;

// The addon currently discards the native promise. Keep its FPS controls while exposing browser denial.
class CameraControls extends PointerLockControls {
  lock(unadjustedMovement = false) {
    return this.domElement.requestPointerLock({ unadjustedMovement });
  }
}
export const eyeHeight = 1.65;

// Memeriksa apakah posisi (x, z) bebas dari batas dunia dan rintangan (lingkaran, elips, atau kotak)
export function clearAt(w, x, z, clearance = radius) {
  const [minX, maxX, minZ, maxZ] = w.bounds;
  if (x < minX + clearance || x > maxX - clearance || z < minZ + clearance || z > maxZ - clearance) return false;
  return !w.obstacles.some(b => {
    const dx = Math.abs(x - b.x), dz = Math.abs(z - b.z);
    if (b.radius) return dx * dx + dz * dz < (b.radius + clearance) ** 2;
    if (b.rx) return (dx / (b.rx + clearance)) ** 2 + (dz / (b.rz + clearance)) ** 2 < 1;
    return Math.max(dx - b.width / 2, 0) ** 2 + Math.max(dz - b.depth / 2, 0) ** 2 < clearance ** 2;
  });
}

// Pengontrol pemain FPS: kamera, input keyboard/mouse, pergerakan, tabrakan, dan raycast objek
export class PlayerController {
  // Inisialisasi kamera, pointer lock, raycaster, dan event listener input
  constructor(camera, canvas, audio) {
    this.camera = camera;
    this.canvas = canvas;
    this.audio = audio;
    this.controls = new CameraControls(camera, canvas);
    this.controls.pointerSpeed = .72;
    this.controls.minPolarAngle = .13;
    this.controls.maxPolarAngle = Math.PI - .13;
    this.keys = new Set();
    this.markerRay = new T.Raycaster(undefined, undefined, 0, 25);
    this.meshRay = new T.Raycaster(undefined, undefined, 0, 6);
    this.direction = new T.Vector3();
    this.right = new T.Vector3();
    this.footstep = 0;
    this.angles = new T.Euler(0, 0, 0, 'YXZ');
    this.inputRevision = 0;
    this.resetInputState();
    window.addEventListener('keydown', e => {
      if (!this.active || !movement.has(e.code)) return;
      e.preventDefault();
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.cancelInput());
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('pointerdown', e => this.startPointer(e));
    canvas.addEventListener('pointermove', e => this.movePointer(e));
    canvas.addEventListener('pointerup', e => this.endPointer(e));
    canvas.addEventListener('pointercancel', e => this.cancelGesture(e.pointerId));
    canvas.addEventListener('lostpointercapture', e => this.cancelGesture(e.pointerId));
    canvas.addEventListener('pointerleave', () => { this.hoverPosition = null; });
    canvas.ownerDocument.addEventListener('pointerlockchange', () => {
      this.hoverPosition = null;
      this.cancelGesture();
      this.syncControls();
    });
  }

  get locked() { return this.controls.isLocked; }
  get active() { return Boolean(this.inputEnabled?.()) && !this.isTransitioning && !this.isModalOpen; }

  syncControls() { this.controls.enabled = this.active; }

  focus() { this.canvas.focus({ preventScroll: true }); }

  resetInputState() {
    this.cancelInput();
    this.footstep = 0;
    this.isTransitioning = false;
    this.isModalOpen = false;
    this.syncControls();
  }

  cancelInput() {
    this.hoverPosition = null;
    this.inputRevision++;
    this.keys.clear();
    this.cancelGesture();
  }

  setModalOpen(open) {
    this.isModalOpen = open;
    this.cancelInput();
    this.syncControls();
  }

  setTransitioning(transitioning) {
    this.isTransitioning = transitioning;
    this.cancelInput();
    this.syncControls();
  }

  cancelGesture(pointerId = this.gesture?.id) {
    if (this.gesture?.id !== pointerId) return;
    this.gesture = null;
    this.isDragging = false;
    if (pointerId != null && this.canvas.hasPointerCapture(pointerId)) this.canvas.releasePointerCapture(pointerId);
  }

  startPointer(event) {
    if (!this.active || this.gesture || (event.button !== 0 && event.button !== 2)) return;
    this.focus();
    if (this.locked) {
      if (event.button === 0) this.onPrimaryAction?.();
      return;
    }
    this.hoverPosition = null;
    this.gesture = { id: event.pointerId, button: event.button, x: event.clientX, y: event.clientY };
    this.canvas.setPointerCapture(event.pointerId);
  }

  movePointer(event) {
    const g = this.gesture;
    if (!this.active || this.locked) return;
    if (!g) {
      if (event.pointerType !== 'mouse') return;
      const last = this.hoverPosition;
      this.hoverPosition = { x: event.clientX, y: event.clientY };
      if (last) this.turn((event.clientX - last.x) * .002 * this.controls.pointerSpeed,
        (event.clientY - last.y) * .002 * this.controls.pointerSpeed);
      return;
    }
    if (g.id !== event.pointerId) return;
    const dx = event.clientX - g.x, dy = event.clientY - g.y;
    if (!this.isDragging && Math.hypot(dx, dy) < dragThreshold) return;
    this.isDragging = true;
    g.x = event.clientX; g.y = event.clientY;
    this.turn(dx * .002 * this.controls.pointerSpeed, dy * .002 * this.controls.pointerSpeed);
  }

  // Memutar kamera (yaw dan pitch) dengan batasan sudut vertikal
  turn(yaw, pitch) {
    this.angles.setFromQuaternion(this.camera.quaternion);
    this.angles.y -= yaw;
    const { minPolarAngle, maxPolarAngle } = this.controls;
    this.angles.x = T.MathUtils.clamp(this.angles.x - pitch, Math.PI / 2 - maxPolarAngle, Math.PI / 2 - minPolarAngle);
    this.camera.quaternion.setFromEuler(this.angles);
  }

  endPointer(event) {
    const g = this.gesture;
    if (g?.id !== event.pointerId) return;
    const tap = g.button === 0 && !this.isDragging &&
      Math.hypot(event.clientX - g.x, event.clientY - g.y) < dragThreshold;
    this.cancelGesture(event.pointerId);
    if (!tap || !this.active || this.locked) return;
    const revision = this.inputRevision;
    const attempt = event.pointerType === 'mouse' ? this.requestLock() : Promise.resolve(false);
    attempt.then(locked => {
      if (!locked && this.active && !this.locked && revision === this.inputRevision) this.onPrimaryAction?.();
    });
  }

  // Meminta pointer lock ke browser dengan penanganan jika ditolak atau timeout
  requestLock() {
    if (this.locked) return Promise.resolve(true);
    if (this.lockRequest) return this.lockRequest;
    if (!this.canvas.requestPointerLock) return Promise.resolve(false);
    const doc = this.canvas.ownerDocument;
    const request = new Promise(resolve => {
      const settle = locked => {
        clearTimeout(timeout);
        doc.removeEventListener('pointerlockchange', change);
        doc.removeEventListener('pointerlockerror', denied);
        resolve(locked);
      };
      const change = () => { if (this.locked) settle(true); };
      const denied = () => settle(false);
      const timeout = setTimeout(denied, 750);
      doc.addEventListener('pointerlockchange', change);
      doc.addEventListener('pointerlockerror', denied);
      try { this.controls.lock()?.catch(denied); } catch { denied(); }
    });
    this.lockRequest = request;
    request.then(() => { this.lockRequest = null; });
    return request;
  }

  // Menempatkan pemain di titik spawn awal scene dan mengarahkan pandangan
  place(w) {
    this.resetInputState();
    const [x, z] = w.spawn;
    this.camera.position.set(x, w.floorHeight(x, z) + eyeHeight, z);
    this.camera.lookAt(w.look[0], w.lookY ?? eyeHeight, w.look[1]);
  }

  // Menggerakkan pemain (WASD/Panah/Shift), menghitung tabrakan bertahap, ketinggian lantai, dan suara langkah
  move(dt, w) {
    const held = (...codes) => codes.some(code => this.keys.has(code));
    const x = Number(held('KeyD', 'ArrowRight')) - Number(held('KeyA', 'ArrowLeft'));
    const z = Number(held('KeyW', 'ArrowUp')) - Number(held('KeyS', 'ArrowDown'));
    const yaw = Number(held('Numpad6')) - Number(held('Numpad4'));
    const pitch = Number(held('Numpad2')) - Number(held('Numpad8'));
    if (yaw || pitch) {
      const angle = dt * 1.6 * this.controls.pointerSpeed / .72;
      this.turn(yaw * angle, pitch * angle);
    }
    const jog = held('ShiftLeft', 'ShiftRight');
    const p = this.camera.position;
    if (!x && !z) {
      p.y = T.MathUtils.damp(p.y, w.floorHeight(p.x, p.z) + eyeHeight, 18, dt);
      return { jog, moved: false };
    }
    this.camera.getWorldDirection(this.direction);
    this.direction.y = 0; this.direction.normalize();
    this.right.set(-this.direction.z, 0, this.direction.x);
    const distance = (jog ? 7.8 : 4.65) * dt;
    this.direction.multiplyScalar(z).addScaledVector(this.right, x).normalize().multiplyScalar(distance);
    const beforeX = p.x, beforeZ = p.z;
    const steps = Math.max(1, Math.ceil(distance / .16));
    const attempt = (tx, tz) => clearAt(w, tx, tz) && w.floorHeight(tx, tz) - w.floorHeight(p.x, p.z) <= .48;
    for (let i = 0; i < steps; i++) {
      const nextX = p.x + this.direction.x / steps, nextZ = p.z + this.direction.z / steps;
      if (attempt(nextX, p.z)) p.x = nextX;
      if (attempt(p.x, nextZ)) p.z = nextZ;
    }
    p.y = T.MathUtils.damp(p.y, w.floorHeight(p.x, p.z) + eyeHeight, 18, dt);
    const moved = Math.hypot(p.x - beforeX, p.z - beforeZ);
    this.footstep += moved;
    if (this.footstep > (jog ? 1.2 : .95)) {
      this.footstep = 0;
      this.audio.play('step');
    }
    return { jog, moved: moved > 0 };
  }

  // Mendeteksi objek atau penanda info (POI) yang sedang dibidik di tengah layar
  inspect(w) {
    this.camera.updateMatrixWorld();
    this.markerRay.setFromCamera(center, this.camera);
    this.meshRay.setFromCamera(center, this.camera);
    let markerHit, meshHit;
    for (const m of w.markers) {
      if (!m.sprite.visible || !m.enabled()) continue;
      const range = m.sprite.position.distanceTo(this.camera.position);
      if (range > m.reach) continue;
      const result = this.markerRay.intersectObject(m.sprite, false)[0];
      if (!result || result.point.distanceTo(m.sprite.position) > m.sprite.scale.x * .35) continue;
      if (!markerHit || result.distance < markerHit.distance) markerHit = { id: m.id, distance: result.distance, marker: true };
    }
    for (const m of w.targets) {
      if (!m.enabled()) continue;
      const matches = this.meshRay.intersectObject(m.target, true);
      const result = matches.find(item => {
        for (let o = item.object; o && o !== m.target.parent; o = o.parent) if (!o.visible) return false;
        return !m.filter || m.filter(item);
      });
      if (result && (!meshHit || result.distance < meshHit.distance)) meshHit = { id: m.id, distance: result.distance, marker: false };
    }
    if (markerHit && w.blockers.length) {
      this.markerRay.far = markerHit.distance - .08;
      if (this.markerRay.intersectObjects(w.blockers, true).length) markerHit = undefined;
      this.markerRay.far = 25;
    }
    if (meshHit && (!markerHit || meshHit.distance + .22 < markerHit.distance)) return meshHit;
    return markerHit || meshHit;
  }
}
