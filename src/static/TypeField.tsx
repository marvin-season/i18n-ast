import { useEffect, useRef } from "react";

export default function TypeField() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const host = el.parentElement!;
    function draw(offset = 0) {
      if (!ctx) return;
      const w = el.clientWidth,
        h = el.clientHeight;
      const ratio = Math.min(devicePixelRatio, 2);
      el.width = w * ratio;
      el.height = h * ratio;
      ctx.scale(ratio, ratio);
      const mobile = w < 768;
      const words = [
        "Hello",
        "你好",
        "Bonjour",
        "안녕",
        "こんにちは",
        "Hola",
        "Olá",
        "Hallo",
      ];
      const colors = ["#174bb8", "#156551", "#c54523", "#182c3f"];
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.translate(w / 2, mobile ? h - 34 : h / 2);
      for (const side of [-1, 1]) {
        for (let row = -9; row <= 9; row++) {
          const y = row * 44;
          const bend = Math.sin(row * 0.45 + offset) * 35;
          for (let column = 0; column < 6; column++) {
            const x = side * ((mobile ? 105 : 305) + column * 165 + bend);
            const index = row + 10 + column * 3 + side;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(side * Math.cos(row * 0.45 + offset) * -0.28);
            ctx.fillStyle = colors[index % colors.length];
            ctx.globalAlpha = mobile ? 0.32 : column === 0 ? 0.45 : 0.85;
            ctx.font = "bold 25px monospace";
            ctx.fillText(words[index % words.length], 0, 0, 135);
            ctx.restore();
          }
        }
      }
    }
    const resize = new ResizeObserver(() => draw());
    resize.observe(el);
    const move = (event: PointerEvent) =>
      draw((event.clientX / innerWidth) * 2 - 1);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      host.addEventListener("pointermove", move);
    return () => {
      resize.disconnect();
      host.removeEventListener("pointermove", move);
    };
  }, []);
  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full md:h-full"
    />
  );
}
