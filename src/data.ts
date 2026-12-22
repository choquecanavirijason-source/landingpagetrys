export type Profile = {
  id: number
  name: string
  tagline: string
  city: string
  category: string
  price: string
  photos: string
  availability: string
  travel: string | null
  photo: number
  description: string
  img?: number
  pronouns?: string
  gender?: string
  age?: string
  height?: string
  cupSize?: string
  hairColour?: string
  eyeColour?: string
  languages?: string[]
  catersTo?: string
  locations?: string[]
  lastActive?: string
  weeklyAvailability?: Record<string, string>
  incallRates?: { duration: string; price: string; note?: string }[]
  outcallRates?: { duration: string; price: string; note?: string }[]
  touringRates?: { duration: string; price: string; note?: string }[]
  onlineRates?: { duration: string; price: string; note?: string }[]
  tourSchedule?: { city: string; dates: string }[]
  deposits?: string
  cancellations?: string
  bodyType?: string
  ethnicity?: string
  shoeSize?: string
  socialLinks?: { platform: string; handle: string }[]
  photoUrl?: string
  photoUrls?: string[]
  href?: string
}

/* Real profiles scraped from tryst.link — fetched at runtime from /profiles.json
 * (kept out of the JS bundle so the first-paint bundle stays small).
 * Vite + ESM support top-level await, so this blocks module evaluation
 * until the JSON arrives — same semantics as a static import but served
 * as a separate, pre-compressible asset that the browser downloads in
 * parallel with the JS (preloaded from index.html). */
const profilesData = await (await fetch('/profiles.json')).json()
export const profiles: Profile[] = profilesData as Profile[]

/* Unique list of cities for the location autocomplete, derived from the data */
export const cityList: string[] = Array.from(
  new Set(profiles.map(p => p.city).filter(Boolean)),
).sort()

export const profileImages = Object.entries(
  import.meta.glob<string>('./assets/figma/profile-*.png', { eager: true, query: '?url', import: 'default' }),
)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, image]) => image)

/* 621 profiles extracted from the 27 Figma result pages
   (22 categories + 5 countries). Each "Find just what you're
   looking for on Tryst" tag points to its set. */
import categoriesJson from './categories.json'

export type Category = { label: string; node: string; profiles: Profile[] }
export const categories = categoriesJson as unknown as Record<string, Category>

/* visible tag -> result set */
export const tagToCategory: Record<string, string> = {
  'Female escorts': 'female',
  'Male escorts': 'male',
  'Non-binary': 'non-binary',
  'Trans escorts': 'trans',
  'Hispanic escorts': 'hispanic',
  'Asian escorts': 'asian',
  'Black escorts': 'black',
  'Busty escorts': 'busty',
  'Curvy escorts': 'curvy',
  'BBW escorts': 'bbw',
  'Petite escorts': 'petite',
  'Available now': 'available-now',
  'Tall escorts': 'tall',
  'Red-haired escorts': 'red-haired',
  'Blonde escorts': 'blonde',
  'Brunette escorts': 'brunette',
  'Mature escorts': 'mature',
  'Massage providers': 'massage',
  '420-friendly providers': '420',
  BDSM: 'bdsm',
  'Pregnant escorts': 'pregnant',
  'Tattooed escorts': 'tattooed',
  'United States': 'united-states',
  Canada: 'canada',
  Australia: 'australia',
  'New Zealand': 'new-zealand',
  'United Kingdom': 'united-kingdom',
}

/* gender filter pills in the search bar */
export const genderToCategory: Record<string, string> = {
  Female: 'female',
  Male: 'male',
  'Non-binary': 'non-binary',
  'Trans Only': 'trans',
}

/* global index to open any profile by id */
export const profilesById: Map<number, Profile> = new Map([
  ...profiles.map(p => [p.id, p] as [number, Profile]),
  ...Object.values(categories).flatMap(c => c.profiles.map(p => [p.id, p] as [number, Profile])),
])

/* global index to open any profile by its tryst href (e.g. "/escort/samanthasharky") */
export const profilesByHref: Map<string, Profile> = new Map(
  profiles.filter(p => p.href).map(p => [p.href!, p] as [string, Profile]),
)

