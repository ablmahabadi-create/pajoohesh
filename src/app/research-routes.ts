import * as THREE from 'three';
import { coords } from './catalog';

// Illustrative great-circle routes between catalogue capitals. No hit targets:
// country picking still uses the UV coordinates of the earth mesh alone.
export function researchRoutes(parent: THREE.Group) {
  const points = coords.map(([lon, lat]) => new THREE.Vector3().setFromSphericalCoords(
    1, THREE.MathUtils.degToRad(90 - lat), THREE.MathUtils.degToRad(lon),
  ));
  const line = new THREE.MeshBasicMaterial({ color: 0xfff3bb });
  const coral = new THREE.MeshStandardMaterial({ color: 0xff5435, roughness: .32 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffb521, roughness: .36 });
  const bead = new THREE.SphereGeometry(.031, 20, 16);
  const halo = new THREE.TorusGeometry(.048, .006, 6, 36);
  const tubes: THREE.TubeGeometry[] = [];
  const key = new THREE.DirectionalLight(0xfff4dc, 2.6);
  key.position.set(-3, 6, 4);
  const fill = new THREE.HemisphereLight(0xffffff, 0xffac84, 1.6);
  parent.add(key, fill);
  const start = points[0];
  points.forEach((target, index) => {
    const pin = new THREE.Mesh(bead, index ? gold : coral);
    pin.position.copy(target).multiplyScalar(1.032);
    const ring = new THREE.Mesh(halo, line);
    ring.position.copy(target).multiplyScalar(1.009);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), target);
    parent.add(pin, ring);
    if (!index) return;
    const axis = new THREE.Vector3().crossVectors(start, target).normalize();
    const sweep = start.angleTo(target);
    const samples = Array.from({ length: 41 }, (_, i) => {
      const t = i / 40;
      return start.clone().applyAxisAngle(axis, sweep * t)
        .multiplyScalar(1.026 + Math.min(.16, sweep * .15) * Math.sin(Math.PI * t));
    });
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(samples), 64, .0034, 6, false);
    tubes.push(tube);
    parent.add(new THREE.Mesh(tube, line));
  });
  return () => {
    for (const resource of [...tubes, bead, halo, coral, gold, line, key, fill]) resource.dispose();
  };
}
