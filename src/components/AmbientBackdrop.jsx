import { useEffect, useRef } from 'react';

export function AmbientBackdrop({ theme }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const colors =
      theme === 'night'
        ? ['rgba(233, 154, 122, 0.24)', 'rgba(139, 184, 152, 0.2)', 'rgba(255, 240, 215, 0.16)']
        : theme === 'golden'
        ? ['rgba(255, 178, 102, 0.24)', 'rgba(235, 134, 92, 0.18)', 'rgba(255, 232, 180, 0.28)']
        : ['rgba(217, 123, 89, 0.16)', 'rgba(111, 149, 122, 0.15)', 'rgba(242, 198, 160, 0.22)'];

    const motes = Array.from({ length: 24 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 3 + Math.random() * 11,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.15 - Math.random() * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      motes.forEach((m) => {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -20) {
          m.y = canvas.height + 20;
          m.x = Math.random() * canvas.width;
        }
        if (m.x < -20) m.x = canvas.width + 20;
        if (m.x > canvas.width + 20) m.x = -20;

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.color;
        ctx.fill();
      });
      rafId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  return <canvas ref={canvasRef} className="ambient-canvas" aria-hidden="true" />;
}
