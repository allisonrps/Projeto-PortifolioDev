import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const srcNichesTs = path.join(rootDir, 'src', 'data', 'seoNiches.ts');

const SITE_URL = 'https://aura-teacher.vercel.app';

// Parse NICHE_SEO_PAGES directly from compiled/TS source using Node's Function or regex-safe evaluation
// Even cleaner: import seoNiches.ts via stripTypeScriptTypes or JSON extraction
function loadNiches() {
  const tsSource = fs.readFileSync(srcNichesTs, 'utf-8');
  const marker = 'export const NICHE_SEO_PAGES: NicheSeoPageData[] = ';
  const startIdx = tsSource.indexOf(marker);
  if (startIdx === -1) {
    throw new Error('Could not find NICHE_SEO_PAGES in src/data/seoNiches.ts');
  }
  const arrayStart = startIdx + marker.length;
  const endMarker = '\nexport function getNicheBySlug';
  const endIdx = tsSource.indexOf(endMarker, arrayStart);
  if (endIdx === -1) {
    throw new Error('Could not find end of NICHE_SEO_PAGES in src/data/seoNiches.ts');
  }
  const arrayExpr = tsSource.slice(arrayStart, endIdx).trim().replace(/;$/, '');
  return new Function(`return (${arrayExpr});`)();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function replaceTag(html, regex, replacement) {
  if (!regex.test(html)) {
    throw new Error(`Expected tag pattern not found in dist/index.html: ${regex}`);
  }
  return html.replace(regex, replacement);
}

function buildHomepageStaticRoot(niches) {
  const nicheLinksHtml = niches
    .map(
      n => `
          <a href="/${escapeHtml(n.slug)}" class="lp-niche-card">
            <span class="lp-niche-pill">${escapeHtml(n.shortLabel)}</span>
            <h3>${escapeHtml(n.navTitle)}</h3>
            <p>${escapeHtml(n.cardSummary)}</p>
          </a>`
    )
    .join('');

  return `<div class="landing-page">
      <header class="landing-header">
        <div class="landing-header-container">
          <a href="/" aria-label="Aura Início"><strong>Aura</strong></a>
          <nav class="landing-nav" aria-label="Navegação principal">
            <a href="#vitrine">Vitrine</a>
            <a href="#recursos">Recursos</a>
            <a href="#nichos">Para Quem É</a>
            <a href="#planos">Planos</a>
            <a href="#faq">Dúvidas</a>
          </nav>
          <div class="landing-header-actions">
            <a class="lp-btn lp-btn-ghost lp-btn-sm" href="/login">Entrar</a>
            <a class="lp-btn lp-btn-primary lp-btn-sm" href="/login?register=true">Começar Grátis</a>
          </div>
        </div>
      </header>
      <main>
        <section class="lp-band lp-band-hero">
          <div class="landing-container">
            <h1>Transforme a gestão das suas <span class="lp-gradient-text">aulas particulares</span> com elegância.</h1>
            <p class="hero-subtitle">O <strong>Aura</strong> reúne carteira de alunos, gestão de turmas com lista de chamada, agenda recorrente, controle de mensalidades, portal do aluno, provas online e relatórios em PDF em um único lugar.</p>
            <div class="hero-actions">
              <a class="lp-btn lp-btn-primary lp-btn-lg" href="/login?register=true">Testar 14 Dias Grátis</a>
              <a class="lp-btn lp-btn-secondary lp-btn-lg" href="#recursos">Explorar Recursos</a>
            </div>
          </div>
        </section>
        <section id="recursos" class="lp-band lp-band-white">
          <div class="landing-container">
            <h2>Sistema completo pensado para o fluxo real do professor particular</h2>
            <h3>Gestão de Alunos, Turmas com Lista de Chamada e Histórico de Níveis</h3>
            <p>Organize aulas individuais ou grupos, acompanhe frequência, média de notas por cores, evolução de níveis e exporte relatórios completos em PDF ou Word (.doc) para pais e empresas.</p>
            <h3>Agenda Semanal Recorrente e Controle Financeiro de Mensalidades</h3>
            <p>Configure horários fixos uma única vez com controle de férias e feriados, monitore mensalidades pagas e pendentes mês a mês e lance aulas avulsas facilmente.</p>
            <h3>Portal Público do Aluno sem Senha, Fichas Pedagógicas e Provas Online</h3>
            <p>Compartilhe um link exclusivo para seu estudante acessar materiais de estudo, responder quizzes online com correção automática, visualizar certificados e conversar pelo chat integrado.</p>
          </div>
        </section>
        <section id="nichos" class="lp-band lp-band-lavender">
          <div class="landing-container">
            <h2>Soluções sob medida para a sua área de ensino</h2>
            <div class="lp-niches-grid">${nicheLinksHtml}
            </div>
          </div>
        </section>
        <section id="planos" class="lp-band lp-band-sand">
          <div class="landing-container">
            <h2>Planos acessíveis com 14 dias de teste grátis sem cartão de crédito</h2>
            <p>Teste Grátis por 14 dias (R$ 0) • Aura Pro Mensal por R$ 29,90/mês • Aura Pro Anual por R$ 299/ano (alunos e turmas ilimitados).</p>
          </div>
        </section>
      </main>
    </div>`;
}

function buildNicheStaticRoot(niche, allNiches) {
  const comparisonsHtml = niche.comparisons
    .map(
      c => `
            <article class="lp-comparison-card">
              <div class="lp-comp-pain"><p><strong>Sem o Aura:</strong> ${escapeHtml(c.pain)}</p></div>
              <div class="lp-comp-solution"><p><strong>Com o Aura:</strong> ${escapeHtml(c.solution)}</p></div>
            </article>`
    )
    .join('');

  const highlightsHtml = niche.highlights
    .map(
      h => `
            <div class="lp-feature-block is-visible">
              <div class="lp-feature-copy">
                <h2>${escapeHtml(h.title)}</h2>
                <p>${escapeHtml(h.description)}</p>
                <ul class="lp-feature-checklist">
                  ${h.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}
                </ul>
              </div>
              <div class="lp-feature-visual">
                <img src="${escapeHtml(h.image)}" alt="${escapeHtml(h.imageAlt)}" class="lp-feature-img" loading="lazy" />
              </div>
            </div>`
    )
    .join('');

  const faqsHtml = niche.faqs
    .map(
      (f, i) => `
            <details class="lp-faq-item"${i === 0 ? ' open' : ''}>
              <summary class="lp-faq-question"><span>${escapeHtml(f.question)}</span></summary>
              <p class="lp-faq-answer">${escapeHtml(f.answer)}</p>
            </details>`
    )
    .join('');

  const siblingsHtml = allNiches
    .filter(item => item.slug !== niche.slug)
    .map(
      item => `
            <a href="/${escapeHtml(item.slug)}" class="lp-niche-card">
              <h3>${escapeHtml(item.navTitle)}</h3>
              <p>${escapeHtml(item.cardSummary)}</p>
            </a>`
    )
    .join('');

  return `<div class="landing-page niche-landing-page">
      <header class="landing-header">
        <div class="landing-header-container">
          <a href="/"><strong>Aura</strong></a>
          <nav class="landing-nav" aria-label="Navegação principal">
            <a href="/">Visão Geral</a>
            <a href="#comparativo">Por que o Aura</a>
            <a href="#recursos-nicho">Recursos</a>
            <a href="#faq-nicho">Dúvidas</a>
          </nav>
          <div class="landing-header-actions">
            <a class="lp-btn lp-btn-ghost lp-btn-sm" href="/login">Entrar</a>
            <a class="lp-btn lp-btn-primary lp-btn-sm" href="/login?register=true">Testar 14 Dias Grátis</a>
          </div>
        </div>
      </header>
      <main>
        <section class="lp-band lp-niche-hero">
          <div class="landing-container">
            <nav class="lp-breadcrumb" aria-label="Breadcrumb">
              <a href="/" class="lp-breadcrumb-link">Aura Início</a> &rsaquo;
              <span class="lp-breadcrumb-current">${escapeHtml(niche.navTitle)}</span>
            </nav>
            <h1>${escapeHtml(niche.heroTitlePrefix)}<span class="lp-gradient-text">${escapeHtml(niche.heroTitleGradient)}</span>${escapeHtml(niche.heroTitleSuffix)}</h1>
            <p class="hero-subtitle">${escapeHtml(niche.heroSubtitle)}</p>
            <div class="hero-actions">
              <a class="lp-btn lp-btn-primary lp-btn-lg" href="/login?register=true">Testar 14 Dias Grátis</a>
              <a class="lp-btn lp-btn-secondary lp-btn-lg" href="/">Ver Tour Completo</a>
            </div>
            <img src="${escapeHtml(niche.heroImage)}" alt="${escapeHtml(niche.heroImageAlt)}" class="showcase-active-img" />
          </div>
        </section>
        <section id="comparativo" class="lp-band lp-band-lavender">
          <div class="landing-container">
            <h2>${escapeHtml(niche.painTitle)}</h2>
            <p>${escapeHtml(niche.painSubtitle)}</p>
            <div class="lp-comparison-grid">${comparisonsHtml}</div>
          </div>
        </section>
        <section id="recursos-nicho" class="lp-band lp-band-white">
          <div class="landing-container">${highlightsHtml}</div>
        </section>
        <section id="faq-nicho" class="lp-band lp-band-mint">
          <div class="landing-container">
            <h2>Dúvidas sobre ${escapeHtml(niche.navTitle)}</h2>
            <div class="lp-faq-list">${faqsHtml}</div>
          </div>
        </section>
        <section id="outros-nichos" class="lp-band lp-band-sand">
          <div class="landing-container">
            <h2>Outras soluções do Aura para professores particulares</h2>
            <div class="lp-niches-grid">${siblingsHtml}</div>
          </div>
        </section>
      </main>
    </div>`;
}

function buildNicheJsonLd(niche) {
  const canonical = `${SITE_URL}/${niche.slug}`;
  return JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Aura — Sistema para Professores Particulares',
              item: `${SITE_URL}/`
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: niche.navTitle,
              item: canonical
            }
          ]
        },
        {
          '@type': 'SoftwareApplication',
          name: `Aura — ${niche.navTitle}`,
          url: canonical,
          image: `${SITE_URL}${niche.heroImage}`,
          applicationCategory: 'EducationalApplication, BusinessApplication',
          operatingSystem: 'Web, Android, iOS, Windows, macOS',
          inLanguage: 'pt-BR',
          description: niche.metaDescription,
          offers: [
            {
              '@type': 'Offer',
              name: 'Teste Grátis 14 Dias',
              price: '0',
              priceCurrency: 'BRL',
              availability: 'https://schema.org/InStock'
            },
            {
              '@type': 'Offer',
              name: 'Aura Pro Mensal',
              price: '29.90',
              priceCurrency: 'BRL',
              availability: 'https://schema.org/InStock'
            }
          ]
        },
        {
          '@type': 'FAQPage',
          mainEntity: niche.faqs.map(faq => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer
            }
          }))
        }
      ]
    },
    null,
    2
  );
}

