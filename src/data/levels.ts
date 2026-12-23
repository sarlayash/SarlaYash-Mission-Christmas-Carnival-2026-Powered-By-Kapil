import { CollectibleDef, CollectibleKind, DsaChallengeConfig, LevelConfig, NpcDef, PlatformDef, PropDef } from '../types/game';

const DSA_CHALLENGES: DsaChallengeConfig[] = [
  {
    type: 'array_index',
    topicLabel: 'Arrays · Index Access',
    stationName: 'Gift Shelf Array',
    prompt: 'Select the gift box located at zero-based index arr[3] to load Santa’s first crate.',
    hint: 'Arrays start counting from index 0 on the left: 0, 1, 2, 3.',
    complexity: 'O(1) lookup',
    values: [14, 28, 36, 42, 55, 63],
    target: 3,
    labels: ['Train', 'Bear', 'Drum', 'Globe', 'Book', 'Sled'],
  },
  {
    type: 'linear_search',
    topicLabel: 'Linear Search',
    stationName: 'Rudolph’s Bell Line',
    prompt: 'Scan each stocking sequentially from left to right until you uncover bell #37.',
    hint: 'Linear search inspects one slot at a time starting from index 0.',
    complexity: 'O(n) worst case',
    values: [19, 44, 12, 51, 37, 26],
    target: 37,
  },
  {
    type: 'binary_search',
    topicLabel: 'Binary Search',
    stationName: 'Hot Cocoa Gauge',
    prompt: 'Find the exact warm cocoa temperature 68° in the sorted gauge by checking the midpoint.',
    hint: 'Pick the middle value of the active range to discard half each turn.',
    complexity: 'O(log n) search',
    values: [48, 52, 56, 60, 64, 68, 72, 76, 80],
    target: 68,
  },
  {
    type: 'stack_lifo',
    topicLabel: 'Stack · LIFO',
    stationName: 'Gingerbread Cookie Stack',
    prompt: 'Serve cookies in Last-In, First-Out order: push Star, Bell, Wreath — then pop the top cookie!',
    hint: 'A Stack always removes the most recently pushed item from the top.',
    complexity: 'O(1) push / pop',
    values: [1, 2, 3],
    labels: ['Star', 'Bell', 'Wreath'],
  },
  {
    type: 'queue_fifo',
    topicLabel: 'Queue · FIFO',
    stationName: 'Sleigh Boarding Line',
    prompt: 'Board the waiting children in fair First-In, First-Out order so nobody cuts the queue.',
    hint: 'The first child to enter the front of the queue must board first.',
    complexity: 'O(1) enqueue / dequeue',
    values: [1, 2, 3, 4],
    labels: ['Aarav', 'Mira', 'Leo', 'Diya'],
  },
  {
    type: 'linked_list',
    topicLabel: 'Linked List',
    stationName: 'Garland Chain Repair',
    prompt: 'Reconnect the festive fairy-light nodes by linking each node’s next pointer in ascending order.',
    hint: 'Start from HEAD (10) → 20 → 30 → 40 → NULL to restore the glowing chain.',
    complexity: 'O(1) pointer insert',
    values: [10, 20, 30, 40],
  },
  {
    type: 'bubble_sort',
    topicLabel: 'Bubble Sort',
    stationName: 'Candy Cane Height Rack',
    prompt: 'Swap adjacent candy canes until the entire display rack is sorted from shortest to tallest.',
    hint: 'Compare neighboring pairs; swap whenever the left cane is taller than the right.',
    complexity: 'O(n²) swaps',
    values: [42, 18, 35, 12, 29],
  },
  {
    type: 'selection_sort',
    topicLabel: 'Selection Sort',
    stationName: 'Ornament Weight Table',
    prompt: 'Always tap the lightest remaining ornament in the unsorted section to place it in the next front slot.',
    hint: 'Selection sort repeatedly finds the minimum element and swaps it forward.',
    complexity: 'O(n²) scans',
    values: [54, 21, 39, 14, 28],
  },
  {
    type: 'insertion_sort',
    topicLabel: 'Insertion Sort',
    stationName: 'Stocking Date Organizer',
    prompt: 'Slide each highlighted stocking left until it rests neatly in its sorted position.',
    hint: 'Keep the left prefix sorted and insert the next card where it belongs.',
    complexity: 'O(n²) worst · O(n) nearly sorted',
    values: [15, 34, 22, 11, 29],
  },
  {
    type: 'hash_table',
    topicLabel: 'Hash Table · Probing',
    stationName: 'Toy Locker Buckets',
    prompt: 'Place each toy key into bucket (key % 5). If occupied, probe forward (+1 mod 5).',
    hint: 'Compute key mod 5 first, then move right if another toy already occupies that locker.',
    complexity: 'O(1) average',
    values: [12, 22, 14, 19],
  },
  {
    type: 'two_pointers',
    topicLabel: 'Two Pointers',
    stationName: 'Reindeer Saddle Balance',
    prompt: 'Move Left and Right pointers on the sorted gift weights so their pair sums exactly to 50.',
    hint: 'If sum < 50 move Left right; if sum > 50 move Right left.',
    complexity: 'O(n) linear scan',
    values: [10, 14, 21, 29, 36, 44],
    target: 50,
  },
  {
    type: 'sliding_window',
    topicLabel: 'Sliding Window',
    stationName: 'Carnival Joy Booths',
    prompt: 'Slide the 3-booth window across the street and lock the window with the highest total cheer.',
    hint: 'Check every contiguous group of 3 booths and select the maximum sum.',
    complexity: 'O(n) window pass',
    values: [8, 15, 6, 19, 24, 17, 9],
    target: 3,
  },
  {
    type: 'binary_tree',
    topicLabel: 'Binary Tree Traversal',
    stationName: 'Starlight Tree Ornaments',
    prompt: 'Light the ornaments in Pre-Order traversal: Root → Left Subtree → Right Subtree.',
    hint: 'Start at the star (1), go down left (2, 4, 5), then right (3, 6, 7).',
    complexity: 'O(n) nodes visited',
    values: [1, 2, 3, 4, 5, 6, 7],
    traversalOrder: 'preorder',
  },
  {
    type: 'bfs_path',
    topicLabel: 'BFS · Shortest Path',
    stationName: 'Lantern Village Map',
    prompt: 'Trace the shortest hop-by-hop route from Elf Hut (S) to Santa’s Cottage (G), skipping snowdrifts.',
    hint: 'Breadth-First Search finds the minimum number of steps across open snow tiles.',
    complexity: 'O(V + E) graph search',
    values: [4, 5],
  },
  {
    type: 'priority_heap',
    topicLabel: 'Max-Priority Queue',
    stationName: 'Grand Sleigh Loadout',
    prompt: 'Load gifts onto Santa’s sleigh in strictly highest-priority-first order to ignite takeoff!',
    hint: 'Always extract the largest urgency number remaining in the Max-Heap.',
    complexity: 'O(log n) extract-max',
    values: [45, 92, 68, 81, 57, 99],
    labels: ['Coats', 'Sleigh Star', 'Books', 'Cocoa Kit', 'Scarf', 'Master Wish'],
  },
];

