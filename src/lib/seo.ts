import { SITE } from '../consts.ts';
import { dayOf } from './posts.ts';

// Lo que un buscador necesita saber y no se deduce del diseño: de quién es el sitio y cuándo se
// escribió cada texto. Es el vocabulario de schema.org y solo repite datos que ya se ven.

interface PostInfo {
  title: string;
  description: string;
  path: string;
  published: Date;
  edited?: Date;
}

const personSchema = (site: URL) => ({
  '@type': 'Person',
  '@id': new URL('/sobre-mi/#autor', site).href,
  name: SITE.author,
  url: new URL('/sobre-mi/', site).href,
  sameAs: [SITE.authorUrl],
});

export const siteSchema = (site: URL) => {
  const person = personSchema(site);
  const website = {
    '@type': 'WebSite',
    '@id': new URL('/#sitio', site).href,
    name: SITE.name,
    description: SITE.description,
    url: new URL('/', site).href,
    inLanguage: 'es',
    author: { '@id': person['@id'] },
  };
  return { '@context': 'https://schema.org', '@graph': [website, person] as const };
};

export const postSchema = (site: URL, post: PostInfo) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: post.title,
  description: post.description,
  url: new URL(post.path, site).href,
  image: new URL('/og-image.png', site).href,
  inLanguage: 'es',
  datePublished: dayOf(post.published),
  ...(post.edited && { dateModified: dayOf(post.edited) }),
  author: personSchema(site),
});

// Un «<» dentro del texto podría cerrar la etiqueta <script>: se escribe con su código.
export const toJsonLd = (schema: object): string => JSON.stringify(schema).replaceAll('<', '\\u003c');
