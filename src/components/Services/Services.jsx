import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { specialties } from '../../data/specialties';
import { translations } from '../../data/translations';
import styles from './Services.module.css';

const SLIDE_MS = 20000; // 20s per specialty
const TICK_MS = 100;

/* text transition: lines rise in with blur, staggered; leaves by fading up */
const group = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
  exit: { opacity: 0, y: -14, filter: 'blur(6px)', transition: { duration: 0.28 } },
};
const line = {
  hidden: { opacity: 0, y: 26, filter: 'blur(10px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};
const word = {
  hidden: { opacity: 0, y: '0.6em', filter: 'blur(12px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } },
};

export default function Services({ lang }) {
  const t = translations[lang] || translations.pt;

  const [active, setActive] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  // Auto-advance carousel, looping forever (20s each). Pauses while the visitor hovers.
  useEffect(() => {
    if (paused || reduceMotion.current) return undefined;
    const id = setInterval(() => {
      setElapsed((e) => {
        if (e + TICK_MS >= SLIDE_MS) {
          setActive((a) => (a + 1) % specialties.length);
          return 0;
        }
        return e + TICK_MS;
      });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [paused]);

  const select = (i) => {
    setActive(i);
    setElapsed(0);
  };

  const item = specialties[active];
  const content = item[lang] || item.pt;
  const Icon = item.icon;

  return (
    <section
      id="services"
      className={styles.services}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Full-bleed painted scene (same sizing logic as the hero) */}
      <div className={styles.stage}>
        <img className={styles.sceneImg} src="/specialties-scene.jpg" alt="" draggable="false" />

        {specialties.map((s, i) => {
          const c = s[lang] || s.pt;
          const SIcon = s.icon;
          return (
            <button
              key={s.id}
              type="button"
              className={`${styles.spot} ${i === active ? styles.spotActive : ''}`}
              style={{ left: `${s.spot.x}%`, top: `${s.spot.y}%`, width: `${s.spot.w}%`, height: `${s.spot.h}%` }}
              onClick={() => select(i)}
              aria-label={c.title}
              aria-pressed={i === active}
            >
              <span className={styles.spotPulse} />
              <span className={styles.spotPin}><SIcon /></span>
              <span className={styles.spotTip}>{c.title}</span>
            </button>
          );
        })}
      </div>

      <div className={styles.shade} aria-hidden="true" />
      <div className={styles.fadeTop} aria-hidden="true" />
      <div className={styles.fadeBottom} aria-hidden="true" />

      {/* Text laid directly over the art — no boxes, just type */}
      <div className={styles.copy}>
        <p className={styles.eyebrow}>
          <span className={styles.eyebrowDot} />
          {t.servicesLabel}
        </p>
        <h2 className={styles.sectionTitle}>
          {t.servicesTitle} <span>{t.servicesHighlight}</span>
        </h2>

        <div className={styles.slideArea}>
          <AnimatePresence mode="wait">
            <motion.div
              key={item.id + lang}
              className={styles.slide}
              variants={group}
              initial="hidden"
              animate="show"
              exit="exit"
            >
              <motion.div className={styles.slideTop} variants={line}>
                <span className={styles.slideIcon}><Icon /></span>
              </motion.div>

              <h3 className={styles.slideTitle} aria-label={content.title}>
                {content.title.split(' ').map((w, i) => (
                  <motion.span key={i} className={styles.word} variants={word} aria-hidden="true">
                    {w}&nbsp;
                  </motion.span>
                ))}
              </h3>

              <ul className={styles.slidePoints}>
                {content.points.map((p) => (
                  <motion.li key={p} variants={line}>{p}</motion.li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