/* 621 cropped photos from the Figma grids */
const peopleUrls = Object.entries(
  import.meta.glob<string>('./assets/people/*.webp', { eager: true, query: '?url', import: 'default' }),
).reduce<Record<number, string>>((acc, [path, url]) => {
  const id = Number(path.replace(/\D+/g, ''))
  if (id) acc[id] = url
  return acc
}, {})

/* profile photo: real CDN url when available, else Figma assets */
export function photoFor(profile: Profile): string {
  return profile.photoUrl || (profile.img && peopleUrls[profile.img]) || profileImages[profile.photo - 1]
}

export const genderOptions = ['Female', 'Male', 'Non-binary', 'Trans Only'] as const
export const distanceOptions = ['within 5mi', 'within 15mi', 'within 30mi', 'within 60mi']

export const availabilityOptions = ['Any time', 'Available', 'Today', 'This Week']
export const sortOptions = ['Recommended', 'Recently active', 'Price: low to high', 'Price: high to low']
export const categoryOptions = ['Any', 'Escort', 'Massage', 'BDSM', 'Online']

export const browseColumns: { title: string; width: 'narrow' | 'wide'; items: string[] }[] = [
  { title: 'By Gender', width: 'narrow', items: ['Female escorts', 'Male escorts', 'Non-binary'] },
  {
    title: 'By Category',
    width: 'wide',
    items: [
      'Trans escorts', 'Hispanic escorts', 'Asian escorts', 'Black escorts',
      'Busty escorts', 'Curvy escorts', 'BBW escorts', 'Petite escorts',
      'Available now', 'Tall escorts', 'Red-haired escorts', 'Blonde escorts',
      'Brunette escorts', 'Mature escorts', 'Massage providers',
      '420-friendly providers', 'BDSM', 'Pregnant escorts', 'Tattooed escorts',
    ],
  },
  {
    title: 'By Country',
    width: 'narrow',
    items: ['United States', 'Canada', 'Australia', 'New Zealand', 'United Kingdom', 'View all locations'],
  },
]

export const testimonials: { quote: string; source: string }[] = [
  {
    quote: 'Thank you so so much for all of your help Tryst team! I’m sure your team faces daily stress. Please know that you have helped change one person entire life by allowing me to be on the site to start getting work. You have no idea how having access to your website as a resource will end up in helping to change my life. I’m currently trying to buy a house and this is the beginning of getting towards that dream. Your team touches hearts and are deeply appreciated.',
    source: 'May 2023 | via Email',
  },
  {
    quote: "I absolutely LOVE you guys! I have NEVER had a better forum to advertise on, and I've done this over 10 years.",
    source: 'March 2022 | via Email',
  },
  {
    quote: "I love your site and appreciate all the great opportunities I've been blessed with because of it!",
    source: 'January 2022 | via Email',
  },
  {
    quote: "You are The Absolute Best! I have never had an easier time and I truly can't express my heartfelt gratitude for you patience, interest, understanding and problem solving skills (and people skills). Thank you a million times over. You are priceless. Huge Fan.",
    source: 'October 2023 | via Email',
  },
]

export const bookingTips = [
  {
    title: '🔍 Screening',
    body: 'Many workers will require their clients to submit themselves to some level of screening. This process will vary from sex work to sex worker and will often involve some form of identification.',
  },
  {
    title: '💸 Payment',
    body: 'Many workers prefer cash payments. But some may have other preferences for how they receive payments and deposits, such as via crypto-currency.',
  },
  {
    title: '⏰ Time',
    body: 'Just as many other freelancers, sex workers do not work 24/7 and may not be available exactly when you want them. Please be courteous towards their listed availabilities and allow a reasonable amount time for them to respond.',
  },
]

