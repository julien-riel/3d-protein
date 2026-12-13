import * as THREE from 'three';

/**
 * Compile à l'avance (ctx.precompile) les shaders des objets donnés : objets 3D, objets { group }, tableaux de
 * ceux-ci (valeurs d'une scène construite dans prepare). Les objets ne changent pas de parent. Renvoie la fonction
 * de ctx.precompile (vraie quand la compilation est finie).
 */
export function precompileAll(ctx, items) {
  const g = new THREE.Group();
  const add = (v) => {
    if (Array.isArray(v)) { v.forEach(add); return; }
    const o = v?.isObject3D ? v : v?.group;
    if (o?.isObject3D && !g.children.includes(o)) g.children.push(o);
  };
  add(items);
  const done = ctx.precompile(g);
  g.children.length = 0;
  return done;
}

/** Clé de mise en page (format, zones d'interface) : des plans calculés dans prepare ne servent que si elle n'a pas changé. */
export function layoutKey(ctx) {
  return JSON.stringify([ctx.camera.camera?.aspect, ctx.camera.framing]);
}

/** Termine une construction par pas (générateur ; prepare inachevé à l'entrée du chapitre) : → valeur finale. */
export function runSteps(it) {
  let r;
  while (!(r = it.next()).done);
  return r.value;
}
