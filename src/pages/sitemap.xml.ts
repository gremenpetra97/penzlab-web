// Oldaltérkép a keresőknek. Új oldaltípusnál ide is fel kell venni.
import type { APIRoute } from 'astro';
import { calculators } from '../data/calculators';
import { glossary, termSlug } from '../data/glossary';
import { episodes } from '../data/episodes';

export const GET: APIRoute = ({ site }) => {
  const today = new Date().toISOString().slice(0, 10);
  const pages: [string, string, string][] = [
    ['/', 'daily', '1.0'],
    ['/kalkulatorok/', 'weekly', '0.9'],
    ...calculators.map((c) => [`/kalkulatorok/${c.slug}/`, 'monthly', '0.9'] as [string, string, string]),
    ['/bot-labor/', 'daily', '0.7'],
    ['/reszvenyszuro/', 'weekly', '0.7'],
    ['/epizodok/', 'weekly', '0.6'],
    ...episodes.map((e) => [`/epizodok/${e.slug}/`, 'monthly', '0.5'] as [string, string, string]),
    ['/hova-tegyem-a-penzem/', 'monthly', '0.6'],
    ['/szojegyzek/', 'monthly', '0.7'],
    ...glossary.map((t) => [`/szojegyzek/${termSlug(t.term)}/`, 'monthly', '0.6'] as [string, string, string]),
    ['/rolunk/', 'yearly', '0.3'],
    ['/jogi-nyilatkozat/', 'yearly', '0.1'],
    ['/adatvedelem/', 'yearly', '0.1'],
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map(([p, f, pr]) => `  <url><loc>${new URL(p, site)}</loc><lastmod>${today}</lastmod><changefreq>${f}</changefreq><priority>${pr}</priority></url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
