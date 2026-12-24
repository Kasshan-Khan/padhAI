// Chapters for the tracker. Physics, Chemistry and Maths follow the units NTA lists for
// JEE Main and NEET UG. Biology follows the NCERT chapters. Students can add their own.
const PHYSICS = [
  'Units and measurements', 'Kinematics', 'Laws of motion', 'Work, energy and power', 'Rotational motion', 'Gravitation',
  'Properties of solids and liquids', 'Thermodynamics', 'Kinetic theory of gases', 'Oscillations and waves', 'Electrostatics',
  'Current electricity', 'Magnetic effects of current and magnetism', 'Electromagnetic induction and alternating currents',
  'Electromagnetic waves', 'Optics', 'Dual nature of matter and radiation', 'Atoms and nuclei', 'Electronic devices', 'Experimental skills',
];

const CHEMISTRY = [
  'Some basic concepts in chemistry', 'Atomic structure', 'Chemical bonding and molecular structure', 'Chemical thermodynamics', 'Solutions',
  'Equilibrium', 'Redox reactions and electrochemistry', 'Chemical kinetics', 'Classification of elements and periodicity', 'p-block elements',
  'd- and f-block elements', 'Coordination compounds', 'Purification and characterisation of organic compounds',
  'Basic principles of organic chemistry', 'Hydrocarbons', 'Organic compounds containing halogens', 'Organic compounds containing oxygen',
  'Organic compounds containing nitrogen', 'Biomolecules', 'Practical chemistry',
];

const MATHS = [
  'Sets, relations and functions', 'Complex numbers and quadratic equations', 'Matrices and determinants', 'Permutations and combinations',
  'Binomial theorem', 'Sequence and series', 'Limits, continuity and differentiability', 'Integral calculus', 'Differential equations',
  'Coordinate geometry', 'Three dimensional geometry', 'Vector algebra', 'Statistics and probability', 'Trigonometry',
];

const BIOLOGY = [
  'The living world', 'Biological classification', 'Plant kingdom', 'Animal kingdom', 'Morphology of flowering plants', 'Anatomy of flowering plants',
  'Structural organisation in animals', 'Cell: the unit of life', 'Biomolecules', 'Cell cycle and cell division', 'Photosynthesis in higher plants',
  'Respiration in plants', 'Plant growth and development', 'Breathing and exchange of gases', 'Body fluids and circulation',
  'Excretory products and their elimination', 'Locomotion and movement', 'Neural control and coordination', 'Chemical coordination and integration',
  'Sexual reproduction in flowering plants', 'Human reproduction', 'Reproductive health', 'Principles of inheritance and variation',
  'Molecular basis of inheritance', 'Evolution', 'Human health and disease', 'Microbes in human welfare',
  'Biotechnology: principles and processes', 'Biotechnology and its applications', 'Organisms and populations', 'Ecosystem',
  'Biodiversity and conservation',
];

export const SYLLABUS = {
  PHYSICS,
  CHEMISTRY,
  MATHS,
  BIOLOGY,
  DSA: [
    'Time and space complexity', 'Arrays and strings', 'Searching and sorting', 'Hashing', 'Linked lists', 'Stacks and queues', 'Recursion and backtracking',
    'Trees and binary search trees', 'Heaps', 'Graphs', 'Greedy algorithms', 'Dynamic programming', 'Tries', 'Bit manipulation',
  ],
  ENG_MATHS: [
    'Matrices and linear algebra', 'Differential calculus', 'Integral calculus', 'Multivariable calculus', 'Vector calculus',
    'Ordinary differential equations', 'Partial differential equations', 'Laplace transforms', 'Fourier series and transforms', 'Complex analysis',
    'Probability and statistics', 'Numerical methods',
  ],
  WEB_DEV: [
    'HTML and accessibility', 'CSS layout', 'Responsive design', 'JavaScript basics', 'The DOM and events', 'Async JavaScript', 'Git and GitHub',
    'React', 'Node and Express', 'Databases', 'Authentication and security', 'Testing', 'Deployment',
  ],
};
