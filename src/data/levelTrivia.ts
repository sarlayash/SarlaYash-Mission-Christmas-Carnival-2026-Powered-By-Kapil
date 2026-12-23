export interface LevelTrivia {
  levelId: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  funFact: string;
}

export interface WheelPrize {
  id: string;
  label: string;
  shortLabel: string;
  points: number;
  color: string;
  textColor: string;
  description: string;
}

export const LEVEL_TRIVIA: LevelTrivia[] = [
  {
    levelId: 1,
    question: 'Which country is widely credited with starting the tradition of decorated Christmas trees?',
    options: ['France', 'Germany', 'Canada', 'Italy'],
    correctIndex: 1,
    explanation: 'Germany popularized decorated indoor evergreens in the 16th century, decorating them with candles and apples.',
    funFact: 'The very first artificial Christmas trees in the 19th century were made in Germany using green-dyed goose feathers!',
  },
  {
    levelId: 2,
    question: 'Which reindeer is famous for guiding Santa’s sleigh with a glowing red nose?',
    options: ['Dasher', 'Comet', 'Rudolph', 'Blitzen'],
    correctIndex: 2,
    explanation: 'Rudolph joined Santa’s team in Robert L. May’s 1939 storybook to light the foggy night sky.',
    funFact: 'Reindeer are the only deer species in which both males and females grow antlers — and male reindeer shed theirs before winter, so Santa’s sleigh team is scientifically all female!',
  },
  {
    levelId: 3,
    question: 'What warm sweet treat is traditionally left out for Santa in many households?',
    options: ['Lemonade & toast', 'Milk & cookies', 'Tea & popcorn', 'Juice & waffles'],
    correctIndex: 1,
    explanation: 'Leaving milk and cookies became a popular holiday gesture during the 1930s to thank Santa on his long journey.',
    funFact: 'In Sweden, children sometimes leave out a warm bowl of rice porridge instead of cookies, and in Ireland they leave mince pies!',
  },
  {
    levelId: 4,
    question: 'How does Santa’s classic red suit get paired with the green pine tree colors?',
    options: ['They are complementary colors', 'They are both primary colors', 'They look identical in snow', 'Both glow in UV light'],
    correctIndex: 0,
    explanation: 'Red and green sit opposite each other on the color wheel, giving holiday scenes warm contrast and sparkle.',
    funFact: 'Gingerbread houses were inspired by the Brothers Grimm fairy tale "Hansel and Gretel" published in Germany in 1812!',
  },
  {
    levelId: 5,
    question: 'Counting Rudolph, how many reindeer pull Santa’s sleigh in the classic song?',
    options: ['Six', 'Seven', 'Eight', 'Nine'],
    correctIndex: 3,
    explanation: 'The poem lists eight reindeer — Dasher, Dancer, Prancer, Vixen, Comet, Cupid, Donner, and Blitzen — plus Rudolph makes nine!',
    funFact: 'Real Arctic reindeer eyes actually change color from golden in summer to deep blue in winter to help them see better in twilight!',
  },
  {
    levelId: 6,
    question: 'What holiday song was originally written for Thanksgiving before becoming a Christmas favorite?',
    options: ['Silent Night', 'Jingle Bells', 'Deck the Halls', 'We Wish You a Merry Christmas'],
    correctIndex: 1,
    explanation: 'James Lord Pierpont wrote "Jingle Bells" in 1857 under the title "One Horse Open Sleigh" for Thanksgiving.',
    funFact: '"Jingle Bells" was the very first song ever broadcast from outer space — played by Gemini 6 astronauts in December 1965 with a tiny harmonica and sleigh bells!',
  },
  {
    levelId: 7,
    question: 'Which striped holiday sweet is shaped like a shepherd’s staff or the letter J?',
    options: ['Peppermint bark', 'Candy cane', 'Marshmallow', 'Caramel square'],
    correctIndex: 1,
    explanation: 'Candy canes became peppermint-striped icons in the early 1900s and hang cleanly on Christmas tree branches.',
    funFact: 'The largest candy cane ever recorded in history was over 51 feet long and made in Geneva, Illinois!',
  },
  {
    levelId: 8,
    question: 'What shape are all natural snowflakes built around?',
    options: ['Four sides', 'Five sides', 'Six sides', 'Eight sides'],
    correctIndex: 2,
    explanation: 'Water molecules bond in hexagonal crystals, giving snowflakes six-sided symmetry.',
    funFact: 'Despite their delicate sparkle, snow reflects up to 90% of sunlight and acts as a natural sound absorber, making snowy nights feel peacefully hushed!',
  },
  {
    levelId: 9,
    question: 'Where do children hang stockings on Christmas Eve waiting for small surprises?',
    options: ['On the front porch', 'By the fireplace mantel', 'Under the sofa', 'On the mailbox'],
    correctIndex: 1,
    explanation: 'Hanging stockings near the hearth traces back to folklore about gold coins drying by the fireplace.',
    funFact: 'In the Netherlands, children set wooden shoes by the fireplace filled with carrots and hay for Sinterklaas’s horse!',
  },
  {
    levelId: 10,
    question: 'What year was the very first commercially printed Christmas card created?',
    options: ['1780', '1843', '1905', '1952'],
    correctIndex: 1,
    explanation: 'Sir Henry Cole commissioned artist John Callcott Horsley to print the first holiday card in London in 1843.',
    funFact: 'Every year, post offices around the world deliver hundreds of thousands of letters addressed simply to "Santa Claus, North Pole"!',
  },
  {
    levelId: 11,
    question: 'Which cozy winter beverage is traditionally topped with whipped cream or mini marshmallows?',
    options: ['Iced cider', 'Hot cocoa', 'Mint lemonade', 'Ginger soda'],
    correctIndex: 1,
    explanation: 'Hot chocolate has comforted winter travelers for centuries and is a staple of festive village markets.',
    funFact: 'According to legend, marshmallows became popular in hot cocoa because they slowly melt into a creamy vanilla layer that keeps the drink warmer longer!',
  },
  {
    levelId: 12,
    question: 'In the song "The Twelve Days of Christmas," how many total gifts are given across all 12 days?',
    options: ['78', '144', '256', '364'],
    correctIndex: 3,
    explanation: 'Adding each day’s repeated gifts (1 + 3 + 6 + ... + 78) equals 364 gifts — one short of a full year!',
    funFact: 'The tallest floating Christmas tree ever displayed in Rio de Janeiro stood over 278 feet tall — nearly as tall as the Statue of Liberty!',
  },
  {
    levelId: 13,
    question: 'Which natural light show dances green and gold in the sky above the Arctic Circle?',
    options: ['Solar eclipse', 'Aurora Borealis', 'Meteor shower', 'Moonbow'],
    correctIndex: 1,
    explanation: 'Solar particles colliding with Earth’s upper atmosphere create glowing emerald and violet aurora curtains.',
    funFact: 'The word "Aurora" comes from the Roman goddess of dawn, and in Finnish folklore the lights are called "revontulet" — meaning "firefox"!',
  },
  {
    levelId: 14,
    question: 'Which festive red plant is native to Mexico and famous for winter decorations?',
    options: ['Tulip', 'Poinsettia', 'Sunflower', 'Lavender'],
    correctIndex: 1,
    explanation: 'Poinsettias bloom bright crimson leaves in December and were introduced to the US by diplomat Joel Poinsett.',
    funFact: 'The bright red "petals" on a poinsettia aren’t flowers at all — they are colorful leaves called bracts surrounding tiny golden flowers in the center!',
  },
  {
    levelId: 15,
    question: 'What is the traditional Dutch name that inspired the English name "Santa Claus"?',
    options: ['Father Frost', 'Sinterklaas', 'Kris Kringle', 'Old St. Jack'],
    correctIndex: 1,
    explanation: 'Dutch settlers brought the legend of "Sinterklaas" (Saint Nicholas) to New Amsterdam, which evolved into "Santa Claus."',
    funFact: 'Even during space missions, astronauts celebrate Christmas aboard the International Space Station with miniature trees, floating ornaments, and family video calls!',
  },
];

