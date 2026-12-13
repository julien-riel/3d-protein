// Survol et clic sur les objets 3D. Un objet déclare une clé d'information ; l'interface affiche
// t(`${clé}.name`), t(`${clé}.summary`) et, s'il existe, t(`${clé}.more`).
//
//   ctx.picking.register(mesh, 'chapters.actors.trna');
//   ctx.picking.register(instanced, (instanceId) => keys[instanceId]);  // une clé par instance
//   ctx.picking.register(instanced, key, { roleKey: (id) => baseKeys[id] }); // rôle (couleur) par instance
//   ctx.picking.register(mesh, () => key);  // maillage simple dont le nom change (fonction de l'état courant)
//   ctx.picking.unregister(mesh);
// Les inscriptions d'un chapitre sont effacées automatiquement à sa sortie (portée = rang du chapitre :
// pendant un raccord sans voile, deux chapitres sont inscrits en même temps).
import * as THREE from 'three';

// une clé de base (…baseA, …rnaBaseU) porte son propre rôle : celui de la base, pas celui du maillage instancié
// (dont le rôle est celui de la première instance)
export const roleForKey = (key) => { const m = /[bB]ase([ACGTU])$/.exec(key); return m ? `base${m[1]}` : null; };

// sous ce fondu, un objet est tenu pour invisible (on ne le désigne pas au clic)
const MIN_FADE = 0.05;
const fadeOfMaterial = (m) => {
  if (Array.isArray(m)) return Math.max(0, ...m.map(fadeOfMaterial));
  return m?.uniforms?.uFade?.value ?? 1;
};
/** Vrai si l'objet est réellement affiché : lui et tous ses ancêtres visibles, fondu (uFade du matériau, produit des
 *  userData.fade de la chaîne) d'au moins MIN_FADE. */
export function isPickable(obj) {
  let fade = 1;
  for (let o = obj; o; o = o.parent) {
    if (!o.visible) return false;
    fade *= o.userData?.fade ?? 1;
  }
  return fade >= MIN_FADE && fadeOfMaterial(obj.material) >= MIN_FADE;
}

