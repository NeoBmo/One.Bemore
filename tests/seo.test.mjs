import assert from 'node:assert/strict';
import test from 'node:test';
import { postSchema, siteSchema, toJsonLd } from '../src/lib/seo.ts';

const site = new URL('https://ejemplo.test');

test('la portada describe el sitio y a su autor, enlazados entre sí', () => {
  const [website, person] = siteSchema(site)['@graph'];

  assert.equal(website['@type'], 'WebSite');
  assert.equal(website.url, 'https://ejemplo.test/');
  assert.equal(website.inLanguage, 'es');
  assert.equal(person['@type'], 'Person');
  assert.equal(person.name, 'Luis Rodríguez');
  assert.equal(website.author['@id'], person['@id']);
});

test('un artículo lleva título, autor, dirección y fecha de publicación', () => {
  const schema = postSchema(site, {
    title: 'Un título',
    description: 'Una línea.',
    path: '/blog/un-titulo/',
    published: new Date('2026-12-01T00:00:00Z'),
  });

  assert.equal(schema['@type'], 'BlogPosting');
  assert.equal(schema.headline, 'Un título');
  assert.equal(schema.url, 'https://ejemplo.test/blog/un-titulo/');
  assert.equal(schema.datePublished, '2026-12-01T00:00:00.000Z');
  assert.equal(schema.author.name, 'Luis Rodríguez');
  assert.ok(!('dateModified' in schema), 'sin edición no se inventa una fecha');
});

test('un artículo editado dice cuándo', () => {
  const schema = postSchema(site, {
    title: 'Un título',
    description: 'Una línea.',
    path: '/blog/un-titulo/',
    published: new Date('2026-12-01T00:00:00Z'),
    edited: new Date('2026-12-09T00:00:00Z'),
  });

  assert.equal(schema.dateModified, '2026-12-09T00:00:00.000Z');
});

test('un título no puede cerrar la etiqueta y colar código', () => {
  const text = toJsonLd({ headline: '</script><script>alert(1)</script>' });

  assert.ok(!text.includes('<'));
  assert.equal(JSON.parse(text).headline, '</script><script>alert(1)</script>');
});
