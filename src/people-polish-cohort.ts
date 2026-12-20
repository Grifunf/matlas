import { mac } from './catalog-builders'
import { range, type Citation, type Entity, type YearRange } from './schema'

type Biography = {
  id: string
  wikidataId: string
  name: string
  aliases?: string[]
  years: YearRange
  dateRole?: 'activity'
  datePrecision?: 'debated'
  subtitle?: string
  attributionNote?: string
  branches: string[]
  context: string
  source: Citation
  appointment?: { place: string; year: number; note: string }
}

const biographies: Biography[] = [
  {
    id: 'hoene-wronski', wikidataId: 'Q331856', name: 'Józef Maria Hoene-Wroński', aliases: ['J. M. Hoene-Wronski'],
    years: [1778, 1853], branches: ['Analysis'],
    context: 'Hoene-Wroński proposed series expansions whose coefficients involved determinants later called Wronskians.',
    source: mac('Biographies/Wronski', 'Józef Hoene-Wroński'),
  },
  {
    id: 'samuel-dickstein', wikidataId: 'Q321952', name: 'Samuel Dickstein',
    years: [1851, 1939], branches: ['Algebra'],
    context: 'Dickstein worked in algebra and the history of mathematics. He helped sustain mathematical publishing in Polish and wrote a study of Hoene-Wroński.',
    source: mac('Biographies/Dickstein', 'Samuel Dickstein'),
    appointment: { place: 'warsaw', year: 1919, note: 'Dickstein became professor of mathematics at the University of Warsaw in 1919.' },
  },
  {
    id: 'jakob-rosanes', wikidataId: 'Q72988', name: 'Jakob Rosanes', aliases: ['Jacob Rosanes'],
    years: [1842, 1922], branches: ['Geometry'],
    context: 'Rosanes studied algebraic geometry and transformations of the plane, including the decomposition of plane Cremona transformations into quadratic ones.',
    source: mac('Biographies/Rosanes', 'Jakob Rosanes'),
    appointment: { place: 'wroclaw', year: 1876, note: 'Rosanes became a full professor at the University of Breslau in 1876.' },
  },
  {
    id: 'stanislaw-zaremba', wikidataId: 'Q896660', name: 'Stanisław Zaremba',
    years: [1863, 1942], branches: ['Analysis'],
    context: 'Zaremba studied partial differential equations and potential theory. He chaired the inaugural meeting of the Mathematical Society of Kraków in 1919.',
    source: mac('Biographies/Zaremba', 'Stanisław Zaremba'),
    appointment: { place: 'krakow', year: 1900, note: 'Zaremba took up a chair at the Jagiellonian University in 1900.' },
  },
  {
    id: 'kazimierz-zorawski', wikidataId: 'Q1373679', name: 'Kazimierz Żorawski',
    years: [1866, 1953], branches: ['Geometry', 'Analysis'],
    context: 'Żorawski studied differential geometry and transformations with applications to the motion of fluids. He helped organize the mathematical community in Kraków.',
    source: mac('Biographies/Zorawski', 'Kazimierz Żorawski'),
    appointment: { place: 'krakow', year: 1895, note: 'Żorawski became extraordinary professor at the Jagiellonian University in 1895.' },
  },
  {
    id: 'jan-sniadecki', wikidataId: 'Q536339', name: 'Jan Śniadecki',
    years: [1756, 1830], branches: ['Algebra'],
    context: 'Śniadecki taught mathematics and astronomy in Kraków. In 1782 he announced a planned algebra textbook and delivered a lecture on Copernicus.',
    source: { title: 'Jan Śniadecki · Polish Biographical Dictionary',
      url: 'https://www.ipsb.nina.gov.pl/a/biografia/jan-sniadecki-1756-1830-matematyk-astronom-geograf-filozof-etc' },
    appointment: { place: 'krakow', year: 1782, note: 'The marker records his documented teaching and publishing activity in Kraków in 1782.' },
  },
  {
    id: 'jan-sleszynski', wikidataId: 'Q6097897', name: 'Jan Śleszyński', aliases: ['Jan Sleszyński', 'Ivan Sleshinsky'],
    years: [1854, 1931], branches: ['Logic', 'Analysis'],
    context: 'Śleszyński taught analysis and algebra and wrote on mathematical logic and proof.',
    source: { title: 'Jan Sleszyński · Polish Biographical Dictionary',
      url: 'https://www.ipsb.nina.gov.pl/a/biografia/jan-sleszynski-1854-1931-logik-matematyk-profesor-uniwersytetow' },
    appointment: { place: 'krakow', year: 1911, note: 'Śleszyński moved to Kraków and began lecturing at the Jagiellonian University in 1911.' },
  },
  {
    id: 'bruno-abakanowicz', wikidataId: 'Q2483013', name: 'Bruno Abakanowicz',
    years: [1852, 1900], branches: ['Analysis'],
    context: 'Abakanowicz developed the integraph, a mechanical instrument that traces the integral of a curve.',
    source: { title: 'Bruno Abakanowicz · Treccani', url: 'https://www.treccani.it/enciclopedia/bruno-abakanowicz/' },
  },
  {
    id: 'zdzislaw-krygowski', wikidataId: 'Q3850336', name: 'Zdzisław Krygowski',
    years: [1872, 1955], branches: ['Analysis'],
    context: 'Krygowski published on analytic functions and expansions of hyperelliptic functions. He taught mathematics at Lwów Polytechnic and helped develop mathematics at the University of Poznań.',
    source: mac('Biographies/Krygowski', 'Zdzisław Krygowski'),
    appointment: { place: 'lviv', year: 1901, note: 'Krygowski was appointed to teach higher mathematics at the Technical University of Lwów in 1901.' },
  },
  {
    id: 'kajetan-garbinski', wikidataId: 'Q1721842', name: 'Kajetan Garbiński',
    years: [1796, 1847], branches: ['Geometry'],
    context: 'Garbiński specialized in geometry and helped organize the school that prepared students for technical education in Warsaw.',
    source: { title: 'Kajetan Garbiński · Warsaw University of Technology Museum',
      url: 'https://www.muzeum.pw.edu.pl/In-Memoriam/Poczet-Rektorow-Politechniki-Warszawskiej/Kajetan-Garbinski' },
    appointment: { place: 'warsaw', year: 1824, note: 'Garbiński became a full professor at the University of Warsaw in 1824.' },
  },
  {
    id: 'wawrzyniec-zmurko', wikidataId: 'Q7975652', name: 'Wawrzyniec Żmurko',
    years: [1824, 1889], branches: ['Analysis', 'Algebra'],
    context: 'Żmurko published on differential equations, functions and linear algebra. His 1861 textbook Matematyka presented methods related to analytic geometry.',
    source: mac('Biographies/Zmurko', 'Wawrzyniec Żmurko'),
    appointment: { place: 'lviv', year: 1851, note: 'Żmurko began teaching mathematics at Lwów Technical Academy in 1851.' },
  },
  {
    id: 'franz-mertens', wikidataId: 'Q111999', name: 'Franz Mertens', aliases: ['Franciszek Mertens'],
    years: [1840, 1927], branches: ['Number theory', 'Analysis'],
    context: 'Mertens published on analytic number theory and potential theory. He held professorships in Kraków, Graz and Vienna.',
    source: mac('Biographies/Mertens', 'Franz Mertens'),
    appointment: { place: 'krakow', year: 1865, note: 'Mertens began as extraordinary professor at the Jagiellonian University in 1865.' },
  },
  {
    id: 'ladislaus-bortkiewicz', wikidataId: 'Q836646', name: 'Ladislaus Bortkiewicz', aliases: ['Władysław Bortkiewicz', 'Ladislaus von Bortkiewicz'],
    years: [1868, 1931], branches: ['Probability'],
    context: 'Bortkiewicz studied rare-event counts and mortality tables. His 1898 study The Law of Small Numbers examined the distribution now commonly called the Poisson distribution.',
    source: mac('Biographies/Bortkiewicz', 'Ladislaus Bortkiewicz'),
    appointment: { place: 'berlin', year: 1901, note: 'Bortkiewicz joined the University of Berlin as extraordinary professor of statistics in 1901.' },
  },
  {
    id: 'jozef-puzyna', wikidataId: 'Q10968730', name: 'Józef Puzyna',
    years: [1856, 1919], branches: ['Analysis'],
    context: 'Puzyna wrote on interpolation, complex functions and analysis. He taught and later headed mathematics at the University of Lwów.',
    source: mac('Biographies/Puzyna', 'Józef Puzyna'),
    appointment: { place: 'lviv', year: 1885, note: 'Puzyna began lecturing at the University of Lwów in 1885.' },
  },
  {
    id: 'lucjan-bottcher', wikidataId: 'Q1873657', name: 'Lucjan Böttcher', aliases: ['Lucjan Emil Böttcher'],
    years: [1872, 1937], branches: ['Analysis'],
    context: 'Böttcher investigated what happens when complex functions are applied repeatedly. His work helped establish the subject now known as holomorphic dynamics.',
    source: { title: 'Małgorzata Stawiska, Lucjan Emil Böttcher and holomorphic dynamics', url: 'https://arxiv.org/abs/1307.7778' },
  },
  {
    id: 'wladyslaw-zajaczkowski', wikidataId: 'Q8041260', name: 'Władysław Zajączkowski',
    years: [1837, 1898], branches: ['Analysis'],
    context: 'Zajączkowski worked on ordinary and partial differential equations and wrote a Polish-language monograph on the subject.',
    source: { title: 'Władysław Zajączkowski and differential equations in Poland · Cracow University of Technology repository',
      url: 'https://repozytorium.biblos.pk.edu.pl/resources/30273' },
  },
  {
    id: 'julian-sochocki', wikidataId: 'Q2604093', name: 'Julian Sochocki', aliases: ['Yulian Sokhotsky'],
    years: [1842, 1927], branches: ['Analysis'],
    context: 'Sochocki studied complex functions and singular integral equations. His 1873 dissertation examined boundary properties of integrals of Cauchy type.',
    source: mac('Biographies/Sokhotsky', 'Julian Sochocki'),
    appointment: { place: 'saint-petersburg', year: 1883, note: 'Sochocki became a full professor at the University of St Petersburg in 1883.' },
  },
  {
    id: 'stanislaw-kepinski', wikidataId: 'Q42393004', name: 'Stanisław Kępiński',
    years: [1867, 1908], branches: ['Analysis'],
    context: 'Kępiński studied linear differential equations and taught mathematics at the Jagiellonian University and Lwów Polytechnic.',
    source: mac('Biographies/Krygowski', 'Krygowski and mathematics at Lwów Polytechnic'),
    appointment: { place: 'lviv', year: 1899, note: 'Kępiński succeeded Władysław Zajączkowski as chair of mathematics in 1899.' },
  },
  {
    id: 'wladyslaw-gosiewski', wikidataId: 'Q4146359', name: 'Władysław Gosiewski',
    years: [1844, 1911], branches: ['Probability'],
    context: 'Gosiewski taught mathematics and wrote Zasady rachunku prawdopodobieństwa, a work on the principles of probability.',
    source: { title: 'Władysław Gosiewski · Institute of National Remembrance',
      url: 'https://gigancinauki.pl/gn/biogramy/82489,Gosiewski-Wladyslaw.html' },
  },
  {
    id: 'jozef-czech', wikidataId: 'Q4515183', name: 'Józef Czech',
    years: [1762, 1810], branches: ['Geometry'],
    context: 'Czech taught mathematics and logic and became the first director of the Volhynian Gymnasium in Kremenets in 1805.',
    source: { title: 'Józef Czech · Sacred Heritage of Małopolska', url: 'https://sdm.upjp2.edu.pl/ludzie/jozef-czech' },
  },
  {
    id: 'ignacy-zaborowski', wikidataId: 'Q8866031', name: 'Ignacy Zaborowski',
    years: [1754, 1803], branches: ['Arithmetic'],
    context: 'Zaborowski compiled logarithm tables for use in schools. His Logarytmy dla szkół narodowych was published in 1787.',
    source: { title: 'Logarytmy dlá szkół narodowych · Warsaw University of Technology Digital Library',
      url: 'https://bcpw.bg.pw.edu.pl/dlibra/publication/291/edition/528' },
  },
  {
    id: 'teofil-zebrawski', wikidataId: 'Q4178584', name: 'Teofil Żebrawski',
    years: [1873, 1873], dateRole: 'activity', branches: ['Geometry'],
    subtitle: '1873 bibliography of Polish mathematics and physics',
    context: 'Żebrawski wrote on geometric constructions and the history of mathematics. His bibliography catalogued Polish publications in mathematics, physics and their applications.',
    source: { title: 'Mathematical publications in the Annals of the Kraków Learned Society',
      url: 'https://ojs.ejournals.eu/SHS/article/view/SHS.16.009.6152' },
  },
  {
    id: 'wladyslaw-kretkowski', wikidataId: 'Q17362206', name: 'Władysław Kretkowski',
    years: [1840, 1910], branches: ['Algebra'],
    context: 'Kretkowski studied determinants and applied them to problems in algebra, analysis and geometry.',
    source: { title: 'Władysław Kretkowski · Kwartalnik Historii Nauki i Techniki',
      url: 'https://rcin.org.pl/Content/190259/PDF/WA248_220368_P-I-1310_kwartalnik-2014-4_o.pdf#page=25' },
  },
  {
    id: 'wladyslaw-folkierski', wikidataId: 'Q3215942', name: 'Władysław Folkierski',
    years: [1841, 1904], datePrecision: 'debated', branches: ['Analysis', 'Trigonometry'],
    context: 'Folkierski wrote a Polish treatise on differential and integral calculus. He later directed teaching in the exact sciences at San Marcos University in Lima.',
    source: { title: 'Władysław Folkierski · Giganci Nauki', url: 'https://gigancinauki.pl/gn/biogramy/84290,Folkierski-Wladyslaw.html' },
    attributionNote: 'The biographical source uses 1841 for his birth. A library authority record gives 1842.',
    appointment: { place: 'paris', year: 1868, note: 'Folkierski began teaching mechanics at the Polish Higher School in Paris in 1868.' },
  },
  {
    id: 'antoni-przeborski', wikidataId: 'Q96748474', name: 'Antoni Przeborski', aliases: ['Antoni Bonifacy Przeborski'],
    years: [1871, 1941], branches: ['Analysis'],
    context: 'Przeborski wrote on the calculus of variations and on mathematical problems in classical mechanics.',
    source: { title: 'Antoni Przeborski · University of Warsaw Press',
      url: 'https://www.wuw.pl/data/include/cms/monumenta-ebook/pdf/Portrety-Uczonych-Profesorowie-UW-1915-1945-M-Z.pdf#page=137' },
  },
]

export const polishCohortPeople = biographies.map<Entity>(({ years, dateRole, datePrecision, source, appointment, ...record }) => ({
  ...record, kind: 'person', disciplines: ['mathematics'],
  dates: [{ role: dateRole ?? 'lifespan', range: range(...years), precision: datePrecision ?? (years[0] === years[1] ? 'year' : 'range'), source }],
  places: appointment ? [{
    place: appointment.place, role: 'worked', date: range(appointment.year), precision: 'city', note: appointment.note, source,
  }] : [],
  sources: [source],
}))
