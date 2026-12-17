"use client";

import { useEffect, useRef } from "react";
import { cradle, pull, step, still } from "./cradle-physics";

const BALLS = ["#6331fb", "#a58cff", "#c9bcff", "#f4f1ea", "#b0fc38"]; // Electric Indigo, by lavender and ivory, to lime
const PERIOD = 1.6; // seconds for one swing there and back
const DRAG = 0.05; // how slowly the swing dies away (1/s)
const REACH = 1.2; // furthest a ball can be pulled, in radians

/**
 * A Newton's cradle on a canvas behind the 404 page. It lifts its right ball and lets go as the page opens
 * (not under reduced motion), and any ball can be pulled out and let go; pulling one into the others pushes them along.
 * The loop stops once the cradle is still.
 */
export default function Cradle() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext("2d")!;
    const c = cradle(BALLS.length), k = pull(PERIOD), n = BALLS.length;
    let W = 0, H = 0, dpr = 1, cx = 0, L = 0, r = 0, raf = 0, last = 0;
    let held = -1, movedAt = 0, speed = 0;

    // where each string hangs from (along the top edge of the screen) and where its ball is
    const pivot = (i: number) => cx + (i - (n - 1) / 2) * 2 * r;
    const ball = (i: number) => [pivot(i) + L * Math.sin(c.a[i]), L * Math.cos(c.a[i])];
    const hit = (x: number, y: number) => BALLS.findIndex((_, i) => { const [bx, by] = ball(i); return Math.hypot(x - bx, y - by) < r * 1.5; });
    // Over a ball the site's lime cursor swells as it does over a button: it reads [data-cursor] when a pointerover arrives.
    const point = (on: boolean) => {
      if ((canvas.dataset.cursor === "") === on) return;
      if (on) canvas.dataset.cursor = ""; else delete canvas.dataset.cursor;
      canvas.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    };
    const angle = (i: number, x: number, y: number) => Math.max(-REACH, Math.min(REACH, Math.atan2(x - pivot(i), Math.max(1, y))));

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
      for (let i = 0; i < n; i++) {
        const [x, y] = ball(i);
        ctx.beginPath();
        ctx.moveTo(pivot(i), 0);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      for (let i = 0; i < n; i++) {
        const [x, y] = ball(i);
        ctx.fillStyle = BALLS[i];
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fill();
      }
    };
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth;
      H = innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const wide = W > 860; // beside the text on a wide screen, above it on a narrow one
      cx = wide ? W * 0.72 : W / 2;
      L = wide ? H * 0.62 : H * 0.34;
      r = Math.round(wide ? L * 0.05 : Math.min(L * 0.07, W / 22));
      draw();
    };
    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      for (let s = 0; s < 8; s++) step(c, dt / 8, k, DRAG, held);
      draw();
      raf = held < 0 && still(c) ? 0 : requestAnimationFrame(frame);
    };
    const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    const down = (e: PointerEvent) => {
      const i = hit(e.clientX, e.clientY);
      if (i < 0) return;
      held = i;
      speed = 0;
      movedAt = performance.now();
      canvas.setPointerCapture(e.pointerId);
      run();
    };
    const move = (e: PointerEvent) => {
      if (held < 0) return point(hit(e.clientX, e.clientY) >= 0);
      const now = performance.now(), to = angle(held, e.clientX, e.clientY);
      speed = (to - c.a[held]) / Math.max(0.008, (now - movedAt) / 1000);
      movedAt = now;
      c.a[held] = to;
      c.w[held] = speed;
    };
    const up = () => {
      if (held < 0) return;
      c.w[held] = performance.now() - movedAt > 80 ? 0 : Math.max(-6, Math.min(6, speed)); // a hand that stopped lets go at rest
      held = -1;
      run();
    };

    size();
    addEventListener("resize", size);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    let start = 0;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      c.a[n - 1] = W > 860 ? 0.42 : 0.38; // lifted, as if someone just let go (and clear of the screen edge)
      draw();
      start = window.setTimeout(run, 700);
    }
    return () => {
      clearTimeout(start);
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, []);

  return <canvas ref={ref} className="nf-canvas" aria-hidden="true" />;
}
