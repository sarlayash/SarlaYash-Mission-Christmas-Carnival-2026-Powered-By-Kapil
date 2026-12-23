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
    prompt: 'Push all 3 cookies (Star, Bell, Wreath) onto the stack — then pop the top (last-in) cookie!',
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

const CHILD_NAMES = ['Aarav', 'Diya', 'Kabir', 'Ananya', 'Leo', 'Maya', 'Rohan', 'Zara', 'Vihaan', 'Nisha', 'Arjun', 'Tara', 'Sia', 'Dev', 'Kian'];
const REINDEER_NAMES = ['Rudolph', 'Dasher', 'Dancer', 'Prancer', 'Vixen', 'Comet', 'Cupid', 'Donner', 'Blitzen'];

function buildArchetypeProps(archetype: number, id: number, worldWidth: number, g: number): PropDef[] {
  const stallA: PropDef['kind'] = id % 2 === 0 ? 'stall_cocoa' : 'stall_bakery';
  const stallB: PropDef['kind'] = id % 3 === 0 ? 'stall_candy' : 'stall_toys';
  const cottageA: PropDef['kind'] = id % 2 === 0 ? 'cottage_pine' : 'cottage_warm';
  const cottageB: PropDef['kind'] = id % 2 === 0 ? 'cottage_warm' : 'cottage_pine';

  switch (archetype) {
    case 0: // Courtyard Promenade (L1, L6, L11)
      return [
        { kind: 'arch_carnival', x: 125, y: g },
        { kind: 'lamp', x: 350, y: g },
        { kind: stallA, x: 605, y: g },
        { kind: 'tree_decorated', x: 860, y: g, scale: 1.02 },
        { kind: cottageA, x: 1135, y: g },
        { kind: 'snowman', x: 1300, y: g },
        { kind: 'ferris_wheel', x: 1495, y: g, scale: 0.96 },
        { kind: stallB, x: 1705, y: g },
        { kind: 'lamp', x: worldWidth - 460, y: g },
        { kind: 'tree_decorated', x: worldWidth - 260, y: g, scale: 1.08 },
        { kind: 'sleigh_parked', x: worldWidth - 135, y: g },
      ];
    case 1: // Market Rooftops (L2, L7, L12)
      return [
        { kind: 'arch_carnival', x: 125, y: g },
        { kind: stallA, x: 595, y: g },
        { kind: 'lamp', x: 710, y: g },
        { kind: stallB, x: 845, y: g },
        { kind: 'tree_pine', x: 1035, y: g, scale: 0.95 },
        { kind: cottageB, x: 1270, y: g },
        { kind: 'snowman', x: 1455, y: g },
        { kind: id === 12 ? 'ferris_wheel' : 'stall_cocoa', x: 1680, y: g, scale: id === 12 ? 0.98 : 1 },
        { kind: 'lamp', x: worldWidth - 465, y: g },
        { kind: 'tree_decorated', x: worldWidth - 265, y: g, scale: 1.06 },
        { kind: 'sleigh_parked', x: worldWidth - 135, y: g },
      ];
    case 2: // Alpine Switchback (L3, L8, L13)
      return [
        { kind: 'arch_carnival', x: 125, y: g },
        { kind: 'tree_pine', x: 405, y: g, scale: 0.92 },
        { kind: cottageA, x: 690, y: g },
        { kind: 'lamp', x: 890, y: g },
        { kind: 'tree_decorated', x: 1120, y: g, scale: 1.08 },
        { kind: stallA, x: 1355, y: g },
        { kind: 'snowman', x: 1515, y: g },
        { kind: cottageB, x: 1705, y: g },
        { kind: 'lamp', x: worldWidth - 455, y: g },
        { kind: 'tree_decorated', x: worldWidth - 255, y: g, scale: 1.06 },
        { kind: 'sleigh_parked', x: worldWidth - 135, y: g },
      ];
    case 3: // Village Hearth Walk (L4, L9, L14)
      return [
        { kind: 'arch_carnival', x: 125, y: g },
        { kind: 'snowman', x: 350, y: g },
        { kind: cottageB, x: 595, y: g },
        { kind: 'lamp', x: 800, y: g },
        { kind: stallA, x: 990, y: g },
        { kind: 'tree_decorated', x: 1245, y: g, scale: 1.02 },
        { kind: cottageA, x: 1500, y: g },
        { kind: 'lamp', x: 1620, y: g },
        { kind: stallB, x: 1720, y: g },
        { kind: 'tree_decorated', x: worldWidth - 265, y: g, scale: 1.05 },
        { kind: 'sleigh_parked', x: worldWidth - 135, y: g },
      ];
    default: // Summit Runway (L5, L10, L15 Grand Finale)
      return [
        { kind: 'arch_carnival', x: 125, y: g },
        { kind: 'lamp', x: 350, y: g },
        { kind: stallB, x: 610, y: g },
        { kind: cottageA, x: 860, y: g },
        { kind: 'tree_decorated', x: 1120, y: g, scale: 1.06 },
        { kind: 'snowman', x: 1295, y: g },
        { kind: 'ferris_wheel', x: 1535, y: g, scale: 1.0 },
        { kind: stallA, x: 1795, y: g },
        { kind: cottageB, x: 2045, y: g },
        { kind: 'lamp', x: worldWidth - 465, y: g },
        { kind: 'tree_decorated', x: worldWidth - 265, y: g, scale: 1.12 },
        { kind: 'sleigh_parked', x: worldWidth - 135, y: g },
      ];
  }
}

