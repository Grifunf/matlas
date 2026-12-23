import { mac, person } from './catalog-builders'
import { range, type Entity } from './schema'

const aidaBiography = mac('Biographies/Aida', 'Aida Yasuaki')
const prasadBiography = {
  title: 'Ganesh Prasad · Indian Mathematical Society',
  url: 'https://indianmathsoc.org/pdf/Ganesh-Prasad.pdf',
}
const mukherjeeTimeline = {
  title: 'Asutosh Mukherjee timeline · Asutosh Memorial Institute',
  url: 'https://asutoshmemorial.org/timeline/',
}
const ramaswamyProgram = {
  title: 'Integrable systems program · ICTS',
  url: 'https://www.icts.res.in/program/integrability2018',
}
const ramaswamyAbstract = {
  title: 'Control of fluid motion · ICTS',
  url: 'https://www.icts.res.in/program/integrability2018/title-and-abstract',
}
const bokilBiography = {
  title: 'Vrushali A. Bokil · Oregon State University',
  url: 'https://science.oregonstate.edu/directory/vrushali-a-bokil',
}

export const reviewedPeople: Entity[] = [
  {
    id: 'plato', wikidataId: 'Q859', name: 'Plato',
    kind: 'person', disciplines: ['mathematics'], branches: ['Geometry'],
    dates: [{
      role: 'lifespan', range: range(-428, -347), precision: 'circa',
      note: 'Common estimates give 428 or 427 BCE for his birth and 348 or 347 BCE for his death.',
      source: { title: 'Plato · Internet Encyclopedia of Philosophy', url: 'https://iep.utm.edu/plato/' },
    }],
    places: [{
      place: 'athens', role: 'worked', date: range(-387, -347), precision: 'city',
      note: 'Athens represents his work at the Academy. Its founding is conventionally dated to about 387 BCE.',
      source: mac('Biographies/Plato', 'Plato'),
    }],
    subtitle: 'Athenian philosopher and founder of the Academy',
    context: 'Plato founded the Academy in Athens, where mathematics was studied alongside philosophy. In the Republic he discusses arithmetic and geometry as preparation for philosophical inquiry. The Timaeus uses regular solids in an account of the physical world.',
    significance: 'His dialogues show how mathematical reasoning and geometry became part of the philosophical study of knowledge and nature in classical Athens.',
    attributionNote: 'The dates of his life and the founding of the Academy are approximate.',
    sources: [
      mac('Biographies/Plato', 'Plato'),
      { title: 'Plato · Internet Encyclopedia of Philosophy', url: 'https://iep.utm.edu/plato/' },
      { title: 'Plato’s Timaeus · Stanford Encyclopedia of Philosophy', url: 'https://plato.stanford.edu/entries/plato-timaeus/' },
    ],
  },
  {
    ...person(['seki-takakazu', 'Seki Takakazu', 1642, 1708, '', 'Algebra', 'Seki',
      'Seki published solutions to fifteen problems in Hatsubi Sanpo and developed algebraic methods that subsequent wasan scholars studied and extended.', true]),
    wikidataId: 'Q470531', aliases: ['Seki Kōwa', 'Takakazu Seki'],
    attributionNote: 'The estimated birth year is uncertain. His death is documented in 1708.',
    sources: [mac('Biographies/Seki', 'Seki Takakazu'), {
      title: 'Seki Takakazu and his disciples · National Diet Library',
      url: 'https://www.ndl.go.jp/math/e/s1/2.html',
    }],
  },
  {
    ...person(['ajima-naonobu', 'Ajima Naonobu', 1732, 1798, '', 'Geometry', 'Ajima',
      'In the Seki school of Edo, Ajima refined yenri, a method for finding circular areas. He divided the chord of an arc into small equal segments to calculate the area of a circular segment. He also developed a method to find the volume shared by two intersecting cylinders. His students copied and circulated his mathematical manuscripts.']),
    wikidataId: 'Q412791', aliases: ['Naonobu Ajima'],
    subtitle: 'Area and volume methods in the wasan tradition.',
    significance: 'His area and volume calculations show how the wasan tradition developed techniques comparable to definite and double integration.',
  },
  {
    ...person(['aida-yasuaki', 'Aida Yasuaki', 1747, 1817, '', 'Geometry', 'Aida',
      'Aida wrote on geometry and continued fractions. His Sampo Tensi Shinan set out problems and formulas for figures including ellipses and spheres.']),
    wikidataId: 'Q403863', aliases: ['Yasuaki Aida'],
    places: [{ place: 'tokyo', role: 'worked', date: range(1769), precision: 'city', source: aidaBiography,
      note: 'Edo, now Tokyo, marks his 1769 move and work for the shogunate on river control and irrigation.' }],
  },
  {
    id: 'ashutosh-mukherjee', wikidataId: 'Q4806139', name: 'Ashutosh Mukherjee', aliases: ['Asutosh Mookerjee', 'Asutosh Mukherjee'],
    kind: 'person', disciplines: ['mathematics'], branches: ['Geometry'],
    dates: [{ role: 'lifespan', range: range(1864, 1924), precision: 'range', source: mukherjeeTimeline }],
    places: [{ place: 'kolkata', role: 'worked', date: range(1887), precision: 'city', source: mukherjeeTimeline,
      note: 'Calcutta marks his 1887 appointment as honorary professor of mathematics.' }],
    context: 'Mukherjee published on the geometry of conics and became the founding president of the Calcutta Mathematical Society.',
    sources: [mukherjeeTimeline, {
      title: 'Article on the geometry of conics · Nature, 1888',
      url: 'https://www.nature.com/articles/038173a0',
    }],
  },
  {
    id: 'ganesh-prasad', wikidataId: 'Q5520849', name: 'Ganesh Prasad',
    kind: 'person', disciplines: ['mathematics'], branches: ['Analysis'],
    dates: [{ role: 'lifespan', range: range(1876, 1935), precision: 'range', source: prasadBiography }],
    places: [{ place: 'kolkata', role: 'worked', date: range(1923, 1935), precision: 'city', source: prasadBiography,
      note: 'The marker shows his tenure as Hardinge Professor of Mathematics in Calcutta.' }],
    context: 'Prasad worked on potential theory, Fourier series and real functions. His teaching and organization helped establish research communities in Banaras and Calcutta.',
    sources: [prasadBiography],
  },
  {
    id: 'mythily-ramaswamy', wikidataId: 'Q57584454', name: 'Mythily Ramaswamy',
    kind: 'person', disciplines: ['mathematics'], branches: ['Analysis'],
    dates: [{ role: 'activity', range: range(2018), precision: 'year', source: ramaswamyAbstract }],
    places: [{ place: 'bengaluru', role: 'event', date: range(2018), precision: 'city', source: ramaswamyProgram,
      note: 'The International Centre for Theoretical Sciences hosted her 2018 talk on control of fluid motion.' }],
    subtitle: '2018 talk on control of fluid motion',
    context: 'Ramaswamy studies partial differential equations, control theory and fluid flow.',
    sources: [{
      title: 'Mythily Ramaswamy · ICTS',
      url: 'https://www.icts.res.in/people/mythily-r',
    }],
  },
  {
    id: 'vrushali-bokil', wikidataId: 'Q102259931', name: 'Vrushali Bokil', aliases: ['Vrushali A. Bokil', 'Vrushali Avinash Bokil'],
    kind: 'person', disciplines: ['mathematics'], branches: ['Analysis'],
    dates: [{ role: 'activity', range: range(2006), precision: 'year', source: bokilBiography }],
    places: [{ place: 'corvallis', role: 'worked', date: range(2006), precision: 'city', source: bokilBiography,
      note: 'The marker records her appointment in the mathematics department at Oregon State University.' }],
    subtitle: 'Joined Oregon State University in 2006',
    context: 'Bokil studies numerical methods for wave propagation and mathematical models in ecology.',
    sources: [bokilBiography, {
      title: 'Department of Mathematics · Oregon State University',
      url: 'https://math.oregonstate.edu/',
    }],
  },
]
