/**
 * ALL SITE CONTENT LIVES HERE.
 * Anything marked `placeholder: true` (or containing "PLACEHOLDER") is dummy
 * content waiting for the real thing. Set `site.showPlaceholderTags = false`
 * to hide the red "placeholder" tags once everything is filled in.
 */

/** Vite replaces this at build time. The API functions run in plain Node, where import.meta.env does not exist. */
const DEV = import.meta.env?.DEV ?? false

export const site = {
  name: 'Menelik Alemayehu',
  initials: 'MA',
  role: 'Full-stack developer',
  tagline: 'Software engineer building practical, scalable, user-focused software — from the database to the last pixel.',
  description:
    'Portfolio of Menelik Alemayehu, a software engineer and full-stack developer building web and mobile products with React, React Native, Node.js and PostgreSQL.',
  /** Placeholder tags and placeholder entries show while developing (npm run dev) and are left out of the published build. */
  showPlaceholderTags: DEV,
  /** Where the contact form and the chat send messages. api/contact.ts emails them to `contact.email`. */
  contactEndpoint: '/api/contact',
  /** Put the file in /public and set e.g. '/resume.pdf'. null = button hidden behind a placeholder. */
  resumeUrl: null as string | null,
  contact: {
    placeholder: false,
    email: 'menelikalemayehu28@gmail.com',
    /** e.g. 'Addis Ababa, Ethiopia'. null = not shown. */
    location: null as string | null,
    github: 'https://github.com/Menelik288',
    linkedin: 'https://linkedin.com/in/menelik-alemayehu-61727b371',
    instagram: 'https://instagram.com/bi9ears' as string | null,
  },
}

/**
 * Appointments. Create a free cal.com account, connect your calendar, then put
 * your username here: visitors see your real free times and book them directly.
 * null = the booking card emails you a request with the time they would like.
 */
export const booking = {
  calUsername: null as string | null,
  /** The last part of the event link, e.g. cal.com/you/30min */
  eventSlug: '30min',
  minutes: 30,
}

/**
 * What the chat assistant knows beyond the rest of this file. Add one plain
 * sentence per fact: rates, availability, time zone, pronouns, education,
 * how you like to work, remote or on-site, languages, notice period…
 * It never guesses: anything missing here it offers to pass on to you instead.
 */
export const assistantFacts: string[] = [
  'Menelik is a software engineering student as well as a working full-stack developer.',
  'Core skills beyond the listed stack: object-oriented programming, data structures and algorithms, software architecture, database normalisation and data modelling, Java Swing, the MERN stack.',
  'Currently learning: advanced full-stack architecture, enterprise application development, system design, scalable back ends, AI agent development, cloud and deployment.',
  '2026 goals: ship production-ready applications and ERP software, build practical AI-powered applications, deepen machine learning and system design, contribute to open source.',
  'Uses AI as a development partner that reasons, writes code and works with tools, not simply as a chatbot.',
  'Development philosophy: build, learn, break, understand, improve.',
  'This portfolio is built with React, TypeScript, Vite, Tailwind CSS, React Three Fiber, GSAP and Framer Motion. Its background is one field of about 49,000 particles that reshapes for each section. This assistant runs on Gemini, by Google.',
  'The Brooke Ethiopia and HKC ERP code is private client work, so it cannot be shown or read.',
]

export const nav = [
  { label: 'About', hash: 'about' },
  { label: 'Services', hash: 'services' },
  { label: 'Work', hash: 'work' },
  { label: 'Experience', hash: 'experience' },
  { label: 'Stack', hash: 'stack' },
  { label: 'Contact', hash: 'contact' },
]

