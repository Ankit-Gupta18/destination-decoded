/**
 * Everything personal about the blog lives here.
 * Change these values and the whole site updates.
 */
export const SITE = {
  title: 'Destination Decoded',
  tagline: 'Field notes from a wandering diary',
  description:
    'A personal travel diary: the places I went, the beds I slept in, the meals I still dream about, and every photo in between.',
  language: 'en',

  author: {
    name: 'Ankit',
    role: 'Traveller, note-taker, chronic over-packer',
    location: 'Currently somewhere between two airports',
    bio: [
      'I started Destination Decoded as a notebook for myself: a place to keep the small things that photos alone never hold. The name of the tiny café where it rained for an hour. The guesthouse host who walked me to the bus stop. The exact smell of a night market.',
      'Every post is a diary entry first and a guide second. I share where I stayed, what I ate, what I would do again and what I would skip, so the next traveller can decode a destination faster than I did.',
    ],
    /** optional: drop a photo at src/assets/author.jpg and uncomment in about.astro */
    quote: 'Not all those who wander are lost, but some of us definitely missed the last train.',
  },

  /** Leave a value as '' to hide that icon. */
  socials: {
    instagram: 'https://instagram.com/ankit_18.in',
    youtube: '',
    x: '',
    github: '',
    email: '',
  },

  /**
   * Optional newsletter / contact form endpoint (Formspree, Buttondown, Getform, ...).
   * Example: 'https://formspree.io/f/xxxxxxx'
   * Leave '' to show a "Connect on Instagram" button instead.
   */
  newsletterAction: '',

  /**
   * Optional comments powered by GitHub Discussions (https://giscus.app).
   * Fill these four values to enable comments under every post.
   */
  giscus: {
    repo: '', // 'your-name/destination-decoded'
    repoId: '',
    category: 'Announcements',
    categoryId: '',
  },

  faq: [
    {
      q: 'Are these sponsored?',
      a: 'No. I pay for my own trips and stays, and every rating is my honest opinion. If that ever changes, it will be written at the top of the post.',
    },
    {
      q: 'How do you pick where to go next?',
      a: 'Usually a photo that will not leave me alone, a cheap flight, or a friend saying "you have to see this".',
    },
    {
      q: 'Can I ask for travel advice?',
      a: 'Please do. Connect on Instagram and I will reply when I find wifi.',
    },
  ],
} as const;
