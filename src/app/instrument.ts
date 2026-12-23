import * as THREE from 'three';

// A graduated longitude scale moves under a fixed index at twelve o'clock.
export function instrument(scene: THREE.Scene) {
  const frame = new THREE.Group();
  scene.add(frame);
  const brass = new THREE.MeshStandardMaterial({color:0xc3a16a, metalness:.62, roughness:.38});
  const key = new THREE.DirectionalLight(0xffecd0, 3);
  key.position.set(-3,4,4);
  frame.add(key, new THREE.HemisphereLight(0xfff7e4, 0xd09d62, 1.85));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.029,.012,12,256),brass);
  const outer = new THREE.Mesh(new THREE.TorusGeometry(1.095,.004,8,256),brass);
  const marks = new THREE.InstancedMesh(new THREE.BoxGeometry(.004,1,.006),brass,360);
  const pose = new THREE.Object3D();
  for(let i=0;i<360;i++) {
    const a = i*Math.PI/180;
    pose.position.set(-Math.sin(a)*1.067,Math.cos(a)*1.067,0);
    pose.rotation.z = a;
    pose.scale.y = i%10===0 ? .044 : i%5===0 ? .028 : .014;
    pose.updateMatrix();
    marks.setMatrixAt(i,pose.matrix);
  }
  const index = new THREE.Mesh(new THREE.ConeGeometry(.021,.06,8),new THREE.MeshBasicMaterial({color:0xad462b}));
  index.position.set(0,1.081,.04);
  index.rotation.z = Math.PI;
  frame.add(rim,outer,marks,index);
  return {
    update(yaw:number, visible:boolean) { frame.visible=visible; marks.rotation.z=yaw; },
    dispose() {
      scene.remove(frame);
      for(const mesh of [rim,outer,marks,index]) mesh.geometry.dispose();
      marks.dispose(); brass.dispose(); index.material.dispose(); key.dispose();
    }
  };
}
