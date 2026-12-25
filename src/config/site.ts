export type Locale = 'pt-br' | 'en'

export const LOCALES: Locale[] = ['pt-br', 'en']
/** Portuguese is served unprefixed at the root; English lives under /en/. */
export const DEFAULT_LOCALE: Locale = 'pt-br'

/** BCP 47 language codes used for hreflang / og:locale */
export const LOCALE_CODES: Record<Locale, string> = {
  'pt-br': 'pt-BR',
  en: 'en',
}

export const OG_LOCALES: Record<Locale, string> = {
  'pt-br': 'pt_BR',
  en: 'en_US',
}

export const SITE = {
  name: 'olwtelet',
  displayName: 'Olwtelet',
  author: 'Isaac Rodrigues',
  /** Legal name as printed on certificates — another name for the same person. */
  fullName: 'Isaac Rodrigues Barros',
  url: 'https://olwtelet.vercel.app',
  email: 'olwtelet@outlook.com',
  jobTitle: {
    'pt-br': 'Desenvolvedor Full-Stack',
    en: 'Full-Stack Developer',
  } satisfies Record<Locale, string>,
  /** Home h1 — an English title on both locales, chosen by the owner. */
  headline: {
    'pt-br': 'Notes from Olwtelet',
    en: 'Notes from Olwtelet',
  } satisfies Record<Locale, string>,
  location: {
    city: 'Brasília',
    region: 'DF',
    country: 'BR',
  },
  social: {
    github: 'https://github.com/olwtelet',
    linkedin: 'https://www.linkedin.com/in/olwtelet/',
    bluesky: 'https://bsky.app/profile/Olwtelet.dev',
    instagram: 'https://instagram.com/olwtelets',
    orcid: 'https://orcid.org/0009-0008-2485-7398',
  },
  /** Areas demonstrated by projects, client work, and verifiable certificates — used by Person.knowsAbout */
  knowsAbout: [
    'TypeScript',
    'JavaScript',
    'Python',
    'SQL',
    'React',
    'Next.js',
    'Astro',
    'Svelte',
    'Node.js',
    'FastAPI',
    'Docker',
    'Linux',
    'Web development',
    'Automation',
    'Applied AI',
    'Retrieval-augmented generation',
    'Multi-agent systems',
    'Cybersecurity',
    'Application security',
  ],
  /** Default social card, drawn by scripts/generate-ident.mjs. */
  ogImage: {
    src: '/assets/og/ident.jpg',
    alt: {
      'pt-br':
        'Vinheta de TV no estilo dos anos 80: o logotipo cromado de Olwtelet atravessa o espaço deixando um rastro com as sete cores das barras de TV, sobre o nome OLWTELET.',
      en: 'An 80s-style TV ident: the chrome Olwtelet logo crosses space, trailing the seven colors of TV test bars, above the name OLWTELET.',
    } satisfies Record<Locale, string>,
  },
} as const
