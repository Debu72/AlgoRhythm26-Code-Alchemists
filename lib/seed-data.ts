import { Quiz, QuizAttempt, UserProfile } from "./types";

export const DEMO_USERS: UserProfile[] = [
  {
    id: "user-aarav",
    name: "Aarav Mehta",
    email: "aarav.mehta@studyhall.edu",
    role: "11th Grade Student",
    bio: "Exploring physics, world history, and building quick revision quizzes for my study group.",
    avatarColor: "bg-blue-600",
    joinedAt: "2026-09-12",
  },
  {
    id: "user-maya",
    name: "Maya Lin",
    email: "maya.lin@campusnotes.org",
    role: "Biology Mentor",
    bio: "I love turning tricky textbook chapters into clear, bite-sized practice rounds.",
    avatarColor: "bg-emerald-600",
    joinedAt: "2026-08-20",
  },
];

export const INITIAL_QUIZZES: Quiz[] = [
  {
    id: "quiz-cells-life",
    title: "Inside the Living Cell",
    description:
      "A friendly tour through cell parts, energy makers, and how plants and animals keep life running.",
    subject: "Science",
    difficulty: "Starter",
    estimatedMinutes: 4,
    creator: {
      id: "user-maya",
      name: "Maya Lin",
      role: "Biology Mentor",
      avatarColor: "bg-emerald-600",
    },
    createdAt: "2026-11-18",
    attemptsCount: 318,
    averageScore: 84,
    status: "published",
    featured: true,
    questions: [
      {
        id: "q-cell-1",
        prompt:
          "Which part of the cell turns food molecules into usable energy and is often called the cell's powerhouse?",
        options: ["Nucleus", "Mitochondria", "Ribosome", "Golgi body"],
        correctIndex: 1,
        explanation:
          "Mitochondria convert nutrients into chemical energy (ATP) that powers nearly everything a cell does.",
      },
      {
        id: "q-cell-2",
        prompt:
          "What extra outer layer gives plant cells their firm, boxy shape compared to animal cells?",
        options: [
          "Cell wall",
          "Cytoplasm",
          "Nuclear membrane",
          "Vacuole lining",
        ],
        correctIndex: 0,
        explanation:
          "Plant cells have a sturdy cell wall made of cellulose outside their flexible cell membrane.",
      },
      {
        id: "q-cell-3",
        prompt:
          "Where inside a plant cell does photosynthesis capture sunlight to make sugar?",
        options: ["Lysosome", "Chloroplast", "Centriole", "Endoplasmic net"],
        correctIndex: 1,
        explanation:
          "Chloroplasts contain green chlorophyll, which absorbs light energy to build glucose from water and carbon dioxide.",
      },
      {
        id: "q-cell-4",
        prompt:
          "Which tiny cell structures act like workshops that assemble proteins from amino acids?",
        options: ["Ribosomes", "Vacuoles", "Chromosomes", "Plastids"],
        correctIndex: 0,
        explanation:
          "Ribosomes read genetic instructions and link amino acids together into proteins.",
      },
      {
        id: "q-cell-5",
        prompt:
          "Which structure acts like a selective gatekeeper, controlling what enters and leaves the cell?",
        options: ["Nucleolus", "Cell membrane", "Cytoplasm", "Mitochondria"],
        correctIndex: 1,
        explanation:
          "The cell membrane lets helpful nutrients in and keeps harmful substances out.",
      },
    ],
  },
  {
    id: "quiz-mental-geometry",
    title: "Everyday Geometry & Angles",
    description:
      "Sharpen your intuition on triangles, circles, and smart shortcuts without needing a calculator.",
    subject: "Mathematics",
    difficulty: "Starter",
    estimatedMinutes: 5,
    creator: {
      id: "user-liam",
      name: "Liam Patel",
      role: "Math Peer Tutor",
      avatarColor: "bg-indigo-600",
    },
    createdAt: "2026-11-22",
    attemptsCount: 245,
    averageScore: 79,
    status: "published",
    questions: [
      {
        id: "q-geo-1",
        prompt:
          "If two angles inside a triangle measure 45° and 65°, what is the measure of the third angle?",
        options: ["60°", "70°", "75°", "80°"],
        correctIndex: 1,
        explanation:
          "The three interior angles of any flat triangle always add up to 180°. 180 − (45 + 65) = 70°.",
      },
      {
        id: "q-geo-2",
        prompt:
          "A rectangular notebook cover is 20 cm tall and 15 cm wide. What is its perimeter?",
        options: ["35 cm", "60 cm", "70 cm", "300 cm"],
        correctIndex: 2,
        explanation:
          "Perimeter is the distance all the way around: 20 + 15 + 20 + 15 = 70 cm.",
      },
      {
        id: "q-geo-3",
        prompt:
          "What do we call a straight line segment passing through the center of a circle from one edge to the opposite edge?",
        options: ["Radius", "Chord", "Diameter", "Tangent"],
        correctIndex: 2,
        explanation:
          "The diameter passes straight through the center and is always twice as long as the radius.",
      },
      {
        id: "q-geo-4",
        prompt:
          "How many degrees are in a full turn all the way around a single point?",
        options: ["180°", "270°", "360°", "400°"],
        correctIndex: 2,
        explanation:
          "A complete circle rotation equals 360°, which is four right angles of 90° each.",
      },
      {
        id: "q-geo-5",
        prompt:
          "Which type of triangle has all three sides equal in length and all three angles equal to 60°?",
        options: [
          "Isosceles triangle",
          "Scalene triangle",
          "Equilateral triangle",
          "Right triangle",
        ],
        correctIndex: 2,
        explanation:
          "Equilateral literally means 'equal sides' — symmetry makes all three angles 60° as well.",
      },
    ],
  },
  {
    id: "quiz-silk-road",
    title: "Crossroads of the Silk Road",
    description:
      "Trade routes, inventions, and ideas that connected Asia, the Middle East, and Europe.",
    subject: "History",
    difficulty: "Intermediate",
    estimatedMinutes: 5,
    creator: {
      id: "user-sofia",
      name: "Sofia Chen",
      role: "History Club Lead",
      avatarColor: "bg-amber-600",
    },
    createdAt: "2026-11-24",
    attemptsCount: 192,
    averageScore: 76,
    status: "published",
    questions: [
      {
        id: "q-hist-1",
        prompt:
          "Why was the Silk Road actually more like a vast web of routes than one single paved road?",
        options: [
          "Merchants traveled across deserts, mountain passes, and sea lanes linking many cities",
          "Only royal messengers were allowed on the main road",
          "Maps did not exist before 1600",
          "Rivers constantly flooded the only highway",
        ],
        correctIndex: 0,
        explanation:
          "Caravans and sailors used interconnected oasis towns, mountain passes, and coastal ports stretching over 6,400 km.",
      },
      {
        id: "q-hist-2",
        prompt:
          "Which valuable craft secret traveled west from China along the Silk Road and transformed how books were made?",
        options: ["Papermaking", "Bronze casting", "Glassblowing", "Olive pressing"],
        correctIndex: 0,
        explanation:
          "Papermaking spread from China through Central Asia and the Islamic world before reaching Europe, making writing far more affordable.",
      },
      {
        id: "q-hist-3",
        prompt:
          "Which Central Asian oasis city became famous for its turquoise-domed learning centers and bustling bazaars?",
        options: ["Samarkand", "Carthage", "Athens", "Kyoto"],
        correctIndex: 0,
        explanation:
          "Samarkand (in modern-day Uzbekistan) sat right at the heart of Silk Road trade between China, Persia, and India.",
      },
      {
        id: "q-hist-4",
        prompt:
          "Which domesticated animal was especially prized for carrying heavy loads across dry stretches like the Taklamakan Desert?",
        options: [
          "Bactrian two-humped camel",
          "Mountain llama",
          "Draft horse",
          "Water buffalo",
        ],
        correctIndex: 0,
        explanation:
          "Bactrian camels could handle both scorching summer heat and freezing winter winds while conserving water.",
      },
      {
        id: "q-hist-5",
        prompt:
          "Besides goods like spices and silk, what else moved steadily along these routes?",
        options: [
          "Languages, art styles, religions, and astronomy",
          "Only gold coins",
          "Strictly military supplies",
          "Steam locomotives",
        ],
        correctIndex: 0,
        explanation:
          "Travelers, scholars, and artisans shared mathematical ideas, music, stories, and traditions across continents.",
      },
    ],
  },
  {
    id: "quiz-story-craft",
    title: "Reading Between the Lines",
    description:
      "Spot metaphors, narrative voices, and classic storytelling devices in short everyday passages.",
    subject: "Literature",
    difficulty: "Starter",
    estimatedMinutes: 4,
    creator: {
      id: "user-marcus",
      name: "Marcus Wright",
      role: "Creative Writing Fellow",
      avatarColor: "bg-rose-600",
    },
    createdAt: "2026-11-19",
    attemptsCount: 164,
    averageScore: 88,
    status: "published",
    questions: [
      {
        id: "q-lit-1",
        prompt:
          "'The library clock whispered through the quiet afternoon.' Which literary device is used here?",
        options: ["Simile", "Personification", "Alliteration", "Hyperbole"],
        correctIndex: 1,
        explanation:
          "Personification gives human actions or qualities—like whispering—to something non-human.",
      },
      {
        id: "q-lit-2",
        prompt:
          "When a story uses 'I' and 'we' and lets us hear one character's personal thoughts directly, which point of view is it?",
        options: [
          "First-person",
          "Second-person",
          "Third-person objective",
          "Omniscient narrator",
        ],
        correctIndex: 0,
        explanation:
          "First-person narration tells the story straight from a character's own eyes using 'I' or 'we'.",
      },
      {
        id: "q-lit-3",
        prompt:
          "What is the main difference between a simile and a metaphor?",
        options: [
          "A simile uses 'like' or 'as', while a metaphor compares directly",
          "A metaphor is always longer than three sentences",
          "A simile only appears in poetry",
          "There is no difference between them",
        ],
        correctIndex: 0,
        explanation:
          "For example, 'brave as a lion' is a simile, whereas 'she was a lion in debate' is a metaphor.",
      },
      {
        id: "q-lit-4",
        prompt:
          "When an author drops subtle hints early in a chapter about something important that happens later, what is that called?",
        options: ["Flashback", "Foreshadowing", "Parody", "Epilogue"],
        correctIndex: 1,
        explanation:
          "Foreshadowing builds quiet anticipation by planting clues ahead of a turning point.",
      },
    ],
  },
  {
    id: "quiz-everyday-logic",
    title: "Puzzles in Everyday Logic",
    description:
      "Fun pattern-spotting, step-by-step thinking, and number puzzles designed for curious minds.",
    subject: "Computing",
    difficulty: "Intermediate",
    estimatedMinutes: 5,
    creator: {
      id: "user-kenji",
      name: "Kenji Sato",
      role: "STEM Workshop Host",
      avatarColor: "bg-blue-600",
    },
    createdAt: "2026-11-26",
    attemptsCount: 287,
    averageScore: 73,
    status: "published",
    questions: [
      {
        id: "q-comp-1",
        prompt:
          "You are looking up a friend's name in a sorted 1,000-page directory by opening right in the middle each time and halving the pages left. Roughly how many tries does it take at most?",
        options: ["About 10 tries", "About 50 tries", "About 250 tries", "500 tries"],
        correctIndex: 0,
        explanation:
          "Halving 1,000 ten times narrows it down to 1 (since 2¹⁰ = 1,024). Smart halving is dramatically faster than checking page by page!",
      },
      {
        id: "q-comp-2",
        prompt:
          "What comes next in this sequence: 2, 6, 12, 20, 30, ___?",
        options: ["36", "40", "42", "44"],
        correctIndex: 2,
        explanation:
          "The gaps increase by 2 each step: +4, +6, +8, +10, so the next gap is +12, giving 30 + 12 = 42.",
      },
      {
        id: "q-comp-3",
        prompt:
          "In a row of 4 lockers, Blue is next to Red, Green is at the far right, and Yellow is not next to Green. Which locker is on the far left?",
        options: ["Blue", "Red", "Yellow", "Cannot be determined"],
        correctIndex: 2,
        explanation:
          "Green is #4. Yellow cannot be #3, and Blue+Red must sit side-by-side, so Yellow must be #1 with Blue and Red in #2 and #3.",
      },
      {
        id: "q-comp-4",
        prompt:
          "Why do recipe instructions and step-by-step puzzles care so much about the exact order of steps?",
        options: [
          "Changing the order can produce a completely different result",
          "Steps only look neat when numbered",
          "You can only ever have three steps",
          "Order does not actually matter",
        ],
        correctIndex: 0,
        explanation:
          "Putting on shoes before socks gives a very different outcome! Sequence shapes the final result.",
      },
    ],
  },
  {
    id: "quiz-earth-oceans",
    title: "Oceans, Winds & Our Blue Planet",
    description:
      "Explore currents, mountain ranges, and surprising facts about continents and climates.",
    subject: "Geography",
    difficulty: "Starter",
    estimatedMinutes: 4,
    creator: {
      id: "user-nadia",
      name: "Nadia Al-Mansoor",
      role: "Earth Science Club",
      avatarColor: "bg-teal-600",
    },
    createdAt: "2026-11-27",
    attemptsCount: 141,
    averageScore: 81,
    status: "published",
    questions: [
      {
        id: "q-geo2-1",
        prompt:
          "Which ocean covers nearly one-third of Earth's entire surface and is the deepest of all?",
        options: [
          "Atlantic Ocean",
          "Indian Ocean",
          "Pacific Ocean",
          "Arctic Ocean",
        ],
        correctIndex: 2,
        explanation:
          "The Pacific Ocean is larger than all of Earth's landmasses combined and holds the Mariana Trench.",
      },
      {
        id: "q-geo2-2",
        prompt:
          "Which imaginary line divides the Earth into the Northern and Southern Hemispheres?",
        options: [
          "Prime Meridian",
          "Equator",
          "Tropic of Cancer",
          "International Date Line",
        ],
        correctIndex: 1,
        explanation:
          "The Equator sits at 0° latitude halfway between the North and South Poles.",
      },
      {
        id: "q-geo2-3",
        prompt:
          "Why are coastal towns often milder in winter and cooler in summer than inland cities at the same latitude?",
        options: [
          "Ocean water heats up and cools down much more slowly than land",
          "Coastal cities get less sunlight",
          "Salt in the air blocks winter winds",
          "Mountains always surround every coast",
        ],
        correctIndex: 0,
        explanation:
          "Large bodies of water act like a natural temperature buffer, warming winter breezes and cooling summer air.",
      },
      {
        id: "q-geo2-4",
        prompt:
          "Which mountain range forms a natural border between South Asia and the Tibetan Plateau?",
        options: ["Andes", "Alps", "Himalayas", "Rockies"],
        correctIndex: 2,
        explanation:
          "The Himalayas stretch across five countries and include Mount Everest, the highest peak above sea level.",
      },
    ],
  },
  {
    id: "quiz-solar-neighborhood",
    title: "Our Solar Neighborhood",
    description:
      "Moons, rings, dwarf planets, and cosmic distances made easy to picture.",
    subject: "Science",
    difficulty: "Challenge",
    estimatedMinutes: 6,
    creator: {
      id: "user-aarav",
      name: "Aarav Mehta",
      role: "11th Grade Student",
      avatarColor: "bg-blue-600",
    },
    createdAt: "2026-11-28",
    attemptsCount: 98,
    averageScore: 71,
    status: "published",
    questions: [
      {
        id: "q-astro-1",
        prompt:
          "Why does Venus have a hotter surface than Mercury even though Mercury orbits closer to the Sun?",
        options: [
          "Venus has a thick carbon-dioxide atmosphere that traps heat",
          "Venus spins faster than any other planet",
          "Mercury is covered in ice sheets",
          "Venus has active nuclear geysers",
        ],
        correctIndex: 0,
        explanation:
          "Venus's dense atmosphere creates a runaway greenhouse effect, pushing surface temperatures over 460°C.",
      },
      {
        id: "q-astro-2",
        prompt:
          "Which planet in our solar system has a day (one full spin) that is shorter than 10 Earth hours, making it the fastest spinner?",
        options: ["Mars", "Jupiter", "Neptune", "Mercury"],
        correctIndex: 1,
        explanation:
          "Despite being the largest planet, Jupiter completes a full rotation in just under 10 hours!",
      },
      {
        id: "q-astro-3",
        prompt:
          "Between which two planets does the main Asteroid Belt orbit?",
        options: [
          "Earth and Mars",
          "Mars and Jupiter",
          "Jupiter and Saturn",
          "Venus and Earth",
        ],
        correctIndex: 1,
        explanation:
          "Hundreds of thousands of rocky remnants orbit between Mars and Jupiter, prevented from forming a planet by Jupiter's gravity.",
      },
      {
        id: "q-astro-4",
        prompt:
          "Roughly how long does light from the Sun take to reach Earth?",
        options: ["About 8 seconds", "About 8 minutes", "About 8 hours", "About 8 days"],
        correctIndex: 1,
        explanation:
          "Light travels at nearly 300,000 km per second, covering the 150 million km to Earth in roughly 8 minutes and 20 seconds.",
      },
    ],
  },
  {
    id: "quiz-world-wonders",
    title: "Colors, Music & World Traditions",
    description:
      "Celebrate famous artworks, classical instruments, and cultural landmarks around the globe.",
    subject: "Arts & Culture",
    difficulty: "Starter",
    estimatedMinutes: 4,
    creator: {
      id: "user-maya",
      name: "Maya Lin",
      role: "Biology Mentor",
      avatarColor: "bg-emerald-600",
    },
    createdAt: "2026-11-29",
    attemptsCount: 112,
    averageScore: 86,
    status: "published",
    questions: [
      {
        id: "q-art-1",
        prompt:
          "In painting, mixing red and blue together produces which secondary color?",
        options: ["Green", "Orange", "Violet / Purple", "Amber"],
        correctIndex: 2,
        explanation:
          "Red, blue, and yellow are traditional painter's primary colors; red + blue gives purple or violet.",
      },
      {
        id: "q-art-2",
        prompt:
          "Which family of orchestra instruments includes the flute, clarinet, and oboe?",
        options: ["Brass", "Woodwinds", "Percussion", "Strings"],
        correctIndex: 1,
        explanation:
          "Woodwinds produce sound when air vibrates inside a tube, often with a reed or across an edge.",
      },
      {
        id: "q-art-3",
        prompt:
          "Origami—the traditional art of folding a single square sheet of paper without cutting—is closely associated with which country?",
        options: ["Japan", "Greece", "Peru", "Norway"],
        correctIndex: 0,
        explanation:
          "From 'ori' (folding) and 'kami' (paper), origami has been practiced and refined in Japan for centuries.",
      },
      {
        id: "q-art-4",
        prompt:
          "In music notation, what does the Italian marking 'forte' tell a musician to do?",
        options: [
          "Play very softly",
          "Play loudly and strongly",
          "Stop immediately",
          "Speed up twice as fast",
        ],
        correctIndex: 1,
        explanation:
          "'Forte' (marked as f) means strong or loud, while 'piano' (p) means soft.",
      },
    ],
  },
];

