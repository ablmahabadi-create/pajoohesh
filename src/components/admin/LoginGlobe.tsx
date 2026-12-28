"use client";

import { useEffect, useRef } from "react";
import styles from "@/app/[lang]/admin/admin.module.css";

type Region = { path: string };
type GlobePoint = { latitude: number; longitude: number; land: boolean };

export function LoginGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const controller = new AbortController();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let angle = 0;
    let points: GlobePoint[] = [];
    let lastTime = 0;
    let visible = false;

    function draw() {
      if (!canvas || !context) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(width * pixelRatio);
      const pixelHeight = Math.round(height * pixelRatio);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);
      const radius = Math.min(width * 0.43, height * 0.43);
      const centerX = width / 2;
      const centerY = height / 2;
      context.strokeStyle = "rgba(117, 204, 195, .22)";
      context.lineWidth = 1;
      context.beginPath();
      context.arc(centerX, centerY, radius, 0, Math.PI * 2);
      context.stroke();

      for (const point of points) {
        const longitude = point.longitude + angle;
        const cosLatitude = Math.cos(point.latitude);
        const depth = cosLatitude * Math.cos(longitude);
        if (depth <= 0) continue;
        const x = centerX + radius * cosLatitude * Math.sin(longitude);
        const y = centerY - radius * Math.sin(point.latitude);
        const opacity = (point.land ? 0.38 : 0.1) + depth * (point.land ? 0.55 : 0.17);
        context.fillStyle = point.land
          ? `rgba(142, 230, 214, ${opacity})`
          : `rgba(105, 173, 168, ${opacity})`;
        context.beginPath();
        context.arc(x, y, point.land ? 1.2 : 0.7, 0, Math.PI * 2);
        context.fill();
      }
    }

    function animate(time: number) {
      if (lastTime) angle += Math.min(time - lastTime, 50) * 0.000035;
      lastTime = time;
      draw();
      frame = window.requestAnimationFrame(animate);
    }

    function updateMotion() {
      window.cancelAnimationFrame(frame);
      lastTime = 0;
      draw();
      if (!motion.matches && visible && !document.hidden) frame = window.requestAnimationFrame(animate);
    }

    const resize = new ResizeObserver(draw);
    resize.observe(canvas);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateMotion();
    });
    intersection.observe(canvas);
    motion.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateMotion);
    fetch("/regions.json", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Map unavailable");
        return response.json() as Promise<Region[]>;
      })
      .then((regions) => {
        const map = document.createElement("canvas");
        map.width = 720;
        map.height = 360;
        const mapContext = map.getContext("2d", { willReadFrequently: true });
        if (!mapContext) return;
        mapContext.scale(map.width / 36000, map.height / 18000);
        mapContext.fillStyle = "#fff";
        for (const region of regions) mapContext.fill(new Path2D(region.path), "evenodd");
        const pixels = mapContext.getImageData(0, 0, map.width, map.height).data;
        const count = 3600;
        points = Array.from({ length: count }, (_, index) => {
          const latitude = Math.asin(1 - (2 * (index + 0.5)) / count);
          const longitude = (index * Math.PI * (3 - Math.sqrt(5))) % (Math.PI * 2) - Math.PI;
          const mapX = Math.min(map.width - 1, Math.floor(((longitude + Math.PI) / (2 * Math.PI)) * map.width));
          const mapY = Math.min(map.height - 1, Math.floor((0.5 - latitude / Math.PI) * map.height));
          return { latitude, longitude, land: pixels[(mapY * map.width + mapX) * 4 + 3] > 0 };
        });
        updateMotion();
      })
      .catch(() => {});

    return () => {
      controller.abort();
      window.cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateMotion);
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.loginGlobe} aria-hidden="true" />;
}
