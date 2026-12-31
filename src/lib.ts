import type { ImageMetadata } from 'astro';
import facts from './content/site.json';
import aboutText from './content/about.json';
import finishText from './content/finishes.json';
import companyText from './content/company.json';
import sample from './content/sample-data.json';
import services from './content/services.json';

const files = import.meta.glob<{ default: ImageMetadata }>('./assets/*.{jpg,jpeg,png,webp}', { eager: true });

/** Look up an image by the file name used in the content files. */
export function image(name: string): ImageMetadata {
  const file = files[`./assets/${name}`];
  if (!file) throw new Error(`Image "${name}" is not in src/assets`);
  return file.default;
}

/** Demonstration version: fills the site with invented details from sample-data.json, labelled as samples. */
export const demo = import.meta.env.PUBLIC_DEMO === 'true';
export const showMarkers = !demo && (import.meta.env.DEV || import.meta.env.PUBLIC_SHOW_MARKERS === 'true');

export interface Site {
  name: string; tagline: string;
  phone: string | null; whatsapp: string | null; email: string | null; address: string | null; hours: string | null;
  facts: { label: string; value: string | null }[]; terms: { label: string; value: string | null }[];
  clients: string[]; reviews: { text: string; who: string; where: string }[];
  companyProfile: string | null;
}
export const site: Site = demo ? { ...facts, ...sample.site } : facts;
export const about = demo ? { ...aboutText, ...sample.about } : aboutText;
export const finishes = demo ? { ...finishText, ...sample.finishes } : finishText;

interface Note { name: string; text: string }
export interface Company {
  heading: string; text: string; legalName: string | null;
  strengths: Note[]; quality: Note[];
  registrations: { label: string; value: string | null }[];
  ongoing: { name: string; work: string; town: string; stage: string }[];
  jobs: { title: string; place: string; text: string }[];
  social: { name: string; url: string | null }[];
}
export const company: Company = demo ? { ...companyText, ...sample.company } : companyText;

/** Link to the company profile: a PDF if one is supplied, otherwise the printable page once there are facts to show. */
export const profile: string | null = site.companyProfile
  ?? (company.strengths.length || site.facts.some((x) => x.value) ? '/company-profile/' : null);

// Sample numbers are never dialled or messaged.
const wa = demo ? null : site.whatsapp;
const phone = demo ? null : site.phone;

/** WhatsApp link, or null until a number is supplied. In development it opens without a number. */
export const whatsappBase: string | null = wa
  ? `https://wa.me/${wa.replace(/\D/g, '')}`
  : showMarkers || demo ? 'https://wa.me/' : null;

export const whatsapp = (text: string) =>
  whatsappBase && `${whatsappBase}?text=${encodeURIComponent(text)}`;

export const tel: string | null = phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : null;

export interface Project {
  slug: string; name: string; service: string; sample: boolean;
  town: string | null; materials: string | null; summary: string | null;
  photos: { file: string; alt: string; credit?: string }[];
  /** Other services in the same job */
  also?: string[];
  client?: string; size?: string; year?: string;
  /** "building" for larger projects, "house" for private homes */
  type?: string;
}
const order = (slug: string) => services.findIndex((s) => s.slug === slug);
const found = Object.entries(import.meta.glob<{ default: Omit<Project, 'slug'> }>('./content/projects/*.json', { eager: true }))
  .map(([path, m]) => ({ ...m.default, slug: path.split('/').pop()!.replace('.json', '') }))
  .sort((a, b) => order(a.service) - order(b.service) || a.name.localeCompare(b.name));
const real = found.filter((p) => !p.sample);

/** Real projects. Until the first one is added, labelled 3D design samples are shown instead. */
export const projects: Project[] = real.length ? real : demo ? sample.projects.map((p) => ({ ...p, sample: true })) : found;
export const onlySamples = real.length === 0 && !demo;
export const kindsOf = (p: Project) => [p.service, ...(p.also ?? []), ...(p.type ? [p.type] : [])];