function buildArchetypePlatforms(archetype: number, id: number): PlatformDef[] {
  const speedBoost = 0.92 + (id % 4) * 0.14;
  switch (archetype) {
    case 0: // Courtyard Promenade — welcoming staircase, high canopy bridge, moving lift
      return [
        { x: 415, y: 468, w: 140, kind: 'wood' },
        { x: 675, y: 368, w: 165, kind: 'snow_ledge' },
        { x: 965, y: 325, w: 175, kind: 'wood' },
        { x: 1275, y: 356, w: 165, kind: 'moving', moveRange: 80, moveSpeed: speedBoost },
        { x: 1615, y: 318, w: 170, kind: 'snow_ledge' },
        { x: 1900, y: 446, w: 140, kind: 'wood' },
      ];
    case 1: // Market Rooftops — rhythmic bazaar jumps & double-jump star skyway
      return [
        { x: 405, y: 468, w: 135, kind: 'wood' },
        { x: 625, y: 360, w: 155, kind: 'roof' },
        { x: 915, y: 318, w: 155, kind: 'snow_ledge' },
        { x: 1185, y: 355, w: 160, kind: 'moving', moveRange: 75, moveSpeed: speedBoost },
        { x: 1545, y: 325, w: 165, kind: 'roof' },
        { x: 1890, y: 446, w: 140, kind: 'wood' },
      ];
    case 2: // Alpine Switchback — elevated ledges & smooth gondola crossing
      return [
        { x: 435, y: 470, w: 145, kind: 'snow_ledge' },
        { x: 695, y: 356, w: 165, kind: 'roof' },
        { x: 970, y: 316, w: 150, kind: 'snow_ledge' },
        { x: 1265, y: 348, w: 170, kind: 'moving', moveRange: 90, moveSpeed: speedBoost },
        { x: 1585, y: 316, w: 165, kind: 'snow_ledge' },
        { x: 1885, y: 434, w: 135, kind: 'wood' },
      ];
    case 3: // Village Hearth Walk — wide courtyard bridges & dual moving snow lifts
      return [
        { x: 410, y: 468, w: 135, kind: 'wood' },
        { x: 670, y: 352, w: 165, kind: 'roof' },
        { x: 975, y: 365, w: 160, kind: 'moving', moveRange: 75, moveSpeed: speedBoost },
        { x: 1280, y: 318, w: 165, kind: 'snow_ledge' },
        { x: 1580, y: 352, w: 165, kind: 'moving', moveRange: 75, moveSpeed: speedBoost + 0.1 },
        { x: 1915, y: 442, w: 135, kind: 'wood' },
      ];
    default: // Summit Runway — grand long climb with twin moving lifts & high star skyway
      return [
        { x: 420, y: 468, w: 140, kind: 'wood' },
        { x: 680, y: 358, w: 165, kind: 'snow_ledge' },
        { x: 970, y: 306, w: 165, kind: 'roof' },
        { x: 1295, y: 356, w: 165, kind: 'moving', moveRange: 85, moveSpeed: speedBoost },
        { x: 1610, y: 304, w: 170, kind: 'snow_ledge' },
        { x: 1925, y: 352, w: 165, kind: 'moving', moveRange: 85, moveSpeed: speedBoost + 0.12 },
        { x: 2235, y: 444, w: 145, kind: 'wood' },
      ];
  }
}

