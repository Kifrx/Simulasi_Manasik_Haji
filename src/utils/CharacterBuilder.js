import * as T from 'three';

export function characterKit() {
  const material = color => new T.MeshStandardMaterial({ color, roughness: .91 });
  return {
    oval: new T.SphereGeometry(1, 10, 7),
    tube: new T.CylinderGeometry(.76, 1, 1, 10),
    box: new T.BoxGeometry(),
    skin: [material('#a77454'), material('#c99974'), material('#78543e')],
    cloth: [material('#f5f2e8'), material('#deddd4'), material('#fbf9ef')],
    fold: material('#cbc8be'),
    sole: material('#55463b'),
  };
}

export function buildCharacter(kit, { female = false, index = 0, idhtiba = false } = {}) {
  const root = new T.Group();
  const skin = kit.skin[index % kit.skin.length];
  const cloth = kit.cloth[index % kit.cloth.length];
  const part = (parent, geometry, material, x, y, z, sx, sy, sz) => {
    const object = new T.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.scale.set(sx, sy, sz);
    parent.add(object);
    return object;
  };
  const joint = (parent, x, y, z = 0) => {
    const object = new T.Group();
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  };
  const body = joint(root, 0, .89);
  part(body, kit.oval, female ? cloth : skin, 0, .28, 0, .22, .32, .115);
  part(body, kit.tube, cloth, 0, female ? -.29 : -.24, 0, female ? .26 : .235, female ? 1.14 : .55, .155);
  part(body, kit.oval, skin, 0, .59, .01, .067, .1, .062);
  if (female) {
    part(body, kit.oval, cloth, 0, .73, -.025, .145, .193, .132);
    part(body, kit.tube, cloth, 0, .52, -.015, .233, .39, .138);
    part(body, kit.oval, skin, 0, .735, .078, .101, .131, .072);
  } else {
    part(body, kit.oval, skin, 0, .745, .01, .115, .149, .116);
    const sash = part(body, kit.box, cloth, -.032, .303, .015, .29, .49, .248);
    sash.rotation.z = idhtiba ? .73 : .26;
    part(body, kit.oval, cloth, -.156, .5, -.003, .125, .083, .142);
    if (!idhtiba) part(body, kit.oval, cloth, .146, .49, -.008, .132, .082, .14);
    const fold = part(body, kit.box, kit.fold, .046, .282, .142, .036, .43, .012);
    fold.rotation.z = sash.rotation.z;
    part(body, kit.tube, kit.fold, 0, -.032, 0, .204, .075, .142);
  }
  const arms = [], elbows = [], legs = [], knees = [];
  for (const side of [-1, 1]) {
    const arm = joint(body, side * .216, .505);
    const elbow = joint(arm, 0, -.233);
    part(arm, kit.oval, female ? cloth : skin, 0, -.094, 0, .064, .157, .069);
    part(elbow, kit.oval, female ? cloth : skin, 0, -.076, 0, .047, .121, .049);
    part(elbow, kit.oval, skin, 0, -.194, .015, .043, .069, .035);
    const leg = joint(root, side * .098, .866);
    const knee = joint(leg, 0, -.39);
    part(leg, kit.oval, cloth, 0, -.183, 0, .078, .221, .082);
    part(knee, kit.oval, female ? cloth : skin, 0, -.17, 0, .059, .22, .059);
    part(knee, kit.oval, female ? kit.sole : skin, 0, -.416, .053, .063, .044, .113);
    part(knee, kit.box, kit.sole, 0, -.455, .052, .128, .028, .22);
    if (!female) part(knee, kit.box, kit.sole, 0, -.392, .096, .124, .018, .045);
    arms.push(arm); elbows.push(elbow); legs.push(leg); knees.push(knee);
  }
  return { root, body, arms, elbows, legs, knees };
}
