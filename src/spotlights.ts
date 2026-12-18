type Spotlight = { name: string; contribution: string; image?: string; credit?: { alt: string; title: string; url: string } }

export const spotlights: Readonly<Record<string, Spotlight>> = {
  'al-khwarizmi': { name: 'Al-Khwarizmi', contribution: 'A systematic method for algebra', image: 'al-jabr.jpg' },
  euclid: { name: 'Euclid', contribution: 'Geometry built on proofs' },
  brahmagupta: { name: 'Brahmagupta', contribution: 'Arithmetic with zero' },
  madhava: { name: 'Madhava', contribution: 'Infinite series for π' },
  newton: { name: 'Isaac Newton', contribution: 'Calculus and motion', image: 'newton.webp',
    credit: { alt: 'Portrait of Isaac Newton by Godfrey Kneller', title: 'Godfrey Kneller, 1689 · Public domain', url: 'https://commons.wikimedia.org/wiki/File:GodfreyKneller-IsaacNewton-1689.jpg' } },
  noether: { name: 'Emmy Noether', contribution: 'Symmetry and conservation', image: 'noether.webp',
    credit: { alt: 'Photograph of Emmy Noether around 1900', title: 'Emmy Noether, c. 1900 · Public domain', url: 'https://commons.wikimedia.org/wiki/File:Noether.jpg' } },
  ramanujan: { name: 'Srinivasa Ramanujan', contribution: 'Partitions and infinite series' },
  mirzakhani: { name: 'Maryam Mirzakhani', contribution: 'Geometry of curved surfaces' },
}

export function spotlight(id: string) {
  return spotlights[id] as Spotlight | undefined
}