const DISTRICT_META = [
  { title: 'Cocoa Courtyard', district: 'West Gate', skyTop: '#0A1E24', skyBottom: '#163D3E', auroraTint: 0x52d6a6, timeOfDay: 'twilight' as const, storyGoal: 'Greet Santa & children, gather gifts, and index the Gift Shelf Array.' },
  { title: 'Candy Cane Row', district: 'Market Lane', skyTop: '#0C1F2A', skyBottom: '#1D3E44', auroraTint: 0x62e0c1, timeOfDay: 'twilight' as const, storyGoal: 'Search the festive stocking row to recover Rudolph’s missing bell.' },
  { title: 'Cocoa Boiler Plaza', district: 'Steam Corner', skyTop: '#0D1C2E', skyBottom: '#1E3A4C', auroraTint: 0x69c7e6, timeOfDay: 'aurora' as const, storyGoal: 'Collect cocoa mugs and binary-search the exact serving temperature.' },
  { title: 'Gingerbread Bakery', district: 'Hearth Square', skyTop: '#161C2E', skyBottom: '#2B3548', auroraTint: 0xf4b860, timeOfDay: 'twilight' as const, storyGoal: 'Help the village baker serve families with a LIFO cookie stack.' },
  { title: 'Reindeer Stables', district: 'North Paddock', skyTop: '#081C21', skyBottom: '#143836', auroraTint: 0x4ed19d, timeOfDay: 'aurora' as const, storyGoal: 'Greet the reindeer herd and board children fairly with a FIFO queue.' },
  { title: 'Lantern Bridge', district: 'Frost Creek', skyTop: '#091829', skyBottom: '#18374A', auroraTint: 0x5ce0d6, timeOfDay: 'starlight' as const, storyGoal: 'Relink every fairy-light node to illuminate the creek bridge.' },
  { title: 'Elf Sorting Shed', district: 'Workshop Row', skyTop: '#0B1E22', skyBottom: '#1C443D', auroraTint: 0x68e3b0, timeOfDay: 'twilight' as const, storyGoal: 'Sort the candy cane display rack using adjacent Bubble Sort swaps.' },
  { title: 'Ornament Terrace', district: 'Bell Hill', skyTop: '#101B2E', skyBottom: '#22364E', auroraTint: 0xe6bf6a, timeOfDay: 'aurora' as const, storyGoal: 'Select the lightest ornament each pass for the grand terrace tree.' },
  { title: 'Stocking Alley', district: 'Family Walk', skyTop: '#11192A', skyBottom: '#243248', auroraTint: 0x71d8be, timeOfDay: 'starlight' as const, storyGoal: 'Organize family stockings along the wall using Insertion Sort.' },
  { title: 'Toy Locker Depot', district: 'Mail Express', skyTop: '#0A1C24', skyBottom: '#163B40', auroraTint: 0x59c5b2, timeOfDay: 'twilight' as const, storyGoal: 'Hash every parcel into the right locker bucket with linear probing.' },
  { title: 'Saddle Balance Yard', district: 'Flight Track', skyTop: '#0B1A2B', skyBottom: '#19374A', auroraTint: 0x66e0c7, timeOfDay: 'aurora' as const, storyGoal: 'Use two pointers to pair balanced saddle weights for the reindeer.' },
  { title: 'Carnival Midway', district: 'Ferris Green', skyTop: '#131B2E', skyBottom: '#26384B', auroraTint: 0xf4b860, timeOfDay: 'aurora' as const, storyGoal: 'Find the brightest 3-booth festival streak with a sliding window.' },
  { title: 'Starlight Fir Plaza', district: 'Crown Square', skyTop: '#071721', skyBottom: '#13353E', auroraTint: 0x52dfa6, timeOfDay: 'starlight' as const, storyGoal: 'Illuminate the giant pine in exact Pre-Order binary tree sequence.' },
  { title: 'Aurora Overlook', district: 'Ridge Path', skyTop: '#071625', skyBottom: '#15394D', auroraTint: 0x68f0ca, timeOfDay: 'aurora' as const, storyGoal: 'Trace the shortest BFS path across snowdrifts to reach Santa’s cottage.' },
  { title: 'Sleigh Launch Summit', district: 'North Pole Arch', skyTop: '#081524', skyBottom: '#1D4449', auroraTint: 0x76f5c9, timeOfDay: 'starlight' as const, storyGoal: 'Load gifts by Max-Priority Queue and launch Santa’s Grand Sleigh!' },
];