export const about = {
  /** Put a photo in /public and set e.g. '/headshot.jpg'. */
  photo: '/profile.jpeg' as string | null,
  bio: [
    'I’m a software engineer and full-stack developer who likes building practical, scalable and user-focused software.',
    'I enjoy working across the whole development lifecycle — designing interfaces, architecting back ends, modelling databases, building APIs, deploying, and improving what’s shipped.',
    'I’m especially interested in where full-stack development, systems programming and AI-powered development meet. My approach: build, learn, break, understand, improve.',
  ],
  stats: [
    {
      value: 10,
      suffix: 'K+',
      label: 'Users & Visitors Reached',
      detail: 'High-traffic consumer & web platforms built and deployed',
      category: 'Impact',
      icon: 'users' as const,
    },
    {
      value: 5,
      suffix: '+',
      label: 'Production Systems Shipped',
      detail: 'Enterprise ERPs, NGO platforms & mobile applications',
      category: 'Delivery',
      icon: 'layers' as const,
    },
    {
      value: 100,
      suffix: '%',
      label: 'Full-Lifecycle Ownership',
      detail: 'From schema design & REST APIs to responsive UI & deployment',
      category: 'Engineering',
      icon: 'code' as const,
    },
  ],
  exploring: ['Agentic AI', 'Machine learning', 'Local LLMs', 'System design', 'Enterprise applications', 'Open source'],
}

export type ServiceIcon = 'layout' | 'server' | 'box' | 'sparkles'
export const services: { icon: ServiceIcon; title: string; text: string }[] = [
  {
    icon: 'layout',
    title: 'Web applications',
    text: 'Responsive front ends in React, Next.js and Tailwind CSS, from dashboards to consumer products.',
  },
  {
    icon: 'box',
    title: 'Mobile apps',
    text: 'Cross-platform iOS and Android apps with React Native and Expo, sharing a back end with the web.',
  },
  {
    icon: 'server',
    title: 'Back ends & databases',
    text: 'REST APIs with Node.js and Express, JWT authentication, and relational schemas in PostgreSQL and Supabase.',
  },
  {
    icon: 'sparkles',
    title: 'Business systems',
    text: 'ERP and management platforms: inventory, HR, roles and permissions, reporting dashboards and workflows.',
  },
]

export type Project = {
  slug: string
  placeholder?: boolean
  title: string
  summary: string
  tags: string[]
  /** Image path in /public. Used by the chat's project card. */
  thumbnail: string | null
  /** Wide screenshots (16:9 or close). The first one leads. */
  gallery: string[]
  /** Portrait phone screenshots. */
  phones?: string[]
  /** Colour of the panel the screenshots sit on. */
  mat: 'accent' | 'cream' | 'teal' | 'amber'
  liveUrl: string | null
  repoUrl: string | null
  /** A second repository, when the project has one. `repoLabel` names the first. */
  repoLabel?: string
  extraRepo?: { label: string; url: string }
  problem: string
  solution: string
  stack: string[]
  results: string[]
  caseStudy: { challenge: string; process: string; outcome: string }
}

