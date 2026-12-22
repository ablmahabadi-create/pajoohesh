import * as THREE from "three";
import { researchRoutes } from "./research-routes";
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
  const atlas = document.createElement("canvas");
  atlas.width = Math.min(renderer.capabilities.maxTextureSize, 4096);
  atlas.height = atlas.width / 2;
  const paint = atlas.getContext("2d")!;
  const paths = regions.map(region => new Path2D(region.path));
  const scale = atlas.width / 36000;
  paint.scale(scale, scale);
  paint.lineWidth = 1.6 / scale;
  paint.lineJoin = "round";
  paint.strokeStyle = "#357a80";
  const water = paint.createLinearGradient(0, 0, 0, 18000);
  water.addColorStop(0, "#72dedb");
  water.addColorStop(.46, "#227ccc");
  water.addColorStop(1, "#24377d");
  paint.fillStyle = water;
  paint.fillRect(0, 0, 36000, 18000);
  paths.forEach((path, index) => {
    paint.fillStyle = flags.includes(regions[index].iso) ? "#ffbf52" : "#94e3b4";
    paint.fill(path, "evenodd");
    paint.stroke(path);
  });
  paint.strokeStyle = "#b7eaff24";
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
  const material = new THREE.ShaderMaterial({
    uniforms: { surface: { value: texture } },
    vertexShader: `
      varying vec2 coords;
      varying vec3 facing;
      void main(){
        coords = uv;
        facing = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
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
        float ocean = smoothstep(.02, .16, albedo.b - albedo.r);
        vec3 color = albedo * (.32 + .85 * sun);
        color += vec3(.05,.31,.41) * pow(edge, 3.)
               + vec3(.68,.98,1.) * pow(edge, 16.);
        color += ocean * vec3(.55,.82,1.) * pow(max(0.,dot(direction,normalize(vec3(-.32,.42,1.)))),36.);
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sphere = new THREE.Mesh(geometry, material);
  sphere.rotation.y = -Math.PI / 2;
  globe.add(sphere);
  const disposeRoutes = researchRoutes(globe);
  const radians = Math.PI / 180;
  const ray = new THREE.Raycaster();
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0, targetYaw = 0, targetPitch = 0;
  function draw() {
    frame = 0;
    const amount = motion.matches ? 1 : 0.16;
    globe.rotation.y += (targetYaw - globe.rotation.y) * amount;
    globe.rotation.x += (targetPitch - globe.rotation.x) * amount;
    renderer.render(scene, camera);
    if (Math.abs(targetYaw - globe.rotation.y) + Math.abs(targetPitch - globe.rotation.x) > 0.0001)
      requestDraw();
  }
  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const resize = new ResizeObserver(() => {
    const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2.5));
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
    paint.fillStyle = "#ff7252";
    paint.strokeStyle = "#ecfff8";
    paint.shadowColor = "#2affd2";
    paint.shadowBlur = 16;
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
    const point = ray.intersectObject(sphere)[0]?.uv;
    if (!point) return;
    return regions.find((region, index) => paint.isPointInPath(
      paths[index], point.x * atlas.width, (1 - point.y) * atlas.height, "evenodd",
    ));
  }
  let drag: { id: number; left: number; top: number; moved: boolean } | null = null;
  canvas.onpointerdown = event => {
    if (drag || event.button !== 0) return;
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
    const speed = 2.6 / (canvas.clientWidth * camera.zoom);
    globe.rotation.y = targetYaw = globe.rotation.y + across * speed;
    globe.rotation.x = targetPitch = THREE.MathUtils.clamp(globe.rotation.x + down * speed, -1.57, 1.57);
    drag = { id: event.pointerId, left: event.clientX, top: event.clientY, moved: true };
    requestDraw();
  };
  canvas.onpointerup = event => {
    if (drag?.id !== event.pointerId) return;
    const region = !drag.moved && locate(event);
    drag = null;
    if (region) select(region);
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onpointerleave = () => hover();
  function zoom(factor: number) {
    camera.zoom = factor ? THREE.MathUtils.clamp(camera.zoom * factor, 1, 12) : 1;
    camera.updateProjectionMatrix();
    requestDraw();
  }
  if (canvas.closest("dialog")) canvas.onwheel = event => {
    event.preventDefault();
    zoom(Math.exp(-event.deltaY * 0.0015));
  };
  canvas.addEventListener("webglcontextrestored", requestDraw);
  return {
    zoom, focus,
    dispose() {
      resize.disconnect();
      canvas.removeEventListener("webglcontextrestored", requestDraw);
      cancelAnimationFrame(frame);
      disposeRoutes();
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
    },
  };
}
