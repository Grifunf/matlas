import { range, type Entity } from './schema'

const kurumeWasan = {
  title: 'Wasan in the Kurume Domain · National Institute of Technology, Kurume College',
  url: 'https://www.kurume-nct.ac.jp/LIB/pdf/kiyou/kiyou33.pdf#page=11',
}
const societyHistory = {
  title: 'Founding the Indian Mathematical Society · MacTutor',
  url: 'https://mathshistory.st-andrews.ac.uk/Extras/Founding_Indian_Math_Soc/',
}
const karve = {
  title: 'Raghunath Dhondo Karve · Marathi Vishwakosh',
  url: 'https://vishwakosh.marathi.gov.in/16852/',
}
const societyPresidents = {
  title: 'Indian Mathematical Society and its presidents · MacTutor',
  url: 'https://mathshistory.st-andrews.ac.uk/Societies/Indian/',
}
const paranjpye = {
  title: 'R. P. Paranjpye · Indian Mathematical Society',
  url: 'https://indianmathsoc.org/pdf/Paranjapye.pdf',
}
const honda = {
  title: 'Honda Toshiaki · Dictionnaire historique du Japon',
  url: 'https://www.persee.fr/doc/dhjap_0000-0000_1982_dic_8_1_894_t1_0056_0000_3',
}
const hondaContext = {
  title: 'Honda Toshiaki · Kotobank biographical dictionaries',
  url: 'https://kotobank.jp/word/本多利明-135132',
}
const sakabe = {
  title: 'Kōhan Sakabe and spherical trigonometry · Journal of History of Science, Japan',
  url: 'https://www.jstage.jst.go.jp/article/jhsj/34/193/34_10/_article/-char/en',
}
const kurushima = {
  title: 'Kinai Kurushima · Chiba University mathematics',
  url: 'https://www.math.s.chiba-u.ac.jp/~kitazume/kinai.html',
}
const fujita = {
  title: 'Mathematical tablets · National Diet Library',
  url: 'https://www.ndl.go.jp/math/e/s1/c5.html',
}
const takahashi = {
  title: 'Takahashi Yoshitoki · Dictionnaire historique du Japon',
  url: 'https://www.persee.fr/doc/dhjap_0000-0000_1993_dic_19_1_947_t1_0030_0000_2',
}
const yamaji = {
  title: 'Yamaji Nushizumi · Kotobank biographical dictionaries',
  url: 'https://kotobank.jp/word/山路主住-144116',
}
const chakravartyTalk = {
  title: 'Aloka Chakravarty, 2020 presentation · American Statistical Association',
  url: 'https://ww2.amstat.org/meetings/biop/2020/onlineprogram/ViewPresentation.cfm?file=301209.pdf',
}
const sastriTranslation = {
  title: 'Translation of the Surya Siddhanta · Royal Museums Greenwich',
  url: 'https://www.rmg.co.uk/collections/library/rmgl-119745',
}
const ziauddin = {
  title: 'Sir Ziauddin Ahmad · Ziauddin University',
  url: 'https://zu.edu.pk/sir-dr-ziauddin-ahmad/',
}
const dvivedi = {
  title: 'A historical perspective on Indian astronomy · Indian Journal of History of Science',
  url: 'https://insa.nic.in/writereaddata/UpLoadedFiles/IJHS/Vol54_3_2019__Art01.pdf',
}
const fourVertex = {
  title: 'The Four Vertex Theorem and Its Converse · DeTurck et al.',
  url: 'https://arxiv.org/abs/math/0609268',
}
const varman = {
  title: 'The Kerala School of Astronomy and Mathematics · M. D. Srinivas',
  url: 'https://iks.iitgn.ac.in/wp-content/uploads/2016/02/Kerala-School-of-Astronomy-and-Mathematics-MD-Srinivas-2012.pdf',
}
const sengupta = {
  title: 'Ancient Indian Chronology · University of North Bengal repository',
  url: 'https://ir.nbu.ac.in/items/c157c551-9f5e-4691-b86b-bb22f32e56ac',
}

