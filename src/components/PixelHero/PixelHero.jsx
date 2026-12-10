import { useMemo } from 'react';
import { FaGithub, FaLinkedinIn, FaFileDownload } from 'react-icons/fa';
import { translations } from '../../data/translations';
import styles from './PixelHero.module.css';

const labels = {
  pt: { scroll: 'role para conhecer', github: 'Veja meu código no GitHub', linkedin: 'Vamos nos conectar no LinkedIn', cv: 'Baixe meu currículo em PDF' },
  en: { scroll: 'scroll to explore', github: 'Check out my code on GitHub', linkedin: 'Let\'s connect on LinkedIn', cv: 'Download my resume (PDF)' },
};

// Wall frames: % of the art stage (matches the picture frames painted in the art)
const FRAMES = [
  { key: 'github', left: 59.0, href: 'https://github.com/allisonrps', Icon: FaGithub, external: true },
  { key: 'linkedin', left: 66.4, href: 'https://linkedin.com/in/allisonrps', Icon: FaLinkedinIn, external: true },
  { key: 'cv', left: 73.8, href: '/Curriculum-Allison-Rodrigues.pdf', Icon: FaFileDownload, download: 'Curriculum-Allison-Rodrigues.pdf' },
];

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Full-screen hero: painted pixel-art illustration + code-driven life on top.
 * All overlay positions are % of the 16:9 art stage, so they stay glued to the art.
 */
export default function PixelHero({ lang = 'pt' }) {
  const l = labels[lang] || labels.pt;
  const t = translations[lang] || translations.pt;

  const stars = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 34 }, () => ({
      x: 8 + r() * 45, y: 9 + r() * 38, d: 2 + r() * 4, s: r() < 0.25 ? 2 : 1, delay: r() * 6,
    }));
  }, []);

  const flies = useMemo(() => {
    const r = rng(21);
    return Array.from({ length: 26 }, () => ({
      x: r() * 100, y: 12 + r() * 80, d: 7 + r() * 9, delay: -r() * 12,
      dx: (r() - 0.5) * 40, dy: (r() - 0.5) * 40, warm: r() > 0.45,
    }));
  }, []);

  return (
    <section id="hero" className={styles.pixelHero} aria-label="Allison Rodrigues — pixel art">
      <div className={styles.stage} role="img"
        aria-label={lang === 'en'
          ? 'Pixel art of Allison at his desk with two monitors, an RGB keyboard and a modern PC, thoughtfully solving a problem at night'
          : 'Pixel art do Allison na mesa com duas telas, teclado RGB e PC moderno, pensativo resolvendo um problema à noite'}>
        <img className={styles.art} src="/hero-pixel-art.jpg" alt="" draggable="false" />

        {stars.map((s, i) => (
          <span key={`s${i}`} className={styles.star}
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s * 0.18 + 'vmin', height: s.s * 0.18 + 'vmin',
              animationDuration: `${s.d}s`, animationDelay: `${s.delay}s` }} />
        ))}

        <span className={styles.cloudGlow} />
        <span className={`${styles.glow} ${styles.monitorGlow}`} />
        <span className={`${styles.glow} ${styles.pcGlow}`} />
        <span className={`${styles.glow} ${styles.lampGlow}`} />
        <span className={styles.scan} />
        <span className={styles.cursor} />

        {[0, 1, 2].map((i) => (
          <span key={`st${i}`} className={styles.steam} style={{ animationDelay: `${i * 0.9}s`, left: `${53.6 + i * 0.5}%` }} />
        ))}

        {flies.map((f, i) => (
          <span key={`f${i}`} className={`${styles.fly} ${f.warm ? styles.flyWarm : styles.flyCool}`}
            style={{ left: `${f.x}%`, top: `${f.y}%`, animationDuration: `${f.d}s`, animationDelay: `${f.delay}s`,
              '--dx': `${f.dx}px`, '--dy': `${f.dy}px` }} />
        ))}

        <span className={styles.bubble}><i /><i /><i /></span>

        {/* Clickable wall frames */}
        {FRAMES.map(({ key, left, href, Icon, external, download }) => (
          <a key={key} href={href} className={styles.frame} style={{ left: `${left}%` }}
            aria-label={l[key]} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            {...(download ? { download } : {})}>
            <Icon className={styles.frameIcon} />
            <span className={styles.tip} role="tooltip">{l[key]}</span>
          </a>
        ))}
      </div>

      <div className={styles.vignette} aria-hidden="true" />

      {/* Presentation text over the art (bottom-left) */}
      <div className={styles.intro}>
        <p className={styles.role}>{t.heroRole}</p>
        <h1 className={styles.name}>Allison Rodrigues<span>.</span></h1>
        <p className={styles.bio}>
          {lang === 'pt' ? (
            <>
              Desenvolvedor de software graduado pela <b>FATEC Franca</b> e pós-graduando em{' '}
              <b>Arquitetura Avançada em Nuvem Azure</b>. Construo aplicações robustas e seguras com{' '}
              <b>C# .NET Core</b> e <b>Node.js</b>, e interfaces de alta performance com <b>React</b> e <b>TypeScript</b>.
            </>
          ) : (
            <>
              Software developer graduated from <b>FATEC Franca</b> and postgraduate in{' '}
              <b>Advanced Azure Cloud Architecture</b>. I build robust, secure applications with{' '}
              <b>C# .NET Core</b> and <b>Node.js</b>, and high-performance interfaces with <b>React</b> and <b>TypeScript</b>.
            </>
          )}
        </p>
        <p className={styles.bio}>
          {lang === 'pt'
            ? 'Minha motivação é resolver problemas e eliminar papéis e planilhas, criando soluções inteligentes que automatizam processos.'
            : 'My motivation is solving real problems and eliminating paperwork and spreadsheets, crafting smart solutions that automate workflows.'}
        </p>
        <div className={styles.cta}>
          <a href="#projects" className={styles.ctaPrimary}>{t.heroCtaProjects}</a>
          <a href="#contact" className={styles.ctaSecondary}>{t.heroCtaContact}</a>
        </div>
      </div>
      <div className={styles.fade} aria-hidden="true" />

      <a href="#about" className={styles.scrollCue}>
        <span className={styles.statusDot} />
        <span className={styles.scrollText}>{l.scroll}</span>
        <span className={styles.chevron}>▾</span>
      </a>
    </section>
  );
}

