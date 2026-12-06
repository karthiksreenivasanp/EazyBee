// Chapters 1–3 (Term 1). Facts checked against NCERT Curiosity (Class 6) text. Wording is original.
export default [
{
  id: 'c1', no: 1, n: 'Curious Bees', full: 'The Wonderful World of Science', term: 1, month: 'April', art: 'magnifier',
  sections: [
    { id: 'c1s1', title: 'Why science?', book: 'Science around us', art: 'bulb',
      lesson: [
        'Science is a way of thinking, observing and doing things.',
        'It helps us understand the world, from tiny seeds to faraway stars.',
        'Every scientist starts the same way you do: by asking questions!'
      ],
      check: { q: 'In one word, what does every scientist start with?', keys: ['question', 'questions', 'asking', 'ask', 'curiosity'] },
      quiz: [
        { t: 'mcq', q: 'Science is a way of…', o: ['Thinking and observing', 'Only reading books', 'Guessing without checking'], a: 0, why: 'Science means thinking, observing and doing things to understand the world.' },
        { t: 'tf', q: 'Science is only done inside a laboratory.', a: false, why: 'Science is everywhere: in the kitchen, the garden and the sky.' },
        { t: 'fill', q: 'Science begins with a ___.', o: ['question', 'rule', 'test paper'], a: 'question', why: 'Curious questions start every discovery.' },
        { t: 'mcq', q: 'Which is a science question?', o: ['Why do leaves fall?', 'What is your name?', 'Is it Monday?'], a: 0, why: 'It asks how nature works, so we can investigate it.' }
      ],
      cards: [
        { q: 'Science is a way of thinking, observing and…?', a: 'Doing things', keys: ['doing', 'do', 'doing things'], art: 'bulb' },
        { q: 'What do scientists start with?', a: 'A question', keys: ['question', 'questions'], art: 'magnifier' },
        { q: 'Can anyone think like a scientist?', a: 'Yes, anyone!', keys: ['yes', 'anyone', 'everyone'], art: 'book' }
      ] },
    { id: 'c1s2', title: 'Scientist steps', book: 'The scientific method', art: 'magnifier',
      lesson: [
        'Your pen stops writing. What do you do?',
        'First, observe and ask: why did it stop?',
        'Then guess: maybe the ink is over. Test it by opening the pen.',
        'If the ink is over, your guess was right! That is the scientific method.'
      ],
      check: { q: 'After making a guess, what should you do next?', keys: ['test', 'check', 'try', 'experiment'] },
      quiz: [
        { t: 'order', q: 'Put the scientist steps in order.', steps: ['Observe and ask', 'Make a guess', 'Test the guess', 'Decide from the result'], why: 'Observe, guess, test, decide: the scientific method.' },
        { t: 'match', q: 'Match each step.', pairs: [['Observe', 'Look closely'], ['Guess', 'Make an idea'], ['Test', 'Check the idea']], why: 'Each step has its own job.' },
        { t: 'tf', q: 'Only scientists can follow the scientific method.', a: false, why: 'Anyone who follows these steps works like a scientist, even while cooking!' },
        { t: 'fill', q: 'A guess must be ___ before we trust it.', o: ['tested', 'shouted', 'forgotten'], a: 'tested', why: 'Testing tells us if the guess is right.' }
      ],
      cards: [
        { q: 'What do we call the step-by-step way scientists find answers?', a: 'Scientific method', keys: ['scientific method', 'method'], art: 'magnifier' },
        { q: 'Pen stopped. Your guess? Test it how?', a: 'Open the pen and check the ink', keys: ['open', 'check', 'ink'], art: 'pen' },
        { q: 'What comes after testing?', a: 'Decide or conclude', keys: ['decide', 'conclude', 'conclusion', 'result'], art: 'book' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: 'The first step of the scientific method is…', o: ['Observe and ask', 'Write the answer', 'Test'], a: 0, why: 'We begin by noticing and asking.' },
    { t: 'mcq', marks: 1, q: 'Testing a guess is done to…', o: ['Check if it is right', 'Make it longer', 'Skip the question'], a: 0, why: 'A test shows if the guess holds.' },
    { t: 'ar', marks: 1, A: 'Anyone can work like a scientist.', R: 'The scientific method is a step-by-step way to find answers.', a: 0, why: 'Both true; following the steps is what makes us work like scientists.' },
    { t: 'order', marks: 2, q: 'Two steps (2 marks): what happens after you guess?', steps: ['Test the guess', 'Decide from the result'], why: 'Test, then decide.' },
    { t: 'order', marks: 3, q: 'Explain the scientific method (3 marks).', steps: ['Observe something and ask a question', 'Make a guess and test it', 'Decide from what you found'], why: 'One mark for each step.' },
    { t: 'case', marks: 2, passage: 'Meena’s bicycle bell stopped ringing. She guessed the spring was loose. She tightened it and the bell rang again.',
      parts: [
        { q: 'What was Meena’s guess?', o: ['The spring was loose', 'The bell was new', 'The road was wet'], a: 0 },
        { q: 'How did she test it?', o: ['By tightening the spring', 'By buying a bell', 'By asking a friend'], a: 0 }
      ], why: 'She guessed, tested, and the result proved it.' }
  ]
},
{
  id: 'c2', no: 2, n: 'Life Mix', full: 'Diversity in the Living World', term: 1, month: 'May', art: 'cactus',
  sections: [
    { id: 'c2s1', title: 'So many lives', book: '2.1 Diversity in plants and animals', art: 'leafNet',
      lesson: [
        'Look around! Trees, ants, birds, grass… so many kinds of life.',
        'This huge variety of plants and animals is called biodiversity.',
        'Plants and animals help each other. Trees give birds food and homes; animals spread seeds.'
      ],
      check: { q: 'What do we call the variety of plants and animals?', keys: ['biodiversity', 'bio diversity', 'diversity'] },
      quiz: [
        { t: 'fill', q: 'The variety of plants and animals is called ___.', o: ['biodiversity', 'habitat', 'venation'], a: 'biodiversity', why: 'Bio = life, diversity = variety.' },
        { t: 'mcq', q: 'How do animals help plants?', o: ['They spread seeds', 'They make roots', 'They grow leaves'], a: 0, why: 'Animals eat fruits and spread the seeds.' },
        { t: 'tf', q: 'Trees give food and shelter to some birds.', a: true, why: 'Many birds eat fruit and nest in trees.' },
        { t: 'mcq', q: 'Which is a living thing?', o: ['A sparrow', 'A stone', 'A toy'], a: 0, why: 'A sparrow is alive: it eats, grows and breathes.' }
      ],
      cards: [
        { q: 'Variety of life on Earth is called…?', a: 'Biodiversity', keys: ['biodiversity', 'diversity'], art: 'leafNet' },
        { q: 'Who spreads seeds after eating fruits?', a: 'Animals and birds', keys: ['animals', 'birds', 'animal', 'bird'], art: 'orange' },
        { q: 'Name one way trees help birds.', a: 'Food or shelter', keys: ['food', 'shelter', 'home', 'nest'], art: 'cactus' }
      ] },
    { id: 'c2s2', title: 'Sort the plants', book: '2.2 How to group plants and animals', art: 'taproot',
      lesson: [
        'We can group plants by height and stem: herbs, shrubs and trees.',
        'Weak-stem plants that climb are climbers. Those that crawl are creepers.',
        'Leaf veins in a net are reticulate. Side-by-side veins are parallel.',
        'Dicots usually have taproots and net veins. Monocots have fibrous roots and parallel veins.'
      ],
      check: { q: 'A plant with parallel leaf veins usually has which kind of root?', keys: ['fibrous', 'fiber', 'fibre'] },
      quiz: [
        { t: 'pic', q: 'Tap the taproot.', o: [['taproot', 'Taproot'], ['fibrous', 'Fibrous roots'], ['leafPar', 'Grass leaf']], a: 0, why: 'A taproot has one main root with small side roots.' },
        { t: 'fill', q: 'Net-like veins are called ___ venation.', o: ['reticulate', 'parallel', 'straight'], a: 'reticulate', why: 'Net-like = reticulate; side-by-side = parallel.' },
        { t: 'match', q: 'Match the plant group.', pairs: [['Dicot', 'Taproot'], ['Monocot', 'Fibrous roots'], ['Climber', 'Weak stem, needs support']], why: 'Dicots: taproot. Monocots: fibrous roots.' },
        { t: 'mcq', q: 'Wheat leaves show which venation?', o: ['Parallel', 'Reticulate', 'None'], a: 0, why: 'Wheat is a monocot, so its leaves have parallel veins.' }
      ],
      cards: [
        { q: 'Seed with two cotyledons is called a…?', a: 'Dicot', keys: ['dicot', 'dicotyledon', 'dycot'], art: 'taproot' },
        { q: 'Pattern of veins on a leaf is called…?', a: 'Venation', keys: ['venation'], art: 'leafNet' },
        { q: 'Monocots have which roots?', a: 'Fibrous roots', keys: ['fibrous', 'fibre', 'fiber'], art: 'fibrous' }
      ] },
    { id: 'c2s3', title: 'Homes & helpers', book: '2.3 Plants and animals in different regions', art: 'camel',
      lesson: [
        'The place where a plant or animal lives is its habitat.',
        'Special features that help them survive there are called adaptations.',
        'A desert camel has long legs with wide hooves and stores fat in its hump.',
        'A cactus has a thick, fleshy stem to live in the dry desert.'
      ],
      check: { q: 'What do we call special features that help living things survive in their place?', keys: ['adaptation', 'adaptations'] },
      quiz: [
        { t: 'fill', q: 'The place where an animal lives is its ___.', o: ['habitat', 'venation', 'cotyledon'], a: 'habitat', why: 'Habitat = home of a living thing.' },
        { t: 'mcq', q: 'Which is an aquatic animal?', o: ['Dolphin', 'Horse', 'Squirrel'], a: 0, why: 'Dolphins live in water.' },
        { t: 'ar', A: 'A cactus can survive in the desert.', R: 'It has a thick, fleshy stem.', a: 0, why: 'Both true; the fleshy stem is the adaptation that helps.' },
        { t: 'tf', q: 'A frog can live both in water and on land.', a: true, why: 'Frogs are amphibians.' }
      ],
      cards: [
        { q: 'Features that help living things survive are…?', a: 'Adaptations', keys: ['adaptation', 'adaptations'], art: 'camel' },
        { q: 'Animals of land are called…?', a: 'Terrestrial', keys: ['terrestrial'], art: 'camel' },
        { q: 'Animals of water are called…?', a: 'Aquatic', keys: ['aquatic'], art: 'waterGlass' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: 'Plants with fibrous roots usually have…', o: ['Parallel venation', 'Reticulate venation', 'No leaves'], a: 0, why: 'Monocots: fibrous roots, parallel veins.' },
    { t: 'mcq', marks: 1, q: 'Radish is a kind of…', o: ['Taproot', 'Fibrous root', 'Stem'], a: 0, why: 'Radish is a swollen taproot.' },
    { t: 'ar', marks: 1, A: 'Habitats being damaged leads to loss of biodiversity.', R: 'Plants and animals lose homes, food and resources.', a: 0, why: 'Both true, and the reason explains it.' },
    { t: 'order', marks: 2, q: 'Group the plant (2 marks): kidney bean has…', steps: ['Two cotyledons, so it is a dicot', 'So it has a taproot and net veins'], why: 'Seed type tells root and venation.' },
    { t: 'order', marks: 3, q: 'How is a camel adapted to the hot desert? (3 marks)', steps: ['Long legs with wide hooves', 'Stores fat in its hump', 'Helps it survive when food and water are scarce'], why: 'Feature, feature, reason.' },
    { t: 'case', marks: 2, passage: 'A duck has webbed feet. A pigeon does not.',
      parts: [
        { q: 'Webbed feet help the duck to…', o: ['Swim', 'Climb trees', 'Dig'], a: 0 },
        { q: 'A duck can live…', o: ['In water and on land', 'Only underground', 'Only in deserts'], a: 0 }
      ], why: 'Webbed feet are an adaptation for swimming.' }
  ]
},
{
  id: 'c3', no: 3, n: 'Food Power', full: 'Mindful Eating: A Path to a Healthy Body', term: 1, month: 'May', art: 'orange',
  sections: [
    { id: 'c3s1', title: 'Food everywhere', book: '3.1 What do we eat?', art: 'egg',
      lesson: [
        'People across India eat many kinds of food.',
        'What we eat depends on crops grown nearby, taste, culture and traditions.',
        'Cooking has changed over time, from traditional ways to modern ones.'
      ],
      check: { q: 'Name one thing that decides what food people eat in a region.', keys: ['crop', 'crops', 'culture', 'tradition', 'taste', 'climate', 'region'] },
      quiz: [
        { t: 'mcq', q: 'Food choice in a region depends on…', o: ['Crops grown there', 'The colour of buses', 'TV shows'], a: 0, why: 'Local crops, taste and culture shape food.' },
        { t: 'tf', q: 'Everyone in India eats exactly the same food.', a: false, why: 'Food is very diverse across regions.' },
        { t: 'fill', q: 'Cooking practices have ___ over time.', o: ['changed', 'stopped', 'vanished'], a: 'changed', why: 'Traditional and modern cooking differ.' },
        { t: 'mcq', q: 'Which is a reason food differs by place?', o: ['Culture and traditions', 'Number of roads', 'Shoe size'], a: 0, why: 'Culture and traditions influence food.' }
      ],
      cards: [
        { q: 'Name one reason food differs across regions.', a: 'Local crops, taste or culture', keys: ['crop', 'crops', 'culture', 'taste', 'tradition'], art: 'egg' },
        { q: 'Has cooking changed over time?', a: 'Yes', keys: ['yes', 'changed'], art: 'egg' },
        { q: 'Should we waste food?', a: 'No, never', keys: ['no', 'never'], art: 'orange' }
      ] },
    { id: 'c3s2', title: 'Food parts', book: '3.2 Components of food', art: 'orange',
      lesson: [
        'Food has nutrients: carbohydrates, fats, proteins, vitamins and minerals.',
        'Carbohydrates and fats give energy. Proteins are body-building.',
        'Vitamins and minerals protect us. Too little Vitamin C causes scurvy; too little Vitamin D causes rickets.',
        'Roughage gives no nutrients, but it helps the body get rid of undigested food.'
      ],
      check: { q: 'Which nutrient is called body-building?', keys: ['protein', 'proteins'] },
      quiz: [
        { t: 'match', q: 'Match the nutrient to its job.', pairs: [['Carbohydrates', 'Energy'], ['Proteins', 'Body-building'], ['Vitamins', 'Protect from disease']], why: 'Energy, growth, protection.' },
        { t: 'fill', q: 'Lemons and oranges help cure ___.', o: ['scurvy', 'rickets', 'a cold'], a: 'scurvy', why: 'Citrus fruits have Vitamin C, which cures scurvy.' },
        { t: 'tf', q: 'Roughage gives our body a lot of nutrients.', a: false, why: 'Roughage gives no nutrients but keeps digestion smooth.' },
        { t: 'mcq', q: 'Lack of Vitamin D can cause…', o: ['Rickets', 'Scurvy', 'Cold'], a: 0, why: 'Vitamin D is needed for strong bones; lack causes rickets.' }
      ],
      cards: [
        { q: 'Two energy-giving nutrients?', a: 'Carbohydrates and fats', keys: ['carbohydrate', 'carbohydrates', 'fat', 'fats'], art: 'egg' },
        { q: 'Lack of Vitamin C causes…?', a: 'Scurvy', keys: ['scurvy'], art: 'orange' },
        { q: 'Another name for dietary fibre?', a: 'Roughage', keys: ['roughage'], art: 'orange' }
      ] },
    { id: 'c3s3', title: 'Food tests', book: '3.3 Testing food components', art: 'iodine',
      lesson: [
        'Scientists test food to find what it contains.',
        'Iodine turns blue-black if starch is present.',
        'Fat leaves an oily patch on paper that light shines through.',
        'A violet colour in the protein test shows proteins.'
      ],
      check: { q: 'What colour does iodine turn if starch is present?', keys: ['blue black', 'blue-black', 'blue', 'black'] },
      quiz: [
        { t: 'mcq', q: 'Iodine turns a food blue-black. It has…', o: ['Starch', 'Protein', 'Fat'], a: 0, why: 'Iodine + starch = blue-black.' },
        { t: 'match', q: 'Match the test result.', pairs: [['Blue-black', 'Starch'], ['Oily patch', 'Fat'], ['Violet', 'Protein']], why: 'Each nutrient has its own sign.' },
        { t: 'ar', A: 'Sugar does not turn iodine blue-black.', R: 'Sugar is a carbohydrate but not a starch.', a: 0, why: 'All starches are carbohydrates, but not all carbohydrates are starches.' },
        { t: 'tf', q: 'Butter on paper leaves an oily patch.', a: true, why: 'Fats leave oily patches.' }
      ],
      cards: [
        { q: 'Iodine test checks for…?', a: 'Starch', keys: ['starch'], art: 'iodine' },
        { q: 'Oily patch on paper means…?', a: 'Fat', keys: ['fat', 'fats', 'oil'], art: 'iodine' },
        { q: 'Violet colour shows…?', a: 'Protein', keys: ['protein', 'proteins'], art: 'egg' }
      ] },
    { id: 'c3s4', title: 'Smart plates', book: '3.4–3.6 Balanced diet, millets, food miles', art: 'sun',
      lesson: [
        'A balanced diet has all nutrients in the right amounts, with roughage and water.',
        'Junk food has lots of sugar and fat but little protein, vitamins or fibre.',
        'Millets are nutri-cereals: full of nutrients and easy to grow.',
        'Food miles is how far food travels from farm to plate. Fewer miles is better!'
      ],
      check: { q: 'What do we call how far food travels from farm to plate?', keys: ['food miles', 'miles'] },
      quiz: [
        { t: 'fill', q: 'Millets are called nutri-___.', o: ['cereals', 'snacks', 'sweets'], a: 'cereals', why: 'They give most nutrients we need.' },
        { t: 'mcq', q: 'A balanced diet has…', o: ['All nutrients in the right amounts', 'Only sweets', 'Only rice'], a: 0, why: 'Right amounts of all nutrients, plus roughage and water.' },
        { t: 'mcq', q: 'Pick the odd one out.', o: ['Chana', 'Jowar', 'Bajra'], a: 0, why: 'Jowar and bajra are millets; chana is a pulse.' },
        { t: 'tf', q: 'We should try to reduce food miles.', a: true, why: 'Local food is fresher and better for the planet.' }
      ],
      cards: [
        { q: 'Millets are known as…?', a: 'Nutri-cereals', keys: ['nutri cereal', 'nutricereal', 'nutri-cereals', 'cereal'], art: 'sun' },
        { q: 'Distance food travels to reach us?', a: 'Food miles', keys: ['food miles', 'miles'], art: 'sun' },
        { q: 'Junk food is high in sugar and…?', a: 'Fat', keys: ['fat', 'fats'], art: 'egg' }
      ] }
  ],
  boss: [
    { t: 'mcq', marks: 1, q: 'Body-building nutrients are…', o: ['Proteins', 'Fats', 'Water'], a: 0, why: 'Proteins build and repair the body.' },
    { t: 'mcq', marks: 1, q: 'Gourav got calcium tablets and Vitamin D syrup. Vitamin D helps…', o: ['Use calcium for strong bones', 'Cure scurvy', 'Digest starch'], a: 0, why: 'Vitamin D helps the body use calcium.' },
    { t: 'ar', marks: 1, A: 'Medu should eat vegetables and fruits.', R: 'They give roughage, which prevents constipation.', a: 0, why: 'Both true; roughage helps smooth digestion.' },
    { t: 'order', marks: 2, q: 'Test for starch (2 marks).', steps: ['Add a few drops of iodine', 'Blue-black colour shows starch'], why: 'Add iodine, look for blue-black.' },
    { t: 'order', marks: 3, q: 'What is a balanced diet? (3 marks)', steps: ['It has all essential nutrients', 'In the right amounts', 'Along with roughage and water'], why: 'Three parts of the definition.' },
    { t: 'case', marks: 2, passage: 'Reshma has trouble seeing in dim light. The doctor gives her a vitamin supplement.',
      parts: [
        { q: 'This problem comes from lack of a…', o: ['Vitamin', 'Fat', 'Roughage'], a: 0 },
        { q: 'Problems from missing nutrients are called…', o: ['Deficiency diseases', 'Food miles', 'Junk food'], a: 0 }
      ], why: 'Long-term lack of a nutrient causes deficiency diseases.' }
  ]
}
];
