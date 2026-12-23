import type { Entity } from './schema'

type Portrait = NonNullable<Entity['image']> & { license?: string }

export const portraits: Partial<Record<string, Portrait>> = {
  plato: {
    src: 'plato-silanion.png', alt: 'Roman marble copy of a portrait of Plato attributed to Silanion',
    source: {
      title: '© Marie-Lan Nguyen / Wikimedia Commons · CC BY 2.5',
      url: 'https://commons.wikimedia.org/wiki/File:Plato_Silanion_Musei_Capitolini_MC1377.png',
    },
    license: 'https://creativecommons.org/licenses/by/2.5/',
  },
  'wikidata-Q1064506': {
    src: 'charles-galton-darwin.jpg', alt: 'Bain News Service photograph of Charles Galton Darwin',
    source: {
      title: 'Bain News Service · Library of Congress, Prints & Photographs Division, LC-DIG-ggbain-39219',
      url: 'https://www.loc.gov/pictures/resource/ggbain.39219/',
    },
    license: 'https://wwws.loc.gov/rr/print/res/274_bain.html',
  },
  'wikidata-Q14277': {
    src: 'william-herschel.jpg', alt: '1785 portrait of William Herschel by Lemuel Francis Abbott',
    source: { title: 'Lemuel Francis Abbott, 1785 · National Portrait Gallery',
      url: 'https://commons.wikimedia.org/wiki/File:William_Herschel01.jpg' },
    license: 'https://creativecommons.org/publicdomain/mark/1.0/',
  },
  'wikidata-Q14278': {
    src: 'john-herschel.jpg', alt: 'Mezzotint portrait of John Herschel by W. Ward after H. W. Pickersgill',
    source: { title: 'W. Ward after H. W. Pickersgill, 1835 · Wellcome Collection',
      url: 'https://commons.wikimedia.org/wiki/File:Sir_John_Frederick_William_Herschel._Mezzotint_by_W._Ward%2C_1_Wellcome_V0002717_(cropped)-34-(brightness).jpg' },
  },
  'wikidata-Q307': {
    src: 'galileo-galilei.jpg', alt: 'Painted portrait of Galileo Galilei seated with a telescope',
    source: { title: 'Attributed to Justus Sustermans · National Maritime Museum, Caird Collection',
      url: 'https://commons.wikimedia.org/wiki/File:Galileo_Galilei_(1564-1642)_RMG_BHC2700.tiff' },
    license: 'https://creativecommons.org/publicdomain/mark/1.0/',
  },
  euclid: {
    src: 'euclid.webp', alt: 'A figure often identified as Euclid in Raphael’s The School of Athens',
    source: { title: 'Raphael · Later depiction, public domain', url: 'https://commons.wikimedia.org/wiki/File:Euclid.jpg' },
  },
  newton: {
    src: 'newton.webp', alt: 'Portrait of Isaac Newton by Godfrey Kneller',
    source: { title: 'Godfrey Kneller, 1689 · Public domain', url: 'https://commons.wikimedia.org/wiki/File:GodfreyKneller-IsaacNewton-1689.jpg' },
  },
  noether: {
    src: 'noether.webp', alt: 'Photograph of Emmy Noether around 1900',
    source: { title: 'Emmy Noether, c. 1900 · Public domain', url: 'https://commons.wikimedia.org/wiki/File:Noether.jpg' },
  },
  ramanujan: {
    src: 'ramanujan.webp', alt: 'Photograph of Srinivasa Ramanujan',
    source: { title: 'Oberwolfach Photo Collection · Retouched photograph', url: 'https://commons.wikimedia.org/wiki/File:Srinivasa_Ramanujan_Cleanup.jpg' },
  },
  mirzakhani: {
    src: 'mirzakhani.jpg', alt: 'Maryam Mirzakhani at the 2014 Fields Medal ceremony',
    source: { title: 'Florian Caullery · Video still, CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Maryam_Mirzakhani_(cropped).jpg' },
    license: 'https://creativecommons.org/licenses/by-sa/3.0/',
  },
  lovelace: {
    src: 'lovelace.webp', alt: 'Watercolor portrait of Ada Lovelace by Alfred Edward Chalon',
    source: { title: 'Alfred Edward Chalon · Public domain', url: 'https://commons.wikimedia.org/wiki/File:Ada_Lovelace_Chalon_portrait.jpg' },
  },
  euler: {
    src: 'euler.webp', alt: 'Portrait of Leonhard Euler by Jakob Emanuel Handmann',
    source: { title: 'Jakob Emanuel Handmann, 1753 · Public domain', url: 'https://commons.wikimedia.org/wiki/File:Leonhard_Euler_by_Handmann.png' },
  },
  gauss: {
    src: 'gauss.webp', alt: 'Oil portrait of Carl Friedrich Gauss by Christian Albrecht Jensen, 1840',
    source: { title: 'Christian Albrecht Jensen, 1840 · Public domain', url: 'https://commons.wikimedia.org/wiki/File:Carl_Friedrich_Gauss_1840_by_Jensen.jpg' },
    license: 'https://creativecommons.org/publicdomain/mark/1.0/',
  },
  riemann: {
    src: 'riemann.webp', alt: 'Black-and-white portrait of Bernhard Riemann, dated 1863',
    source: {
      title: 'Unidentified photographer, 1863 · Smithsonian Libraries, no known copyright restrictions',
      url: 'https://commons.wikimedia.org/wiki/File:Portrait_of_Bernhard_Riemann_(1826-1866),_Mathematician_(2551069295).jpg',
    },
  },
}