const biographies: Omit<Entity, 'kind' | 'disciplines'>[] = [
  {
    id: 'honda-toshiaki', name: 'Honda Toshiaki', wikidataId: 'Q3139962',
    branches: ['Arithmetic'],
    dates: [{ role: 'lifespan', range: range(1744, 1821), precision: 'debated', source: honda }],
    places: [],
    context: 'Honda studied mathematics and astronomy in Edo and opened a school there. He also wrote on trade and state policy.',
    attributionNote: 'The historical dictionary gives 1744 as his birth year. Other biographical dictionaries give 1743.',
    sources: [honda, hondaContext],
  },
  {
    id: 'arima-yoriyuki', name: 'Arima Yoriyuki', wikidataId: 'Q3135437',
    branches: ['Geometry'],
    dates: [{ role: 'lifespan', range: range(1714, 1783), precision: 'range', source: kurumeWasan }],
    places: [],
    context: 'Arima studied wasan while governing the Kurume domain. His 1767 Shūki Sanpō collected problems and solutions on topics including arithmetic, circles and the volumes of solids.',
    sources: [kurumeWasan],
  },
  {
    id: 'sakabe-kohan', name: 'Sakabe Kōhan', wikidataId: 'Q7402732',
    branches: ['Trigonometry'],
    dates: [{ role: 'lifespan', range: range(1759, 1824), precision: 'range', source: sakabe }],
    places: [],
    context: 'Sakabe drew on Chinese astronomical and mathematical texts to develop spherical trigonometry and apply it to navigation.',
    sources: [sakabe],
  },
  {
    id: 'kurushima-kinai', name: 'Kurushima Kinai', wikidataId: 'Q3915605',
    branches: ['Number theory'],
    dates: [{ role: 'event', range: range(1757), precision: 'year', source: kurushima }],
    places: [],
    subtitle: 'Death recorded in 1757',
    context: 'Kurushima was an Edo-period wasan scholar. One of his surviving problems counts the integers up to a given number that are relatively prime to it.',
    attributionNote: 'His birth year is unknown.',
    sources: [kurushima],
  },
  {
    id: 'fujita-sadasuke', name: 'Fujita Sadasuke', wikidataId: 'Q5507492',
    branches: ['Geometry'],
    dates: [{ role: 'lifespan', range: range(1734, 1807), precision: 'range', source: fujita }],
    places: [],
    context: 'Fujita collected problems from sangaku, mathematical tablets displayed at shrines and temples. His Shinpeki Sanpō appeared in 1789 and recorded problems by his pupils.',
    sources: [fujita],
  },
  {
    id: 'takahashi-yoshitoki', name: 'Takahashi Yoshitoki', wikidataId: 'Q11671571',
    branches: ['Trigonometry'],
    dates: [{ role: 'lifespan', range: range(1764, 1804), precision: 'range', source: takahashi }],
    places: [],
    context: 'Takahashi and Shigetomi Hazama developed the Kansei calendar, combining astronomical observations and mathematical methods with techniques drawn from Western astronomy.',
    sources: [takahashi, {
      title: 'Treatise on the Kansei Calendar · National Astronomical Observatory of Japan',
      url: 'https://www.nao.ac.jp/en/gallery/weekly/2014/20140528-observatory.html',
    }],
  },
  {
    id: 'yamaji-nushizumi', name: 'Yamaji Nushizumi', wikidataId: 'Q11470954',
    branches: ['Arithmetic'],
    dates: [{ role: 'lifespan', range: range(1704, 1772), precision: 'debated', source: yamaji }],
    places: [],
    context: 'Yamaji investigated repeating decimals and taught mathematics and astronomy in the Seki school. Ajima Naonobu studied with him.',
    attributionNote: 'Reference works differ between 1772 and 1773 when dating his death.',
    sources: [yamaji, {
      title: 'Naonobu Ajima · MacTutor',
      url: 'https://mathshistory.st-andrews.ac.uk/Biographies/Ajima/',
    }],
  },
  {
    id: 'aloka-chakravarty', name: 'Aloka Chakravarty', wikidataId: 'Q107488106',
    branches: ['Probability'],
    dates: [{ role: 'activity', range: range(2020), precision: 'year', source: chakravartyTalk }],
    places: [],
    subtitle: '2020 American Statistical Association presentation',
    context: 'Chakravarty works in biostatistics, including clinical-trial methods and quantitative safety evaluation in drug development.',
    sources: [chakravartyTalk, {
      title: 'Aloka Chakravarty biography · FDA',
      url: 'https://www.fda.gov/media/163680/download#page=19',
    }],
  },
  {
    id: 'bapudeva-sastri', name: 'Bapudeva Sastri', wikidataId: 'Q4857748', aliases: ['Bapu Deva Sastri'],
    branches: ['Trigonometry'],
    dates: [{ role: 'activity', range: range(1861), precision: 'year', source: sastriTranslation }],
    places: [],
    subtitle: '1861 English translation of the Surya Siddhanta',
    context: 'Bapudeva taught at the Sanskrit College in Banaras and wrote textbooks combining Indian and European treatments of arithmetic, algebra and trigonometry.',
    sources: [sastriTranslation, {
      title: 'Regional languages and the teaching of arithmetic · Pustakālaya',
      url: 'https://pustakalaya-org.github.io/vol11_ganita/chapter13_beyond_sanskrit.html',
    }],
  },
  {
    id: 'ziauddin-ahmad', name: 'Ziauddin Ahmad', wikidataId: 'Q8071382',
    branches: [],
    dates: [{ role: 'activity', range: range(1901), precision: 'year', source: ziauddin }],
    places: [],
    subtitle: '1901 doctorate in mathematics at Allahabad',
    context: 'Ahmad taught mathematics at the Muhammadan Anglo-Oriental College and later served as vice-chancellor of Aligarh Muslim University.',
    sources: [ziauddin],
  },
  {
    id: 'rp-paranjpye', name: 'R. P. Paranjpye', wikidataId: 'Q7273900', aliases: ['Raghunath Purushottam Paranjpye', 'R. P. Paranjpe'],
    branches: [],
    dates: [{ role: 'lifespan', range: range(1876, 1966), precision: 'range', source: paranjpye }],
    places: [{ place: 'pune', role: 'worked', date: range(1902), precision: 'city', source: paranjpye,
      note: 'In 1902 Paranjpye took up a mathematics professorship at Fergusson College.' }],
    context: 'Paranjpye taught mathematics at Fergusson College and became the first librarian of the Indian Mathematical Society in 1907.',
    sources: [paranjpye, societyHistory],
  },
  {
    id: 'ramaswamy-aiyer', name: 'V. Ramaswamy Aiyer', wikidataId: 'Q7906208', aliases: ['V. Ramaswami Aiyar'],
    branches: ['Geometry'],
    dates: [{ role: 'lifespan', range: range(1871, 1936), precision: 'range', source: societyHistory }],
    places: [{ place: 'bengaluru', role: 'worked', date: range(1894), precision: 'city', source: societyHistory,
      note: 'Aiyer recalled teaching mathematics at Central College in Bangalore in 1894.' }],
    context: 'Aiyer taught mathematics, took an interest in geometry and organized the group that became the Indian Mathematical Society in 1907.',
    sources: [societyHistory],
  },
  {
    id: 'mt-naraniengar', name: 'M. T. Naraniengar', wikidataId: 'Q15997002', aliases: ['M. T. Narayana Aiyangar'],
    branches: ['Geometry'],
    dates: [{ role: 'activity', range: range(1907), precision: 'year', source: societyHistory }],
    places: [{ place: 'bengaluru', role: 'worked', date: range(1907), precision: 'city', source: societyHistory,
      note: 'The 1907 founding account identifies Naraniengar as professor of mathematics at Central College.' }],
    subtitle: '1907 founding of the Indian Mathematical Society',
    context: 'Naraniengar taught mathematics in Bangalore. He and V. Ramaswamy Aiyer shared an interest in geometry and served as joint secretaries when the Indian Mathematical Society was formed.',
    sources: [societyHistory],
  },
  {
    id: 'sudhakara-dvivedi', name: 'Sudhakara Dvivedi', wikidataId: 'Q7633752', aliases: ['Sudhākara Dvivedin'],
    branches: [],
    dates: [{ role: 'activity', range: range(1892), precision: 'year', source: dvivedi }],
    places: [],
    subtitle: '1892 publication of Gaṇakataraṅgiṇī',
    context: 'Dvivedi edited Sanskrit mathematical and astronomical texts and wrote Gaṇakataraṅgiṇī, a collection of biographies of Indian astronomers and mathematicians.',
    sources: [dvivedi],
  },
  {
    id: 'syamadas-mukhopadhyaya', name: 'Syamadas Mukhopadhyaya', wikidataId: 'Q7659452',
    branches: ['Geometry'],
    dates: [{ role: 'activity', range: range(1909), precision: 'year', source: fourVertex }],
    places: [],
    subtitle: '1909 proof for strictly convex curves',
    context: 'Mukhopadhyaya proved the four-vertex theorem for strictly convex plane curves. The result gives at least four local extrema of curvature for those curves, with circles treated separately.',
    sources: [fourVertex],
  },
  {
    id: 'sankara-varman', name: 'Sankara Varman', wikidataId: 'Q7418643',
    branches: ['Geometry'],
    dates: [{ role: 'activity', range: range(1819), precision: 'year', source: varman }],
    places: [],
    subtitle: '1819 composition of the Sadratnamala',
    context: 'Sankara Varman’s Sadratnamala records methods for approximating the circumference of a circle in the Kerala mathematical tradition.',
    sources: [varman],
  },
  {
    id: 'prabodh-chandra-sengupta', name: 'Prabodh Chandra Sengupta', wikidataId: 'Q7237274',
    branches: [],
    dates: [{ role: 'activity', range: range(1947), precision: 'year', source: sengupta }],
    places: [],
    subtitle: '1947 publication of Ancient Indian Chronology',
    context: 'Sengupta studied Indian mathematical astronomy. His Ancient Indian Chronology uses historical astronomical methods to examine chronological evidence.',
    sources: [sengupta],
  },
  {
    id: 'r-ramachandra-rao', name: 'R. Ramachandra Rao', wikidataId: 'Q7273950',
    branches: [],
    dates: [{ role: 'activity', range: range(1907), precision: 'year', source: societyHistory }],
    places: [],
    subtitle: '1907 founding member of the Indian Mathematical Society',
    context: 'Rao helped establish the Indian Mathematical Society and its library. He later supported Srinivasa Ramanujan and tried to arrange a scholarship for him.',
    sources: [societyHistory, { title: 'Srinivasa Ramanujan · MacTutor', url: 'https://mathshistory.st-andrews.ac.uk/Biographies/Ramanujan/' }],
  },
  {
    id: 'raghunath-dhondo-karve', name: 'Raghunath Dhondo Karve', wikidataId: 'Q7283013',
    branches: [],
    dates: [{ role: 'lifespan', range: range(1882, 1953), precision: 'range', source: karve }],
    places: [{ place: 'pune', role: 'worked', date: range(1921), precision: 'city', source: karve,
      note: 'Karve taught mathematics at Deccan College in Pune in 1921.' }],
    context: 'Karve earned a master’s degree in mathematics and taught the subject at several Indian colleges, including Elphinstone College in Mumbai and Deccan College in Pune.',
    sources: [karve],
  },
  {
    id: 'hoon-balakram', name: 'Hoon Balakram', wikidataId: 'Q15989820', aliases: ['H. Balakram'],
    branches: [],
    dates: [{ role: 'activity', range: range(1921, 1926), precision: 'range', source: societyPresidents }],
    places: [],
    subtitle: '1921–1926 presidency of the Indian Mathematical Society',
    context: 'Balakram served as president of the Indian Mathematical Society from 1921 to 1926, following A. C. L. Wilkinson.',
    sources: [societyPresidents],
  },
]

export const wikimediaCohortPeople: Entity[] = biographies.map(record => ({
  ...record, kind: 'person', disciplines: ['mathematics'],
}))
