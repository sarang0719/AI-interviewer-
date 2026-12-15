import React, { useEffect, useRef } from 'react';

interface Neural3DCoreProps {
  size?: number;
  label?: string;
}

/**
 * Interactive 60fps 3D Neural Sphere rendered on HTML5 Canvas with perspective projection.
 */
export const Neural3DCore: React.FC<Neural3DCoreProps> = ({ size = 280, label = 'AI CORE 3D' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    // Fibonacci sphere points for uniform 3D neural mesh
    const count = 48;
    const points: { x: number; y: number; z: number; hue: number }[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      points.push({
        x: Math.cos(theta) * radius,
        y,
        z: Math.sin(theta) * radius,
        hue: i % 2 === 0 ? 190 : 265,
      });
    }

    let angleY = 0;
    let angleX = 0.28;
    let animId = 0;

    const render = () => {
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const scale = size * 0.34;
      const fov = size * 1.4;

      angleY += 0.006 + pointerRef.current.x * 0.012;
      const targetX = 0.28 + pointerRef.current.y * 0.35;
      angleX += (targetX - angleX) * 0.08;

      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);

      // Ambient 3D core glow
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, scale * 1.35);
      glow.addColorStop(0, 'rgba(139, 92, 246, 0.35)');
      glow.addColorStop(0.5, 'rgba(6, 182, 212, 0.14)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 1.35, 0, Math.PI * 2);
      ctx.fill();

      const projected = points.map((p) => {
        // Rotate Y
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;
        // Rotate X
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;

        const factor = fov / (fov + z2 * scale);
        return {
          sx: cx + x1 * scale * factor,
          sy: cy + y2 * scale * factor,
          z: z2,
          factor,
          hue: p.hue,
        };
      });

      // Draw 3D neural edges
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const a = projected[i];
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const dist = Math.hypot(dx, dy);
          if (dist < scale * 0.62) {
            const depthAlpha = Math.max(0.06, ((a.z + b.z) * 0.5 + 1) * 0.22);
            ctx.strokeStyle = `rgba(125, 211, 252, ${depthAlpha})`;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      // Draw sorted 3D nodes (back to front)
      const sorted = [...projected].sort((a, b) => a.z - b.z);
      for (const pt of sorted) {
        const alpha = Math.min(1, Math.max(0.25, (pt.z + 1) * 0.55));
        const r = Math.max(1.6, 3.2 * pt.factor);
        ctx.fillStyle =
          pt.hue === 190
            ? `rgba(34, 211, 238, ${alpha})`
            : `rgba(167, 139, 250, ${alpha})`;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [size]);

  return (
    <div
      className="relative flex items-center justify-center select-none perspective-1000"
      style={{ width: size, height: size }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        };
      }}
      onMouseLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
      }}
    >
      {/* Orbital 3D CSS rings */}
      <div
        className="absolute inset-4 rounded-full border border-cyan-400/20 pointer-events-none"
        style={{ transform: 'rotateX(68deg) rotateY(-18deg)' }}
      />
      <div
        className="absolute inset-2 rounded-full border border-violet-400/20 pointer-events-none"
        style={{ transform: 'rotateX(72deg) rotateY(28deg)' }}
      />
      <canvas ref={canvasRef} style={{ width: size, height: size }} className="relative z-10 cursor-grab active:cursor-grabbing" />
      {label && (
        <span className="absolute bottom-2 px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[10px] font-mono tracking-widest text-cyan-300 uppercase backdrop-blur-md">
          {label}
        </span>
      )}
    </div>
  );
};