function main() {
  const baseIndexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(baseIndexPath)) {
    throw new Error(`dist/index.html not found at ${baseIndexPath}. Run vite build first.`);
  }

  const baseTemplate = fs.readFileSync(baseIndexPath, 'utf-8');
  const niches = loadNiches();

  // 1. Create clean SPA fallback shell (dist/spa.html) for /login, /dashboard, /student-portal/* etc.
  //    Empty #root (no flash of landing text), no homepage canonical, and robots = noindex, nofollow!
  let spaHtml = replaceTag(
    baseTemplate,
    /<meta name="robots" content="[^"]*"\s*\/>/,
    '<meta name="robots" content="noindex, nofollow" />'
  );
  spaHtml = spaHtml.replace(/<link rel="canonical" href="[^"]*"\s*\/>\s*/, '');
  fs.writeFileSync(path.join(distDir, 'spa.html'), spaHtml, 'utf-8');

  // 2. Populate dist/index.html with crawlable homepage HTML inside #root
  const homeRootHtml = buildHomepageStaticRoot(niches);
  const homeHtml = replaceTag(
    baseTemplate,
    /<div id="root"><\/div>/,
    `<div id="root">${homeRootHtml}</div>`
  );
  fs.writeFileSync(baseIndexPath, homeHtml, 'utf-8');

  // 3. Generate pre-rendered static HTML for each niche route: dist/<slug>/index.html
  for (const niche of niches) {
    const canonical = `${SITE_URL}/${niche.slug}`;
    const ogImage = `${SITE_URL}${niche.heroImage}`;
    let pageHtml = baseTemplate;

    pageHtml = replaceTag(
      pageHtml,
      /<title>[\s\S]*?<\/title>/,
      `<title>${escapeHtml(niche.metaTitle)}</title>`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtml(niche.metaDescription)}" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta\s+name="keywords"\s+content="[^"]*"\s*\/>/,
      `<meta name="keywords" content="${escapeHtml(niche.keywords.join(', '))}" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<link rel="canonical" href="[^"]*"\s*\/>/,
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta property="og:url" content="[^"]*"\s*\/>/,
      `<meta property="og:url" content="${escapeHtml(canonical)}" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta property="og:title" content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${escapeHtml(niche.metaTitle)}" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${escapeHtml(niche.metaDescription)}" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta property="og:image" content="[^"]*"\s*\/>/,
      `<meta property="og:image" content="${escapeHtml(ogImage)}" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta name="twitter:title" content="[^"]*"\s*\/>/,
      `<meta name="twitter:title" content="${escapeHtml(niche.metaTitle)}" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:description" content="${escapeHtml(niche.metaDescription)}" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta name="twitter:image" content="[^"]*"\s*\/>/,
      `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<script id="aura-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="aura-jsonld" type="application/ld+json">\n${buildNicheJsonLd(niche)}\n    </script>`
    );

    const nicheRootHtml = buildNicheStaticRoot(niche, niches);
    pageHtml = replaceTag(
      pageHtml,
      /<div id="root"><\/div>/,
      `<div id="root">${nicheRootHtml}</div>`
    );

    const outDir = path.join(distDir, niche.slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), pageHtml, 'utf-8');
  }

  console.log(`[prerender-seo] Generated dist/spa.html, pre-rendered dist/index.html, and ${niches.length} niche SEO pages.`);
}

main();
