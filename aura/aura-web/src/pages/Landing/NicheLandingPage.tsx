import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  MdArrowForward,
  MdCheckCircle,
  MdVerifiedUser,
  MdBolt,
  MdDevices,
  MdClose,
  MdHome,
  MdChevronRight
} from 'react-icons/md';
import { useAuth } from '../../contexts/AuthContext';
import Logo from '../../components/ui/Logo';
import { getNicheBySlug, NICHE_SEO_PAGES } from '../../data/seoNiches';
import './Landing.css';

interface NicheLandingPageProps {
  fixedSlug?: string;
}

export default function NicheLandingPage({ fixedSlug }: NicheLandingPageProps) {
  const params = useParams<{ nicheSlug?: string }>();
  const slug = fixedSlug || params.nicheSlug;
  const niche = getNicheBySlug(slug);
  const navigate = useNavigate();
  const { professor } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!niche) {
    return <Navigate to="/" replace />;
  }

  const handleStart = () => {
    navigate(professor ? '/dashboard' : '/login');
  };

  const handleRegister = () => {
    navigate(professor ? '/dashboard' : '/login?register=true');
  };

  const siblingNiches = NICHE_SEO_PAGES.filter(item => item.slug !== niche.slug);

  return (
    <div className="landing-page niche-landing-page">
      <header className={`landing-header ${scrolled ? 'header-scrolled' : ''}`}>
        <div className="landing-header-container">
          <div className="landing-logo-container">
            <Logo size="sm" href="/" />
          </div>

          <nav className="landing-nav" aria-label="Navegação principal">
            <Link to="/">Visão Geral</Link>
            <a href="#comparativo">Por que o Aura</a>
            <a href="#recursos-nicho">Recursos</a>
            <a href="#faq-nicho">Dúvidas</a>
            <a href="#outros-nichos">Outras Áreas</a>
          </nav>

          <div className="landing-header-actions">
            {professor ? (
              <button className="lp-btn lp-btn-primary lp-btn-sm" onClick={() => navigate('/dashboard')}>
                Acessar Painel <MdArrowForward />
              </button>
            ) : (
              <>
                <button className="lp-btn lp-btn-ghost lp-btn-sm" onClick={() => navigate('/login')}>
                  Entrar
                </button>
                <button className="lp-btn lp-btn-primary lp-btn-sm" onClick={handleRegister}>
                  Testar 14 Dias Grátis <MdArrowForward />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* HERO DO NICHO */}
        <section className="lp-band lp-niche-hero">
          <div className="landing-container">
            <nav className="lp-breadcrumb" aria-label="Breadcrumb">
              <Link to="/" className="lp-breadcrumb-link">
                <MdHome /> <span>Aura Início</span>
              </Link>
              <MdChevronRight className="lp-breadcrumb-sep" />
              <span className="lp-breadcrumb-current">{niche.navTitle}</span>
            </nav>

            <div className="lp-niche-hero-grid">
              <div className="lp-niche-hero-copy">
                <div className="hero-pill">
                  <span className="hero-pill-dot" style={{ backgroundColor: niche.accentColor }} />
                  <span>{niche.heroEyebrow}</span>
                </div>

                <h1>
                  {niche.heroTitlePrefix}
                  <span className="lp-gradient-text">{niche.heroTitleGradient}</span>
                  {niche.heroTitleSuffix}
                </h1>

                <p className="hero-subtitle">{niche.heroSubtitle}</p>

                <div className="hero-actions">
                  <button className="lp-btn lp-btn-primary lp-btn-lg" onClick={handleRegister}>
                    <span>Testar 14 Dias Grátis</span>
                    <MdArrowForward className="btn-arrow-icon" />
                  </button>
                  <Link to="/#vitrine" className="lp-btn lp-btn-secondary lp-btn-lg">
                    Ver Tour Completo
                  </Link>
                </div>

                <div className="hero-highlights-row">
                  <div className="hero-mini-stat">
                    <MdVerifiedUser className="mini-stat-icon" />
                    <span>Sem cartão no teste grátis</span>
                  </div>
                  <div className="hero-mini-stat">
                    <MdBolt className="mini-stat-icon" />
                    <span>Alunos &amp; Turmas ilimitados</span>
                  </div>
                  <div className="hero-mini-stat">
                    <MdDevices className="mini-stat-icon" />
                    <span>Celular, Tablet e PC</span>
                  </div>
                </div>
              </div>

              <div className="lp-niche-hero-media">
                <div className="browser-window-frame">
                  <div className="browser-Window-topbar">
                    <div className="window-dots">
                      <span className="dot dot-red" />
                      <span className="dot dot-yellow" />
                      <span className="dot dot-green" />
                    </div>
                    <div className="window-address-bar">Aura • {niche.shortLabel}</div>
                  </div>
                  <div className="browser-window-body">
                    <img
                      src={niche.heroImage}
                      alt={niche.heroImageAlt}
                      className="showcase-active-img"
                      fetchPriority="high"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* COMPARATIVO ANTES VS COM O AURA */}
        <section id="comparativo" className="lp-band lp-band-lavender">
          <div className="landing-container">
            <div className="lp-section-header">
              <span className="lp-eyebrow eyebrow-violet">Rotina Profissional</span>
              <h2>{niche.painTitle}</h2>
              <p>{niche.painSubtitle}</p>
            </div>

            <div className="lp-comparison-grid">
              {niche.comparisons.map((item, idx) => (
                <article key={idx} className="lp-comparison-card">
                  <div className="lp-comp-pain">
                    <span className="lp-comp-tag tag-pain">
                      <MdClose /> Sem o Aura
                    </span>
                    <p>{item.pain}</p>
                  </div>
                  <div className="lp-comp-solution">
                    <span className="lp-comp-tag tag-solution">
                      <MdCheckCircle /> Com o Aura
                    </span>
                    <p>{item.solution}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* RECURSOS EM DESTAQUE PARA O NICHO */}
        <section id="recursos-nicho" className="lp-band lp-band-white">
          <div className="landing-container">
            {niche.highlights.map((block, idx) => (
              <div
                key={idx}
                className={`lp-feature-block is-visible ${idx % 2 === 1 ? 'reverse' : ''}`}
              >
                <div className="lp-feature-copy">
                  <div className="lp-feature-icon-pill pill-blue">
                    <MdCheckCircle /> <span>{block.badge}</span>
                  </div>
                  <h2>{block.title}</h2>
                  <p>{block.description}</p>
                  <ul className="lp-feature-checklist">
                    {block.bullets.map((bullet, bIdx) => (
                      <li key={bIdx}>
                        <MdCheckCircle /> {bullet}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="lp-feature-visual accent-glow-blue">
                  <img
                    src={block.image}
                    alt={block.imageAlt}
                    className="lp-feature-img"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ DO NICHO */}
        <section id="faq-nicho" className="lp-band lp-band-mint">
          <div className="landing-container">
            <div className="lp-section-header">
              <span className="lp-eyebrow eyebrow-emerald">Perguntas Frequentes</span>
              <h2>Dúvidas sobre {niche.navTitle}</h2>
              <p>Tudo o que você precisa saber antes de organizar seus alunos e turmas no Aura.</p>
            </div>

            <div className="lp-faq-list">
              {niche.faqs.map((faq, idx) => (
                <details key={idx} className="lp-faq-item" open={idx === 0}>
                  <summary className="lp-faq-question">
                    <span>{faq.question}</span>
                    <span className="lp-faq-chevron" aria-hidden="true">+</span>
                  </summary>
                  <p className="lp-faq-answer">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* INTERLINKING DE OUTROS NICHOS */}
        <section id="outros-nichos" className="lp-band lp-band-sand">
          <div className="landing-container">
            <div className="lp-section-header">
              <span className="lp-eyebrow eyebrow-blue">Ecossistema Completo</span>
              <h2>Explore outras soluções do Aura para professores particulares</h2>
              <p>Uma única assinatura (R$ 29,90/mês ou R$ 299/ano após 14 dias grátis) libera todos os módulos abaixo.</p>
            </div>

            <div className="lp-niches-grid">
              {siblingNiches.map(item => (
                <Link key={item.slug} to={`/${item.slug}`} className="lp-niche-card">
                  <span className="lp-niche-pill" style={{ color: item.accentColor, background: `${item.accentColor}15` }}>
                    {item.shortLabel}
                  </span>
                  <h3>{item.navTitle}</h3>
                  <p>{item.cardSummary}</p>
                  <span className="lp-niche-link-cta">
                    Conhecer solução <MdArrowForward />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* CTA FINAL */}
        <section className="lp-band lp-band-cta">
          <div className="landing-container">
            <div className="lp-cta-banner">
              <div className="lp-cta-text">
                <span className="lp-cta-pill">✨ 14 dias grátis • Sem cartão de crédito</span>
                <h2>Comece a profissionalizar suas aulas particulares hoje.</h2>
                <p>
                  Cadastre seus primeiros alunos e turmas em menos de 3 minutos e experimente todos os recursos do Aura Pro gratuitamente.
                </p>
                <div className="lp-cta-buttons">
                  <button className="lp-btn lp-btn-white lp-btn-lg" onClick={handleRegister}>
                    Criar Minha Conta Grátis <MdArrowForward />
                  </button>
                  <button className="lp-btn lp-btn-glass lp-btn-lg" onClick={handleStart}>
                    Já tenho conta
                  </button>
                </div>
              </div>
              <div className="lp-cta-preview">
                <img
                  src="/prints/dashboard.png"
                  alt="Painel principal do sistema Aura para professores particulares"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container footer-container footer-container-four">
          <div className="footer-brand-col">
            <Logo size="sm" href="/" />
            <p>
              Plataforma brasileira de gestão pedagógica, turmas, agenda, portal do aluno e controle financeiro para professores particulares.
            </p>
          </div>

          <div className="footer-links-col">
            <h5>Plataforma</h5>
            <Link to="/">Página Inicial</Link>
            <Link to="/#recursos">Funcionalidades</Link>
            <Link to="/#planos">Planos e Preços</Link>
            <Link to="/#faq">Perguntas Frequentes</Link>
            <Link to="/login">Entrar na Conta</Link>
          </div>

          <div className="footer-links-col">
            <h5>Soluções por Área</h5>
            {NICHE_SEO_PAGES.map(item => (
              <Link key={item.slug} to={`/${item.slug}`}>
                {item.navTitle}
              </Link>
            ))}
          </div>

          <div className="footer-credits-col">
            <p className="footer-author">
              Desenvolvido por <strong>Allison Rodrigues</strong> &copy; {new Date().getFullYear()}
            </p>
            <div className="footer-badges">
              <span>⚡ Rápido</span>
              <span>🔒 Seguro</span>
              <span>🎨 Personalizável</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