export const interviews = [
  {
    title: 'A Tryst With Houston Escort Dee Marie',
    author: 'Misty Wren',
    excerpt: 'In our sex worker interview series "A Tryst With" we get to know Houston escort Dee Marie, discuss the soft and sensual side of working across modalities, and the amazing connections made through travel (for business and pleasure).',
    image: 'https://tryst-blog-assets.a4cdn.org/2026/10/A_Tryst_With_Houston_Escort_Dee_Marie_header.png',
  },
  {
    title: 'A Tryst With Vancouver Escort Joni Celeste',
    author: 'Misty Wren',
    excerpt: 'In our sex worker interview series "A Tryst With..." we speak with Vancouver escort Joni Celeste about care work, lapsed Catholicism, and liberation through enthusiastically embracing our desires!',
    image: 'https://tryst-blog-assets.a4cdn.org/2026/10/A_Tryst_With_Vancouver_Escort_Joni_Celeste_header.png',
  },
  { title: 'A Tryst With Oakland Domme Mistress Ritual', author: 'Misty Wren', excerpt: 'Come behind the scenes with Oakland Domme Mistress Ritual in our interview series "A Tryst With..." — talking commanding space, sub relationships, and being a \'Heavy Metal Love Witch.\'', image: 'https://tryst-blog-assets.a4cdn.org/2026/09/A_Tryst_With_Oakland_Domme_Mistress_Ritual_header.png' },
  { title: 'A Tryst With San Francisco Mistress Blaze', author: 'Misty Wren', excerpt: 'In our sex worker interview series "A Tryst With", we chat with San Francisco\'s Mistress Blaze about organic connection, bringing your whole self to BDSM, and offering an "omakase" experience.', image: 'https://tryst-blog-assets.a4cdn.org/2026/08/A_Tryst_With_San_Francisco_Mistress_Blaze_header.png' },
  { title: 'A Tryst With New York Dominatrix Domina Delphi', author: 'Misty Wren', excerpt: 'In our sex worker interview series, "A Tryst With", we\'re joined by New York Dominatrix Domina Delphi to discuss community nourishment, fashion, and bringing people to a "transcendental" place.', image: 'https://tryst-blog-assets.a4cdn.org/2026/08/A_Tryst_With_Brooklyn_Dominatrix_Delphi_header.png' },
]

export const blogPosts = [
  {
    tag: 'Articles',
    title: 'How Sex Work Changed the Way I Think About Love and Relationships',
    author: 'Eva Vitale',
    excerpt: 'Eva Vitale discusses dating, and how sex work has influenced her understanding of desire, intimacy, and her belief in love.',
    image: 'https://tryst-blog-assets.a4cdn.org/2026/09/How_Sex_Work_Changed_the_Way_I_Think_about_Love_and_Relationships.JPG',
  },
  {
    tag: 'Discrimination',
    title: '”Finally, not Cosplay!”: Appropriating Strippers, Censoring Authenticity',
    author: 'Sensual Radiance',
    excerpt: 'Alyssa Aparicio urges sex workers to march on in the face of deplatforming and whorephobia, and celebrates the visual love letters and stripper aesthetics that only community can create.',
    image: 'https://tryst-blog-assets.a4cdn.org/2026/10/261005_Finally-_Not_Cosplay-.png',
  },
  { tag: 'Interviews', title: 'A Tryst With New York Domme Dahlia Damoiselle', author: 'Misty Wren', excerpt: 'In our sex worker interview series "A Tryst With" we get to know New York City Domme Dahlia Damoiselle, and learn about the relationship between BDSM and military service, and the role of brutal honesty in kink.', image: 'https://tryst-blog-assets.a4cdn.org/2026/11/A-Tryst-With-New-York-BDSM-Practitioner-Dahlia-Damoiselle.png' },
  { tag: 'Reviews', title: 'Whoreview: Dancing to the Stormwater and other cautionary tales from my cunt', author: 'empress mirage, thepasteldomina', excerpt: 'Empress Mirage reviews Paz Deol\'s debut collection of poems examining modern sex work, mythology, feminine energy and white/savanna feminism, from Working Girls Press new chapbook series, Off-Duty Editions.', image: 'https://tryst-blog-assets.a4cdn.org/2026/10/-------Whoreview_-Dancing-to-the-Stormwater_-and-other-cautionary-tales-from-my-cunt.png' },
  { tag: 'Reviews', title: 'All Hookers Go to Heaven', author: 'empress mirage, thepasteldomina', excerpt: 'Empress Mirage reflects on the cathartic release and radical community care of the Red Umbrella March, honouring sex workers lost to violence and celebrating the resilience of the whole community.', image: 'https://tryst-blog-assets.a4cdn.org/2026/09/All_Hookers_Go_To_Heaven.png' },
]

