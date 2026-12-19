import { useEffect, useRef } from "react";

export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    const random = Math.random;
    const flakes = Array.from({ length: 220 }, () => {
      const depth = random() ** 2;
      return {
        x: random(),
        y: random(),
        phase: random() * Math.PI * 2,
        size: 2 + depth * 6,
        speed: 13 + depth * 25 + random() * 10,
        alpha: 0.35 + random() * 0.55,
      };
    });
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const brush = sprite.getContext("2d")!;
    const glow = brush.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, "#fff");
    glow.addColorStop(0.28, "#fffD");
    glow.addColorStop(1, "#fff0");
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 32, 32);

    let frame = 0,
      last = 0,
      width = 0,
      height = 0;
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (now - last < 30) return;
      const dt = Math.min(now - last, 65) / 1000;
      last = now;
      const t = now / 1000;
      ctx!.clearRect(0, 0, width, height);
      const wind = 4 + 6 * Math.sin(t * 0.43);
      for (let i = 0; i < (width <= 768 ? 106 : 220); i++) {
        const f = flakes[i];
        f.x =
          (f.x + (dt * (wind + 8 * Math.sin(t * 0.8 + f.phase))) / width + 1) %
          1;
        f.y = (f.y + (dt * f.speed) / height) % 1;
        ctx!.globalAlpha = f.alpha;
        ctx!.drawImage(
          sprite,
          f.x * (width + 10) - 8,
          f.y * (height + 10) - 8,
          f.size * 0.88,
          f.size,
        );
      }
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (!motion.matches || document.hidden) {
        canvas.width = 0;
        return;
      }
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const scale = Math.min(devicePixelRatio, 2);
      canvas.width = width * scale;
      canvas.height = height * scale;
      ctx!.scale(scale, scale);
      frame = requestAnimationFrame(draw);
    }
    sync();
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("resize", sync);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);
  return <canvas aria-hidden="true" className="snow" ref={ref} />;
}
