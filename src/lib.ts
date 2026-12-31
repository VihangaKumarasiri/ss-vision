import type { ImageMetadata } from 'astro';
import site from './content/site.json';
import services from './content/services.json';

const files = import.meta.glob<{ default: ImageMetadata }>('./assets/*.{jpg,jpeg,png,webp}', { eager: true });

/** Look up an image by the file name used in the content files. */
export function image(name: string): ImageMetadata {
  const file = files[`./assets/${name}`];
  if (!file) throw new Error(`Image "${name}" is not in src/assets`);
  return file.default;
}

export const showMarkers = import.meta.env.DEV || import.meta.env.PUBLIC_SHOW_MARKERS === 'true';

const wa = site.whatsapp as string | null;
const phone = site.phone as string | null;

/** WhatsApp link, or null until a number is supplied. In development it opens without a number. */
export const whatsappBase: string | null = wa
  ? `https://wa.me/${wa.replace(/\D/g, '')}`
  : showMarkers ? 'https://wa.me/' : null;

export const whatsapp = (text: string) =>
  whatsappBase && `${whatsappBase}?text=${encodeURIComponent(text)}`;

export const tel: string | null = phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : null;

export interface Project {
  slug: string; name: string; service: string; sample: boolean;
  town: string | null; materials: string | null; summary: string | null;
  photos: { file: string; alt: string }[];
}
const order = (slug: string) => services.findIndex((s) => s.slug === slug);
const found = Object.entries(import.meta.glob<{ default: Omit<Project, 'slug'> }>('./content/projects/*.json', { eager: true }))
  .map(([path, m]) => ({ ...m.default, slug: path.split('/').pop()!.replace('.json', '') }))
  .sort((a, b) => order(a.service) - order(b.service) || a.name.localeCompare(b.name));
const real = found.filter((p) => !p.sample);

/** Real projects. Until the first one is added, labelled 3D design samples are shown instead. */
export const projects: Project[] = real.length ? real : found;
export const onlySamples = real.length === 0;
