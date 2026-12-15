import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getNicheBySlug, SITE_URL } from '../../data/seoNiches';

const DEFAULT_HOME_TITLE =
  'Aura — Sistema de Gestão para Professores Particulares | Alunos, Turmas, Agenda e Mensalidades';
const DEFAULT_HOME_DESCRIPTION =
  'Plataforma completa de gestão para professores particulares: carteira de alunos, gestão de turmas com chamada, agenda recorrente, mensalidades, portal do aluno, provas online e relatórios em PDF. Teste grátis 14 dias.';
const DEFAULT_HOME_KEYWORDS =
  'sistema para professor particular, gestão professor particular, controle de alunos e mensalidades, agenda de aulas particulares, gestão de turmas aulas particulares, portal do aluno, planilha para professor particular, professor de inglês particular, professor de música, reforço escolar, Aura';

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export default function SeoManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const slug = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;
    const niche = getNicheBySlug(slug);

    if (cleanPath === '/') {
      const canonical = `${SITE_URL}/`;
      document.title = DEFAULT_HOME_TITLE;
      upsertMeta('name', 'description', DEFAULT_HOME_DESCRIPTION);
      upsertMeta('name', 'keywords', DEFAULT_HOME_KEYWORDS);
      upsertMeta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
      upsertCanonical(canonical);
      upsertMeta('property', 'og:url', canonical);
      upsertMeta('property', 'og:title', DEFAULT_HOME_TITLE);
      upsertMeta('property', 'og:description', DEFAULT_HOME_DESCRIPTION);
      upsertMeta('property', 'og:image', `${SITE_URL}/og-image.png`);
      upsertMeta('name', 'twitter:title', DEFAULT_HOME_TITLE);
      upsertMeta('name', 'twitter:description', DEFAULT_HOME_DESCRIPTION);
      return;
    }

    if (niche) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      const canonical = `${SITE_URL}/${niche.slug}`;
      const ogImage = `${SITE_URL}${niche.heroImage}`;
      document.title = niche.metaTitle;
      upsertMeta('name', 'description', niche.metaDescription);
      upsertMeta('name', 'keywords', niche.keywords.join(', '));
      upsertMeta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
      upsertCanonical(canonical);
      upsertMeta('property', 'og:url', canonical);
      upsertMeta('property', 'og:title', niche.metaTitle);
      upsertMeta('property', 'og:description', niche.metaDescription);
      upsertMeta('property', 'og:image', ogImage);
      upsertMeta('name', 'twitter:title', niche.metaTitle);
      upsertMeta('name', 'twitter:description', niche.metaDescription);
      return;
    }

    // Rotas internas do app, login, portal privado do aluno, quiz e fichas individuais
    upsertMeta('name', 'robots', 'noindex, nofollow');
  }, [pathname]);

  return null;
}
