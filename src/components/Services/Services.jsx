import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import AnimatedSection from '../common/AnimatedSection';
import SectionTitle from '../common/SectionTitle';
import { specialties } from '../../data/specialties';
import { translations } from '../../data/translations';
import styles from './Services.module.css';

const SLIDE_MS = 20000; // 20s per specialty
const TICK_MS = 100;

const hint = {
  pt: { click: 'Clique nos itens da mesa', of: 'de', pause: 'pausado' },
  en: { click: 'Click the items on the desk', of: 'of', pause: 'paused' },
};

export default function Services({ lang }) {
  const t = translations[lang] || translations.pt;
  const h = hint[lang] || hint.pt;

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
  const progress = Math.min(100, (elapsed / SLIDE_MS) * 100);

  return (
    <AnimatedSection id="services" className={styles.services}>
      <div className={styles.servicesInner}>
        <SectionTitle
          label={t.servicesLabel}
          title={t.servicesTitle}
          highlightText={t.servicesHighlight}
          subtitle={t.servicesSub}
        />

        <div
          className={styles.showcase}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* ── Interactive painted scene ── */}
          <div className={styles.sceneWrap}>
            <div className={styles.scene}>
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

              <div className={styles.sceneHint}>
                <span className={styles.hintDot} />
                {h.click}
              </div>
            </div>
          </div>

          {/* ── Text panel (slides in from the right) ── */}
          <div className={styles.panelWrap}>
            <AnimatePresence mode="wait">
              <motion.article
                key={item.id + lang}
                className={styles.panel}
                initial={{ opacity: 0, x: 70 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
              >
                <div className={styles.panelTop}>
                  <span className={styles.panelIcon}><Icon /></span>
                  <span className={styles.panelCount}>
                    {String(active + 1).padStart(2, '0')} / {String(specialties.length).padStart(2, '0')}
                  </span>
                </div>

                <h3 className={styles.panelTitle}>{content.title}</h3>
                <p className={styles.panelTagline}>{content.tagline}</p>
                <p className={styles.panelDesc}>{content.description}</p>

                <ul className={styles.panelPoints}>
                  {content.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>

                <div className={styles.panelTags}>
                  {content.tags.map((tag) => (
                    <span key={tag} className={styles.tag}>{tag}</span>
                  ))}
                </div>
              </motion.article>
            </AnimatePresence>

            {/* tabs + 20s progress */}
            <div className={styles.controls}>
              {specialties.map((s, i) => {
                const TIcon = s.icon;
                const c = s[lang] || s.pt;
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`${styles.tab} ${i === active ? styles.tabActive : ''}`}
                    onClick={() => select(i)}
                    aria-label={c.title}
                    title={c.title}
                  >
                    <TIcon />
                    {i === active && (
                      <span className={styles.tabBar} style={{ width: `${progress}%` }} />
                    )}
                  </button>
                );
              })}
              {paused && <span className={styles.pausedTag}>{h.pause}</span>}
            </div>
          </div>
        </div>
      </div>
    </AnimatedSection>
  );
}