function buildLevelLayout(index: number): LevelConfig {
  const id = index + 1;
  const meta = DISTRICT_META[index];
  const dsa = DSA_CHALLENGES[index];
  const archetype = index % 5;
  const groundY = 590;
  const worldWidth = archetype === 4 ? (id === 15 ? 2760 : 2640) : 2280 + (id % 2) * 80;
  const requiredGifts = id === 15 ? 6 : id >= 11 ? 5 : id >= 7 ? 4 : id >= 4 ? 4 : 3;

  const props = buildArchetypeProps(archetype, id, worldWidth, groundY);
  const platforms = buildArchetypePlatforms(archetype, id);

  // Open-air NPC cast with >= 180px horizontal spacing and clear of entrance arch & stalls
  const childName = CHILD_NAMES[index % CHILD_NAMES.length];
  const reindeerName = REINDEER_NAMES[index % REINDEER_NAMES.length];
  const npcs: NpcDef[] = [
    {
      id: `l${id}_santa`,
      kind: 'santa',
      name: 'Santa Claus',
      x: 305,
      y: groundY,
      greeting:
        id === 15
          ? `Ho ho ho! Collect ${requiredGifts} gifts and ready the priority heap — tonight our sleigh flies across SarlaYash!`
          : `Ho ho ho! Welcome to ${meta.title}! Gather ${requiredGifts} gifts, then visit the ${dsa.stationName}.`,
    },
    {
      id: `l${id}_child1`,
      kind: id % 2 === 0 ? 'child_red' : 'child_blue',
      name: childName,
      x: 725,
      y: groundY,
      patrolRange: 34,
      greeting: 'Press Space twice for a sparkly double jump up to the snowy sky ledges!',
    },
    {
      id: `l${id}_family`,
      kind: 'family',
      name: 'Village Family',
      x: 995,
      y: groundY,
      greeting: 'Happy Christmas Carnival 2026! The aurora lights look breathtaking tonight.',
    },
    {
      id: `l${id}_baker`,
      kind: id % 2 === 0 ? 'baker' : 'child_red',
      name: id % 2 === 0 ? 'Mrs. Berry' : 'Mira',
      x: 1385,
      y: groundY,
      greeting:
        id % 2 === 0
          ? 'Ride the golden moving snow lift to reach the rooftop star caches!'
          : 'Tap Down or S to drop smoothly down through any wooden boardwalk.',
    },
    {
      id: `l${id}_reindeer`,
      kind: id % 2 === 1 ? 'rudolph' : 'reindeer',
      name: reindeerName,
      x: worldWidth - 535,
      y: groundY,
      patrolRange: 26,
      greeting: 'Ready for takeoff! Clear the Elf DSA station right ahead to light our sleigh.',
    },
    {
      id: `l${id}_station`,
      kind: 'elf',
      name: `Elf Station · ${dsa.stationName}`,
      x: worldWidth - 335,
      y: groundY,
      isStation: true,
      greeting: dsa.prompt,
    },
  ];

  // Collectibles cleanly anchored 44px above each platform + rewarding sky arcs (never inside doors!)
  const treatCycle: CollectibleKind[] = ['gift', 'cookie', 'candy_cane', 'cocoa', 'bell'];
  const collectibles: CollectibleDef[] = platforms.flatMap((pl, pi) => {
    const kind = pi === platforms.length - 1 ? 'star' : treatCycle[(id + pi) % treatCycle.length];
    const items: CollectibleDef[] = [
      {
        id: `l${id}_p${pi}_a`,
        kind: pi === 0 ? 'gift' : kind,
        x: pl.x,
        y: pl.y - 44,
        points: kind === 'star' ? 160 : 100,
      },
    ];
    if (pi % 2 === 1) {
      items.push({
        id: `l${id}_p${pi}_b`,
        kind: 'star',
        x: pl.x + (pi === 1 ? -46 : 46),
        y: pl.y - 76,
        points: 150,
      });
    } else if (pi === 0) {
      items.push({
        id: `l${id}_p0_arc`,
        kind: 'cocoa',
        x: pl.x + 120,
        y: pl.y - 72,
        points: 90,
      });
    }
    return items;
  });

  // Two friendly ground-lane gifts along open snowy plaza stretches (clear of stalls & cottage doors!)
  const g1X = archetype === 0 ? 760 : archetype === 2 ? 500 : archetype === 3 ? 445 : 735;
  const g2X = archetype === 2 ? 1515 : archetype === 4 ? 1660 : 1605;
  collectibles.push(
    { id: `l${id}_g1`, kind: 'gift', x: g1X, y: groundY - 40, points: 100 },
    { id: `l${id}_g2`, kind: 'candy_cane', x: g2X, y: groundY - 40, points: 90 }
  );
  if (archetype === 4) {
    collectibles.push({
      id: `l${id}_finale_star`,
      kind: 'star',
      x: 1535,
      y: 232,
      points: 220,
    });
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
    requiredGifts,
    hasFlyingSleigh: id === 1 || id === 3 || id === 5 || id === 8 || id === 10 || id === 12 || id === 15,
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
