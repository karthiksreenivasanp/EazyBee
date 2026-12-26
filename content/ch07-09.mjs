// Chapters 7–9 (Term 2). Facts checked against NCERT Curiosity (Class 6). Wording is original.
export default [
{
  id: 'c7', no: 7, n: 'Hot or Not', full: 'Temperature and its Measurement', term: 2, month: 'October', art: 'thermo',
  sections: [
    { id: 'c7s1', title: 'Feel the heat', book: '7.1–7.2 Hot, cold and temperature', art: 'thermo',
      lesson: [
        'Touch can fool us. Put one hand in warm water and one in cold, then both in normal water. They feel different!',
        'Temperature tells us how hot or cold something is.',
        'Scales: Celsius, °C; Fahrenheit, °F; and Kelvin, K. The SI unit is the kelvin.'
      ],
      check: { q: 'What is the SI unit of temperature?', keys: ['kelvin', 'k'] },
      quiz: [
        { t: 'tf', q: 'Our sense of touch always tells temperature correctly.', a: false, why: 'Touch can be fooled; we need a thermometer.' },
        { t: 'fill', q: 'The SI unit of temperature is ___.', o: ['kelvin', 'Celsius', 'metre'], a: 'kelvin', why: 'Kelvin, written K.' },
        { t: 'match', q: 'Match the symbol.', pairs: [['Celsius', '°C'], ['Fahrenheit', '°F'], ['Kelvin', 'K']], why: 'Kelvin has no degree sign.' },
        { t: 'mcq', q: 'Temperature tells us…', o: ['How hot or cold', 'How long', 'How heavy'], a: 0, why: 'Hotness or coldness.' }
      ],
      cards: [
        { q: 'Temperature tells us…?', a: 'How hot or cold', keys: ['hot', 'cold'], art: 'thermo' },
        { q: 'SI unit of temperature?', a: 'Kelvin', keys: ['kelvin'], art: 'thermo' },
        { q: 'Device to measure temperature?', a: 'Thermometer', keys: ['thermometer'], art: 'thermo' }
      ] },
    { id: 'c7s2', title: 'Body check', book: '7.3.1 Clinical thermometer', art: 'thermo',
      lesson: [
        'A clinical thermometer measures body temperature.',
        'Normal body temperature is about 37.0 °C, or 98.6 °F.',
        'Digital clinical thermometers run on batteries and show the number on a screen.',
        'Ask an adult to help you follow the instructions for that thermometer. Clean it before and after use.'
      ],
      check: { q: 'What is normal human body temperature in Celsius?', keys: ['37', 'thirty seven', 'thirty-seven'] },
      quiz: [
        { t: 'mcq', q: 'Normal human body temperature is about…', o: ['37.0 °C', '98.6 °C', '27.0 °C'], a: 0, why: '37.0 °C = 98.6 °F.' },
        { t: 'mcq', q: '37 °C is the same as…', o: ['98.6 °F', '97.4 °F', '98.4 °F'], a: 0, why: 'Same temperature, two scales.' },
        { t: 'tf', q: 'A clinical thermometer should be cleaned before and after use.', a: true, why: 'Hygiene keeps germs away.' },
        { t: 'mcq', q: 'Vaishnavi’s temperature reads 40.0 °C. She has…', o: ['Fever', 'Normal temperature', 'Very low temperature'], a: 0, why: 'A body temperature of 40 °C is high. Normal body temperature can vary a little around 37 °C.' }
      ],
      cards: [
        { q: 'Thermometer for the body?', a: 'Clinical thermometer', keys: ['clinical'], art: 'thermo' },
        { q: 'Normal body temperature (°F)?', a: '98.6 °F', keys: ['98.6', '98 point 6', 'ninety eight'], art: 'thermo' },
        { q: 'Normal body temperature (°C)?', a: '37 °C', keys: ['37', 'thirty seven'], art: 'thermo' }
      ] },
    { id: 'c7s3', title: 'Lab & weather', book: '7.3.2–7.3.3 Laboratory thermometer, air temperature', art: 'thermo',
      lesson: [
        'A laboratory thermometer usually reads from –10 °C to 110 °C.',
        'Keep it upright and read it while the bulb is still in the water.',
        'Keep your eye level with the top of the liquid column.',
        'It is not used for the body because it is hard to read without taking it out.'
      ],
      check: { q: 'Should you read a laboratory thermometer while it is still in the water?', keys: ['yes', 'still in', 'in the water', 'inside'] },
      quiz: [
        { t: 'mcq', q: 'Range of a laboratory thermometer is usually…', o: ['–10 °C to 110 °C', '35 °C to 42 °C', '10 °C to 100 °C'], a: 0, why: 'Wide range for lab work.' },
        { t: 'tf', q: 'We take the lab thermometer out of water before reading.', a: false, why: 'Read it while the bulb is immersed.' },
        { t: 'ar', A: 'A lab thermometer is not used for body temperature.', R: 'Its reading changes as soon as it is taken out.', a: 0, why: 'Both true; the reason explains it.' },
        { t: 'fill', q: 'Eye should be ___ with the top of the liquid.', o: ['level', 'above', 'below'], a: 'level', why: 'Avoids a wrong reading.' }
      ],
      cards: [
        { q: 'Lab thermometer range?', a: '–10 °C to 110 °C', keys: ['110', 'minus 10', '-10'], art: 'thermo' },
        { q: 'Read it in or out of water?', a: 'In the water', keys: ['in', 'inside', 'immersed'], art: 'thermo' },
        { q: 'Why not use it for body temperature?', a: 'Reading drops once taken out', keys: ['drop', 'change', 'taken out', 'falls'], art: 'thermo' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: 'Hotness or coldness is measured by…', o: ['Temperature', 'Length', 'Mass'], a: 0, why: 'Temperature.' },
    { t: 'mcq', marks: 1, q: 'To measure 22.5 °C you need a thermometer that…', o: ['Includes 22.5 °C in its range', 'Starts at 35 °C', 'Has no markings'], a: 0, why: 'A clinical one starts near 35 °C, too high.' },
    { t: 'ar', marks: 1, A: 'Ice-cold water cannot be measured with a clinical thermometer.', R: 'Its range is roughly 35 °C to 42 °C.', a: 0, why: 'Both true; ice water is below its range.' },
    { t: 'order', marks: 2, q: 'Reading a lab thermometer (2 marks).', steps: ['Keep the bulb in the water, upright', 'Read with eye level to the liquid top'], why: 'Immerse, then read at eye level.' },
    { t: 'order', marks: 3, q: 'Using a clinical thermometer (3 marks).', steps: ['Follow the instructions to clean it', 'Ask an adult to help measure as directed', 'Read the result and clean it again'], why: 'Clean, measure, clean.' },
    { t: 'case', marks: 2, passage: 'Day 1 at 7 pm: 40.0 °C. Day 3 at 4 pm: 37.0 °C.',
      parts: [
        { q: 'Highest temperature recorded?', o: ['40.0 °C', '37.0 °C', '38.0 °C'], a: 0 },
        { q: 'On which day did it return to normal?', o: ['Day 3', 'Day 1', 'Never'], a: 0 }
      ], why: 'The final reading is close to the average body temperature of 37 °C.' }
  ]
},
{
  id: 'c8', no: 8, n: 'Water Trip', full: 'A Journey through States of Water', term: 2, month: 'October', art: 'cloud',
  sections: [
    { id: 'c8s1', title: 'Vanishing water', book: '8.1–8.3 Evaporation, condensation, states', art: 'waterGlass',
      lesson: [
        'Wet clothes dry because water turns into vapour. That is evaporation.',
        'A cold glass gets drops outside because vapour turns back into water. That is condensation.',
        'Water has three states: solid ice, liquid water and gaseous vapour.'
      ],
      check: { q: 'Water vapour turning back into liquid is called what?', keys: ['condensation', 'condense'] },
      quiz: [
        { t: 'mcq', q: 'Condensation is…', o: ['Vapour turning into liquid', 'Water turning into vapour', 'Ice melting'], a: 0, why: 'Vapour cools into droplets.' },
        { t: 'fill', q: 'Wet clothes dry by ___.', o: ['evaporation', 'condensation', 'freezing'], a: 'evaporation', why: 'Water becomes vapour.' },
        { t: 'pic', q: 'Tap the solid state of water.', o: [['ice', 'Ice'], ['waterGlass', 'Water'], ['cloud', 'Vapour']], a: 0, why: 'Ice is solid water.' },
        { t: 'tf', q: 'Drops on the outside of a cold glass come from inside the glass.', a: false, why: 'They come from vapour in the air condensing.' }
      ],
      cards: [
        { q: 'Water → vapour is…?', a: 'Evaporation', keys: ['evaporation', 'evaporate'], art: 'sun' },
        { q: 'Vapour → water is…?', a: 'Condensation', keys: ['condensation', 'condense'], art: 'waterGlass' },
        { q: 'Three states of water?', a: 'Solid, liquid, gas', keys: ['solid', 'liquid', 'gas'], art: 'ice' }
      ] },
    { id: 'c8s2', title: 'Melt & freeze', book: '8.4–8.6 Changing states, faster evaporation, cooling', art: 'ice',
      lesson: [
        'Solid to liquid is melting. Liquid to solid is freezing.',
        'Evaporation is faster with more surface area, more wind, more heat and less humidity.',
        'Humidity is the amount of water vapour in the air.',
        'Evaporation cools: sweat cools us, and a surahi keeps water cool.'
      ],
      check: { q: 'Why does water in a clay surahi stay cool?', keys: ['evaporat', 'cool'] },
      quiz: [
        { t: 'match', q: 'Match the change.', pairs: [['Ice → water', 'Melting'], ['Water → ice', 'Freezing'], ['Water → vapour', 'Evaporation']], why: 'Names of state changes.' },
        { t: 'mcq', q: 'Clothes dry fastest on a…', o: ['Sunny, windy day', 'Humid, still day', 'Cold, rainy day'], a: 0, why: 'Heat and wind speed up evaporation.' },
        { t: 'ar', A: 'We feel cool when sweat dries.', R: 'Evaporation causes cooling.', a: 0, why: 'Both true; R explains A.' },
        { t: 'fill', q: 'Water vapour in air is called ___.', o: ['humidity', 'lustre', 'volume'], a: 'humidity', why: 'High humidity slows evaporation.' }
      ],
      cards: [
        { q: 'Solid → liquid?', a: 'Melting', keys: ['melting', 'melt'], art: 'ice' },
        { q: 'Amount of vapour in air?', a: 'Humidity', keys: ['humidity'], art: 'cloud' },
        { q: 'Evaporation causes…?', a: 'Cooling', keys: ['cooling', 'cool'], art: 'waterGlass' }
      ] },
    { id: 'c8s3', title: 'Cloud to rain', book: '8.7 Clouds, rain and the water cycle', art: 'cloud',
      lesson: [
        'Water vapour rises and cools high up.',
        'It condenses into tiny droplets that form clouds.',
        'Droplets join, grow heavy and fall as rain, hail or snow.',
        'This circulation of water between Earth and air is the water cycle.'
      ],
      check: { q: 'What do we call water moving between Earth and air again and again?', keys: ['water cycle', 'cycle'] },
      quiz: [
        { t: 'order', q: 'Order the water cycle.', steps: ['Water evaporates', 'Vapour cools and condenses', 'Clouds form', 'Rain falls'], why: 'Evaporate → condense → cloud → rain.' },
        { t: 'mcq', q: 'Clouds are made of…', o: ['Tiny water droplets', 'Smoke', 'Cotton'], a: 0, why: 'Condensed vapour.' },
        { t: 'tf', q: 'Snow and hail are also forms of precipitation from clouds.', a: true, why: 'Rain, hail and snow all fall from clouds.' },
        { t: 'fill', q: 'The ___ cycle moves water around Earth.', o: ['water', 'life', 'food'], a: 'water', why: 'Water cycle.' }
      ],
      cards: [
        { q: 'Clouds are tiny…?', a: 'Water droplets', keys: ['droplet', 'droplets', 'water'], art: 'cloud' },
        { q: 'Circulation of water is the…?', a: 'Water cycle', keys: ['water cycle', 'cycle'], art: 'cloud' },
        { q: 'Heavy droplets fall as…?', a: 'Rain, hail or snow', keys: ['rain', 'hail', 'snow'], art: 'cloud' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: 'Which uses evaporation the most?', o: ['Painting with water colours', 'Drawing with crayons', 'Pencil sketch'], a: 0, why: 'Water colours dry by evaporation.' },
    { t: 'mcq', marks: 1, q: 'Space near natural grass feels cooler than plastic grass because…', o: ['Water evaporates from real grass', 'Plastic is green', 'Grass is soft'], a: 0, why: 'Evaporation cools.' },
    { t: 'ar', marks: 1, A: 'A fan helps dry wet clothes.', R: 'Moving air speeds up evaporation.', a: 0, why: 'Both true; R explains A.' },
    { t: 'order', marks: 2, q: 'Cool a hot two-wheeler seat (2 marks).', steps: ['Sprinkle a little water on it', 'The water evaporates and cools the seat'], why: 'Evaporation cools.' },
    { t: 'order', marks: 3, q: 'How do clouds form? (3 marks)', steps: ['Water evaporates and rises', 'Vapour cools high up', 'It condenses into tiny droplets: clouds'], why: 'Three steps.' },
    { t: 'case', marks: 2, passage: 'Drain sludge is left in heaps for 3–4 days before it is moved to a field.',
      parts: [
        { q: 'During these days, water leaves the sludge by…', o: ['Evaporation', 'Condensation', 'Freezing'], a: 0 },
        { q: 'This makes the sludge…', o: ['Lighter to transport', 'Heavier', 'Wetter'], a: 0 }
      ], why: 'Less water = less weight and easier handling.' }
  ]
},
{
  id: 'c9', no: 9, n: 'Sort It Out', full: 'Methods of Separation in Everyday Life', term: 2, month: 'November', art: 'sieve',
  sections: [
    { id: 'c9s1', title: 'Hands, beat, blow', book: 'Handpicking, threshing, winnowing', art: 'hand',
      lesson: [
        'Handpicking: pick out stones or husk by hand, using differences in size, colour and shape.',
        'Threshing: beat stalks to free the grains.',
        'Winnowing: let wind blow away light husk while heavy grains fall.'
      ],
      check: { q: 'Which method uses wind to separate husk from grain?', keys: ['winnowing', 'winnow'] },
      quiz: [
        { t: 'match', q: 'Match the method.', pairs: [['Remove stones from rice', 'Handpicking'], ['Beat stalks for grain', 'Threshing'], ['Blow away husk', 'Winnowing']], why: 'Hand, beat, wind.' },
        { t: 'mcq', q: 'Handpicking serves the purpose of…', o: ['Sorting', 'Filtration', 'Evaporation'], a: 0, why: 'Picking out by hand = sorting.' },
        { t: 'tf', q: 'Puffed rice and rice grains can be separated by threshing.', a: false, why: 'Threshing frees grain from stalks; use winnowing or handpicking.' },
        { t: 'fill', q: 'Winnowing separates ___ husk from heavier grain.', o: ['lighter', 'heavier', 'wet'], a: 'lighter', why: 'Wind carries light husk away.' }
      ],
      cards: [
        { q: 'Beating stalks to get grain?', a: 'Threshing', keys: ['threshing', 'thresh'], art: 'hand' },
        { q: 'Separating husk by wind?', a: 'Winnowing', keys: ['winnowing', 'winnow'], art: 'hand' },
        { q: 'Picking stones by hand?', a: 'Handpicking', keys: ['handpicking', 'hand picking'], art: 'hand' }
      ] },
    { id: 'c9s2', title: 'Sieve & settle', book: 'Sieving, sedimentation, decantation, filtration', art: 'sieve',
      lesson: [
        'Sieving: a sieve separates particles of different sizes.',
        'Sedimentation: heavy, insoluble bits settle at the bottom.',
        'Decantation: tilt the vessel to pour off the liquid on top.',
        'Filtration: a filter with tiny pores holds back insoluble solids.'
      ],
      check: { q: 'Pouring off water by tilting the vessel is called what?', keys: ['decantation', 'decant'] },
      quiz: [
        { t: 'order', q: 'Clean muddy water.', steps: ['Let mud settle (sedimentation)', 'Pour off the top (decantation)', 'Filter it (filtration)'], why: 'Settle, pour, filter.' },
        { t: 'mcq', q: 'Filtration mainly depends on…', o: ['Pore size', 'Temperature', 'Air'], a: 0, why: 'Tiny pores trap particles.' },
        { t: 'match', q: 'Pick the method.', pairs: [['Gram flour + black gram', 'Sieving'], ['Chalk powder + water', 'Filtration'], ['Oil + water', 'Decantation']], why: 'Size, insoluble solid, layers.' },
        { t: 'tf', q: 'Sieving separates rice flour from water.', a: false, why: 'Sieving is for solids of different sizes.' }
      ],
      cards: [
        { q: 'Heavy bits settling down?', a: 'Sedimentation', keys: ['sedimentation'], art: 'waterGlass' },
        { q: 'Tilting to pour liquid off?', a: 'Decantation', keys: ['decantation', 'decant'], art: 'waterGlass' },
        { q: 'Filter traps solids by…?', a: 'Pore size', keys: ['pore', 'pores', 'holes'], art: 'sieve' }
      ] },
    { id: 'c9s3', title: 'Heat, churn, pull', book: 'Evaporation, churning, magnetic separation', art: 'magnet',
      lesson: [
        'Evaporation: heat salt water; water leaves, salt stays.',
        'Churning: stir curd hard to get butter.',
        'Magnetic separation: a magnet pulls iron out of a mixture.'
      ],
      check: { q: 'How do we separate iron powder from sawdust?', keys: ['magnet', 'magnetic'] },
      quiz: [
        { t: 'mcq', q: 'Salt from sea water is obtained by…', o: ['Evaporation', 'Churning', 'Sieving'], a: 0, why: 'Sun evaporates water, salt is left.' },
        { t: 'mcq', q: 'Churning separates…', o: ['Cream or butter from milk or curd', 'Sand from water', 'Oil from water'], a: 0, why: 'Churning extracts butter.' },
        { t: 'fill', q: 'Iron powder + sawdust: use a ___.', o: ['magnet', 'sieve', 'filter'], a: 'magnet', why: 'Iron is magnetic; sawdust is not.' },
        { t: 'ar', A: 'Salt can be got from salt solution kept in the Sun.', R: 'Water evaporates, leaving salt.', a: 0, why: 'Both true; R explains A.' }
      ],
      cards: [
        { q: 'Getting butter from curd?', a: 'Churning', keys: ['churning', 'churn'], art: 'hand' },
        { q: 'Getting salt from salt water?', a: 'Evaporation', keys: ['evaporation', 'evaporate'], art: 'sun' },
        { q: 'Separating iron with a magnet?', a: 'Magnetic separation', keys: ['magnetic', 'magnet'], art: 'magnet' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: 'Masks work like…', o: ['Filtration', 'Churning', 'Threshing'], a: 0, why: 'They filter out tiny particles.' },
    { t: 'mcq', marks: 1, q: 'Nasal hair is like…', o: ['A filter', 'A magnet', 'A thermometer'], a: 0, why: 'It traps dust.' },
    { t: 'ar', marks: 1, A: 'Handpicking is used when the unwanted part is small in amount.', R: 'Handpicking is slow for large amounts.', a: 0, why: 'Both true; R explains A.' },
    { t: 'order', marks: 2, q: 'Decantation instead of filtration (2 marks).', steps: ['When solid particles are heavy and settle fast', 'So the liquid can simply be poured off'], why: 'Heavy, settled solids.' },
    { t: 'order', marks: 3, q: 'Separate potatoes, salt and sawdust (3 marks).', steps: ['Handpick the potatoes', 'Add water, filter out sawdust', 'Evaporate the water to get salt'], why: 'Size, insolubility, solubility.' },
    { t: 'case', marks: 2, passage: 'Leela finds muddy pond water. She lets it stand, filters it through a cloth, then boils it.',
      parts: [
        { q: 'Letting it stand allows…', o: ['Sedimentation', 'Churning', 'Winnowing'], a: 0 },
        { q: 'Boiling the water…', o: ['Kills germs', 'Adds mud', 'Makes it salty'], a: 0 }
      ], why: 'Settle, filter, boil: safe water.' }
  ]
}
];