const allProjects: Project[] = [
  {
    slug: 'notflix',
    title: 'NOTFLIX',
    summary:
      'A full movie, TV and anime platform on web and mobile, with accounts, watchlists and continue-watching progress.',
    tags: ['Web', 'Mobile', 'Full-stack'],
    thumbnail: '/projects/notflix-1.webp',
    gallery: ['/projects/notflix-3.webp', '/projects/notflix-1.webp', '/projects/notflix-2.webp'],
    phones: ['/projects/notflix-app-1.webp', '/projects/notflix-app-2.webp', '/projects/notflix-app-3.webp'],
    mat: 'accent',
    liveUrl: 'https://www.notflix.pro.et/#/',
    repoUrl: 'https://github.com/Menelik288/NOTFLIX-web',
    repoLabel: 'Web code',
    extraRepo: { label: 'Mobile code', url: 'https://github.com/Menelik288/NOTFLIX-mobile' },
    problem:
      'Build a streaming-style browsing experience that feels premium on both web and phones, backed by live catalogue data and real user accounts.',
    solution:
      'A React and Vite web app with an Express proxy server that caches TMDB and AniList data, plus a React Native and Expo mobile app. Supabase handles authentication, profiles, watchlists and viewing progress across both.',
    stack: ['React 19', 'Vite', 'Tailwind CSS', 'Express.js', 'Supabase (PostgreSQL)', 'React Native', 'Expo', 'TMDB API', 'AniList GraphQL', 'Hls.js'],
    results: [
      '10K+ visitors to the web platform within 3 months',
      'Live on a custom domain, with a companion iOS and Android app',
      'English and Amharic localisation',
    ],
    caseStudy: {
      challenge:
        'Deliver a catalogue of movies, TV shows and anime with search, user profiles, a watchlist and resume-where-you-left-off — on the web and as a native-feeling mobile app — without exposing API keys or hammering third-party APIs.',
      process:
        'The web client is React 19 with Vite and Tailwind CSS. An Express.js proxy sits between the client and the data providers, adding in-memory caching and rate limiting. TMDB supplies movies and TV, the AniList GraphQL API supplies anime metadata, and a dedicated anime hub adds season and episode selectors. Supabase provides sign-up and login, profiles, the watchlist and continue-watching tracking. The mobile app, built with React Native and Expo, reuses the same Supabase back end and adds auto-scrolling rails, advanced filters, skeleton loading and screen-rotation handling for playback.',
      outcome:
        'The web platform reached more than 10,000 visitors in its first three months and runs on its own domain. Web and mobile share one account system, so a watchlist built on one shows up on the other.',
    },
  },
  {
    slug: 'living-village',
    title: 'Living Village',
    summary:
      'A real-time 3D village with day and night, four seasons and six kinds of weather. Fly over it or walk through it.',
    tags: ['3D', 'WebGL 2.0', 'Simulation'],
    thumbnail: '/projects/village-1.webp',
    gallery: ['/projects/village-1.webp', '/projects/village-2.webp', '/projects/village-3.webp', '/projects/village-4.webp'],
    mat: 'teal',
    liveUrl: 'https://living-village-webgl-simulation.vercel.app',
    repoUrl: 'https://github.com/Menelik288/Living-Village-WebGL-Simulation',
    problem:
      'Build a whole place that changes with time and weather, in the browser, with real geometry and hand-written shaders instead of pre-rendered images.',
    solution:
      'A village laid out by hand and filled in procedurally, drawn with custom GLSL ES 3.00 shaders, with overview, first-person and third-person cameras.',
    stack: ['WebGL 2.0', 'GLSL ES 3.00', 'three.js', 'React', 'Vite'],
    results: [
      '20 buildings, a river with a stone bridge, a lake and a mountain range',
      'Villagers, sheep, chickens and a dog that move around the village',
      'Time slider, wind, weather and three quality presets',
    ],
    caseStudy: {
      challenge:
        'Keep one scene convincing at every hour, season and weather state, and still smooth enough to walk around in.',
      process:
        'The plan of the village is authored: a main street, a chapel square, a road over the river, a path to the orchard. Houses come from a parameterised generator that varies footprints, roofs, dormers and chimneys, and all scattering is deterministic, so the village is the same on every visit. Terrain, water, vegetation, snow, sky and particles each have their own GLSL ES 3.00 programs.',
      outcome:
        'A live simulation with keyboard, mouse and panel controls. Browsers without WebGL 2 get a clear compatibility screen.',
    },
  },
  {
    slug: 'parkaddis',
    title: 'ParkAddis',
    summary:
      'Two parking apps that work as a pair: drivers find, reserve and pay for a spot, and parking managers check them in by QR code.',
    tags: ['Mobile', 'React Native', 'TypeScript'],
    thumbnail: null,
    gallery: [],
    phones: ['/projects/parkaddis-1.webp', '/projects/parkaddis-3.webp', '/projects/parkaddis-2.webp'],
    mat: 'cream',
    liveUrl: null,
    repoUrl: 'https://github.com/Menelik288/Parkaddis-mobile',
    repoLabel: 'Driver app code',
    extraRepo: { label: 'Manager app code', url: 'https://github.com/Menelik288/Parkaddis-Manager' },
    problem:
      'Drivers need to find a free parking spot and hold it before they arrive, and the people running the parking need to know who has booked, who is parked and who has paid.',
    solution:
      'A driver app with a map of nearby parking, reservations, a wallet and QR tickets, and a separate manager app with a ticket scanner, live sessions, occupancy and revenue. Both talk to the same REST API.',
    stack: ['React Native', 'Expo', 'Expo Router', 'TypeScript', 'NativeWind', 'MapLibre', 'OSRM routing', 'Chapa payments'],
    results: [
      'Reserve by arrival time, duration and vehicle, with the fee worked out up front',
      'QR ticket on the driver’s phone, scanned at the gate by the manager app',
      'Payment by wallet, card or Telebirr',
    ],
    caseStudy: {
      challenge:
        'Cover both sides of a parking visit: a driver looking for a spot, and a manager handling arrivals, walk-ins without a booking, payments and how full the site is.',
      process:
        'Both apps are written in TypeScript with React Native, Expo and Expo Router, styled with NativeWind. The driver app uses MapLibre for the map, the device location to list nearby parking and OSRM for driving routes. A reservation takes an arrival time, a duration and a saved vehicle, then shows a price receipt; payment goes through Chapa, and a running session can be extended. The manager app scans tickets with the camera, takes manual reservations for walk-ins, and shows active sessions, occupancy and revenue.',
      outcome:
        'Two companion apps covering the visit from search to check-out. The code for both is public. The screenshots show the manager app with sample data.',
    },
  },
  {
    slug: 'omnitools',
    title: 'OmniTools',
    summary:
      'An all-in-one utilities web app — unit converter, QR studio, scientific calculator, timer, text tools and device-sensor tools — that works fully offline.',
    tags: ['Web app', 'Offline-first', 'Vanilla JS'],
    thumbnail: '/projects/omnitools-1.webp',
    gallery: ['/projects/omnitools-1.webp', '/projects/omnitools-2.webp', '/projects/omnitools-3.webp'],
    mat: 'cream',
    liveUrl: 'https://calculator-menelik.vercel.app',
    repoUrl: 'https://github.com/Menelik288/tools-app',
    problem:
      'Everyday tools — converters, calculators, QR codes, timers — are scattered across separate apps and sites, many of which need a connection or send data elsewhere.',
    solution:
      'One fast, responsive web app that runs every tool on the device, with a glass-style interface, GSAP-driven motion and sound feedback, and no external runtime dependencies.',
    stack: ['JavaScript', 'HTML5', 'CSS3', 'GSAP', 'Web APIs (sensors, audio, camera)'],
    results: [
      'Ten tools in a single app, including compass, bubble level and speed test',
      '100% on-device processing; works offline',
      'Responsive from phone to desktop',
    ],
    caseStudy: {
      challenge:
        'Combine calculation, conversion, text analysis, QR and hardware-sensor tools into one app that stays quick, works without a network and keeps user data on the device.',
      process:
        'Written in plain JavaScript, HTML and CSS rather than a framework, with libraries bundled locally so nothing is fetched at runtime. The unit converter covers six domains with high-precision bidirectional conversion; the QR studio both generates and scans codes; sensor tools use the device compass, accelerometer and flashlight where available. GSAP powers the interface motion.',
      outcome:
        'A deployed utility app that brings ten tools together and keeps working offline.',
    },
  },
  {
    slug: 'medallion-theater',
    title: 'Medallion Theater',
    summary:
      'A ticket reservation and management system for a theatre’s will-call desk, with a real-time seat map that prevents double booking.',
    tags: ['Web', 'Management system', 'Dashboard'],
    thumbnail: '/projects/medallion-3.webp',
    gallery: ['/projects/medallion-3.webp', '/projects/medallion-1.webp', '/projects/medallion-2.webp'],
    mat: 'amber',
    liveUrl: 'https://medallion-theater.vercel.app',
    repoUrl: 'https://github.com/Menelik288/Medallion-Theater',
    problem:
      'Clerks and managers need to handle patrons, productions, performances, reservations and cancellations without ever selling the same seat twice.',
    solution:
      'A role-based React app on Supabase with a live seat map, ticket generation and printing, automated confirmation emails, and a manager dashboard with sales and operations charts.',
    stack: ['React 19', 'Vite', 'Tailwind CSS', 'React Router', 'Supabase (PostgreSQL)', 'Zustand', 'Recharts', 'jsPDF', 'EmailJS'],
    results: [
      'Separate clerk and manager roles with their own workflows',
      'Real-time seat map that blocks double booking',
      'PDF and print-ready tickets, plus email confirmations',
    ],
    caseStudy: {
      challenge:
        'Will-call operations involve several clerks reserving seats at the same time. The system has to keep the seat map consistent, cover the full lifecycle from reservation to cancellation, and give managers reporting on top.',
      process:
        'Built with React 19, Vite and Tailwind CSS, with React Router for navigation and Zustand for state. Supabase provides authentication, authorisation and the PostgreSQL database. Tickets are generated as PDFs with jsPDF and html2canvas and can be printed directly; EmailJS sends confirmation emails. The manager dashboard uses Recharts for sales and operations analytics.',
      outcome:
        'A deployed system with demo clerk and manager accounts, covering patrons, productions, performances, seat reservations, cancellations and reports in one interface.',
    },
  },
  {
    slug: 'traffic-signal-simulation',
    title: 'Traffic Signal Simulation',
    summary:
      'A road junction where cars brake, queue and pull away like real drivers. Built twice: in WebGL for the browser and in C++ with OpenGL for the desktop.',
    tags: ['Computer graphics', 'WebGL', 'C++'],
    thumbnail: '/projects/traffic-1.webp',
    gallery: ['/projects/traffic-1.webp', '/projects/traffic-2.webp'],
    mat: 'teal',
    liveUrl: 'https://traffic-signal-simulation-azure.vercel.app',
    repoUrl: 'https://github.com/Menelik288/traffic-signal-simulation',
    problem:
      'Show the building blocks of computer graphics, from drawing primitives to animation and input, in a scene people understand at a glance.',
    solution:
      'A two-lane road run by a traffic light, with day and night modes, live statistics and controls for light timing, speed and traffic density.',
    stack: ['WebGL', 'JavaScript', 'GLSL', 'C++', 'OpenGL', 'FreeGLUT'],
    results: [
      'Cars keep a safe gap, so queues form on their own',
      'On yellow, a car too close to stop safely keeps going',
      'The same simulation in the browser and as a native desktop program',
    ],
    caseStudy: {
      challenge:
        'Make traffic that behaves believably without scripting each car, using only basic 2D drawing.',
      process:
        'The light is a three-state machine on a timer, with a manual mode. On every frame the cars in each lane are sorted front to back, and each one works out how far it may go: to the stop line, or to just behind the car ahead. It then speeds up or brakes towards that point. The scene is drawn back to front in an orthographic projection, with alpha blending for the glow of the lights and the headlight beams.',
      outcome:
        'A live browser version with buttons, sliders and keyboard control, and a C++ version that compiles on Linux, Windows and macOS.',
    },
  },
  {
    slug: 'process-synchronization-simulator',
    title: 'Process Synchronization Simulator',
    summary:
      'An interactive visual simulator for operating-system synchronisation: Dijkstra’s binary semaphore and Peterson’s algorithm.',
    tags: ['Education', 'Operating systems', 'React'],
    thumbnail: '/projects/sync-1.webp',
    gallery: ['/projects/sync-1.webp', '/projects/sync-2.webp', '/projects/sync-3.webp'],
    mat: 'accent',
    liveUrl: 'https://synchronization-six.vercel.app',
    repoUrl: 'https://github.com/Menelik288/Semaphores-and-Peterson-s-Algorithm',
    problem:
      'Race conditions, critical sections and blocking are hard to picture from static text and pseudocode alone.',
    solution:
      'A step-by-step simulator that shows process states, shared memory, the waiting queue and the matching line of pseudocode as each algorithm runs.',
    stack: ['React 19', 'Vite', 'JavaScript', 'Web Audio API'],
    results: [
      'Simulates wait/signal semaphore operations and Peterson’s flag and turn variables',
      'One-click simultaneous-entry test to show mutual exclusion holding',
      'Auto-play at 0.5× to 4× speed, an event log, and a presentation mode for lectures',
    ],
    caseStudy: {
      challenge:
        'Make two fundamental solutions to the critical-section problem tangible for students and teachers, including what happens when two processes arrive at exactly the same moment.',
      process:
        'Built in React 19 with Vite. The semaphore simulator models atomic wait and signal operations and a live waiting queue; the Peterson simulator shows the flag array and turn variable as they change. A pseudocode tracer highlights the active line for either process, an audit log records every state change, and the Web Audio API adds optional sound cues.',
      outcome:
        'A live teaching tool that runs in the browser, with a high-contrast presentation mode for classroom projectors.',
    },
  },
  {
    slug: 'contact-profile-hub',
    title: 'Contact Profile Hub',
    summary: 'A small contact directory made for a web development class: add people, see them as profile cards, remove them.',
    tags: ['Coursework', 'React'],
    thumbnail: '/projects/contact-1.webp',
    gallery: ['/projects/contact-1.webp'],
    mat: 'amber',
    liveUrl: 'https://contact-profile-web-ii.vercel.app',
    repoUrl: 'https://github.com/Menelik288/contact-profile-web-II-',
    problem: 'A class assignment on React components and props.',
    solution: 'One reusable contact card, fed by props, with a form that adds new people to the directory.',
    stack: ['React', 'Vite', 'JavaScript', 'CSS3'],
    results: ['Add and remove contacts', 'Every card is the same component with different props'],
    caseStudy: {
      challenge: 'Practise splitting an interface into components and passing data between them.',
      process:
        'The app keeps the list of contacts in React state. A controlled form adds to it, and each contact is drawn by one card component that receives its details and a remove handler as props.',
      outcome: 'A finished assignment, live on Vercel. Contacts are kept in memory, so the list resets when the page reloads.',
    },
  },
  {
    slug: 'portfolio',
    title: 'This portfolio',
    summary: 'The site you are on: one field of particles that takes a new shape for each section, and an assistant that can read my code.',
    tags: ['Web', '3D', 'AI'],
    thumbnail: '/projects/portfolio-1.webp',
    gallery: ['/projects/portfolio-1.webp', '/projects/portfolio-2.webp'],
    mat: 'teal',
    liveUrl: null,
    repoUrl: 'https://github.com/Menelik288/portfolio',
    problem: 'Show the work in a way that is itself a piece of work, and let visitors get real answers without waiting for an email.',
    solution:
      'A React site over a single WebGL canvas, with scroll-driven animation and a chat assistant that answers from this site and my public repositories.',
    stack: ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS', 'Three.js', 'React Three Fiber', 'GSAP', 'Gemini API', 'Vercel'],
    results: [
      'About 49,000 particles, reshaped on the graphics card',
      'Assistant that can draft a message or request a call',
      'Respects reduced-motion settings and works without WebGL',
    ],
    caseStudy: {
      challenge: 'Fill the page with movement while keeping it readable, quick to load and usable with a keyboard or a phone.',
      process:
        'Every shape is stored in one texture, and a shader moves each particle from one shape to the next as sections scroll by. All of the 3D code loads after the first paint, and slower devices get fewer particles. The assistant runs in serverless functions, so its keys never reach the browser.',
      outcome: 'Live on Vercel, with the code public on GitHub.',
    },
  },
]

