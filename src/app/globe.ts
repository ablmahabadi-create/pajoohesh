import * as THREE from "three";
import { instrument } from "./instrument";
import { flags } from "./catalog";

export type Region = {
  code: string;
  iso: string;
  name: string;
  lon: number;
  lat: number;
  path: string;
};

export function mountGlobe(
  canvas: HTMLCanvasElement,
  regions: Region[],
  select: (region: Region) => void,
  hover: (region?: Region) => void,
) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  canvas.style.touchAction = "none";
  const atlas = document.createElement("canvas");
  atlas.width = Math.min(renderer.capabilities.maxTextureSize, 4096);
  atlas.height = atlas.width / 2;
  const paint = atlas.getContext("2d")!;
  const paths = regions.map(region => new Path2D(region.path));
  const scale = atlas.width / 36000;
  paint.scale(scale, scale);
  paint.lineWidth = 1.6 / scale;
  paint.lineJoin = "round";
  paint.strokeStyle = "#89795e";
  paint.fillStyle = "#39494a";
  paint.fillRect(0, 0, 36000, 18000);
  paths.forEach((path, index) => {
    paint.fillStyle = flags.includes(regions[index].iso) ? "#d7b781" : "#eee0c2";
    paint.fill(path, "evenodd");
    paint.stroke(path);
  });
  paint.strokeStyle = "#bba77b44";
  for (let offset = 0; offset <= 36000; offset += 1500) {
    paint.beginPath();
    paint.moveTo(offset, 0);
    paint.lineTo(offset, 18000);
    paint.moveTo(0, offset);
    paint.lineTo(36000, offset);
    paint.stroke();
  }
  const base = document.createElement("canvas");
  base.width = atlas.width;
  base.height = atlas.height;
  base.getContext("2d")!.drawImage(atlas, 0, 0);
  const texture = new THREE.CanvasTexture(atlas);
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  texture.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.12, 1.12, 1.12, -1.12, 0.1, 8);
  camera.position.z = 3;
  const globe = new THREE.Group();
  scene.add(globe);
  const geometry = new THREE.SphereGeometry(1, 192, 128);
  let flat = false;
  const spread = { value: 0 };
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { surface: { value: texture }, spread },
    vertexShader: `
      uniform float spread;
      varying vec2 coords;
      varying vec3 facing;
      void main(){
        coords = uv;
        facing = mix(normalMatrix * normal, vec3(0.,0.,1.), spread);
        vec4 p = modelViewMatrix * vec4(position, 1.);
        vec4 page = vec4((uv - .5) * vec2(2.18,1.09), -3., 1.);
        gl_Position = projectionMatrix * mix(p, page, spread);
      }`,
    fragmentShader: `
      uniform sampler2D surface;
      varying vec2 coords;
      varying vec3 facing;
      void main(){
        vec3 direction = normalize(facing);
        float sun = max(0., dot(direction, normalize(vec3(-.5,.65,.8))));
        float edge = 1. - max(0., direction.z);
        vec3 albedo = texture2D(surface, coords).rgb;
        vec3 color = albedo * (.34 + .81 * sun);
        color += vec3(.12,.085,.04) * pow(edge, 5.);
        color += .012 * (fract(sin(dot(floor(coords*2048.),vec2(12.9898,78.233)))*43758.54)-.5);
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sphere = new THREE.Mesh(geometry, material);
  sphere.rotation.y = -Math.PI / 2;
  globe.add(sphere);
  const dial = instrument(scene);
  const radians = Math.PI / 180;
  const ray = new THREE.Raycaster();
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0, targetYaw = 0, targetPitch = 0;
  let previousTime = 0;
  function draw(time: number) {
    frame = 0;
    const elapsed = previousTime ? Math.min(100, time - previousTime) : 16;
    previousTime = time;
    const amount = motion.matches ? 1 : 1 - Math.exp(-elapsed / 85);
    globe.rotation.y += (targetYaw - globe.rotation.y) * amount;
    globe.rotation.x += (targetPitch - globe.rotation.x) * amount;
    const goal = Number(flat);
    spread.value += (goal - spread.value) * amount;
    if (Math.abs(spread.value - goal) < .001) spread.value = goal;
    dial.update(globe.rotation.y, spread.value === 0 && camera.zoom === 1);
    renderer.render(scene, camera);
    if (spread.value !== goal || Math.abs(targetYaw - globe.rotation.y) + Math.abs(targetPitch - globe.rotation.x) > 0.0001)
      requestDraw();
    else previousTime = 0;
  }
  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const resize = new ResizeObserver(() => {
    const size = Math.max(1, canvas.clientWidth);
    renderer.setSize(size, size, false);
    requestDraw();
  });
  resize.observe(canvas);
  let initialized = false;
  function focus(region: Region) {
    const delta = -region.lon * radians - globe.rotation.y;
    targetYaw = globe.rotation.y + Math.atan2(Math.sin(delta), Math.cos(delta));
    targetPitch = region.lat * radians;
    if (!initialized) {
      globe.rotation.set(targetPitch, targetYaw, 0);
      initialized = true;
    }
    paint.drawImage(base, 0, 0, 36000, 18000);
    const path = paths[regions.indexOf(region)];
    paint.save();
    paint.fillStyle = "#bc5032";
    paint.strokeStyle = "#fff3ce";
    paint.shadowColor = "#40271399";
    paint.shadowBlur = 6;
    paint.lineWidth = 3 / scale;
    paint.fill(path, "evenodd");
    paint.stroke(path);
    paint.restore();
    hover();
    requestDraw();
    texture.needsUpdate = true;
  }
  function locate(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(
      (event.clientX - rect.left) * 2 / rect.width - 1,
      1 - (event.clientY - rect.top) * 2 / rect.height,
    ), camera);
    if (spread.value !== Number(flat)) return;
    const point = flat ? new THREE.Vector2(.5 + ray.ray.origin.x / 2.18, .5 + ray.ray.origin.y / 1.09) : ray.intersectObject(sphere)[0]?.uv;
    if (!point) return;
    return regions.find((region, index) => paint.isPointInPath(
      paths[index], point.x * atlas.width, (1 - point.y) * atlas.height, "evenodd",
    ));
  }
  let drag: { id: number; left: number; top: number; moved: boolean } | null = null;
  let momentum = 0, last = 0;
  canvas.onpointerdown = event => {
    if (drag || event.button !== 0) return;
    momentum = 0;
    last = event.timeStamp;
    targetYaw = globe.rotation.y;
    targetPitch = globe.rotation.x;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, left: event.clientX, top: event.clientY, moved: false };
    hover();
  };
  canvas.onpointermove = event => {
    if (!drag) {
      const region = locate(event);
      canvas.style.cursor = region ? "pointer" : "grab";
      hover(region);
      return;
    }
    if (event.pointerId !== drag.id) return;
    const across = event.clientX - drag.left, down = event.clientY - drag.top;
    if (!drag.moved && Math.hypot(across, down) < 5) return;
    if (flat) { drag.moved = true; return; }
    const speed = 2.6 / (canvas.clientWidth * camera.zoom);
    momentum = THREE.MathUtils.clamp(across * speed * 115 / Math.max(10, event.timeStamp - last), -.85, .85);
    last = event.timeStamp;
    globe.rotation.y = targetYaw = globe.rotation.y + across * speed;
    globe.rotation.x = targetPitch = THREE.MathUtils.clamp(globe.rotation.x + down * speed, -1.57, 1.57);
    drag = { id: event.pointerId, left: event.clientX, top: event.clientY, moved: true };
    requestDraw();
  };
  canvas.onpointerup = event => {
    if (drag?.id !== event.pointerId) return;
    if (drag.moved && !flat && !motion.matches && event.timeStamp - last < 80) {
      targetYaw += momentum;
      requestDraw();
    }
    const region = !drag.moved && locate(event);
    drag = null;
    if (region) select(region);
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onpointerleave = () => hover();
  function zoom(factor: number) {
    camera.zoom = factor && !flat ? THREE.MathUtils.clamp(camera.zoom * factor, 1, 12) : 1;
    camera.updateProjectionMatrix();
    requestDraw();
  }
  if (canvas.closest("dialog")) canvas.onwheel = event => {
    if (flat) return;
    event.preventDefault();
    zoom(Math.exp(-event.deltaY * 0.0015));
  };
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    frame = 0;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    requestDraw();
  });
  function handleVisibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else {
      requestDraw();
    }
  }
  document.addEventListener("visibilitychange", handleVisibility);
  return {
    zoom, focus,
    unfold(value: boolean) { flat = value; zoom(0); },
    dispose() {
      canvas.onpointerdown = canvas.onpointermove = canvas.onpointerup = null;
      canvas.onlostpointercapture = canvas.onpointerleave = canvas.onwheel = null;
      resize.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      canvas.removeEventListener("webglcontextrestored", requestDraw);
      cancelAnimationFrame(frame);
      dial.dispose();
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
    },
  };
}
