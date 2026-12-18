type Spotlight = { name: string; contribution: string; significance: string }

export const spotlights: Readonly<Record<string, Spotlight>> = {
  'al-khwarizmi': { name: 'Al-Khwarizmi', contribution: 'Systematic algebra',
    significance: 'His procedures made whole classes of equations solvable by a common method.' },
  euclid: { name: 'Euclid', contribution: 'Geometry built on proofs',
    significance: 'The Elements showed how mathematical results can follow from explicitly stated assumptions.' },
  brahmagupta: { name: 'Brahmagupta', contribution: 'Arithmetic with zero',
    significance: 'His rules gave zero and negative quantities explicit roles in arithmetic.' },
  madhava: { name: 'Madhava', contribution: 'Infinite series for π',
    significance: 'Series attributed to Madhava gave the Kerala school a way to approximate π and trigonometric values.' },
  newton: { name: 'Isaac Newton', contribution: 'Calculus and motion',
    significance: 'His methods for changing quantities linked mathematical calculation with the study of motion.' },
  noether: { name: 'Emmy Noether', contribution: 'Symmetry and conservation',
    significance: 'Her theorem explains why continuous symmetries imply conservation laws.' },
  ramanujan: { name: 'Srinivasa Ramanujan', contribution: 'Partitions and infinite series',
    significance: 'His work with Hardy gave an asymptotic formula for counting the ways an integer can be partitioned.' },
  mirzakhani: { name: 'Maryam Mirzakhani', contribution: 'Geometry of curved surfaces',
    significance: 'She found ways to count closed curves and relate them to families of curved surfaces.' },
}

export function spotlight(id: string) {
  return spotlights[id] as Spotlight | undefined
}