export const BONUS_WHEEL_PRIZES: WheelPrize[] = [
  {
    id: 'grand_trophy',
    label: 'Grand Trophy',
    shortLabel: '+1000 PTS',
    points: 1000,
    color: '#D4A853',
    textColor: '#091B18',
    description: 'Jackpot! You won the SarlaYash 2026 Grand Trophy bonus!',
  },
  {
    id: 'cocoa_warmup',
    label: 'Cocoa Warm-Up',
    shortLabel: '+200 PTS',
    points: 200,
    color: '#17493D',
    textColor: '#FAF6EE',
    description: 'A steaming mug of holiday cheer boosts your score by +200!',
  },
  {
    id: 'rudolph_turbo',
    label: 'Rudolph Turbo',
    shortLabel: '+400 PTS',
    points: 400,
    color: '#B91C1C',
    textColor: '#FAF6EE',
    description: 'Rudolph lights the runway with a sparkling +400 bonus!',
  },
  {
    id: 'santa_blessing',
    label: 'Santa Blessing',
    shortLabel: '+250 PTS',
    points: 250,
    color: '#123A32',
    textColor: '#F6D483',
    description: 'Santa adds +250 extra carnival points to your record!',
  },
  {
    id: 'golden_star',
    label: 'Golden Star',
    shortLabel: '+500 PTS',
    points: 500,
    color: '#E6BF6A',
    textColor: '#091B18',
    description: 'Bright as the North Star — +500 bonus points awarded!',
  },
  {
    id: 'elf_gift',
    label: 'Elf Mystery Gift',
    shortLabel: '+350 PTS',
    points: 350,
    color: '#991B1B',
    textColor: '#FAF6EE',
    description: 'The workshop elves packed +350 bonus points inside!',
  },
  {
    id: 'aurora_spark',
    label: 'Aurora Spark',
    shortLabel: '+600 PTS',
    points: 600,
    color: '#1C5E4D',
    textColor: '#FAF6EE',
    description: 'Northern lights bless your sleigh with +600 bonus points!',
  },
  {
    id: 'bell_chime',
    label: 'Silver Bell',
    shortLabel: '+300 PTS',
    points: 300,
    color: '#7F1D1D',
    textColor: '#F6D483',
    description: 'Every jingle bell rings out +300 bonus carnival points!',
  },
];

export function getTriviaByLevelId(levelId: number): LevelTrivia {
  return LEVEL_TRIVIA.find((t) => t.levelId === levelId) ?? LEVEL_TRIVIA[0];
}
