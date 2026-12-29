export const SITE = {
  name: 'One.Bemore',
  author: 'Luis Rodríguez',
  authorUrl: 'https://github.com/NeoBmo',
  description: 'Lo que aprendo y lo que no dejo de pensar, escrito con calma para leer sin prisa.',
} as const;

// Fuente única de los tipos: la usan el esquema, las tarjetas y el buscador.
export const POST_TYPE_KEYS = ['reflexion', 'historia', 'curiosidad', 'ensenanza'] as const;

export type PostType = (typeof POST_TYPE_KEYS)[number];

// «prompt» y «hint» invitan a comentar según lo que se acaba de leer.
export const POST_TYPES: Record<PostType, { label: string; plural: string; prompt: string; hint: string }> = {
  reflexion: {
    label: 'Reflexión',
    plural: 'Reflexiones',
    prompt: '¿Qué te parece?',
    hint: 'Una idea, una duda, un desacuerdo…',
  },
  historia: {
    label: 'Historia',
    plural: 'Historias',
    prompt: '¿Hay algo que agregar?',
    hint: 'Otro punto de vista, un detalle que falta…',
  },
  curiosidad: {
    label: 'Curiosidad',
    plural: 'Curiosidades',
    prompt: '¿Qué más sabes de esto?',
    hint: 'Un dato, una fuente, una pregunta…',
  },
  ensenanza: {
    label: 'Enseñanza',
    plural: 'Enseñanzas',
    prompt: '¿Te quedó alguna duda?',
    hint: 'Una duda, un ejemplo, otra forma de hacerlo…',
  },
};
