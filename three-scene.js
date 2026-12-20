import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const weak = matchMedia('(max-width:800px)').matches;
export function decor(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !weak }); r.setPixelRatio(Math.min(devicePixelRatio, weak ? 1 : 2));
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(55, 1, .1, 100); c.position.z = 12;
  s.add(new THREE.AmbientLight(0xffffff, .5)); const d = new THREE.DirectionalLight(0xffad42, 2); d.position.set(4, 5, 5); s.add(d);
  const m = [...Array(weak ? 6 : 12)].map((_, i) => { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(.6 + Math.random() * .8, 1), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x39864b : 0xffad42, wireframe: true, transparent: true, opacity: .45 }));
    o.position.set((Math.random() - .5) * 22, (Math.random() - .5) * 12, -Math.random() * 6); s.add(o); return o; });
  const fit = () => { r.setSize(innerWidth, innerHeight, false); c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
  (function l() { m.forEach((o, i) => { o.rotation.x += .002 * (i % 3 + 1); o.rotation.y += .003; }); r.render(s, c); requestAnimationFrame(l); })();
}
export function preview(box) {
  const cv = document.createElement('canvas'); box.innerHTML = ''; box.append(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(40, 1, .01, 100); c.position.set(0, .5, 5);
  s.add(new THREE.AmbientLight(0xffffff, .9)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(3, 5, 4); s.add(d);
  const ctl = new OrbitControls(c, cv); ctl.enableDamping = true; ctl.autoRotate = true; ctl.autoRotateSpeed = 2;
  const g = new THREE.Group(); s.add(g);
  const api = { load(url) { return new Promise((ok, no) => new GLTFLoader().load(url, gl => {
    g.clear(); const b = new THREE.Box3().setFromObject(gl.scene), z = b.getSize(new THREE.Vector3()), t = b.getCenter(new THREE.Vector3());
    gl.scene.position.sub(t); g.scale.setScalar(2 / Math.max(z.x, z.y, z.z)); g.add(gl.scene); ok(); }, undefined, no)); } };
  (function l() { const w = box.clientWidth, h = box.clientHeight; if (w && cv.width !== Math.round(w * r.getPixelRatio())) { r.setSize(w, h, false); c.aspect = w / h; c.updateProjectionMatrix(); } ctl.update(); r.render(s, c); requestAnimationFrame(l); })();
  return api;
}
