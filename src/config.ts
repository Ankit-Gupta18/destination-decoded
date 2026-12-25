/**
 * Everything personal about the blog lives here.
 * Change these values and the whole site updates.
 */
export const SITE = {
  title: 'Destination Decoded',
  tagline: 'Field notes from a wandering diary',
  description:
    'A personal travel diary: the places I have been, the meals I still think about, and the small moments in between, from the hills of India to the streets of Japan.',
  language: 'en',

  author: {
    name: 'Ankit',
    role: 'Software engineer, traveller, note-taker',
    location: 'India, with the next trip usually open in another tab',
    bio: [
      'Destination Decoded began as my private travel notebook: a place for the details that make a trip feel bigger than its photographs. The mood of a street, the warmth of a stay, the conversations between stops, and the small pauses that turn movement into memory.',
      'Right now, this diary moves between India and Japan: temple mornings in Tamil Nadu, misty hill roads in Himachal and Kerala, royal colors in Udaipur and Jaipur, and an October full of trains, neon, shrines and quiet lanes across Tokyo, Kyoto and Osaka. The trips are complete, the photos are waiting, and the stories are being shaped one destination at a time.',
      'When I am not decoding places, I write software. The Tech section is a separate shelf for my engineering notes, beginning with my Google Summer of Code 2022 diary with the Wikimedia Foundation, so travel memories and code journals can each have their own rhythm.',
    ],
    /** profile photo shown on the About page: src/assets/author.jpg (square crop works best) */
    quote: 'Not all those who wander are lost, but some of us definitely missed the last train.',
  },

  /** Leave a value as '' to hide that icon. */
  socials: {
    instagram: 'https://instagram.com/ankit_18.in',
    youtube: '',
    x: '',
    github: 'https://github.com/Ankit-Gupta18',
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

  /**
   * Optional visitor analytics powered by GoatCounter (https://www.goatcounter.com): free, no cookies,
   * no consent banner. Sign up, pick a site code (the "xyz" in xyz.goatcounter.com) and put it here.
   * Leave '' to switch analytics and the view counters off.
   */
  analytics: {
    goatcounter: 'ankit18gupta',
  },

  faq: [
    {
      q: 'Where have you been so far?',
      a: 'India and Japan for now, from Puri in 2022 to Kamakura in October 2026. The Destinations and Map tabs always show the current list, state by state.',
    },
    {
      q: 'Why do so many stories say "coming soon"?',
      a: 'Because I travel faster than I write. Every place already has its dates, map pin and tags. The full story and photos get added one trip at a time, and the page updates the moment I do.',
    },
    {
      q: 'How are the numbers on the home page worked out?',
      a: 'Countries and states come from each post metadata. Cities are the main travel-story destinations. Places visited are the detailed route stops. Days on the road counts each calendar day once, and kilometres are straight-line distances from one stop to the next in date order.',
    },
    {
      q: 'What is the Tech tab?',
      a: 'A separate journal for my engineering side. It starts with GSoCpedia 2022, my Google Summer of Code diary about building the Edit Request Wizard for Wikipedia, with more write-ups to come.',
    },
    {
      q: 'Are these sponsored?',
      a: 'No. I pay for my own trips and stays, and every rating is my honest opinion. If that ever changes, it will be written at the top of the post.',
    },
    {
      q: 'How can I get in touch?',
      a: 'Connect with me on Instagram (@ankit_18.in). For anything tech or open source, my GitHub is Ankit-Gupta18.',
    },
  ],
} as const;
