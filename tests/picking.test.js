// Désignation au clic (src/core/picking.js) : un objet caché par un ancêtre ou fondu ne masque pas celui de derrière.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Picking, isPickable } from '../src/core/picking.js';

const dom = { addEventListener() {}, style: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) };

function setup() {
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const scene = new THREE.Scene();
  const mat = () => new THREE.ShaderMaterial({ uniforms: { uFade: { value: 1 } } });
  const factor = new THREE.Group(); // parent d'un facteur (comme factor:eef2)
  const front = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat());
  front.position.z = 2;
  factor.add(front);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat());
  scene.add(factor, back);
  scene.updateMatrixWorld(true);
  const picking = new Picking(camera, dom);
  picking.register(front, 'front');
  picking.register(back, 'back');
  return { picking, factor, front, back };
}

test('objet visible devant : c’est lui qui est désigné', () => {
  const { picking } = setup();
  assert.equal(picking.pick(50, 50)?.key, 'front');
});

test('parent caché : l’objet de devant est ignoré, le rayon atteint celui de derrière', () => {
  const { picking, factor, front } = setup();
  factor.visible = false;
  assert.equal(front.visible, true);
  assert.equal(isPickable(front), false);
  assert.equal(picking.pick(50, 50)?.key, 'back');
});

test('fondu sous 0,05 (uFade ou userData.fade d’un ancêtre) : objet ignoré', () => {
  const { picking, factor, front } = setup();
  front.material.uniforms.uFade.value = 0.01;
  assert.equal(picking.pick(50, 50)?.key, 'back');
  front.material.uniforms.uFade.value = 1;
  factor.userData.fade = 0.02;
  assert.equal(picking.pick(50, 50)?.key, 'back');
  factor.userData.fade = 0.5;
  assert.equal(picking.pick(50, 50)?.key, 'front');
});
