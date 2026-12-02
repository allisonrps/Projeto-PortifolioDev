import { useEffect, useRef } from 'react';
import { drawScene, BASE_H } from './pixelScene';
import styles from './PixelHero.module.css';

const labels = {
  pt: { scroll: 'role para conhecer', status: 'debugando…' },
  en: { scroll: 'scroll to explore', status: 'debugging…' },
};

/**
 * Full-screen (edge-to-edge) pixel-art hero.
 * Renders a low-res canvas scene and upscales it with crisp pixels.
 */
export default function PixelHero({ lang = 'pt' }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const l = labels[lang] || labels.pt;

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 384, H = BASE_H, oy = 0, raf = 0, last = 0, visible = true;
    const start = performance.now();

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      const aspect = r.width / Math.max(1, r.height);
      if (aspect >= 16 / 9) { H = BASE_H; W = Math.ceil(BASE_H * aspect); }
      else { W = aspect < 1 ? 330 : 384; H = Math.ceil(W / aspect); }
      oy = Math.round((H - BASE_H) * 0.62);
      canvas.width = W;
      canvas.height = H;
      drawScene(ctx, W, H, oy, reduce ? 3 : (performance.now() - start) / 1000);
    };

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < 1000 / 30) return; // ~30fps is plenty for pixel art
      last = now;
      drawScene(ctx, W, H, oy, (now - start) / 1000);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(wrap);
    resize();
    if (!reduce) raf = requestAnimationFrame(loop);

    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  return (
    <section id="hero" className={styles.pixelHero} ref={wrapRef} aria-label="Allison Rodrigues — pixel art">
      <canvas ref={canvasRef} className={styles.canvas} role="img"
        aria-label={lang === 'en'
          ? 'Pixel art animation of Allison at his desk with two monitors, an RGB keyboard and a modern PC, thinking and solving a problem'
          : 'Animação pixel art do Allison na mesa com duas telas, teclado RGB e PC moderno, pensativo resolvendo um problema'} />
      <div className={styles.scanlines} aria-hidden="true" />
      <div className={styles.fade} aria-hidden="true" />

      <a href="#about" className={styles.scrollCue}>
        <span className={styles.statusDot} />
        <span className={styles.scrollText}>{l.scroll}</span>
        <span className={styles.chevron}>▾</span>
      </a>
    </section>
  );
}