function buildLevelLayout(index: number): LevelConfig {
  const id = index + 1;
  const meta = DISTRICT_META[index];
  const dsa = DSA_CHALLENGES[index];
  const worldWidth = id === 15 ? 2450 : 2050 + (id % 3) * 200;
  const groundY = 580;

  // Varied elevated wooden platforms, cottage roofs, and moving snow lifts
  const platforms: PlatformDef[] = [
    { x: 320, y: 465, w: 185, kind: 'wood' },
    { x: 580, y: 390, w: 165, kind: id % 2 === 0 ? 'snow_ledge' : 'wood' },
    { x: 860, y: 455, w: 190, kind: 'moving', moveRange: 80, moveSpeed: 1.0 + (id % 4) * 0.18 },
    { x: 1170, y: 380, w: 175, kind: 'roof' },
    { x: 1470, y: 460, w: 195, kind: id % 3 === 0 ? 'moving' : 'wood', moveRange: 65, moveSpeed: 1.1 },
    { x: 1740, y: 395, w: 170, kind: 'snow_ledge' },
  ];
  if (worldWidth > 2200) {
    platforms.push({ x: 2020, y: 450, w: 180, kind: 'wood' });
  }

  // Festive scenery: cottages, carnival stalls, decorated trees, Ferris wheel, sleigh, lamps, snowmen
  const props: PropDef[] = [
    { kind: 'arch_carnival', x: 170, y: groundY },
    { kind: id % 2 === 0 ? 'stall_cocoa' : 'stall_bakery', x: 430, y: groundY },
    { kind: 'tree_decorated', x: 640, y: groundY, scale: 1.05 },
    { kind: 'lamp', x: 280, y: groundY },
    { kind: 'lamp', x: 760, y: groundY },
    { kind: 'cottage_warm', x: 960, y: groundY },
    { kind: 'snowman', x: 1135, y: groundY },
    { kind: id === 12 || id === 1 || id === 15 ? 'ferris_wheel' : 'tree_pine', x: 1320, y: groundY, scale: 1.0 },
    { kind: 'stall_toys', x: 1490, y: groundY },
    { kind: 'lamp', x: 1640, y: groundY },
    { kind: id % 2 === 1 ? 'stall_candy' : 'cottage_pine', x: 1770, y: groundY },
    { kind: 'tree_decorated', x: worldWidth - 360, y: groundY, scale: 1.15 },
    { kind: 'sleigh_parked', x: worldWidth - 190, y: groundY },
  ];

  // Living characters: Santa, elves, children, families, reindeer, Rudolph, baker
  const npcs: NpcDef[] = [
    {
      id: `l${id}_santa`,
      kind: 'santa',
      name: 'Santa Claus',
      x: 245,
      y: groundY,
      greeting:
        id === 15
          ? 'Ho ho ho! Ready the priority heap — tonight our sleigh flies across SarlaYash!'
          : `Ho ho ho! Welcome to ${meta.title}! Gather ${3 + (id % 3)} carnival gifts, then visit the ${dsa.stationName}.`,
    },
    {
      id: `l${id}_child1`,
      kind: id % 2 === 0 ? 'child_red' : 'child_blue',
      name: id % 2 === 0 ? 'Aarav' : 'Diya',
      x: 525,
      y: groundY,
      patrolRange: 45,
      greeting: 'Have you seen the hot cocoa stall? The village lights look magical tonight!',
    },
    {
      id: `l${id}_family`,
      kind: 'family',
      name: 'Village Family',
      x: 825,
      y: groundY,
      greeting: 'Happy Christmas Carnival 2026! Thank you for keeping the festival running smoothly.',
    },
    {
      id: `l${id}_baker`,
      kind: id % 3 === 0 ? 'baker' : 'child_red',
      name: id % 3 === 0 ? 'Mrs. Berry' : 'Mira',
      x: 1090,
      y: groundY,
      greeting:
        id % 3 === 0
          ? 'Fresh gingerbread cookies right out of the oven! Grab some along the rooftops.'
          : 'Try jumping onto the moving snow lift to reach the golden carnival star!',
    },
    {
      id: `l${id}_reindeer`,
      kind: id % 2 === 1 ? 'rudolph' : 'reindeer',
      name: id % 2 === 1 ? 'Rudolph' : 'Dasher',
      x: worldWidth - 480,
      y: groundY,
      patrolRange: 30,
      greeting: 'Ready for takeoff! Complete the DSA station ahead to light up our harness.',
    },
    {
      id: `l${id}_station`,
      kind: 'elf',
      name: `Elf Station · ${dsa.stationName}`,
      x: worldWidth - 290,
      y: groundY,
      isStation: true,
      greeting: dsa.prompt,
    },
  ];

  // Collectibles placed along ground arcs and elevated platforms so jumping feels rewarding
  const kinds: CollectibleKind[] = ['gift', 'cocoa', 'cookie', 'candy_cane', 'bell', 'star'];
  const collectibles: CollectibleDef[] = [
    { id: `l${id}_c1`, kind: 'gift', x: 320, y: 420, points: 100 },
    { id: `l${id}_c2`, kind: kinds[(id + 1) % 4], x: 390, y: 420, points: 80 },
    { id: `l${id}_c3`, kind: 'cookie', x: 580, y: 342, points: 90 },
    { id: `l${id}_c4`, kind: 'star', x: 640, y: 318, points: 150 },
    { id: `l${id}_c5`, kind: 'gift', x: 860, y: 405, points: 100 },
    { id: `l${id}_c6`, kind: 'cocoa', x: 1015, y: 525, points: 80 },
    { id: `l${id}_c7`, kind: 'candy_cane', x: 1170, y: 332, points: 90 },
    { id: `l${id}_c8`, kind: 'gift', x: 1245, y: 332, points: 120 },
    { id: `l${id}_c9`, kind: 'bell', x: 1470, y: 410, points: 100 },
    { id: `l${id}_c10`, kind: 'star', x: 1740, y: 342, points: 160 },
  ];
  if (worldWidth > 2200) {
    collectibles.push(
      { id: `l${id}_c11`, kind: 'gift', x: 1990, y: 398, points: 120 },
      { id: `l${id}_c12`, kind: 'star', x: 2070, y: 382, points: 200 }
    );
  }

  return {
    id,
    title: meta.title,
    district: meta.district,
    storyGoal: meta.storyGoal,
    worldWidth,
    skyTop: meta.skyTop,
    skyBottom: meta.skyBottom,
    auroraTint: meta.auroraTint,
    timeOfDay: meta.timeOfDay,
    requiredGifts: 3 + (id % 3),
    hasFlyingSleigh: id === 1 || id === 5 || id === 10 || id === 15,
    isFinale: id === 15,
    platforms,
    props,
    npcs,
    collectibles,
    dsa,
  };
}

export const LEVELS: LevelConfig[] = Array.from({ length: 15 }, (_, i) => buildLevelLayout(i));

export function getLevelById(id: number): LevelConfig {
  return LEVELS.find((lvl) => lvl.id === id) ?? LEVELS[0];
}
