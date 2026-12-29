// Original Class 6 items. Each row pairs a guided discrimination with possible
// explanations for the application prompt in field-notes.js. Wrong choices state
// the misconception. The correct explanation stays visible after answering.
import {investigations} from './investigations.js';
import {situations} from './situations.js';
import {notes} from '../field-notes.js';
import {chapters} from './book.js';
const choices={
 'c1s1.what':['Which counts as an observation?','The water level fell','The water wanted to leave','Measure how much the batter rises','Choose the tastiest dosa','Assume both bowls rose equally'],
 'c1s1.question':['Which question can a ruler help answer?','How tall is the shoot?','Is the shoot lucky?','Does it shrink faster in sunlight or shade?','Is it the prettiest puddle?','Does the puddle like the sunshine?'],
 'c1s2.method':['You predict that ice will melt. What tests this?','Observe the ice over time','Repeat the prediction','Replace only the cells and try again','Replace the bulb and cells together','Use a different torch with a new bulb'],
 'c1s2.test':['To test light, what should differ?','The amount of light','The seed type and water','No, the seeds also get different light','Yes, because water is different','Yes, because both are seeds'],
 'c2s1.biodiv':['Which plot has more plant diversity?','Four different plant species','Twenty plants of one species','No, the number of kinds may differ','Yes, ten plants mean ten kinds','Yes, all gardens have the same diversity'],
 'c2s1.together':['Which visitor can carry pollen?','A butterfly feeding on flowers','A fish swimming in deep water','The bee gets food and can transport pollen','The bee gives the flower all its food','Pollen only helps the bee swim'],
 'c2s2.size':['A small plant has a soft green stem. Which group fits?','Herb','Tree','Shrub','Herb','A tall tree with a single trunk'],
 'c2s2.venation':['What is the pattern of veins on a leaf called?','Venation','Germination','Grass has parallel veins and mango has a network','Both have only parallel veins','Only mango leaves have veins'],
 'c2s2.dicot':['Which feature describes a taproot?','One thick main root','Many similar thin roots','One main root with smaller side roots','Only many roots of the same thickness','No root until the first flower'],
 'c2s3.habitat':['What is the natural home of an organism?','Habitat','Adaptation','A place to find food and lay eggs','A place with no food or shelter','A place used only for drinking'],
 'c2s3.adapt':['Which feature helps conserve water?','Cactus leaves reduced to spines','Large thin leaves exposed to dry air','They spread weight across more sand','They make the camel weigh less','They press its weight into a smaller area'],
 'c2s3.protect':['How can we help birds nest?','Keep native shrubs','Remove every bush','Food and nesting sites may be lost','Only the hedge itself is affected','The birds gain more branches for nests'],
 'c3s1.diverse':['What shapes a region’s traditional food?','Local crops and customs','The number of letters in its name','Available food and local traditions differ','Cooking methods are identical everywhere','All crops need exactly the same climate'],
 'c3s1.cooking':['Which tool needs electricity to grind grain?','An electric mixer','A hand mill','Both grind, but a mixer uses electricity','Stone grinding changes food into a new crop','A mixer can only heat the coconut'],
 'c3s2.energy':['Which is rich in carbohydrate?','Cooked rice','Plain water','Starch in rice and fat in oil','Water in rice and protein in oil','Only the vitamins in the two foods'],
 'c3s2.protein':['Which is a useful source of protein?','Lentils','Table sugar','Protein for building and repairing tissues','Only sugar for quick energy','Only fibre for movement of food'],
 'c3s2.protect':['What helps prevent deficiency diseases?','A variety of nutrients','Sugar alone','No, vitamins and minerals are also needed','Yes, every calorie contains all vitamins','Yes, if the calories come from oil'],
 'c3s2.roughage':['Where is dietary fibre found?','Fruit pulp','Filtered water','Straining removes fibre with the pulp','Juicing turns fibre into vitamins','The peel is the only part with fibre'],
 'c3s3.tests':['Which test identifies starch?','The iodine test','Looking for a shiny surface','Starch is present','Only fat is present','Every essential nutrient is present'],
 'c3s3.sugar':['Which is a carbohydrate?','Sugar','Salt','No, iodine tests for starch specifically','Yes, iodine detects every carbohydrate','Yes, dissolved sugar becomes a mineral'],
 'c3s4.balanced':['What makes a meal balanced?','Suitable amounts of different nutrients','Only one food in a large quantity','Dal and a vegetable dish','More plain chapati alone','Extra sugar and oil alone'],
 'c3s4.millets':['Which grain is a millet?','Bajra','Wheat','Ragi','Rice','Wheat'],
 'c3s4.miles':['Which describes food miles?','Distance from production to plate','Weight of a meal','The 300 km beans travelled 295 km farther','The 5 km beans travelled 295 km farther','Both travelled equally because they are beans'],
 'c4s1.lodestone':['Which can be naturally magnetic?','Lodestone','Dry wood','Yes, natural magnets exist','No, only factory-made bars attract iron','Yes, because every rock is a magnet'],
 'c4s1.magnetic':['A magnet lifts which object?','An iron nail','A wooden peg','Only the iron clip','Both, because both are metals','Only the foil, because it is lighter'],
 'c4s2.poles':['What are the two ends of a bar magnet called?','Poles','Needles','Near the ends','Only at the centre','Evenly everywhere on the magnet'],
 'c4s2.compass':['What part of a compass is magnetic?','The needle','The printed letters','It realigns roughly north–south','It stays fixed to the turning case','It always points towards the Sun'],
 'c4s3.like':['South facing south. What happens?','They repel','They attract','They now attract','They still repel','Both magnets lose their poles'],
 'c4s3.test':['Can an unmagnetised iron bar be attracted?','Yes, a magnet can pull it','No, only magnets are attracted','No, ordinary iron is attracted too','Yes, only a magnet attracts a magnet','Yes, any bar with metal must be a magnet'],
 'c5s1.units':['Which unit is the same for everyone?','Centimetre','Handspan','Their hand widths differ','The desk gains length with each count','A centimetre depends on hand size'],
 'c5s1.convert':['How many centimetres make one metre?','100','10','108 cm','18 cm','1,008 cm'],
 'c5s2.correct':['Which reading gives length if the start is not zero?','End minus start','End plus start','12 cm','15 cm','18 cm'],
 'c5s2.curve':['Which can follow the bend in a leaf edge?','A flexible thread','A straight rigid scale alone','Trace the bends, then measure the straightened thread','Stretch the thread directly between endpoints','Measure only the longest straight part'],
 'c5s3.reference':['A book stays on a moving bus seat. Relative to the seat it is…','At rest','Moving forward','Yes, relative to the seat and the road','No, motion is the same for every observer','No, sitting still means the road is at rest too'],
 'c5s3.types':['A pendulum swings to and fro. This is…','Oscillation','Straight-line motion only','Circular motion and oscillation respectively','Both move along straight paths','Both make complete circles'],
 'c6s1.materials':['Which is a material?','Wood','A chair','A pencil with wood and graphite','A bead made entirely of glass','A spoon made only of steel'],
 'c6s1.classify':['What do a wool scarf and wool socks share?','Material','Shape','Yes, by shape and by material','No, an object has only one property','No, groups can only be based on colour'],
 'c6s2.lustre':['A polished surface reflects light. It shows…','Lustre','Solubility','No, shine and hardness are different properties','Yes, every shiny object resists scratches','Yes, brightness measures hardness'],
 'c6s2.see':['A clear glass pane lets us see details. It is…','Transparent','Opaque','Translucent','Opaque','Transparent'],
 'c6s3.soluble':['Which spreads through water to form a solution?','Sugar','Sand','The salt remains dissolved in the water','The salt has become water','The salt has stopped existing'],
 'c6s3.heavy':['Which tool compares the mass of two parcels?','A balance','A measuring tape','No, their contents also matter','Yes, more space always means more mass','Yes, size is the only thing a balance measures'],
 'c6s3.matter':['Which property does air have?','It takes up space','It has no volume','The balloon expands as air fills it','Air has no volume because it is invisible','The balloon fills with empty space'],
 'c7s1.touch':['Which gives a numerical temperature?','Thermometer','A fingertip','Read a thermometer','Trust the hand that was colder','Take the warmer feeling as the true temperature'],
 'c7s1.temp':['Which unit belongs on a Celsius scale?','°C','cm','5 °C','41 °C','23 °C'],
 'c7s2.clinical':['Which measures body temperature?','A clinical thermometer','A measuring cylinder','Readings can vary with time and measurement site','Every healthy person always has exactly the same reading','Any change proves the instrument is broken'],
 'c7s2.safe':['What guides use of a digital thermometer?','Its instructions','The nearest clock alone','It has a specific range and needs clean handling','All thermometers suit every use','Contact with lab samples makes it more accurate'],
 'c7s3.lab':['Where should the bulb sit when measuring water?','In the water, clear of the vessel','Pressed against the base','The reading can change in air','The number locks when the bulb leaves water','Air always has the temperature of the liquid'],
 'c7s3.air':['What does a weather thermometer measure?','Air temperature','Wind speed','Sunlight can heat the instrument itself','Shade makes all places equally cold','The aim is to measure direct sunlight'],
 'c8s1.evap':['A puddle dries. What enters the air?','Water vapour','Ice crystals','Water vapour in the air condensed','Water crossed the sealed wall','Cold turned the glass itself into water'],
 'c8s1.states':['Which state spreads to fill its container?','Gas','Solid','An ice cube','Liquid water','Water vapour'],
 'c8s2.change':['Which change forms ice from liquid water?','Freezing','Melting','No, the state changes twice','Yes, ice and water are different substances','Yes, freezing adds new material'],
 'c8s2.faster':['Which generally helps a wet surface dry?','Moving air','Keeping it tightly covered','More wet surface meets air','Folding destroys some water','Only the weight of the towel matters'],
 'c8s2.cool':['Sweat dries by which process?','Evaporation','Freezing','Water takes energy from the skin as it evaporates','Drying produces tiny ice crystals','Sweat blocks every source of heat'],
 'c8s3.clouds':['What tiny particles can form clouds?','Water droplets and ice crystals','Only invisible water vapour','Droplets join and grow large enough to fall','Clouds empty when the Sun sets','Air changes into rain all at once'],
 'c8s3.cycle':['What carries rainwater back towards the sea?','Rivers','Sunlight alone','Evaporation, clouds, rain, rivers','Rain, freezing inside rocks, sunlight','Evaporation, dry sand, sunlight'],
 'c9s1.handpick':['A few large leaves are mixed with beans. What works?','Picking them out','Waiting for them to dissolve','A few large, visible stones are mixed in','Salt has dissolved in water','Fine dust covers every grain'],
 'c9s1.thresh':['Which separates grain from stalks?','Threshing','Sieving flour','Loosen grain first, then blow away chaff','Wind separates only grains still attached','Threshing makes chaff heavier than grain'],
 'c9s2.sieve':['What does a sieve have?','Holes of a chosen size','Magnetic poles','They are larger than its openings','They are always heavier than everything else','They are darker than the mesh'],
 'c9s2.settle':['What happens as sand rests in water?','It settles at the bottom','It becomes dissolved salt','Insoluble particles have time to settle','The particles all evaporate','Waiting turns mud into pure drinking water'],
 'c9s2.filter':['Tea leaves remain in a strainer because…','They are larger than the holes','They dissolve as they pass','No, dissolved salt passes through with the water','Yes, paper catches every dissolved substance','Yes, dissolved salt always sinks first'],
 'c9s3.evap':['Which can leave salt crystals behind?','Evaporation of salt water','Filtering a clear salt solution','Crystals of dissolved salts','Only pure water','No material, because the salt evaporates first'],
 'c9s3.churn':['What can be separated from curd by churning?','Butter','Iron filings','Fat droplets collect into larger clumps','All the water changes into butter','The fat disappears into the air'],
 'c9s3.magsep':['Which would stay behind when a magnet lifts iron?','Dry sand','An iron pin','Pass a magnet over the mixture','Wait for the dry sand to dissolve','Use wind to magnetise the sand'],
 'c10s1.features':['Which suggests a seedling is living?','It grows new leaves','It changes position when carried','No, several life processes give better evidence','Yes, anything that moves is alive','Yes, wheels do the same job as growing roots'],
 'c10s1.stimulus':['A leaf folds after a touch. Which is the response?','The folding','The touch','Contact with the leaf','The folding movement','The new position of the leaf'],
 'c10s2.germinate':['What does a sprouting seed need for respiration?','Oxygen','Soil alone','Too little oxygen may reach it','Water replaces its need for air','Every seed must be in direct sunlight'],
 'c10s2.growth':['Which part usually grows upwards?','Shoot','Root','Downwards, following gravity','Only towards the rim of the pot','Always towards the light above'],
 'c10s2.cycle':['What can a seed grow into first?','A seedling','A fruit','Seeds that can grow into new plants','The colour of the fruit','The old leaves turning directly into seedlings'],
 'c10s3.mosquito':['What comes between larva and adult mosquito?','Pupa','Seedling','Larvae and pupae need water to develop','Adults grow directly out of dry soil','Water is needed only after the adult starts flying'],
 'c10s3.frog':['Which picture shows a froglet?','Froglet','Tadpole','Legs grow and the tail shrinks','The tail grows longer and legs disappear','Only the colour changes'],
 'c11s1.air':['What is wind?','Air in motion','Liquid water','Moving air pushes the blades','Still air pulls the blades down','The shadow of the windmill turns them'],
 'c11s1.water':['What can a rainwater tank collect?','Runoff from a roof','Only groundwater','Collect roof runoff in a tank','Let every drop drain away','Seal the roof so no rain can fall'],
 'c11s2.sun':['Which source helps green plants make food?','Sunlight','Soil alone','The rice plant used energy from the Sun','The cooking pot produced all the food energy','Water alone supplied all the energy'],
 'c11s2.forest':['What holds soil on a wooded slope?','Roots','Birdsong','Roots hold soil and leaves soften the rain','Roots loosen all soil so it washes away','Leaves prevent rain from falling anywhere'],
 'c11s2.soil':['What slowly breaks rocks into smaller pieces?','Weathering','Germination','Rock particles mix with decayed plant and animal matter','Rocks turn directly into living roots','Only leaves are needed to form every soil'],
 'c11s3.fossil':['Which resource forms over millions of years?','Coal','Seasonal rain','We use it much faster than it forms','New coal forms every rainy season','Coal returns quickly in a daily cycle'],
 'c11s3.renew':['Which is replenished naturally on a short timescale?','Wind energy','Petroleum','Local clean water can run low before it is replaced','All water everywhere is always drinkable','The water cycle stops after one use'],
 'c12s1.const':['What is a constellation recognised by?','An apparent pattern of stars','A single planet','No, their distances from Earth can differ','Yes, every pattern lies at one distance','Yes, they must all orbit one another'],
 'c12s1.pole':['Which direction does the Pole Star help us find?','North','South','Follow the two outer bowl stars towards the Pole Star','Choose the brightest light anywhere in the sky','Follow the handle directly towards the Sun'],
 'c12s2.solar':['What does Earth orbit?','The Sun','The Moon','The Sun’s gravity bends Earth’s path','The Moon holds Earth in orbit around the Sun','Air pushes Earth along a circular track'],
 'c12s2.moon':['What is the Moon to Earth?','A natural satellite','A star','The Moon orbits Earth and Earth orbits the Sun','Both orbit Earth directly','Earth orbits the Moon and the Moon orbits the Sun'],
 'c12s3.galaxy':['Which is larger?','The Milky Way','Our Solar System','The Milky Way contains our Solar System','The Solar System contains the Milky Way','Both names mean the same thing'],
 'c12s3.day':['When are faint stars easiest to see?','On a clear dark night','At bright noon','They remain there, hidden by the bright sky','They leave the galaxy at sunrise','They stop producing light during the day']
};
export function variants(k,s,ch){
  const [guide,answer,trap,apply,wrong,other]=choices[k.id];
  const [question,why]=notes[k.id];
  const source=chapters[ch.no-1].pages[ch.sections.findIndex(x=>x.id===s.id)];
  const original=['guide','apply','scene'].map(form=>{
    const kind=form==='scene'?'apply':form;
    const support=kind==='guide',pic=support&&k.id==='c10s3.frog';
    const o=pic?[['froglet',answer],['tadpole',trap]]:support?[answer,trap]:[apply,wrong,other];
    const q={t:pic?'pic':'mcq',q:support?guide:question,o,a:0,
      why:pic?'A froglet has four legs and a shrinking tail. The younger tadpole swims using its long tail.':support?k.sum:why,
      hint:pic?'Check the legs and the length of the tail.':support?k.teach[0]:k.sum,
      misconceptions:support?[null,trap]:[null,wrong,other]};
    if(form==='scene'){
      const [prompt,right,trap,why]=situations[k.id];
      Object.assign(q,{q:prompt,o:[right,trap],why,hint:k.teach[0],misconceptions:[null,trap]});
    }
    return {id:k.id+'.'+form,form,challenge:{guide:-.85,apply:.6,scene:.25}[form],ch:ch.id,sec:s.id,concept:k.id,kind,qtype:q.t,pre:k.pre,
      source,status:'Authored from Class 6 notes · pending teacher review',q};
  });
  const [anchor,hint,...tasks]=investigations[k.id];
  // Retain every existing ID. The words in a fill-in answer are the exact
  // displayed tokens, whereas multiple choice items store an option index.
  const added=tasks.map(([question,...options],i)=>{
    const form=['recall','evidence','reason'][i],fill=i===0;
    const why=options.pop(),t=fill?'fill':'mcq';
    const q={t,q:question,o:options,a:fill?options[0]:0,why,hint,
      misconceptions:options.map((option,n)=>n?option:null)};
    return {id:k.id+'.'+form,form,challenge:[-.55,.1,1.15][i],ch:ch.id,sec:s.id,
      concept:k.id,kind:fill?'guide':'apply',qtype:t,pre:k.pre,source:anchor,
      status:'Class 6 Curiosity · pending teacher review',q};
  });
  return original.concat(added);
}
