/*
  ALL THE PLANTS LIVE HERE.

  To change a plant, edit the words between the quote marks and save the file.

  To use your own photo:
    1. Put the photo in the "pictures" folder, for example  my-monstera.jpg
    2. Change the picture line below to  "pictures/my-monstera.jpg"
  Upright photos look best. The page puts a simple white frame around them.

  type must be one of:  Leafy, Trailing, Succulent, Flowering
  To add a plant, copy a whole block from { to }, and paste it below another one.
*/

const PLANTS = [
  {
    name: "Monstera",
    type: "Leafy",
    picture: "pictures/monstera.svg",
    describe: "A monstera with large, deeply split leaves in a terracotta pot",
    story: "This one arrived with three leaves and plenty of ambition. Every new leaf comes out tightly rolled, and I check on it each morning until it opens. It has already claimed the best corner of the room.",
    place: "Living room, beside the big window",
    light: "Bright light, but out of strong direct sun",
    water: "Every 1 to 2 weeks, once the top of the soil is dry"
  },
  {
    name: "Snake plant",
    type: "Leafy",
    picture: "pictures/snake-plant.svg",
    describe: "A snake plant with tall, upright, yellow-edged leaves in a white pot",
    story: "The easiest plant in the house. I once forgot about it for a whole month and it didn't seem to notice. It stands by the door like a very patient doorman.",
    place: "Hallway, next to the coat hooks",
    light: "Bright, indirect light is best, but it copes with shade",
    water: "Every 2 to 4 weeks, when the soil is dry all the way down"
  },
  {
    name: "Pothos",
    type: "Trailing",
    picture: "pictures/pothos.svg",
    describe: "A pothos on a wooden stool, with heart-shaped leaves trailing down both sides",
    story: "It began as a single cutting in a glass of water on the kitchen counter. Now it has its own stool, and the longest vine is nearly at the floor. Most of my friends have a piece of it by now.",
    place: "Kitchen, on the tall wooden stool",
    light: "Medium to bright light, away from direct sun",
    water: "Every 1 to 2 weeks, once the top of the soil is dry"
  },
  {
    name: "String of hearts",
    type: "Trailing",
    picture: "pictures/string-of-hearts.svg",
    describe: "A string of hearts in a hanging pot, with thin strands of tiny heart-shaped leaves",
    story: "I bought it for the name and kept it for the leaves, which really are tiny hearts. The strands tangle if you so much as look at them. Untangling them is a quiet Sunday job that I rather enjoy.",
    place: "Bedroom, hanging near the window",
    light: "Plenty of bright light; a little gentle sun is welcome",
    water: "About every 2 weeks, once the soil has dried out"
  },
  {
    name: "Aloe vera",
    type: "Succulent",
    picture: "pictures/aloe-vera.svg",
    describe: "An aloe vera with thick, pointed, speckled leaves in a terracotta pot",
    story: "It keeps making baby plants around its edges, so there is always a spare one looking for a home. It leans towards the sun, and I turn the pot now and then to keep it straight.",
    place: "Kitchen windowsill",
    light: "Lots of bright light, close to a sunny window",
    water: "About every 3 weeks, and less in winter"
  },
  {
    name: "Jade plant",
    type: "Succulent",
    picture: "pictures/jade-plant.svg",
    describe: "A jade plant shaped like a small tree, with plump, rounded leaves",
    story: "With its thick trunk, it looks like a tiny old tree. It grows so slowly that I only notice when I look at old photos. When a leaf drops, I lay it on some soil, and sometimes it starts a new plant.",
    place: "Home office, on the desk by the window",
    light: "Very bright light, with a few hours of sun each day",
    water: "Every 2 to 3 weeks, once the soil is dry; less in winter"
  },
  {
    name: "Peace lily",
    type: "Flowering",
    picture: "pictures/peace-lily.svg",
    describe: "A peace lily with dark, glossy leaves and three white flowers",
    story: "The most dramatic plant I have. When it's thirsty it flops over completely, and a few hours after a drink it's upright again as if nothing had happened. The white flowers make up for all the theatre.",
    place: "Dining room, on the sideboard",
    light: "Medium light, with no direct sun",
    water: "About once a week, when the top of the soil feels dry"
  },
  {
    name: "Moth orchid",
    type: "Flowering",
    picture: "pictures/moth-orchid.svg",
    describe: "A moth orchid with two arching stems of pale pink flowers",
    story: "After its first flowers fell, it sat there for months doing nothing at all. I nearly gave up, and then a new stem appeared. The flowers last for weeks, so the wait was worth it.",
    place: "Bathroom, on the shelf by the frosted window",
    light: "Bright, soft light, with no harsh midday sun",
    water: "About once a week; let all the water drain away"
  }
];
