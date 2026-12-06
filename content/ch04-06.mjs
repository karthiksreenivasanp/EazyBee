// Chapters 4–6 (Term 1). Facts checked against NCERT Curiosity (Class 6). Wording is original.
export default [
{
  id: 'c4', no: 4, n: 'Magnet Magic', full: 'Exploring Magnets', term: 1, month: 'July', art: 'magnet',
  sections: [
    { id: 'c4s1', title: 'Stick or not?', book: '4.1 Magnetic and non-magnetic materials', art: 'clip',
      lesson: [
        'Long ago, people found natural magnets called lodestones.',
        'Materials pulled by a magnet, like iron, are magnetic materials.',
        'Wood, plastic, rubber and paper are not pulled. They are non-magnetic.'
      ],
      check: { q: 'Is an iron nail magnetic or non-magnetic?', keys: ['magnetic'], not: ['non magnetic', 'non-magnetic', 'nonmagnetic'] },
      quiz: [
        { t: 'mcq', q: 'Which one will a magnet pull?', o: ['Iron nail', 'Rubber band', 'Paper'], a: 0, why: 'Iron is a magnetic material.' },
        { t: 'fill', q: 'Natural magnets are called ___.', o: ['lodestones', 'compasses', 'poles'], a: 'lodestones', why: 'Lodestones were the first magnets people used.' },
        { t: 'tf', q: 'Plastic is a magnetic material.', a: false, why: 'A magnet does not attract plastic.' },
        { t: 'match', q: 'Sort them.', pairs: [['Iron pin', 'Magnetic'], ['Wooden scale', 'Non-magnetic'], ['Steel clip', 'Magnetic']], why: 'Iron and steel are attracted; wood is not.' }
      ],
      cards: [
        { q: 'Materials pulled by a magnet are…?', a: 'Magnetic materials', keys: ['magnetic'], art: 'clip' },
        { q: 'Natural magnets are called…?', a: 'Lodestones', keys: ['lodestone', 'lodestones', 'lode stone'], art: 'magnet' },
        { q: 'Is wood magnetic?', a: 'No, non-magnetic', keys: ['no', 'non magnetic', 'non-magnetic'], art: 'clip' }
      ] },
    { id: 'c4s2', title: 'Poles & north', book: '4.2–4.3 Poles and finding directions', art: 'compass',
      lesson: [
        'Iron filings stick most at the two ends of a magnet. These ends are its poles.',
        'Every magnet has a North pole and a South pole. Break it, and each piece still has two poles!',
        'A freely hanging magnet always rests north–south.',
        'A compass uses this to show directions.'
      ],
      check: { q: 'How many poles does every magnet have?', keys: ['two', '2', 'pair'] },
      quiz: [
        { t: 'tf', q: 'Iron filings stick mostly to the middle of a bar magnet.', a: false, why: 'They stick most at the poles, near the ends.' },
        { t: 'mcq', q: 'A freely suspended magnet rests along…', o: ['North–south', 'East–west', 'Any direction'], a: 0, why: 'It always settles north–south.' },
        { t: 'tf', q: 'Breaking a magnet gives a single pole.', a: false, why: 'Poles always come in pairs.' },
        { t: 'fill', q: 'A ___ needle shows the north–south direction.', o: ['compass', 'sewing', 'clock'], a: 'compass', why: 'A compass needle is a tiny magnet.' }
      ],
      cards: [
        { q: 'Where do iron filings stick most?', a: 'At the poles (ends)', keys: ['pole', 'poles', 'end', 'ends'], art: 'magnet' },
        { q: 'A hanging magnet points which way?', a: 'North–south', keys: ['north south', 'north', 'south'], art: 'compass' },
        { q: 'Can a single pole exist?', a: 'No, poles come in pairs', keys: ['no', 'pair', 'never'], art: 'magnet' }
      ] },
    { id: 'c4s3', title: 'Push & pull', book: '4.4–4.5 Attraction and repulsion', art: 'magnet',
      lesson: [
        'Bring two magnets close.',
        'Like poles push away: North–North or South–South repel.',
        'Unlike poles pull together: North–South attract.',
        'Only repulsion proves something is a magnet. Iron is also attracted, but never pushed!'
      ],
      check: { q: 'What happens when two North poles come close?', keys: ['repel', 'push', 'away', 'repulsion'] },
      quiz: [
        { t: 'match', q: 'What happens?', pairs: [['N – N', 'Repel'], ['S – N', 'Attract'], ['S – S', 'Repel']], why: 'Like poles repel, unlike poles attract.' },
        { t: 'fill', q: 'Unlike poles ___ each other.', o: ['attract', 'repel', 'ignore'], a: 'attract', why: 'Opposites attract.' },
        { t: 'ar', A: 'Repulsion is the sure test of a magnet.', R: 'Iron filings stick most at the poles.', a: 1, why: 'Both true, but R does not explain A. Repulsion is the sure test because only two magnets can push apart.' },
        { t: 'mcq', q: 'Ring magnet X floats above Y. Why?', o: ['Like poles face each other', 'Unlike poles face each other', 'X is plastic'], a: 0, why: 'Like poles repel, so X stays up.' }
      ],
      cards: [
        { q: 'Like poles…?', a: 'Repel', keys: ['repel', 'push'], art: 'magnet' },
        { q: 'Unlike poles…?', a: 'Attract', keys: ['attract', 'pull'], art: 'magnet' },
        { q: 'Sure test to find a magnet?', a: 'Repulsion', keys: ['repulsion', 'repel'], art: 'compass' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: 'A magnet always has…', o: ['Two poles', 'One pole', 'No poles'], a: 0, why: 'Poles exist in pairs.' },
    { t: 'mcq', marks: 1, q: 'Rolling a bar magnet in steel clips: most clips stick at…', o: ['Both ends', 'The middle', 'Nowhere'], a: 0, why: 'Attraction is strongest at the poles.' },
    { t: 'ar', marks: 1, A: 'A compass needle points north–south.', R: 'The needle is a small magnet.', a: 0, why: 'Both true, and the reason explains it.' },
    { t: 'order', marks: 2, q: 'Mechanic’s screws keep falling (2 marks).', steps: ['Rub the screwdriver tip with a magnet', 'It becomes a magnet and holds steel screws'], why: 'Make the screwdriver magnetic.' },
    { t: 'order', marks: 3, q: 'Find the North pole of an unmarked magnet with no other magnet (3 marks).', steps: ['Hang the magnet freely by a thread', 'Let it come to rest north–south', 'The end pointing north is its North pole'], why: 'A freely suspended magnet points north–south.' },
    { t: 'case', marks: 2, passage: 'Reshma has three identical bars. Two are magnets, one is plain iron.',
      parts: [
        { q: 'How can she spot the magnets?', o: ['Find the pair that repels', 'Find the heaviest', 'Paint them'], a: 0 },
        { q: 'Plain iron will…', o: ['Only be attracted', 'Repel a magnet', 'Do nothing'], a: 0 }
      ], why: 'Only two magnets can push each other away.' }
  ]
},
{
  id: 'c5', no: 5, n: 'Measure & Move', full: 'Measurement of Length and Motion', term: 1, month: 'August', art: 'ruler',
  sections: [
    { id: 'c5s1', title: 'Standard units', book: '5.1–5.2 How to measure; standard units', art: 'ruler',
      lesson: [
        'Handspans differ from person to person, so they are not reliable.',
        'The world uses standard SI units. The SI unit of length is the metre, m.',
        '1 kilometre is 1000 metres. 1 metre is 100 centimetres. 1 centimetre is 10 millimetres.'
      ],
      check: { q: 'What is the SI unit of length?', keys: ['metre', 'meter', 'metres', 'meters', 'm'] },
      quiz: [
        { t: 'mcq', q: 'Which is NOT a standard unit?', o: ['Handspan', 'Metre', 'Centimetre'], a: 0, why: 'Handspans differ between people.' },
        { t: 'fill', q: '1 km = ___ m', o: ['1000', '100', '10'], a: '1000', why: 'Kilo means thousand.' },
        { t: 'match', q: 'Best unit to measure…', pairs: [['Delhi to Lucknow', 'Kilometre'], ['Thickness of a coin', 'Millimetre'], ['Length of an eraser', 'Centimetre']], why: 'Pick a unit that fits the size.' },
        { t: 'mcq', q: '1.5 km is how many metres?', o: ['1500 m', '150 m', '15 m'], a: 0, why: '1.5 × 1000 = 1500.' }
      ],
      cards: [
        { q: 'SI unit of length?', a: 'Metre', keys: ['metre', 'meter'], art: 'ruler' },
        { q: '1 metre = how many centimetres?', a: '100', keys: ['100', 'hundred'], art: 'ruler' },
        { q: '1 cm = how many mm?', a: '10', keys: ['10', 'ten'], art: 'ruler' }
      ] },
    { id: 'c5s2', title: 'Measure right', book: '5.3–5.4 Correct way; curved lines', art: 'ruler',
      lesson: [
        'Place the scale along the object.',
        'Keep your eye straight above the mark, not from the side.',
        'If the zero mark is broken, start from a full mark and subtract.',
        'For a curved line, lay a thread along it, then measure the thread.'
      ],
      check: { q: 'How do we measure a curved line?', keys: ['thread', 'string', 'rope'] },
      quiz: [
        { t: 'mcq', q: 'Where should your eye be when reading a scale?', o: ['Straight above the mark', 'From the side', 'Far away'], a: 0, why: 'Looking from the side gives a wrong reading.' },
        { t: 'mcq', q: 'Scale starts at 1 cm, object ends at 9 cm. Length?', o: ['8 cm', '9 cm', '10 cm'], a: 0, why: '9 − 1 = 8 cm.' },
        { t: 'fill', q: 'Use a ___ to measure a curved line.', o: ['thread', 'magnet', 'thermometer'], a: 'thread', why: 'The thread follows the curve; then measure it straight.' },
        { t: 'tf', q: 'A stretchable rubber band is good for making a metre scale.', a: false, why: 'It stretches, so readings would change.' }
      ],
      cards: [
        { q: 'Eye position while measuring?', a: 'Straight above the mark', keys: ['straight', 'above', 'top'], art: 'ruler' },
        { q: 'Tool for curved lines?', a: 'A thread', keys: ['thread', 'string'], art: 'ruler' },
        { q: 'Broken zero mark: what do you do?', a: 'Start from another mark and subtract', keys: ['subtract', 'another mark', 'full mark'], art: 'ruler' }
      ] },
    { id: 'c5s3', title: 'Types of motion', book: '5.5–5.7 Position, motion and its types', art: 'wheel',
      lesson: [
        'A reference point is a fixed point we measure from, like a kilometre stone.',
        'If position changes with time compared to a reference point, the object is in motion.',
        'Straight line: linear motion. Circle: circular motion.',
        'To and fro, like a swing: oscillatory motion.'
      ],
      check: { q: 'A swing moves to and fro. What type of motion is it?', keys: ['oscillatory', 'oscillation', 'oscillating'] },
      quiz: [
        { t: 'pic', q: 'Tap the circular motion.', o: [['wheel', 'Wheel'], ['swing', 'Swing'], ['car', 'Car on straight road']], a: 0, why: 'A wheel moves in a circle.' },
        { t: 'match', q: 'Match the motion.', pairs: [['Car on straight road', 'Linear'], ['Fan blade', 'Circular'], ['Swing', 'Oscillatory']], why: 'Line, circle, to and fro.' },
        { t: 'tf', q: 'An object is in motion if its position changes with time.', a: true, why: 'Compared to a reference point.' },
        { t: 'fill', q: 'A fixed point to measure from is a ___ point.', o: ['reference', 'magnetic', 'boiling'], a: 'reference', why: 'Like the zero kilometre stone.' }
      ],
      cards: [
        { q: 'Motion in a straight line?', a: 'Linear', keys: ['linear'], art: 'car' },
        { q: 'Motion of a wheel?', a: 'Circular', keys: ['circular'], art: 'wheel' },
        { q: 'To-and-fro motion?', a: 'Oscillatory', keys: ['oscillatory', 'oscillation'], art: 'swing' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: '1 km = ___ cm', o: ['100000', '1000', '100'], a: 0, why: '1000 m × 100 cm = 100000 cm.' },
    { t: 'mcq', marks: 1, q: 'A pendulum shows…', o: ['Oscillatory motion', 'Linear motion', 'No motion'], a: 0, why: 'It moves to and fro.' },
    { t: 'ar', marks: 1, A: 'Handspan is not a standard unit.', R: 'Handspans differ from person to person.', a: 0, why: 'Both true; that is why we need standard units.' },
    { t: 'order', marks: 2, q: 'Measure a bottle’s curved base (2 marks).', steps: ['Wrap a thread around the curve', 'Straighten it along a scale and read'], why: 'Thread, then scale.' },
    { t: 'order', marks: 3, q: 'Name three motions with an example each (3 marks).', steps: ['Linear: a car on a straight road', 'Circular: a fan blade', 'Oscillatory: a swing'], why: 'One mark each.' },
    { t: 'case', marks: 2, passage: 'A kilometre stone says “Delhi 70 km”. A bus passes it, then the next stone says “Delhi 69 km”.',
      parts: [
        { q: 'The reference point here is…', o: ['Delhi', 'The bus', 'The driver'], a: 0 },
        { q: 'Is the bus in motion?', o: ['Yes, its position changed', 'No', 'Cannot say'], a: 0 }
      ], why: 'Position changed with time relative to Delhi.' }
  ]
},
{
  id: 'c6', no: 6, n: 'Stuff Lab', full: 'Materials Around Us', term: 1, month: 'September', art: 'glass',
  sections: [
    { id: 'c6s1', title: 'Made of what?', book: '6.1–6.2 Objects, materials, grouping', art: 'glass',
      lesson: [
        'Anything used to make an object is a material.',
        'A chair can be wood, iron, plastic or bamboo: different materials, same job.',
        'Arranging objects into groups is called classification. It helps us find patterns.'
      ],
      check: { q: 'What is arranging objects into groups called?', keys: ['classification', 'classify', 'grouping', 'sorting'] },
      quiz: [
        { t: 'fill', q: 'Arranging objects into groups is ___.', o: ['classification', 'evaporation', 'venation'], a: 'classification', why: 'Grouping by properties = classification.' },
        { t: 'tf', q: 'One object can be made of more than one material.', a: true, why: 'A pencil has wood and graphite.' },
        { t: 'mcq', q: 'Which material can make a chair?', o: ['Wood', 'Water', 'Air'], a: 0, why: 'Wood is hard and strong.' },
        { t: 'mcq', q: 'Why do we group things?', o: ['To find patterns easily', 'To lose them', 'To break them'], a: 0, why: 'Grouping helps us study and find things.' }
      ],
      cards: [
        { q: 'What is used to make an object?', a: 'Material', keys: ['material', 'materials'], art: 'glass' },
        { q: 'Grouping objects is called…?', a: 'Classification', keys: ['classification', 'grouping'], art: 'glass' },
        { q: 'Name a material for a chair.', a: 'Wood, iron, plastic…', keys: ['wood', 'iron', 'plastic', 'bamboo', 'steel', 'stone'], art: 'glass' }
      ] },
    { id: 'c6s2', title: 'Shine & see', book: '6.3.1–6.3.3 Appearance, hardness, transparency', art: 'glass',
      lesson: [
        'Shiny materials, like metals, are lustrous. Wood is non-lustrous.',
        'Hard materials do not press easily. Soft ones, like sponge, do.',
        'See clearly through it? Transparent, like glass.',
        'See a little? Translucent, like butter paper. See nothing? Opaque, like wood.'
      ],
      check: { q: 'You cannot see through wood. Is wood transparent, translucent or opaque?', keys: ['opaque'] },
      quiz: [
        { t: 'match', q: 'Match the material.', pairs: [['Glass', 'Transparent'], ['Butter paper', 'Translucent'], ['Wood', 'Opaque']], why: 'Clear, a little, not at all.' },
        { t: 'fill', q: 'Shiny metals are ___.', o: ['lustrous', 'soluble', 'opaque'], a: 'lustrous', why: 'Lustre means shine.' },
        { t: 'mcq', q: 'Air lets us see; a wooden door does not. Air is ___ and the door is ___.', o: ['Transparent, opaque', 'Translucent, transparent', 'Opaque, translucent'], a: 0, why: 'Clear vs blocked.' },
        { t: 'tf', q: 'Aluminium foil has lustre but an eraser does not.', a: true, why: 'Foil is a shiny metal.' }
      ],
      cards: [
        { q: 'Shiny materials are…?', a: 'Lustrous', keys: ['lustrous', 'lustre', 'luster'], art: 'glass' },
        { q: 'See clearly through it?', a: 'Transparent', keys: ['transparent'], art: 'glass' },
        { q: 'See partly through it?', a: 'Translucent', keys: ['translucent'], art: 'glass' }
      ] },
    { id: 'c6s3', title: 'Mix & matter', book: '6.3.4–6.4 Solubility, floating, matter', art: 'waterGlass',
      lesson: [
        'Sugar and salt disappear in water. They are soluble.',
        'Sand and sawdust stay. They are insoluble.',
        'Some things float, some sink.',
        'Anything with mass that takes up space is matter. The space it takes is its volume.'
      ],
      check: { q: 'What two things make something matter?', keys: ['space', 'mass'] },
      quiz: [
        { t: 'mcq', q: 'Which is soluble in water?', o: ['Sugar', 'Sand', 'Sawdust'], a: 0, why: 'Sugar dissolves completely.' },
        { t: 'fill', q: 'Space taken up by matter is its ___.', o: ['volume', 'lustre', 'pole'], a: 'volume', why: 'Volume = space occupied.' },
        { t: 'tf', q: 'An apple is matter because it takes no space.', a: false, why: 'An apple takes space and has mass.' },
        { t: 'ar', A: 'Air is matter.', R: 'Air occupies space and has mass.', a: 0, why: 'Both true; you cannot see it, but it is matter.' }
      ],
      cards: [
        { q: 'Dissolves in water?', a: 'Soluble', keys: ['soluble'], art: 'waterGlass' },
        { q: 'Takes space + has mass = …?', a: 'Matter', keys: ['matter'], art: 'waterGlass' },
        { q: 'Space occupied is called…?', a: 'Volume', keys: ['volume'], art: 'waterGlass' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: 'Containers in shops are often transparent so that…', o: ['We can see what is inside', 'They are heavy', 'They shine'], a: 0, why: 'You can see the items without opening.' },
    { t: 'mcq', marks: 1, q: 'Which is NOT matter?', o: ['A feeling of joy', 'Air', 'A book'], a: 0, why: 'Feelings have no mass and take no space.' },
    { t: 'ar', marks: 1, A: 'Wood is translucent while glass is opaque.', R: 'Glass lets light pass clearly.', a: 3, why: 'A is false (wood is opaque, glass transparent); R is true.' },
    { t: 'order', marks: 2, q: 'Who am I? (2 marks) I am hard and soluble in water.', steps: ['I am hard to press', 'I dissolve: I could be sugar crystals or salt'], why: 'Hard + soluble.' },
    { t: 'order', marks: 3, q: 'Pick a container for broken glass (3 marks).', steps: ['Choose a hard material like metal', 'It must not tear or break', 'So the sharp glass stays safely inside'], why: 'Property → choice → reason.' },
    { t: 'case', marks: 2, passage: 'Material X is rigid and dissolves fully in water. Material Y changes shape when pressed and does not dissolve.',
      parts: [
        { q: 'X is…', o: ['Hard and soluble', 'Soft and insoluble', 'Opaque'], a: 0 },
        { q: 'Y is…', o: ['Soft and insoluble', 'Hard and soluble', 'Lustrous'], a: 0 }
      ], why: 'Pressing tests hardness; water tests solubility.' }
  ]
}
];
