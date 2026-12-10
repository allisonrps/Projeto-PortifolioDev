import { motion } from 'framer-motion';
import { FaGraduationCap, FaCloud, FaAward } from 'react-icons/fa';
import { studies, certificates } from '../../data/studies';
import { translations } from '../../data/translations';
import SectionTitle from '../common/SectionTitle';
import styles from './HeroAbout.module.css';

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.05 } },
};
const itemVariants = {
  hidden: { opacity: 0, x: 24 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

const byYear = (year, cat) => certificates.filter((c) => c.year === year && (!cat || c.category === cat));

export default function HeroAbout({ lang }) {
  const t = translations[lang] || translations.pt;
  const L = (o) => (typeof o === 'string' ? o : o[lang] || o.pt);

  const post = studies.find((s) => s.type === 'postgrad');
  const grad = studies.find((s) => s.type === 'graduation');

  // Vertical timeline, newest first
  const items = [
    { kind: 'study', icon: FaCloud, year: '2026 →', data: post },
    { kind: 'certs', icon: FaAward, year: '2026', title: lang === 'pt' ? 'Certificação Microsoft' : 'Microsoft Certification', list: byYear(2026) },
    { kind: 'study', icon: FaGraduationCap, year: '2023 – 2025', data: grad },
    {
      kind: 'certs', icon: FaAward, year: '2025',
      title: lang === 'pt' ? 'Segurança, Agilidade, Dados & Inglês' : 'Security, Agile, Data & English',
      list: byYear(2025),
    },
    {
      kind: 'certs', icon: FaAward, year: '2024',
      title: lang === 'pt' ? 'Trilhas FATEC / Centro Paula Souza' : 'FATEC / Centro Paula Souza Tracks',
      list: byYear(2024),
    },
    { kind: 'certs', icon: FaAward, year: '2023', title: 'LGPD', list: byYear(2023) },
  ];

  return (
    <section className={styles.heroAbout} id="about">
      <div className={styles.inner}>
        <SectionTitle label={t.studiesLabel} title={t.studiesTitle} highlightText={t.studiesHighlight} />

        <div className={styles.upperGrid}>
          {/* Photo with HUD effects */}
          <div className={styles.photoSticky}>
            <div className={styles.photoCol}>
              <div className={styles.techRing}>
                <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" style={{ width: '100%', height: '100%' }}>
                  <circle cx="50" cy="50" r="46" strokeWidth="0.5" strokeDasharray="3, 3" opacity="0.3" />
                  <circle cx="50" cy="50" r="42" strokeWidth="1" strokeDasharray="30, 15, 5, 10" opacity="0.5" />
                  <circle cx="50" cy="50" r="38" strokeWidth="0.5" strokeDasharray="1, 6" opacity="0.4" />
                </svg>
              </div>
              <div className={`${styles.hudCorner} ${styles.topLeft}`} />
              <div className={`${styles.hudCorner} ${styles.topRight}`} />
              <div className={`${styles.hudCorner} ${styles.bottomLeft}`} />
              <div className={`${styles.hudCorner} ${styles.bottomRight}`} />

              <div className={styles.photoWrapper}>
                <img src="/profile-photo.jpg" alt="Allison Rodrigues" />
                <div className={styles.hudOverlayGrid} />
                <div className={styles.scannerLine} />
              </div>

              <div className={styles.hudCoords}>
                <span>SYS.LOC // 20.26</span>
                <span>STATUS.ACTIVE // 100%</span>
              </div>
            </div>
          </div>

          {/* Vertical timeline */}
          <motion.ol
            className={styles.timeline}
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
          >
            {items.map((it, i) => {
              const Icon = it.icon;
              const ongoing = it.kind === 'study' && it.data.status === 'em-andamento';
              return (
                <motion.li key={i} className={styles.tlItem} variants={itemVariants}>
                  <span className={`${styles.tlNode} ${ongoing ? styles.tlNodeLive : ''}`}>
                    <Icon />
                  </span>
                  <div className={`${styles.tlCard} ${it.kind === 'study' ? styles.tlCardStudy : ''}`}>
                    <span className={styles.tlYear}>{it.year}</span>

                    {it.kind === 'study' ? (
                      <>
                        <h3 className={styles.tlInstitution}>{it.data.institution}</h3>
                        <p className={styles.tlCourse}>{L(it.data.course)}</p>
                        <span className={`${styles.tlBadge} ${ongoing ? styles.tlBadgeLive : ''}`}>
                          {ongoing ? t.studiesStatusAndamento : t.studiesStatusConcluido}
                        </span>
                        <p className={styles.tlDesc}>{L(it.data.description)}</p>
                      </>
                    ) : (
                      <>
                        <h3 className={styles.tlTitle}>{it.title}</h3>
                        <ul className={styles.tlList}>
                          {it.list.map((c) => (
                            <li key={c.id}>
                              <span>{c.name}</span>
                              <em>{c.issuer}</em>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </motion.ol>
        </div>
      </div>
    </section>
  );
}
