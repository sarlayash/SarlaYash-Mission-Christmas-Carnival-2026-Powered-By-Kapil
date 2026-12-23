export interface IntroChapter {
  id: number;
  startSec: number;
  endSec: number;
  title: string;
  subtitle: string;
  narration: string;
  visualKind:
    | 'welcome'
    | 'characters'
    | 'controls'
    | 'collectibles'
    | 'dsa_part1'
    | 'dsa_part2'
    | 'pwa_save'
    | 'sleigh_awards';
  keyPoints: string[];
}

export const INTRO_TOTAL_SECONDS = 120;

export const INTRO_CHAPTERS: IntroChapter[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 15,
    title: 'Welcome to SarlaYash 2026',
    subtitle: 'Mission Christmas Carnival · Powered by Kapil',
    narration:
      'Welcome to SarlaYash Mission Christmas Carnival twenty twenty-six, powered by Kapil. Step into a glowing twilight village filled with falling snow, festive lights, music, and fifteen exciting levels where adventure meets Data Structures and Algorithms.',
    visualKind: 'welcome',
    keyPoints: [
      '15 unlockable Christmas village districts',
      'Built for both desktop keyboards and mobile touch screens',
      'Works offline as an installable Progressive Web App',
    ],
  },
  {
    id: 2,
    startSec: 15,
    endSec: 30,
    title: 'Meet the Village Characters',
    subtitle: 'Santa, Families, Children, Elves & Reindeer',
    narration:
      'As you stroll down every lantern-lit lane, you will meet Santa Claus, cheerful children, warm families, busy bakers, clever elves, and reindeer including Rudolph. Walk near anyone and press E, or tap the talk button, to hear their greeting and earn bonus points.',
    visualKind: 'characters',
    keyPoints: [
      'Santa Claus briefs you at the entrance of every level',
      'Children, families, and bakers share tips and bonus cheer',
      'Rudolph and Dasher wait beside the glowing Elf DSA Station',
    ],
  },
  {
    id: 3,
    startSec: 30,
    endSec: 45,
    title: 'Movement, Jumping & Controls',
    subtitle: 'Keyboard + Multi-Touch Mobile Pads',
    narration:
      'On desktop, move left and right with Arrow keys or A and D, jump with Space, W, or Up, and interact with E or Enter. On phones and tablets, use the responsive on-screen left, right, jump, and interact buttons. You can toggle mobile controls anytime from the top bar.',
    visualKind: 'controls',
    keyPoints: [
      'Desktop: Arrows / A-D to move · Space / W to jump · E to interact',
      'Mobile: On-screen multi-touch directional, jump, and interact pads',
      'Jump onto wooden ledges, snowy roofs, and moving snow lifts',
    ],
  },
  {
    id: 4,
    startSec: 45,
    endSec: 60,
    title: 'Collect Gifts, Food & Stars',
    subtitle: 'Unlock Higher Star Ratings on Every District',
    narration:
      'Every village district is packed with wrapped gifts, warm hot cocoa mugs, gingerbread cookies, candy canes, bells, and golden carnival stars. Reach the required gift count shown in the top bar to energize the Elf station, and collect extra treats to earn a three-star rating.',
    visualKind: 'collectibles',
    keyPoints: [
      'Required gift target is tracked live in the top-left HUD',
      'Stars give the highest score bonus (150–200 points each)',
      'Greeting villagers adds extra points toward your best score',
    ],
  },
  {
    id: 5,
    startSec: 60,
    endSec: 75,
    title: 'DSA Stations · Levels 1 to 7',
    subtitle: 'Arrays, Searching, Stacks, Queues & Sorting',
    narration:
      'At the end of each village street, visit the glowing Elf Station to play a hands-on puzzle. Levels one through seven teach array indexing, linear search, binary search, last-in first-out cookie stacks, first-in first-out boarding queues, linked lists, and bubble sort.',
    visualKind: 'dsa_part1',
    keyPoints: [
      'L1–L3: Arrays, Linear Search & Binary Search cocoa gauge',
      'L4–L6: LIFO Cookie Stack, FIFO Sleigh Queue & Linked Garland',
      'L7: Adjacent Bubble Sort swaps on the candy cane rack',
    ],
  },
  {
    id: 6,
    startSec: 75,
    endSec: 90,
    title: 'DSA Stations · Levels 8 to 15',
    subtitle: 'Hashing, Pointers, Trees, BFS & Priority Heap',
    narration:
      'From level eight onward, take on selection sort, insertion sort, hash table probing, two-pointer saddle balancing, sliding window festival streaks, pre-order binary tree lighting, shortest-path breadth-first search, and finally the Max-Priority sleigh loadout.',
    visualKind: 'dsa_part2',
    keyPoints: [
      'L8–L10: Selection Sort, Insertion Sort & Hash Table probing',
      'L11–L12: Two Pointers & Sliding Window carnival booths',
      'L13–L15: Binary Tree, BFS Shortest Path & Max-Priority Heap',
    ],
  },
  {
    id: 7,
    startSec: 90,
    endSec: 105,
    title: 'Auto-Save, Audio & Offline App',
    subtitle: 'Play Anywhere Without Losing Progress',
    narration:
      'Your unlocked levels, best scores, star ratings, player name, and audio preferences are automatically saved on your device. You can toggle the gentle holiday music box, sound effects, or mobile touch controls whenever you like, and install the app for offline play.',
    visualKind: 'pwa_save',
    keyPoints: [
      'Automatic localStorage save for all 15 levels and scores',
      'Toggle music, sound effects, and touch controls from the HUD',
      'Install via the Install App button (or Add to Home Screen on iOS)',
    ],
  },
  {
    id: 8,
    startSec: 105,
    endSec: 120,
    title: 'Verified Badges & Sleigh Finale',
    subtitle: 'Earn 5 PNG Badges & Your Official Certificate',
    narration:
      'Complete milestones to unlock five downloadable five-twelve pixel verified PNG badges, culminating in Grand Sleigh Captain. Customize your name anytime to download your high-resolution verified completion certificate, and verify its code right inside the app. Let the carnival begin!',
    visualKind: 'sleigh_awards',
    keyPoints: [
      '5 unlockable badges downloadable as 512×512 verified PNGs',
      'Editable name on your 1600×1130 official PNG certificate',
      'Built-in offline verification code checker inside Awards',
    ],
  },
];

export function formatTimeMMSS(totalSec: number): string {
  const clamped = Math.max(0, Math.min(INTRO_TOTAL_SECONDS, Math.floor(totalSec)));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
