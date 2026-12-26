// Page anchors checked against the supplied 254-page Curiosity volume.
// The illustrations are prompts, never sources of scale readings or measurements.
export const chapters = [
  ['The Wonderful World of Science',['1–5','6–8'], 'A fair test','6–7'],
  ['Diversity in the Living World',['9–13','14–22','23–34'], 'Follow the veins','17–19'],
  ['Mindful Eating',['35–38','39–47','48–50','51–60'], 'A test for starch','48–49'],
  ['Exploring Magnets',['61–63','64–67','68–78'], 'Push or pull?','68–70'],
  ['Measurement of Length and Motion',['79–83','84–87','87–100'], 'Move the ruler','84–86'],
  ['Materials Around Us',['101–105','106–110','110–122'], 'Let light through','108–110'],
  ['Temperature and its Measurement',['123–125','125–129','130–142'], 'Read the scale','130–133'],
  ['A Journey through States of Water',['143–150','151–156','157–162'], 'A cold glass','146–150'],
  ['Methods of Separation in Everyday Life',['163–166','167–172','173–182'], 'Through the filter','170–172'],
  ['Living Creatures',['183–187','188–195','196–206'], 'Watch a seed grow','188–195'],
  ['Nature’s Treasures',['207–213','214–220','221–230'], 'Hold the soil','216–220'],
  ['Beyond Earth',['231–237','238–246','247–252'], 'Day and night sky','233–238']
].map(([title,pages,lab,source],i)=>({no:i+1,title,pages,lab,source}));

// The key is the same as the source lesson, the Rive artboard and its rendered poster.
export const scenes={
 c1s1:['Ladybird on a dewy leaf','What can you see? What would you need to test?'],
 c1s2:['Two pots in the same sunlight','What could you change in just one pot to test your idea?'],
 c2s1:['A bee visiting a flower','Think about what the bee takes away from the flower.'],
 c2s2:['Veins in a broad leaf','Follow a vein from the centre. Where does it branch?'],
 c2s3:['Camel in the desert','Look at the camel’s feet. How might their shape help on sand?'],
 c3s1:['Grinding chutney with a stone','What would change if you made this chutney in a mixer?'],
 c3s2:['A plate of different foods','Which food gives energy? Which helps the body grow?'],
 c3s3:['Iodine on a piece of potato','What does the dark blue patch tell you about the potato?'],
 c3s4:['Different kinds of grain','Think of a meal you could make with a locally grown millet.'],
 c4s1:['A bar magnet and metal clips','What could you try in place of a metal clip?'],
 c4s2:['A compass needle','Imagine turning the case. Which direction will the needle settle in?'],
 c4s3:['Two bar magnets','What might happen if you turn one magnet around?'],
 c5s1:['A ruler with equal divisions','Why might two people get different answers using their hands instead?'],
 c5s2:['A pencil beside a ruler','Which two readings would you need to find the length?'],
 c5s3:['A playground swing','Describe the motion of the seat after a push.'],
 c6s1:['Three spoons made of different materials','What stays the same? What property could you use to group them?'],
 c6s2:['A star behind glass','Could you still see the edges through frosted glass?'],
 c6s3:['Salt going into water','If you can no longer see the salt after stirring, where did it go?'],
 c7s1:['Ice water and a warm drink','How could you compare their temperatures without touching them?'],
 c7s2:['Digital clinical thermometer','Where would the reading appear on this instrument?'],
 c7s3:['A liquid thermometer','What happens to the column when the temperature rises?'],
 c8s1:['Droplets outside a cold glass','How could water get to the outside of the glass?'],
 c8s2:['Ice cubes in a puddle','What changes as the ice warms?'],
 c8s3:['Rain over mountains and a lake','Trace a possible journey from lake to cloud and back.'],
 c9s1:['Small stones mixed with dal','How could you remove only the stones?'],
 c9s2:['Tea leaves in a strainer','What passes through the mesh? What stays behind?'],
 c9s3:['Salt at a coastal evaporation pond','What was here before the white crystals appeared?'],
 c10s1:['Sensitive plant','What happens when a sensitive plant responds to touch?'],
 c10s2:['Young seedling with a root','Find the root and the shoot. Are they growing in the same direction?'],
 c10s3:['Frog on a lily pad','How did this animal move when it was a tadpole?'],
 c11s1:['Wind turbine','What makes the blades turn?'],
 c11s2:['Trees on a riverbank','What could happen to the riverbank if the trees disappeared?'],
 c11s3:['Pieces of coal','Could a used piece of coal be replaced in your lifetime?'],
 c12s1:['The seven stars of Saptarishi','Can you trace the handle and bowl of the Big Dipper?'],
 c12s2:['The Moon and its craters','Where does the light we see from the Moon come from?'],
 c12s3:['Model of a galaxy','Can you imagine where our Solar System fits in the Milky Way?']
};
export const covers=['c1s2','c2s2','c3s3','c4s3','c5s2','c6s2','c7s3','c8s1','c9s2','c10s2','c11s2','c12s1'];