export const supportColumns = [
  {
    title: 'Product:',
    body: 'The involvement of sex workers in our product development is vital to ensure that we are helping workers inside our business. We are still a very young project but thus far we have included feature sets that allow more options around gender, and the ability for trans folk to list their gender alongside their trans status if they wish. We also have implemented a free plan which allows those who may not be able to afford it, to have a verified ad. We have in house support which is free for all Tryst members, client or worker.',
  },
  {
    title: 'Financially:',
    body: 'As of August 2020, and despite Covid-19, we have supported and donated to over 20 organisations based in harm reduction, sex work and education. You can find a full list of these organisations here. We strongly believe in continuing to give back to this community and helping fund the incredible organisers dedicated to fighting for the rights of sex workers around the globe. These activists are experts in their field and their voices need to be amplified. You can find a full list here.',
  },
  {
    title: 'Activism:',
    body: 'We usually like to leave this one to the experts who have overseen the industry for decades, but given our background and expertise in tech, we do often speak on digital rights panels and the like to help bridge the gap between the tech and sex work communities. We believe that many tech founders lack the right education to properly understand the effects of censorship and the erasure of marginalised communities. We hope that by helping and guiding them towards experts and activists that this will lead to long term positive change.',
  },
]

export const friends = [
  'The Australian School of Sexuality',
  'Star Health',
  'Sex Worker Oz',
  'Playful Promises',
  'The Satisfaction Project',
  'The Archive',
  'Old Pros',
]

export const footerNav = [
  { title: 'Menu', items: ['Home', 'Memberships & Pricing', 'Sign Up', 'Login'] },
  { title: 'Browse', items: ['Locations', 'All Escorts', 'Backpage Alternatives'] },
  {
    title: 'Resources',
    items: ['Blog', 'TLC Donation Matching', 'Resources', '#AcceptanceMatters', 'Escort Terms', 'Tryst.link FAQ', 'Sex Work FAQ', 'Tryst Status'],
  },
  {
    title: 'Platform',
    items: ['Help / Support', 'About', 'Social', 'Terms', 'Privacy', 'Legal Notices', 'Anti-Exploitation Policy'],
  },
]

export type FooterCity = { label: string; href: string }
export const footerCities: FooterCity[] = [
  { label: 'New York escorts',        href: '/us/escorts/new-york/new-york' },
  { label: 'Los Angeles escorts',     href: '/us/escorts/california/los-angeles' },
  { label: 'Las Vegas escorts',       href: '/us/escorts/nevada/las-vegas' },
  { label: 'Chicago escorts',         href: '/us/escorts/illinois/chicago' },
  { label: 'Dallas escorts',          href: '/us/escorts/texas/dallas' },
  { label: 'Houston escorts',         href: '/us/escorts/texas/houston' },
  { label: 'San Francisco escorts',   href: '/us/escorts/california/san-francisco' },
  { label: 'Atlanta escorts',         href: '/us/escorts/georgia/atlanta' },
  { label: 'Miami escorts',           href: '/us/escorts/florida/miami' },
  { label: 'Manhattan escorts',       href: '/us/escorts/new-york/manhattan' },
  { label: 'San Diego escorts',       href: '/us/escorts/california/san-diego' },
  { label: 'Austin escorts',          href: '/us/escorts/texas/austin' },
  { label: 'Phoenix escorts',         href: '/us/escorts/arizona/phoenix' },
  { label: 'Denver escorts',          href: '/us/escorts/colorado/denver' },
  { label: 'Seattle escorts',         href: '/us/escorts/washington/seattle' },
  { label: 'Washington DC escorts',   href: '/us/escorts/district-of-columbia/washington-dc' },
  { label: 'Boston escorts',          href: '/us/escorts/massachusetts/boston' },
  { label: 'Portland escorts',        href: '/us/escorts/oregon/portland' },
  { label: 'Philadelphia escorts',    href: '/us/escorts/pennsylvania/philadelphia' },
  { label: 'Minneapolis escorts',     href: '/us/escorts/minnesota/minneapolis' },
  { label: 'Fort Lauderdale escorts', href: '/us/escorts/florida/fort-lauderdale' },
  { label: 'Tampa escorts',           href: '/us/escorts/florida/tampa' },
  { label: 'Sacramento escorts',      href: '/us/escorts/california/sacramento' },
  { label: 'Orlando escorts',         href: '/us/escorts/florida/orlando' },
]