export const INITIAL_ATTEMPTS: QuizAttempt[] = [
  {
    id: "att-seed-1",
    quizId: "quiz-cells-life",
    quizTitle: "Inside the Living Cell",
    subject: "Science",
    userId: "user-aarav",
    scorePercent: 100,
    correctCount: 5,
    totalQuestions: 5,
    timeSpentSeconds: 94,
    completedAt: "2026-11-27T16:15:00Z",
    answers: [
      { questionId: "q-cell-1", selectedIndex: 1, isCorrect: true },
      { questionId: "q-cell-2", selectedIndex: 0, isCorrect: true },
      { questionId: "q-cell-3", selectedIndex: 1, isCorrect: true },
      { questionId: "q-cell-4", selectedIndex: 0, isCorrect: true },
      { questionId: "q-cell-5", selectedIndex: 1, isCorrect: true },
    ],
  },
  {
    id: "att-seed-2",
    quizId: "quiz-silk-road",
    quizTitle: "Crossroads of the Silk Road",
    subject: "History",
    userId: "user-aarav",
    scorePercent: 80,
    correctCount: 4,
    totalQuestions: 5,
    timeSpentSeconds: 142,
    completedAt: "2026-11-29T11:30:00Z",
    answers: [
      { questionId: "q-hist-1", selectedIndex: 0, isCorrect: true },
      { questionId: "q-hist-2", selectedIndex: 0, isCorrect: true },
      { questionId: "q-hist-3", selectedIndex: 0, isCorrect: true },
      { questionId: "q-hist-4", selectedIndex: 2, isCorrect: false },
      { questionId: "q-hist-5", selectedIndex: 0, isCorrect: true },
    ],
  },
];