/** Entries still marked `placeholder` are only shown in development. */
export const projects = allProjects.filter((p) => DEV || !p.placeholder)

const allExperience: { period: string; role: string; org: string; text: string; placeholder?: boolean }[] = [
  {
    period: 'Now',
    role: 'Brooke Ethiopia — management system & website',
    org: 'International NGO · in development',
    text: 'Building a management platform and public website: role-based access, management dashboards, data management and administrative workflows. React, Next.js, Node.js, Express, TypeScript, PostgreSQL and Supabase.',
  },
  {
    period: 'Now',
    role: 'HKC ERP System',
    org: 'Enterprise resource planning platform · in development',
    text: 'Building an ERP that centralises inventory and warehouse management, employee and HR management, reporting dashboards, and business workflows. React, Node.js, Express, TypeScript, PostgreSQL, JWT and Supabase.',
  },
  {
    placeholder: true,
    period: 'PLACEHOLDER dates',
    role: 'Software Engineering student',
    org: 'PLACEHOLDER — university name',
    text: 'PLACEHOLDER — year of study, focus areas or notable coursework.',
  },
]

export const experience = allExperience.filter((e) => DEV || !e.placeholder)

export const techStack = [
  { group: 'Languages', items: ['JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'SQL', 'Unix / Shell'] },
  { group: 'Front end', items: ['React', 'Next.js', 'React Native', 'Expo', 'Tailwind CSS', 'Vite', 'React Router', 'React Query', 'HTML5', 'CSS3 / Sass'] },
  { group: 'Back end', items: ['Node.js', 'Express.js', '.NET', 'REST APIs', 'JWT authentication', 'Authorization & roles'] },
  { group: 'Databases', items: ['PostgreSQL', 'MongoDB', 'MySQL', 'Supabase', 'Relational database design'] },
  { group: 'Tools & platforms', items: ['Git', 'GitHub', 'Linux', 'Bash', 'Vercel', 'VS Code', 'Figma'] },
]

/** Empty = the testimonials section is hidden. Add real quotes only. */
export const testimonials: { quote: string; name: string; role: string; company: string; logo: string | null; placeholder?: boolean }[] = []