export class Picking {
  /**
   * @param {THREE.Camera} camera
   * @param {HTMLElement} dom   élément qui reçoit le pointeur (le canevas)
   */
  constructor(camera, dom) {
    this.camera = camera;
    this.dom = dom;
    this.entries = new Map(); // objet -> clé ou fonction(instanceId)
    this.roleKeys = new Map(); // objet -> fonction(instanceId) -> clé qui porte le rôle (si la clé affichée est générale)
    this.scopes = new Map();  // objet -> portée (rang du chapitre qui l'a inscrit)
    this.scope = null;        // portée des prochaines inscriptions (réglée par l'application)
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.hoverKey = null;
    this._listeners = { hover: new Set(), select: new Set() };
    this._pending = null;
    this._down = null;
    this.enabled = true;

    dom.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      this._pending = { x: e.clientX, y: e.clientY };
    });
    dom.addEventListener('pointerleave', () => { this._pending = null; this._setHover(null, null); });
    dom.addEventListener('pointerdown', (e) => { this._down = [e.clientX, e.clientY]; });
    dom.addEventListener('pointerup', (e) => {
      if (!this._down) return;
      const moved = Math.hypot(e.clientX - this._down[0], e.clientY - this._down[1]);
      this._down = null;
      if (moved > 5) return; // c'était un glisser (orbite), pas un clic
      const hit = this.pick(e.clientX, e.clientY);
      this._emit('select', hit ? { key: hit.key, object: hit.object, x: e.clientX, y: e.clientY } : null);
    });
  }

  on(type, fn) { this._listeners[type].add(fn); return () => this._listeners[type].delete(fn); }
  _emit(type, p) { for (const fn of this._listeners[type]) fn(p); }

  register(object, key, { roleKey = null } = {}) {
    this.entries.set(object, key); this.scopes.set(object, this.scope);
    if (roleKey) this.roleKeys.set(object, roleKey); else this.roleKeys.delete(object);
  }
  unregister(object) { this.entries.delete(object); this.scopes.delete(object); this.roleKeys.delete(object); }

  /** Rôle (palette) de l'objet ou de son instance sous le pointeur : celui de sa clé de base, sinon de l'objet. */
  roleAt(object, instanceId) {
    const k = this.entries.get(object);
    const key = typeof k === 'function' && instanceId != null ? k(instanceId) : k;
    const rk = instanceId != null ? this.roleKeys.get(object)?.(instanceId) : null;
    return roleForKey(rk ?? '') ?? (typeof key === 'string' ? roleForKey(key) : null) ?? object.userData.role ?? null;
  }
  /** Efface tout, ou seulement les inscriptions d'une portée (chapitre sortant). */
  clear(scope) {
    if (scope === undefined) { this.entries.clear(); this.scopes.clear(); }
    else for (const [o, s] of this.scopes) if (s === scope) this.unregister(o);
    this._setHover(null, null);
  }
  /** Portée d'un objet inscrit (rang du chapitre), ou undefined. */
  scopeOf(object) { return this.scopes.get(object); }

  /** Clés d'information distinctes inscrites, avec le rôle de l'objet (liste accessible au clavier), dans un ordre
   *  stable (ordre alphabétique des clés). */
  items() {
    const out = new Map();
    // rôle : celui de la clé (bases), sinon d'un objet simple de préférence (un maillage instancié multicolore
    // n'a pour rôle que celui de sa première instance)
    const add = (key, obj) => {
      if (!key) return;
      const have = out.get(key);
      if (have && (have.solid || obj.isInstancedMesh)) return;
      // legendRole : rôle de la pastille imposé par l'objet (perles multicolores : pastille neutre) ; legendRoleOf :
      // rôle selon la clé (perles d'une chaîne colorées par région)
      const role = 'legendRole' in obj.userData ? obj.userData.legendRole : roleForKey(key) ?? obj.userData.legendRoleOf?.(key) ?? obj.userData.role ?? null;
      out.set(key, { key, role, solid: !obj.isInstancedMesh });
    };
    for (const [obj, k] of this.entries) {
      if (typeof k === 'string') add(k, obj);
      else if (obj.isInstancedMesh) for (let i = 0; i < obj.count; i++) add(k(i), obj);
      else add(k(-1), obj); // maillage simple à clé variable (nom qui change au cours du chapitre)
    }
    return [...out.values()].map(({ key, role }) => ({ key, role })).sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  }

  /** Objets inscrits sous une clé (clés fixes seulement). */
  objectsFor(key) {
    const out = [];
    for (const [obj, k] of this.entries) if (k === key) out.push(obj);
    return out;
  }

  /** Rôle de l'objet qui porte une clé (pour la pastille de couleur), ou null. */
  roleOf(key) { return this.items().find((it) => it.key === key)?.role ?? null; }

  /** Objet inscrit sous le point écran (coordonnées client), ou null. */
  pick(clientX, clientY) {
    if (!this.enabled || !this.entries.size) return null;
    const rect = this.dom.getBoundingClientRect();
    this.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const objects = [];
    for (const obj of this.entries.keys()) {
      if (!isPickable(obj)) continue; // caché par un ancêtre ou fondu : le rayon passe au travers
      objects.push(obj);
    }
    const hits = this.raycaster.intersectObjects(objects, false);
    for (const h of hits) {
      const k = this.entries.get(h.object);
      const key = typeof k === 'function' ? k(h.instanceId) : k;
      if (key) return { key, object: h.object, instanceId: h.instanceId, point: h.point };
    }
    return null;
  }

  /** À appeler une fois par image : traite le dernier survol en attente. */
  update() {
    if (!this._pending) return;
    const { x, y } = this._pending;
    this._pending = null;
    const hit = this.pick(x, y);
    this._setHover(hit?.key ?? null, { x, y });
  }

  _setHover(key, pos) {
    const same = key === this.hoverKey;
    this.hoverKey = key;
    this.dom.style.cursor = key ? 'pointer' : '';
    if (!same || key) this._emit('hover', key ? { key, ...pos } : null);
  }
}
