// Chapters 10–12 (Term 2). Facts checked against NCERT Curiosity (Class 6). Wording is original.
export default [
{
  id: 'c10', no: 10, n: 'Alive!', full: 'Living Creatures: Exploring their Characteristics', term: 2, month: 'December', art: 'frog',
  sections: [
    { id: 'c10s1', title: 'Living or not?', book: '10.1 Living and non-living', art: 'seed',
      lesson: [
        'Living things move, eat, grow, breathe, excrete, respond, reproduce and die.',
        'Removing waste from the body is excretion. Sweat is one example.',
        'Anything that makes a living thing respond is a stimulus, like a touch or light.',
        'If something lacks these features, it is non-living.'
      ],
      check: { q: 'Removing waste from the body is called what?', keys: ['excretion', 'excrete'] },
      quiz: [
        { t: 'mcq', q: 'Which is NOT a feature of living things?', o: ['Made of wood', 'Growth', 'Breathing'], a: 0, why: 'A wooden log does not grow or breathe.' },
        { t: 'fill', q: 'Something that makes us respond is a ___.', o: ['stimulus', 'habitat', 'pole'], a: 'stimulus', why: 'Like touching a hot cup.' },
        { t: 'tf', q: 'Plants do not show any movement.', a: false, why: 'Plants move parts, like leaves turning to light.' },
        { t: 'ar', A: 'A wooden log is non-living.', R: 'It does not grow, breathe or reproduce.', a: 0, why: 'Both true; R explains A.' }
      ],
      cards: [
        { q: 'Removing body waste is…?', a: 'Excretion', keys: ['excretion'], art: 'seed' },
        { q: 'Something that triggers a response?', a: 'Stimulus', keys: ['stimulus'], art: 'seed' },
        { q: 'Name two features of living things.', a: 'Grow, breathe, eat, move…', keys: ['grow', 'breathe', 'eat', 'move', 'reproduce', 'excrete', 'respond'], art: 'frog' }
      ] },
    { id: 'c10s2', title: 'Seed to plant', book: '10.2–10.4 Germination, growth, plant life cycle', art: 'seed',
      lesson: [
        'A seed has an outer seed coat.',
        'It germinates when it gets water, air and the right light or dark.',
        'Roots grow downwards; shoots grow upwards.',
        'Seed, seedling, plant, flowers, new seeds: that is the plant life cycle.'
      ],
      check: { q: 'Name one thing a seed needs to germinate.', keys: ['water', 'air', 'light', 'dark', 'temperature'] },
      quiz: [
        { t: 'order', q: 'Order the plant life cycle.', steps: ['Seed', 'Seedling', 'Young plant', 'Flowering plant with seeds'], why: 'And the new seeds start again.' },
        { t: 'mcq', q: 'During germination, roots grow…', o: ['Downwards', 'Upwards', 'Sideways only'], a: 0, why: 'Roots go down, shoots go up.' },
        { t: 'fill', q: 'The outer covering of a seed is the seed ___.', o: ['coat', 'leaf', 'root'], a: 'coat', why: 'It protects the seed.' },
        { t: 'ar', A: 'Grains are stored dry.', R: 'Seeds need water to germinate.', a: 0, why: 'Both true; keeping them dry stops sprouting.' }
      ],
      cards: [
        { q: 'Seed sprouting is called…?', a: 'Germination', keys: ['germination', 'germinate'], art: 'seed' },
        { q: 'Seeds need water, air and…?', a: 'Right light or dark', keys: ['light', 'dark', 'temperature'], art: 'seed' },
        { q: 'Shoots grow which way?', a: 'Upwards', keys: ['up', 'upward', 'upwards'], art: 'seed' }
      ] },
    { id: 'c10s3', title: 'Bug & frog life', book: '10.5 Life cycles of mosquito and frog', art: 'frog',
      lesson: [
        'A mosquito goes: egg, larva, pupa, adult. Larvae and pupae live in water.',
        'A frog goes: eggs, tadpole, froglet, adult.',
        'A jelly-like cluster of frog eggs is called spawn.',
        'A tadpole has a tail to swim. It disappears in the adult frog.'
      ],
      check: { q: 'What comes after the egg in a frog’s life?', keys: ['tadpole', 'tadpoles'] },
      quiz: [
        { t: 'order', q: 'Mosquito life cycle.', steps: ['Egg', 'Larva', 'Pupa', 'Adult'], why: 'Four stages.' },
        { t: 'order', q: 'Frog life cycle.', steps: ['Eggs', 'Tadpole', 'Froglet', 'Adult frog'], why: 'Body shape changes a lot.' },
        { t: 'fill', q: 'A cluster of frog eggs is ___.', o: ['spawn', 'pupa', 'larva'], a: 'spawn', why: 'Jelly-like egg mass.' },
        { t: 'mcq', q: 'A tadpole’s tail helps it to…', o: ['Swim', 'Fly', 'Dig'], a: 0, why: 'Tadpoles live in water.' }
      ],
      cards: [
        { q: 'Mosquito stages?', a: 'Egg, larva, pupa, adult', keys: ['larva', 'pupa'], art: 'frog' },
        { q: 'Frog stage after tadpole?', a: 'Froglet', keys: ['froglet'], art: 'frog' },
        { q: 'Frog egg cluster?', a: 'Spawn', keys: ['spawn'], art: 'frog' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: 'Which stage of a mosquito lives in water?', o: ['Larva', 'Adult', 'None'], a: 0, why: 'Larvae and pupae live in water.' },
    { t: 'mcq', marks: 1, q: 'A pot is kept on its side. After a week the shoot bends…', o: ['Upwards', 'Downwards', 'Not at all'], a: 0, why: 'Shoots grow up; roots grow down.' },
    { t: 'ar', marks: 1, A: 'Mosquito larvae can be stopped by removing stagnant water.', R: 'Mosquito larvae live in water.', a: 0, why: 'Both true; R explains A.' },
    { t: 'order', marks: 2, q: 'Test if seeds need water (2 marks).', steps: ['Keep seeds on dry cotton and on wet cotton', 'Only the wet ones germinate'], why: 'Change one condition only.' },
    { t: 'order', marks: 3, q: 'How does a frog change in its life? (3 marks)', steps: ['Egg hatches into a tadpole with a tail', 'Tadpole grows legs and becomes a froglet', 'Tail disappears in the adult frog'], why: 'Shape and habitat change.' },
    { t: 'case', marks: 2, passage: 'Charan says a wooden log is non-living because it cannot move. Charu says it is living because wood comes from trees.',
      parts: [
        { q: 'The log is…', o: ['Non-living now', 'Living', 'A seed'], a: 0 },
        { q: 'Best reason:', o: ['It cannot grow, breathe or reproduce', 'It is brown', 'It is heavy'], a: 0 }
      ], why: 'Movement alone is not the test; all life features matter.' }
  ]
},
{
  id: 'c11', no: 11, n: 'Earth’s Gifts', full: 'Nature’s Treasures', term: 2, month: 'January', art: 'tree',
  sections: [
    { id: 'c11s1', title: 'Air & water', book: '11.1–11.2 Air and water', art: 'cloud',
      lesson: [
        'Air is all around us. We breathe it, and plants use it.',
        'Moving air is wind. It runs windmills and helps seeds travel.',
        'Water is precious. Rainwater harvesting saves rain for later use.',
        'Old step-wells like Bawadi and Vav were built to store water.'
      ],
      check: { q: 'What do we call moving air?', keys: ['wind'] },
      quiz: [
        { t: 'fill', q: 'Moving air is called ___.', o: ['wind', 'cloud', 'soil'], a: 'wind', why: 'Wind can turn windmills.' },
        { t: 'mcq', q: 'Collecting rain for later use is…', o: ['Rainwater harvesting', 'Threshing', 'Churning'], a: 0, why: 'Saves water for dry days.' },
        { t: 'tf', q: 'Air is a renewable resource.', a: true, why: 'Nature keeps renewing it.' },
        { t: 'mcq', q: 'Which activity is possible because of air?', o: ['Flying a kite', 'Reading', 'Sleeping'], a: 0, why: 'Wind lifts the kite.' }
      ],
      cards: [
        { q: 'Moving air?', a: 'Wind', keys: ['wind'], art: 'cloud' },
        { q: 'Saving rain for later?', a: 'Rainwater harvesting', keys: ['harvesting', 'rainwater'], art: 'waterGlass' },
        { q: 'Is air renewable?', a: 'Yes', keys: ['yes', 'renewable'], art: 'cloud' }
      ] },
    { id: 'c11s2', title: 'Sun, forest, soil', book: '11.3–11.5 Sun, forests, soil, rocks, minerals', art: 'tree',
      lesson: [
        'The Sun gives light and heat. Solar cookers and panels use it.',
        'Forests give wood, fruits, medicines and homes for animals.',
        'Soil forms very slowly as rocks break down. Earthworms loosen it.',
        'Cutting trees lets rain wash away soil.'
      ],
      check: { q: 'Why does cutting many trees harm the soil?', keys: ['wash', 'erosion', 'eroded', 'roots', 'blown'] },
      quiz: [
        { t: 'mcq', q: 'A solar cooker uses…', o: ['Sun’s energy', 'Coal', 'Petrol'], a: 0, why: 'It traps sunlight to cook.' },
        { t: 'tf', q: 'Earthworms help loosen the soil.', a: true, why: 'They are natural soil turners.' },
        { t: 'ar', A: 'It is hard to regrow forests quickly.', R: 'Trees take many years to grow.', a: 0, why: 'Both true; R explains A.' },
        { t: 'mcq', q: 'One drawback of solar cooking:', o: ['Needs sunshine', 'Makes smoke', 'Costs fuel daily'], a: 0, why: 'Cloudy days are a problem.' }
      ],
      cards: [
        { q: 'Cooker that uses sunlight?', a: 'Solar cooker', keys: ['solar'], art: 'sun' },
        { q: 'Natural soil turners?', a: 'Earthworms', keys: ['earthworm', 'earthworms', 'worm'], art: 'tree' },
        { q: 'Two things forests give us?', a: 'Wood, fruit, medicine, homes', keys: ['wood', 'fruit', 'medicine', 'home', 'oxygen', 'food'], art: 'tree' }
      ] },
    { id: 'c11s3', title: 'Use it wisely', book: '11.6–11.8 Fossil fuels, renewable or not', art: 'coal',
      lesson: [
        'Coal, petroleum and natural gas are fossil fuels.',
        'They formed from remains of plants and tiny organisms buried for millions of years.',
        'Renewable resources renew within a reasonable time: air, water, forests.',
        'Non-renewable ones run out: coal, petroleum, natural gas, minerals. Use them wisely!'
      ],
      check: { q: 'Is coal renewable or non-renewable?', keys: ['non renewable', 'non-renewable', 'nonrenewable'] },
      quiz: [
        { t: 'match', q: 'Sort the resource.', pairs: [['Coal', 'Non-renewable'], ['Water', 'Renewable'], ['Natural gas', 'Non-renewable']], why: 'Fossil fuels run out.' },
        { t: 'mcq', q: 'Fuel used in scooters?', o: ['Petrol', 'Kerosene', 'LPG'], a: 0, why: 'Most two-wheelers run on petrol.' },
        { t: 'tf', q: 'Machines are a resource found in nature.', a: false, why: 'They are human-made resources.' },
        { t: 'fill', q: 'Petroleum is ___ because it takes millions of years to form.', o: ['non-renewable', 'renewable', 'soluble'], a: 'non-renewable', why: 'It cannot be replaced quickly.' }
      ],
      cards: [
        { q: 'Three fossil fuels?', a: 'Coal, petroleum, natural gas', keys: ['coal', 'petroleum', 'gas', 'petrol'], art: 'coal' },
        { q: 'Resources made by people are…?', a: 'Human-made resources', keys: ['human made', 'human-made', 'man made'], art: 'coal' },
        { q: 'Is water renewable?', a: 'Yes', keys: ['yes', 'renewable'], art: 'waterGlass' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: 'Which is renewable?', o: ['Water', 'Coal', 'Petrol'], a: 0, why: 'Water is renewed by the water cycle.' },
    { t: 'mcq', marks: 1, q: 'Solar panels, a gas stove and a windmill. No sunlight for a week stops…', o: ['Solar electricity', 'The gas stove', 'The windmill'], a: 0, why: 'Solar panels need sunlight.' },
    { t: 'ar', marks: 1, A: 'Natural gas is non-renewable.', R: 'It is a fossil fuel formed over millions of years.', a: 0, why: 'Both true; R explains A.' },
    { t: 'order', marks: 2, q: 'Two ways people pollute air (2 marks).', steps: ['Burning fuels in vehicles and factories', 'Burning waste or crop stubble'], why: 'Smoke and gases.' },
    { t: 'order', marks: 3, q: 'Increase green cover in your area (3 marks).', steps: ['Plant trees with friends', 'Water and protect young plants', 'Stop needless cutting of trees'], why: 'Plant, protect, prevent.' },
    { t: 'case', marks: 2, passage: 'Trees are cut for industries and housing. Soon the soil nearby gets washed away by rain.',
      parts: [
        { q: 'Soil washes away because…', o: ['No roots hold it', 'It is too heavy', 'Rain is warm'], a: 0 },
        { q: 'A good action is…', o: ['Plant new trees', 'Cut more trees', 'Burn leaves'], a: 0 }
      ], why: 'Roots bind soil.' }
  ]
},
{
  id: 'c12', no: 12, n: 'Sky High', full: 'Beyond Earth', term: 2, month: 'February', art: 'star',
  sections: [
    { id: 'c12s1', title: 'Star patterns', book: '12.1–12.2 Stars, constellations, night sky', art: 'star',
      lesson: [
        'Groups of stars that seem to form patterns are constellations.',
        'Orion looks like a hunter. Sirius, the brightest star in the night sky, is near it.',
        'The Big Dipper is called Saptarishi in India.',
        'The Pole Star, Dhruva tara, stays nearly still in the north. It shows north!'
      ],
      check: { q: 'Which star helps us find north?', keys: ['pole star', 'pole', 'dhruva', 'north star'] },
      quiz: [
        { t: 'mcq', q: 'The brightest star in the night sky is…', o: ['Sirius', 'Pole Star', 'The Moon'], a: 0, why: 'Sirius outshines the Pole Star.' },
        { t: 'fill', q: 'Star patterns are called ___.', o: ['constellations', 'planets', 'comets'], a: 'constellations', why: 'Like Orion.' },
        { t: 'match', q: 'Match the Indian name.', pairs: [['Big Dipper', 'Saptarishi'], ['Pole Star', 'Dhruva tara'], ['Milky Way', 'Akash Ganga']], why: 'Old Indian sky names.' },
        { t: 'tf', q: 'The Pole Star appears to move a lot during the night.', a: false, why: 'It stays nearly still in the north.' }
      ],
      cards: [
        { q: 'Star patterns are…?', a: 'Constellations', keys: ['constellation', 'constellations'], art: 'star' },
        { q: 'Star that shows north?', a: 'Pole Star', keys: ['pole star', 'dhruva', 'pole'], art: 'star' },
        { q: 'Brightest night star?', a: 'Sirius', keys: ['sirius', 'serious'], art: 'star' }
      ] },
    { id: 'c12s2', title: 'Sun’s family', book: '12.3 The Solar System', art: 'planet',
      lesson: [
        'The Sun is a star. It gives heat and light.',
        'Eight planets go around it: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.',
        'Earth revolves around the Sun in about a year, and spins once in about 24 hours.',
        'The Moon is Earth’s natural satellite. Asteroids lie between Mars and Jupiter; comets have long tails.'
      ],
      check: { q: 'Which planet is called the Red Planet?', keys: ['mars'] },
      quiz: [
        { t: 'order', q: 'Planets from the Sun.', steps: ['Mercury', 'Venus', 'Earth', 'Mars'], why: 'The four inner planets.' },
        { t: 'match', q: 'Match it.', pairs: [['Satellite of Earth', 'Moon'], ['Red planet', 'Mars'], ['Evening star', 'Venus']], why: 'Mars looks red; Venus shines at dusk.' },
        { t: 'mcq', q: 'Which is NOT in our Solar System?', o: ['Sirius', 'Comets', 'Asteroids'], a: 0, why: 'Sirius is a faraway star.' },
        { t: 'fill', q: 'The asteroid belt lies between Mars and ___.', o: ['Jupiter', 'Earth', 'Venus'], a: 'Jupiter', why: 'Rocky bits orbit there.' }
      ],
      cards: [
        { q: 'Red planet?', a: 'Mars', keys: ['mars'], art: 'planet' },
        { q: 'Earth’s natural satellite?', a: 'Moon', keys: ['moon'], art: 'moon' },
        { q: 'Objects with long tails?', a: 'Comets', keys: ['comet', 'comets'], art: 'star' }
      ] },
    { id: 'c12s3', title: 'Galaxy home', book: '12.4–12.5 Milky Way and the Universe', art: 'galaxy',
      lesson: [
        'On a dark night, a faint band of light crosses the sky. That is the Milky Way.',
        'It is our home galaxy, called Akash Ganga in India.',
        'A galaxy has millions to billions of stars. The Solar System is a tiny part of it.',
        'The Universe holds countless galaxies!'
      ],
      check: { q: 'What is the name of our home galaxy?', keys: ['milky way', 'akash ganga', 'akashganga'] },
      quiz: [
        { t: 'fill', q: 'Our galaxy is the ___ Way.', o: ['Milky', 'Silky', 'Starry'], a: 'Milky', why: 'Also called Akash Ganga.' },
        { t: 'mcq', q: 'A galaxy has…', o: ['Millions to billions of stars', 'One star', 'Only planets'], a: 0, why: 'Huge star systems.' },
        { t: 'tf', q: 'Our Solar System is part of the Milky Way.', a: true, why: 'It sits inside our galaxy.' },
        { t: 'ar', A: 'We do not see stars in the daytime.', R: 'Sunlight is so bright that it hides them.', a: 0, why: 'Both true; R explains A.' }
      ],
      cards: [
        { q: 'Our home galaxy?', a: 'Milky Way', keys: ['milky way', 'milky', 'akash ganga'], art: 'galaxy' },
        { q: 'Indian name for Milky Way?', a: 'Akash Ganga', keys: ['akash ganga', 'akash', 'ganga'], art: 'galaxy' },
        { q: 'Why no stars by day?', a: 'Sunlight hides them', keys: ['sun', 'bright', 'sunlight'], art: 'sun' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: 'Which is not a planet of the Sun?', o: ['Pluto', 'Jupiter', 'Neptune'], a: 0, why: 'Pluto is not counted among the eight planets.' },
    { t: 'mcq', marks: 1, q: 'The Moon goes around the Earth in about…', o: ['27 days', '1 year', '24 hours'], a: 0, why: 'Nearly 27 days.' },
    { t: 'ar', marks: 1, A: 'The Pole Star helps find north.', R: 'It appears nearly stationary in the northern sky.', a: 0, why: 'Both true; R explains A.' },
    { t: 'order', marks: 2, q: 'Riddle (2 marks): M, A, R, S spells…', steps: ['The letters make MARS', 'Mars is the Red Planet'], why: 'Solve, then identify.' },
    { t: 'order', marks: 3, q: 'What makes up the Solar System? (3 marks)', steps: ['The Sun at the centre', 'Eight planets and their moons', 'Asteroids, comets and smaller objects'], why: 'Three parts.' },
    { t: 'case', marks: 2, passage: 'You watch the Big Dipper every 3 hours. It seems to turn around one star that hardly moves.',
      parts: [
        { q: 'The star that hardly moves is the…', o: ['Pole Star', 'Sirius', 'Sun'], a: 0 },
        { q: 'It lies in which direction?', o: ['North', 'South', 'East'], a: 0 }
      ], why: 'Stars seem to circle the Pole Star.' }
  ]
}
];
