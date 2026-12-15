import { getDb, slugify } from "./index";
import { hashPassword } from "../lib/auth";
import { generateCourseThumbnailSvg, generateLessonPdf } from "../lib/pdf-generator";

declare global {
  // eslint-disable-next-line no-var
  var __skillsphereSeeded: boolean | undefined;
}

interface CategorySeed {
  name: string;
  description: string;
  icon: string;
  color: string;
}

const CATEGORIES: CategorySeed[] = [
  { name: "Computer Science", description: "Algorithms, data structures, operating systems, and core CS theory.", icon: "Cpu", color: "#2563EB" },
  { name: "Web Development", description: "HTML, CSS, JavaScript, React, Node.js, and modern full-stack engineering.", icon: "Globe", color: "#7C3AED" },
  { name: "App Development", description: "Build iOS, Android, and cross-platform mobile applications.", icon: "Smartphone", color: "#0EA5E9" },
  { name: "Artificial Intelligence and Machine Learning", description: "Neural networks, deep learning, NLP, and applied ML pipelines.", icon: "Brain", color: "#9333EA" },
  { name: "Data Science and Data Analytics", description: "Statistics, Pandas, visualization, BI dashboards, and predictive analytics.", icon: "BarChart3", color: "#059669" },
  { name: "Cloud Computing (AWS, Azure, Google Cloud)", description: "Cloud architecture, serverless, IAM, containers, and multi-cloud deployment.", icon: "Cloud", color: "#0284C7" },
  { name: "Cybersecurity", description: "Network defense, ethical hacking, cryptography, and zero-trust security.", icon: "ShieldCheck", color: "#DC2626" },
  { name: "Civil Services (UPSC, IAS, SSC, Banking)", description: "Polity, economy, current affairs, quantitative aptitude, and exam strategy.", icon: "Landmark", color: "#D97706" },
  { name: "Civil Engineering", description: "Structural analysis, surveying, concrete technology, and CAD fundamentals.", icon: "Building2", color: "#B45309" },
  { name: "Mechanical Engineering", description: "Thermodynamics, fluid mechanics, CAD/CAM, and machine design.", icon: "Cog", color: "#475569" },
  { name: "Electrical Engineering", description: "Circuit analysis, power systems, control theory, and embedded electronics.", icon: "Zap", color: "#EAB308" },
  { name: "Business and Management", description: "Product strategy, operations, leadership, and organizational growth.", icon: "Briefcase", color: "#1D4ED8" },
  { name: "Digital Marketing", description: "SEO, performance ads, content marketing, analytics, and brand funnels.", icon: "Megaphone", color: "#EC4899" },
  { name: "Graphic Design and UI/UX", description: "Design systems, Figma prototyping, typography, and user research.", icon: "Palette", color: "#8B5CF6" },
  { name: "Communication and Soft Skills", description: "Public speaking, executive writing, negotiation, and interview mastery.", icon: "MessageSquareHeart", color: "#14B8A6" },
  { name: "Mathematics and Science", description: "Linear algebra, calculus, probability, physics, and scientific reasoning.", icon: "Sigma", color: "#4F46E5" },
  { name: "Finance and Accounting", description: "Financial statements, valuation, corporate finance, and personal investing.", icon: "TrendingUp", color: "#16A34A" },
  { name: "Programming Languages (Python, Java, C++, JavaScript)", description: "Master syntax, memory models, OOP, and idiomatic patterns across languages.", icon: "Code2", color: "#2563EB" },
  { name: "Database Management", description: "Relational modeling, SQL optimization, NoSQL stores, and indexing.", icon: "Database", color: "#0891B2" },
  { name: "DevOps and Software Engineering", description: "CI/CD pipelines, Docker, Kubernetes, testing, and system reliability.", icon: "GitBranch", color: "#6D28D9" },
];

interface CourseTemplate {
  title: string;
  category: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  duration: number;
  featured: boolean;
  status?: "approved" | "pending";
  instructorUsername: string;
  shortDescription: string;
  overview: string;
  skills: string[];
  modules: Array<{
    title: string;
    description: string;
    topics: string[];
  }>;
}

const FULL_STACK_COURSE: CourseTemplate = {
  title: "Full Stack Web Development",
  category: "Web Development",
  difficulty: "Beginner",
  duration: 42,
  featured: true,
  instructorUsername: "teacher",
  shortDescription:
    "Master HTML, CSS, responsive layouts, modern JavaScript, Node.js, Express APIs, SQL, and MongoDB from scratch.",
  overview:
    "A structured, project-driven full-stack curriculum inspired by industry best practices. Start from how the web works, design responsive interfaces with Flexbox and Grid, build interactive experiences with JavaScript, architect REST APIs with Node.js and Express, and persist data in both SQL and MongoDB databases.",
  skills: ["HTML5", "CSS3 & Flexbox/Grid", "JavaScript ES6+", "Node.js", "Express.js", "SQL & MongoDB", "REST APIs"],
  modules: [
    {
      title: "Introduction to Web Development",
      description: "Understand how websites work and write semantic HTML and foundational CSS.",
      topics: [
        "Introduction to Websites",
        "HTML Fundamentals",
        "HTML Elements and Forms",
        "Introduction to CSS",
      ],
    },
    {
      title: "CSS and Responsive Design",
      description: "Build fluid, mobile-first layouts using Flexbox, CSS Grid, and media queries.",
      topics: [
        "CSS Basics",
        "Flexbox",
        "CSS Grid",
        "Responsive Websites",
      ],
    },
    {
      title: "JavaScript",
      description: "Program interactive web experiences with variables, functions, DOM, and events.",
      topics: [
        "JavaScript Introduction",
        "Variables and Functions",
        "DOM Manipulation",
        "Events and Projects",
      ],
    },
    {
      title: "Backend Development",
      description: "Create scalable server-side applications and RESTful APIs using Node and Express.",
      topics: [
        "Introduction to Backend",
        "Node.js",
        "Express.js",
        "API Development",
      ],
    },
    {
      title: "Database",
      description: "Model, query, and integrate relational SQL and document MongoDB databases.",
      topics: [
        "Database Fundamentals",
        "SQL",
        "MongoDB",
        "Database Integration",
      ],
    },
  ],
};

const OTHER_COURSES: CourseTemplate[] = [
  {
    title: "Data Structures and Algorithms Mastery",
    category: "Computer Science",
    difficulty: "Intermediate",
    duration: 28,
    featured: true,
    instructorUsername: "teacher",
    shortDescription: "Build rock-solid problem-solving skills with arrays, trees, graphs, dynamic programming, and Big-O.",
    overview: "Learn the foundational algorithms and data structures tested in top software engineering interviews and real-world systems.",
    skills: ["Big-O Analysis", "Trees & Graphs", "Dynamic Programming", "Recursion", "Sorting & Searching"],
    modules: [
      { title: "Complexity & Linear Structures", description: "Analyze runtime and master arrays, stacks, and queues.", topics: ["Asymptotic Complexity", "Linked Lists & Pointers", "Stacks and Queues"] },
      { title: "Trees, Heaps & Hashing", description: "Explore hierarchical and constant-time lookup structures.", topics: ["Binary Search Trees", "Hash Tables & Collisions", "Priority Queues & Heaps"] },
      { title: "Graphs & Dynamic Programming", description: "Solve shortest path and overlapping subproblem challenges.", topics: ["BFS and DFS Traversals", "Shortest Path Algorithms", "Dynamic Programming Patterns"] },
    ],
  },
  {
    title: "Cross-Platform Mobile Apps with React Native",
    category: "App Development",
    difficulty: "Intermediate",
    duration: 24,
    featured: false,
    instructorUsername: "elena",
    shortDescription: "Design and ship smooth iOS and Android apps from a single JavaScript codebase.",
    overview: "Go from mobile UI primitives and navigation stacks to native device APIs, offline persistence, and store deployment.",
    skills: ["React Native", "Mobile Navigation", "State Management", "Offline Storage", "Push Notifications"],
    modules: [
      { title: "Mobile UI Foundations", description: "Layouts, styling, and core components.", topics: ["Mobile Architecture Overview", "Flexbox for Mobile", "Lists and Gestures"] },
      { title: "Navigation & App State", description: "Multi-screen routing and data flow.", topics: ["Stack & Tab Navigation", "Context & Query Caching", "Form Validation"] },
      { title: "Native APIs & Publishing", description: "Integrate camera, storage, and build releases.", topics: ["Device Sensors & Storage", "Performance Profiling", "App Store Readiness"] },
    ],
  },
  {
    title: "Practical Machine Learning & Neural Networks",
    category: "Artificial Intelligence and Machine Learning",
    difficulty: "Intermediate",
    duration: 32,
    featured: true,
    instructorUsername: "teacher",
    shortDescription: "Train supervised, unsupervised, and deep neural models with clear mathematical intuition.",
    overview: "Understand regression, classification, gradient descent, decision trees, and neural network architectures step by step.",
    skills: ["Supervised Learning", "Feature Engineering", "Neural Networks", "Model Evaluation", "Prompt & LLM Basics"],
    modules: [
      { title: "Foundations of Machine Learning", description: "Core workflow, loss functions, and linear models.", topics: ["The ML Lifecycle", "Linear & Logistic Regression", "Bias-Variance Tradeoff"] },
      { title: "Tree Ensembles & Unsupervised Learning", description: "Random forests, boosting, and clustering.", topics: ["Decision Trees & Random Forests", "Gradient Boosting", "K-Means & PCA"] },
      { title: "Deep Learning Essentials", description: "Backpropagation, CNNs, and modern transformers.", topics: ["Perceptrons & Backprop", "Convolutional Networks", "Transformers & Generative AI"] },
    ],
  },
  {
    title: "Data Science & Business Analytics Bootcamp",
    category: "Data Science and Data Analytics",
    difficulty: "Beginner",
    duration: 22,
    featured: true,
    instructorUsername: "elena",
    shortDescription: "Turn raw datasets into actionable insights with Python, Pandas, statistics, and storytelling.",
    overview: "Learn exploratory data analysis, hypothesis testing, clean visualizations, and executive KPI reporting.",
    skills: ["Data Cleaning", "Exploratory Analysis", "Hypothesis Testing", "Dashboard Design", "Statistical Thinking"],
    modules: [
      { title: "Data Wrangling Foundations", description: "Clean and transform messy real-world datasets.", topics: ["Data Types & Missing Values", "Aggregation & Grouping", "Joining Datasets"] },
      { title: "Statistics for Analysts", description: "Probability distributions and A/B testing.", topics: ["Descriptive Statistics", "Confidence Intervals", "A/B Testing Frameworks"] },
      { title: "Visual Storytelling", description: "Design charts that clarify decisions.", topics: ["Choosing the Right Chart", "KPI Dashboard Architecture", "Executive Data Presentations"] },
    ],
  },
  {
    title: "Cloud Architecture: AWS, Azure & GCP",
    category: "Cloud Computing (AWS, Azure, Google Cloud)",
    difficulty: "Intermediate",
    duration: 26,
    featured: false,
    instructorUsername: "teacher",
    shortDescription: "Design resilient, cost-efficient cloud infrastructures across major hyperscale providers.",
    overview: "Compare core compute, storage, networking, and IAM services across AWS, Azure, and Google Cloud.",
    skills: ["Cloud IAM", "VPC Networking", "Serverless Compute", "Object Storage", "High Availability"],
    modules: [
      { title: "Cloud Core Services", description: "Regions, IAM, and virtual compute.", topics: ["Cloud Shared Responsibility", "IAM Roles & Policies", "Virtual Machines & Scaling"] },
      { title: "Storage & Networking", description: "VPCs, load balancers, and durable storage.", topics: ["Subnets & Security Groups", "Object & Block Storage", "CDNs and Edge Caching"] },
      { title: "Serverless & Multi-Cloud", description: "Functions, managed DBs, and FinOps.", topics: ["Event-Driven Serverless", "Managed Databases", "Cloud Cost Optimization"] },
    ],
  },
  {
    title: "Cybersecurity & Ethical Defense Fundamentals",
    category: "Cybersecurity",
    difficulty: "Beginner",
    duration: 20,
    featured: true,
    instructorUsername: "teacher",
    shortDescription: "Protect web applications and networks from OWASP Top 10 threats, phishing, and breaches.",
    overview: "Build a defensive mindset covering cryptography, authentication security, network defense, and incident response.",
    skills: ["OWASP Top 10", "Applied Cryptography", "Network Security", "Auth Hardening", "Threat Modeling"],
    modules: [
      { title: "Security Principles & Crypto", description: "CIA triad, hashing, and TLS.", topics: ["The CIA Triad & Risk", "Symmetric vs Asymmetric Crypto", "Password Hashing & TLS"] },
      { title: "Web Application Security", description: "Prevent XSS, CSRF, and SQL injection.", topics: ["Injection & XSS Defense", "Broken Auth & Session Safety", "Secure API Gateways"] },
      { title: "Network Defense & Monitoring", description: "Firewalls, SIEM, and incident playbooks.", topics: ["Packet Inspection Basics", "Zero Trust Architecture", "Incident Response Lifecycle"] },
    ],
  },
  {
    title: "UPSC & Civil Services Foundation Strategy",
    category: "Civil Services (UPSC, IAS, SSC, Banking)",
    difficulty: "Beginner",
    duration: 36,
    featured: false,
    instructorUsername: "elena",
    shortDescription: "Structured GS Polity, Economy, Geography, and Quantitative Aptitude preparation for competitive exams.",
    overview: "Master syllabus mapping, NCERT synthesis, answer-writing structure, and high-yield revision frameworks for UPSC, SSC, and Banking.",
    skills: ["Indian Polity", "Macroeconomics", "Essay Structuring", "Quantitative Aptitude", "Current Affairs Synthesis"],
    modules: [
      { title: "Constitution & Governance", description: "Core articles, Parliament, and federalism.", topics: ["Preamble & Fundamental Rights", "Parliament & Executive", "Federalism & Local Bodies"] },
      { title: "Economy & Current Affairs", description: "Fiscal policy, RBI, and inclusive growth.", topics: ["Monetary & Fiscal Policy", "Budget & Economic Survey", "Linking Current Affairs to GS"] },
      { title: "CSAT, Aptitude & Answer Writing", description: "Precision in prelims and structured mains answers.", topics: ["Quantitative & Logical Reasoning", "Data Interpretation Speed", "Mains Answer Frameworks"] },
    ],
  },
  {
    title: "Structural Analysis & Civil Design Basics",
    category: "Civil Engineering",
    difficulty: "Intermediate",
    duration: 21,
    featured: false,
    instructorUsername: "teacher",
    shortDescription: "Analyze beams, trusses, shear forces, bending moments, and reinforced concrete fundamentals.",
    overview: "Bridge classical mechanics of materials with practical civil construction standards and surveying.",
    skills: ["Shear & Bending Diagrams", "Truss Analysis", "Concrete Mix Design", "Geotechnical Basics", "Surveying"],
    modules: [
      { title: "Statics & Structural Loads", description: "Equilibrium, supports, and load paths.", topics: ["Reactions & Free Body Diagrams", "Shear Force & Bending Moment", "Deflection of Beams"] },
      { title: "Materials & Concrete Technology", description: "Steel, cement hydration, and testing.", topics: ["Properties of Concrete", "Reinforced Concrete Design", "Steel Member Connections"] },
      { title: "Geotechnical & Site Surveying", description: "Soil mechanics and leveling.", topics: ["Soil Bearing Capacity", "Foundation Types", "Modern Total Station Surveying"] },
    ],
  },
  {
    title: "Thermodynamics & Mechanical Systems",
    category: "Mechanical Engineering",
    difficulty: "Intermediate",
    duration: 24,
    featured: false,
    instructorUsername: "teacher",
    shortDescription: "Explore laws of thermodynamics, heat transfer, fluid dynamics, and CAD machine design.",
    overview: "Build intuition for energy conversion cycles, fluid flow regimes, and mechanical component tolerances.",
    skills: ["Thermodynamic Cycles", "Heat Transfer", "Fluid Mechanics", "CAD Modeling", "Material Stress"],
    modules: [
      { title: "Laws of Thermodynamics", description: "Energy conservation, entropy, and cycles.", topics: ["First Law & Closed Systems", "Entropy & Second Law", "Rankine & Brayton Cycles"] },
      { title: "Fluid Mechanics & Heat Transfer", description: "Bernoulli, Reynolds number, and conduction.", topics: ["Fluid Statics & Bernoulli", "Laminar vs Turbulent Flow", "Conduction, Convection & Radiation"] },
      { title: "Machine Design Principles", description: "Stress concentration, gears, and tolerances.", topics: ["Failure Theories", "Shafts, Bearings & Gears", "GD&T Blueprint Reading"] },
    ],
  },
  {
    title: "Circuit Theory & Power Electronics",
    category: "Electrical Engineering",
    difficulty: "Beginner",
    duration: 22,
    featured: false,
    instructorUsername: "elena",
    shortDescription: "Master Kirchhoff's laws, AC phasors, transformers, microcontrollers, and power systems.",
    overview: "Understand analog and digital electrical circuits from Ohm's law up to grid distribution and PCB safety.",
    skills: ["DC & AC Circuits", "Phasor Analysis", "Op-Amps & Semiconductors", "Power Systems", "Embedded Control"],
    modules: [
      { title: "DC & AC Circuit Analysis", description: "Nodal, mesh, and AC impedance.", topics: ["Kirchhoff & Thevenin Theorems", "Capacitors, Inductors & RC", "AC Phasors & Power Factor"] },
      { title: "Semiconductors & Analog Design", description: "Diodes, MOSFETs, and op-amps.", topics: ["PN Junctions & Rectifiers", "BJT & MOSFET Switching", "Operational Amplifiers"] },
      { title: "Power Systems & Embedded Control", description: "Transformers, motors, and PWM.", topics: ["Three-Phase Power", "DC & Induction Motors", "Microcontroller PWM Control"] },
    ],
  },
  {
    title: "Product Strategy & Modern Business Management",
    category: "Business and Management",
    difficulty: "Beginner",
    duration: 16,
    featured: false,
    instructorUsername: "elena",
    shortDescription: "Lead teams, validate market fit, design unit economics, and execute agile product roadmaps.",
    overview: "Equip yourself with frameworks used by product managers, founders, and operations leaders worldwide.",
    skills: ["Product Discovery", "OKRs & Roadmaps", "Unit Economics", "Agile Execution", "Stakeholder Alignment"],
    modules: [
      { title: "Strategy & Market Validation", description: "Competitive moats and customer discovery.", topics: ["Value Proposition Design", "TAM SAM SOM Sizing", "Competitive Positioning"] },
      { title: "Product & Operations Execution", description: "Prioritization frameworks and metrics.", topics: ["RICE & Opportunity Scoring", "OKRs & North Star Metrics", "Agile Sprint Cadence"] },
      { title: "Leadership & Scaling", description: "Decision-making and cross-functional teams.", topics: ["Managing Stakeholders", "Unit Economics & CAC/LTV", "Risk & Change Management"] },
    ],
  },
  {
    title: "Growth & Digital Marketing Playbook",
    category: "Digital Marketing",
    difficulty: "Beginner",
    duration: 15,
    featured: false,
    instructorUsername: "elena",
    shortDescription: "Drive organic and paid growth with technical SEO, conversion funnels, and campaign analytics.",
    overview: "Learn how modern brands acquire, convert, and retain users measurably without wasted ad spend.",
    skills: ["Technical SEO", "Content Strategy", "Paid Acquisition", "Conversion Optimization", "GA4 Attribution"],
    modules: [
      { title: "Search & Content Engines", description: "Keyword intent and on-page SEO.", topics: ["Search Intent & Keyword Research", "On-Page & Technical SEO", "Editorial Content Funnels"] },
      { title: "Paid Channels & Social", description: "Targeting, creatives, and ROAS.", topics: ["Search & Social Ad Auctions", "Landing Page Copywriting", "Email Lifecycle Automation"] },
      { title: "Analytics & Conversion", description: "Funnels, cohort retention, and CRO.", topics: ["Attribution Models", "Funnel Drop-off Diagnostics", "Experimenting on Landing Pages"] },
    ],
  },
  {
    title: "UI/UX Design Systems & Figma Mastery",
    category: "Graphic Design and UI/UX",
    difficulty: "Beginner",
    duration: 19,
    featured: true,
    instructorUsername: "elena",
    shortDescription: "Craft accessible interfaces, scalable design tokens, typography hierarchies, and interactive prototypes.",
    overview: "Learn visual hierarchy, user research, wireframing, component libraries, and developer handoff.",
    skills: ["Visual Hierarchy", "Design Tokens", "Wireframing", "Accessibility (WCAG)", "Interactive Prototyping"],
    modules: [
      { title: "UX Research & Wireframing", description: "User flows, personas, and low-fi sketches.", topics: ["Design Thinking & Empathy", "Information Architecture", "Low-Fidelity Wireframing"] },
      { title: "Visual Design & Typography", description: "Color contrast, grids, and type scales.", topics: ["Typography & Modular Scales", "Color Theory & WCAG Contrast", "8pt Spacing & Layout Grids"] },
      { title: "Design Systems & Prototyping", description: "Reusable components and usability tests.", topics: ["Component Variants & Tokens", "Interactive Micro-flows", "Conducting Usability Tests"] },
    ],
  },
  {
    title: "Executive Communication & Career Soft Skills",
    category: "Communication and Soft Skills",
    difficulty: "Beginner",
    duration: 12,
    featured: false,
    instructorUsername: "elena",
    shortDescription: "Speak with clarity, ace behavioral interviews, write persuasive memos, and negotiate effectively.",
    overview: "Practical frameworks for structuring thoughts under pressure, active listening, and collaborative leadership.",
    skills: ["Structured Speaking", "Persuasive Writing", "STAR Interviews", "Conflict Resolution", "Presentation Design"],
    modules: [
      { title: "Clarity in Speaking & Listening", description: "Pyramid principle and active listening.", topics: ["The Pyramid Principle", "Active Listening & Empathy", "Overcoming Stage Anxiety"] },
      { title: "Professional Writing & Storytelling", description: "Concise emails, proposals, and slides.", topics: ["High-Impact Async Writing", "Data-Backed Storytelling", "Visual Slide Restraint"] },
      { title: "Interviews & Negotiation", description: "STAR responses and win-win negotiation.", topics: ["Mastering STAR Behavioral Rounds", "Principled Negotiation", "Giving & Receiving Feedback"] },
    ],
  },
  {
    title: "Linear Algebra & Calculus for Problem Solvers",
    category: "Mathematics and Science",
    difficulty: "Intermediate",
    duration: 25,
    featured: false,
    instructorUsername: "teacher",
    shortDescription: "Visualize vectors, matrices, eigenvalues, derivatives, and integrals with real-world applications.",
    overview: "Connect geometric intuition to symbolic math used across engineering, physics, and machine learning.",
    skills: ["Vectors & Matrices", "Eigenvalues", "Differential Calculus", "Multivariable Gradients", "Probability"],
    modules: [
      { title: "Linear Algebra Foundations", description: "Vector spaces, transformations, and matrices.", topics: ["Vectors & Dot Products", "Matrix Transformations", "Eigenvalues & Eigenvectors"] },
      { title: "Calculus & Optimization", description: "Limits, derivatives, and gradients.", topics: ["Derivatives & Chain Rule", "Partial Derivatives & Gradients", "Integration & Area"] },
      { title: "Probability & Scientific Thinking", description: "Random variables and Bayes' theorem.", topics: ["Combinatorics & Distributions", "Bayes Theorem in Action", "Scientific Hypothesis Framing"] },
    ],
  },
  {
    title: "Corporate Finance & Accounting Essentials",
    category: "Finance and Accounting",
    difficulty: "Beginner",
    duration: 18,
    featured: false,
    instructorUsername: "elena",
    shortDescription: "Read balance sheets, income statements, cash flows, DCF valuation, and personal wealth principles.",
    overview: "Demystify accounting ratios, time value of money, budgeting, and capital allocation.",
    skills: ["Three-Statement Modeling", "Time Value of Money", "Financial Ratios", "DCF Basics", "Risk Management"],
    modules: [
      { title: "Accounting Foundations", description: "Accruals and the three financial statements.", topics: ["Income Statement Mechanics", "Balance Sheet Equation", "Cash Flow Statement"] },
      { title: "Financial Analysis & Valuation", description: "Margins, ROE, and discounted cash flows.", topics: ["Profitability & Liquidity Ratios", "Time Value of Money & NPV", "Intro to DCF Valuation"] },
      { title: "Capital & Personal Finance", description: "Portfolio diversification and budgeting.", topics: ["Working Capital Management", "Index & Asset Allocation", "Tax-Aware Planning"] },
    ],
  },
  {
    title: "Python & Modern Multi-Language Programming",
    category: "Programming Languages (Python, Java, C++, JavaScript)",
    difficulty: "Beginner",
    duration: 30,
    featured: true,
    instructorUsername: "teacher",
    shortDescription: "Write clean, idiomatic code by comparing Python, Java, C++, and JavaScript paradigms.",
    overview: "Master control flow, OOP, memory vs garbage collection, concurrency, and testing across top programming languages.",
    skills: ["Pythonic Code", "Object-Oriented Design", "C++ Memory Basics", "Java Type Systems", "Async Programming"],
    modules: [
      { title: "Core Language Mechanics", description: "Types, control flow, and functions.", topics: ["Python Essentials & Comprehensions", "Java Strong Typing & JVM", "C++ Pointers & References"] },
      { title: "Object-Oriented & Functional Patterns", description: "Classes, interfaces, and higher-order functions.", topics: ["Encapsulation & Polymorphism", "Generics & Interfaces", "Closures & Map-Filter-Reduce"] },
      { title: "Concurrency & Clean Code", description: "Async loops, threads, and unit testing.", topics: ["Event Loops in JavaScript", "Multithreading & Safety", "Writing Maintainable Tests"] },
    ],
  },
  {
    title: "Database Engineering: SQL & NoSQL",
    category: "Database Management",
    difficulty: "Intermediate",
    duration: 21,
    featured: false,
    instructorUsername: "teacher",
    shortDescription: "Design normalized schemas, tune B-tree indexes, prevent deadlocks, and model document stores.",
    overview: "Go beyond basic SELECT queries into ACID transactions, query execution plans, and distributed replication.",
    skills: ["Schema Normalization", "Advanced SQL Joins", "Index Tuning", "ACID Transactions", "NoSQL Sharding"],
    modules: [
      { title: "Relational Modeling & SQL", description: "Normal forms, joins, and window functions.", topics: ["Entity-Relationship Modeling", "Joins, CTEs & Window Functions", "Normalization vs Denormalization"] },
      { title: "Indexing & Transactions", description: "B-trees, EXPLAIN plans, and isolation.", topics: ["How B-Tree Indexes Work", "Reading Query Plans", "ACID & Isolation Levels"] },
      { title: "NoSQL & Scale Patterns", description: "Document, key-value, and replication.", topics: ["Document Modeling in MongoDB", "Redis Caching Patterns", "Replication & Sharding"] },
    ],
  },
  {
    title: "DevOps, Docker & Kubernetes in Practice",
    category: "DevOps and Software Engineering",
    difficulty: "Intermediate",
    duration: 26,
    featured: false,
    instructorUsername: "teacher",
    shortDescription: "Automate builds, containerize microservices, orchestrate Kubernetes clusters, and monitor production.",
    overview: "Bridge development and operations with Git workflows, CI/CD pipelines, Dockerfiles, Kubernetes pods, and observability.",
    skills: ["Docker Containers", "CI/CD Pipelines", "Kubernetes", "Observability & Logs", "Infrastructure as Code"],
    modules: [
      { title: "Linux, Git & CI/CD", description: "Automation pipelines and artifact builds.", topics: ["Git Branching Strategies", "Automated Testing in CI", "Zero-Downtime Deployments"] },
      { title: "Containers with Docker", description: "Images, multi-stage builds, and compose.", topics: ["Container Isolation & Layers", "Multi-Stage Dockerfiles", "Docker Compose Networking"] },
      { title: "Kubernetes & SRE Observability", description: "Pods, services, metrics, and alerts.", topics: ["Pods, Deployments & Services", "Health Probes & Autoscaling", "Logs, Metrics & Tracing"] },
    ],
  },
];

function buildPdfSectionsForTopic(courseTitle: string, moduleTitle: string, topicTitle: string) {
  return [
    {
      heading: `Core Concepts of ${topicTitle}`,
      body: `${topicTitle} is a foundational pillar within ${moduleTitle} of the ${courseTitle} curriculum. Understanding how this concept fits into real-world engineering and problem-solving enables you to reason from first principles rather than memorizing isolated syntax or rules. In practice, professionals rely on clean mental models to evaluate trade-offs, debug edge cases, and communicate designs clearly.`,
      keyPoints: [
        `Define the core terminology and role of ${topicTitle} within ${moduleTitle}.`,
        "Identify the most common pitfalls learners encounter and how to avoid them early.",
        "Connect theoretical concepts directly to hands-on implementation workflows.",
      ],
    },
    {
      heading: `Practical Implementation & Patterns`,
      body: `When applying ${topicTitle} in production projects, consistency, clarity, and maintainability matter just as much as getting a first prototype working. Break complex problems into small, verifiable steps. Validate inputs early, keep responsibilities separated, and verify each building block before composing larger systems.`,
      keyPoints: [
        "Follow structured conventions that make your work readable by teammates.",
        "Test boundary conditions and verify expected outputs incrementally.",
        "Document non-obvious design decisions right next to the artifact.",
      ],
      codeSnippet: `// SkillSphere Study Example: ${topicTitle}\nconst lessonTopic = "${topicTitle}";\nfunction applyConcept(input) {\n  return { topic: lessonTopic, status: "mastered", verified: Boolean(input) };\n}\nconsole.log(applyConcept(true));`,
    },
    {
      heading: `Summary & Next Steps`,
      body: `You have reached the end of the study guide for ${topicTitle}. Review the key takeaways, inspect the related reading articles below the PDF viewer, and test your understanding in the module quiz. Consistent daily progress builds lasting mastery.`,
      keyPoints: [
        `Revisit ${topicTitle} objectives and verify you can explain each one without notes.`,
        "Explore at least one related article below for deeper industry context.",
        "Complete all module topics to unlock and pass the Module Assessment.",
      ],
    },
  ];
}

function buildQuestionsForModule(moduleTitle: string, topics: string[], isFullStackM1: boolean) {
  if (isFullStackM1) {
    return [
      {
        question: "What does HTML stand for?",
        options: [
          "Hyper Text Markup Language",
          "High Transfer Machine Language",
          "Hyper Tool Multi Language",
          "Home Text Management Language",
        ],
        correctIndex: 0,
        explanation: "HTML stands for Hyper Text Markup Language, the standard markup language used to structure content on the web.",
      },
      {
        question: "Which HTML element is best suited for collecting structured user input such as email and password?",
        options: ["<section>", "<form>", "<footer>", "<article>"],
        correctIndex: 1,
        explanation: "The <form> element wraps input controls like <input>, <select>, and <button> to collect and submit user data.",
      },
      {
        question: "What is the primary responsibility of CSS in web development?",
        options: [
          "Managing database queries on the server",
          "Defining visual styling, layout, colors, and typography",
          "Executing server-side authentication tokens",
          "Compiling C++ binaries in the browser",
        ],
        correctIndex: 1,
        explanation: "CSS (Cascading Style Sheets) controls the presentation, layout, spacing, colors, and responsive visual styling of HTML documents.",
      },
      {
        question: "Which HTTP protocol method is typically used by browsers to request a web page?",
        options: ["GET", "DROP", "LOOP", "PUSH"],
        correctIndex: 0,
        explanation: "HTTP GET requests retrieve resources such as HTML pages, stylesheets, images, and read-only API data.",
      },
    ];
  }

  return [
    {
      question: `Which topic is the foundational starting point in "${moduleTitle}"?`,
      options: [
        topics[0] || "Core Principles",
        "Unrelated Hardware Assembly",
        "Deprecated Legacy Protocols",
        "Random Memory Allocation",
      ],
      correctIndex: 0,
      explanation: `"${topics[0] || "Core Principles"}" introduces the mental model needed before moving into advanced topics in ${moduleTitle}.`,
    },
    {
      question: `Why do we apply structured best practices when working with ${topics[1] || topics[0]}?`,
      options: [
        "To make debugging harder for teams",
        "To improve maintainability, reliability, and clarity",
        "To bypass all testing requirements",
        "To increase unnecessary complexity",
      ],
      correctIndex: 1,
      explanation: "Structured best practices reduce defects, simplify debugging, and make solutions easier to scale and maintain.",
    },
    {
      question: `When verifying mastery of ${topics[topics.length - 1] || moduleTitle}, what is the most reliable approach?`,
      options: [
        "Skimming titles without practicing",
        "Validating edge cases, outputs, and real examples",
        "Ignoring documentation and requirements",
        "Guessing outcomes without testing",
      ],
      correctIndex: 1,
      explanation: "Testing edge cases and verifying outputs against requirements ensures real comprehension beyond surface memorization.",
    },
    {
      question: `How does "${moduleTitle}" connect to the rest of the course?`,
      options: [
        "It provides building blocks reused in subsequent modules",
        "It is completely disconnected from practical applications",
        "It replaces the need for all foundational concepts",
        "It only applies to offline static spreadsheets",
      ],
      correctIndex: 0,
      explanation: "Each SkillSphere module builds sequentially on earlier concepts so you can tackle end-to-end challenges confidently.",
    },
  ];
}

export function ensureSeeded() {
  if (globalThis.__skillsphereSeeded) return;
  const db = getDb();
  const countRow = db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number };
  if (countRow.cnt > 0) {
    globalThis.__skillsphereSeeded = true;
    return;
  }
  seedDatabase();
  globalThis.__skillsphereSeeded = true;
}

export function seedDatabase() {
  const db = getDb();
  const existingUsers = db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number };
  if (existingUsers.cnt > 0) {
    console.log("SkillSphere database already seeded.");
    return;
  }

  console.log("Seeding SkillSphere database, thumbnails, and multi-page PDFs...");

  // 1. Users
  const insertUser = db.prepare(
    `INSERT INTO users (username, email, password_hash, full_name, role, bio, headline, streak_days, last_active_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const today = new Date().toISOString().slice(0, 10);
  const studentPass = hashPassword("Student@123");
  const teacherPass = hashPassword("Teacher@123");
  const adminPass = hashPassword("Admin@123");

  const uStudent = insertUser.run(
    "student",
    "student@skillsphere.org",
    studentPass,
    "Aarav Sharma",
    "student",
    "Aspiring full-stack engineer passionate about open education and building practical web apps.",
    "Computer Science Undergraduate",
    6,
    today
  );
  const uMaya = insertUser.run(
    "maya",
    "maya@skillsphere.org",
    studentPass,
    "Maya Patel",
    "student",
    "Learning data science, UI/UX, and cloud engineering on SkillSphere.",
    "Product & Data Enthusiast",
    4,
    today
  );
  const uTeacher = insertUser.run(
    "teacher",
    "teacher@skillsphere.org",
    teacherPass,
    "Dr. Vikram Mehta",
    "teacher",
    "Senior Systems Architect & Educator with 12+ years teaching web engineering, algorithms, and cloud computing.",
    "Principal Instructor • Software & Cloud",
    14,
    today
  );
  const uElena = insertUser.run(
    "elena",
    "elena@skillsphere.org",
    teacherPass,
    "Prof. Elena Vance",
    "teacher",
    "Design strategist, data analyst, and leadership coach dedicated to accessible career education.",
    "Lead Instructor • Design, Data & Strategy",
    9,
    today
  );
  const uAdmin = insertUser.run(
    "admin",
    "admin@skillsphere.org",
    adminPass,
    "SkillSphere Admin",
    "admin",
    "Platform administrator ensuring quality courses, verified certificates, and smooth community operations.",
    "Platform Operations Lead",
    10,
    today
  );

  const userIds: Record<string, number> = {
    student: Number(uStudent.lastInsertRowid),
    maya: Number(uMaya.lastInsertRowid),
    teacher: Number(uTeacher.lastInsertRowid),
    elena: Number(uElena.lastInsertRowid),
    admin: Number(uAdmin.lastInsertRowid),
  };

  // 2. Categories (All 20)
  const insertCat = db.prepare(
    "INSERT INTO categories (name, slug, description, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const catMap = new Map<string, { id: number; color: string }>();
  CATEGORIES.forEach((cat, idx) => {
    const res = insertCat.run(cat.name, slugify(cat.name), cat.description, cat.icon, cat.color, idx + 1);
    catMap.set(cat.name, { id: Number(res.lastInsertRowid), color: cat.color });
  });

  // 3. Courses, Modules, Lessons, PDFs, Articles, Quizzes
  const allCourses: CourseTemplate[] = [
    FULL_STACK_COURSE,
    ...OTHER_COURSES,
    {
      title: "AI Prompt Engineering & LLM Workflows",
      category: "Artificial Intelligence and Machine Learning",
      difficulty: "Beginner",
      duration: 14,
      featured: false,
      status: "pending", // Pending approval for Admin Dashboard demo
      instructorUsername: "elena",
      shortDescription: "Design structured prompts, retrieval workflows, and evaluation rubrics for modern LLMs.",
      overview: "Practical guide to building reliable AI-assisted workflows with evaluation and guardrails.",
      skills: ["Prompt Design", "RAG Basics", "Evaluation Rubrics", "Structured Outputs"],
      modules: [
        { title: "Prompt Architecture", description: "Zero-shot, few-shot, and chain-of-thought.", topics: ["System & Role Prompts", "Few-Shot Patterning", "Structured JSON Outputs"] },
        { title: "Retrieval & Evaluation", description: "Grounding and quality checks.", topics: ["Retrieval-Augmented Generation", "Hallucination Mitigation", "Automated Evals"] },
      ],
    },
  ];

  const insertCourse = db.prepare(
    `INSERT INTO courses (
      title, slug, short_description, overview, objectives_json, what_you_learn_json,
      skills_json, learning_outcomes_json, thumbnail_url, category_id, instructor_id,
      difficulty, duration_hours, status, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertModule = db.prepare(
    "INSERT INTO modules (course_id, title, description, sort_order) VALUES (?, ?, ?, ?)"
  );
  const insertLesson = db.prepare(
    `INSERT INTO lessons (module_id, course_id, title, learning_objectives_json, important_notes, sort_order, estimated_minutes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const insertPdf = db.prepare(
    `INSERT INTO pdf_materials (lesson_id, title, file_url, total_pages, required_pages, min_read_seconds, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const insertArticle = db.prepare(
    `INSERT INTO articles (lesson_id, title, summary, content, external_url, source_name, read_minutes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const insertQuiz = db.prepare(
    "INSERT INTO quizzes (module_id, course_id, title, is_final_assessment, passing_score, time_limit_minutes) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const insertQuestion = db.prepare(
    "INSERT INTO quiz_questions (quiz_id, question, options_json, correct_index, explanation, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
  );

  let fullStackCourseId = 0;
  const fullStackLessonIds: number[] = [];
  let fullStackMod1QuizId = 0;
  let fullStackMod2QuizId = 0;
  let dsaCourseId = 0;
  const dsaLessonIds: number[] = [];
  let dsaFinalQuizId = 0;

  allCourses.forEach((course, cIdx) => {
    const cat = catMap.get(course.category)!;
    const instructorId = userIds[course.instructorUsername];
    const instructorName = course.instructorUsername === "teacher" ? "Dr. Vikram Mehta" : "Prof. Elena Vance";
    const cSlug = slugify(course.title);
    const thumbUrl = generateCourseThumbnailSvg(`course-${cIdx + 1}-${cSlug}.svg`, course.title, course.category, cat.color);

    const objectives = [
      `Understand the core principles and real-world workflows of ${course.title}.`,
      `Apply structured techniques through curated study PDFs and interactive quizzes.`,
      `Demonstrate mastery via module assessments and earn a verified certificate.`,
    ];
    const whatYouLearn = course.modules.map((m) => `${m.title}: ${m.description}`);
    const outcomes = [
      `Confidently solve real-world problems in ${course.category}.`,
      "Complete guided PDF readings, quizzes, and a final capstone assessment.",
      "Earn a verified SkillSphere Certificate of Completion.",
    ];

    const cRes = insertCourse.run(
      course.title,
      cSlug,
      course.shortDescription,
      course.overview,
      JSON.stringify(objectives),
      JSON.stringify(whatYouLearn),
      JSON.stringify(course.skills),
      JSON.stringify(outcomes),
      thumbUrl,
      cat.id,
      instructorId,
      course.difficulty,
      course.duration,
      course.status ?? "approved",
      course.featured ? 1 : 0
    );
    const courseId = Number(cRes.lastInsertRowid);
    if (cSlug === "full-stack-web-development") fullStackCourseId = courseId;
    if (cSlug === "data-structures-and-algorithms-mastery") dsaCourseId = courseId;

    const allTopicsForFinal: string[] = [];

    course.modules.forEach((mod, mIdx) => {
      const mRes = insertModule.run(courseId, mod.title, mod.description, mIdx + 1);
      const moduleId = Number(mRes.lastInsertRowid);

      mod.topics.forEach((topic, tIdx) => {
        allTopicsForFinal.push(topic);
        const lObjectives = [
          `Grasp the essential concepts behind ${topic}.`,
          `Apply ${topic} techniques in practical scenarios.`,
          `Review key notes and complete the ${topic} reading guide.`,
        ];
        const notes = `Pay close attention to the examples and Key Takeaways in the "${topic}" PDF study guide. Understanding how ${topic} connects with "${mod.title}" will help you score 100% in the module assessment.`;

        const lRes = insertLesson.run(
          moduleId,
          courseId,
          topic,
          JSON.stringify(lObjectives),
          notes,
          tIdx + 1,
          15
        );
        const lessonId = Number(lRes.lastInsertRowid);

        if (courseId === fullStackCourseId) fullStackLessonIds.push(lessonId);
        if (courseId === dsaCourseId) dsaLessonIds.push(lessonId);

        // Generate real multi-page PDF on disk
        const pdfInfo = generateLessonPdf({
          fileName: `c${courseId}-m${mIdx + 1}-t${tIdx + 1}-${slugify(topic)}.pdf`,
          courseTitle: course.title,
          moduleTitle: `Module ${mIdx + 1}: ${mod.title}`,
          lessonTitle: topic,
          instructorName,
          objectives: lObjectives,
          notes,
          sections: buildPdfSectionsForTopic(course.title, mod.title, topic),
        });

        insertPdf.run(
          lessonId,
          `${topic} — Study Guide PDF`,
          pdfInfo.fileUrl,
          pdfInfo.totalPages,
          pdfInfo.totalPages, // require reading all pages
          10, // minimum 10 seconds of active reading
          instructorId
        );

        // Related Articles (2 per topic)
        insertArticle.run(
          lessonId,
          `Deep Dive: Mastering ${topic} in Real Projects`,
          `Practical walkthrough, common pitfalls, and architecture tips for ${topic}.`,
          `In this companion reading to "${topic}", we explore how industry practitioners apply these fundamentals daily. Start by isolating inputs and outputs, validating edge cases early, and keeping every layer well-documented. When working on ${mod.title}, always verify behavior incrementally before scaling complexity.`,
          `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(topic)}`,
          "SkillSphere Editorial",
          6
        );
        insertArticle.run(
          lessonId,
          `Cheat Sheet & Reference: ${topic}`,
          `Quick-reference guide and exam checklist covering key concepts of ${topic}.`,
          `Use this quick reference before attempting the ${mod.title} quiz: (1) Review core terminology for ${topic}. (2) Trace at least one concrete example end-to-end. (3) Contrast alternative approaches and understand why each trade-off exists.`,
          `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(topic)}`,
          "Open Knowledge Reference",
          4
        );
      });

      // Module Quiz
      const qRes = insertQuiz.run(moduleId, courseId, `${mod.title} Quiz`, 0, 70, 10);
      const quizId = Number(qRes.lastInsertRowid);
      if (courseId === fullStackCourseId && mIdx === 0) fullStackMod1QuizId = quizId;
      if (courseId === fullStackCourseId && mIdx === 1) fullStackMod2QuizId = quizId;

      const qs = buildQuestionsForModule(mod.title, mod.topics, courseId === fullStackCourseId && mIdx === 0);
      qs.forEach((q, qIdx) => {
        insertQuestion.run(quizId, q.question, JSON.stringify(q.options), q.correctIndex, q.explanation, qIdx + 1);
      });
    });

    // Final Course Assessment
    const fqRes = insertQuiz.run(null, courseId, `${course.title} — Final Assessment`, 1, 70, 20);
    const finalQuizId = Number(fqRes.lastInsertRowid);
    if (courseId === dsaCourseId) dsaFinalQuizId = finalQuizId;

    const finalQs = [
      {
        question: `Which statement best summarizes the core goal of "${course.title}"?`,
        options: [
          course.shortDescription,
          "Memorizing unrelated trivia without application",
          "Avoiding structured workflows and testing",
          "Replacing fundamental concepts with guesswork",
        ],
        correctIndex: 0,
        explanation: `${course.title} focuses on: ${course.shortDescription}`,
      },
      {
        question: `Which of the following skills is directly developed in "${course.title}"?`,
        options: [
          course.skills[0] || "Core Problem Solving",
          "18th Century Steam Locomotive Repair",
          "Unverified Astrology Charts",
          "Manual Typewriter Ribbon Winding",
        ],
        correctIndex: 0,
        explanation: `${course.skills[0] || "Core Problem Solving"} is one of the primary skills covered across the modules.`,
      },
      {
        question: `In "${course.title}", how do topics like "${allTopicsForFinal[0]}" and "${allTopicsForFinal[allTopicsForFinal.length - 1]}" relate?`,
        options: [
          "Early foundations directly support later advanced integration",
          "They contradict each other completely",
          "Only the final topic matters in real projects",
          "Neither topic is used outside theory",
        ],
        correctIndex: 0,
        explanation: "Every module is sequenced so foundational concepts directly power later real-world integration.",
      },
      {
        question: "What is required on SkillSphere to automatically unlock your verified Certificate of Completion?",
        options: [
          "Complete all required lessons and pass the Final Assessment",
          "Open one PDF for 1 second",
          "Bookmark the course without enrolling",
          "Leave a comment without studying",
        ],
        correctIndex: 0,
        explanation: "SkillSphere verifies that all required lessons are completed and the Final Assessment is passed before issuing a certificate.",
      },
    ];
    finalQs.forEach((q, idx) => {
      insertQuestion.run(finalQuizId, q.question, JSON.stringify(q.options), q.correctIndex, q.explanation, idx + 1);
    });
  });

  // 4. Realistic Student Enrollments, Progress, Quizzes, Certificate, Reviews, Discussions, Bookmarks, Streaks
  // Demo Student enrolled in Full Stack Web Development (~50% complete: Module 1 & 2 complete, Module 3 partially complete)
  db.prepare("INSERT INTO enrollments (user_id, course_id, last_lesson_id) VALUES (?, ?, ?)").run(
    userIds.student,
    fullStackCourseId,
    fullStackLessonIds[9] ?? fullStackLessonIds[0]
  );

  // Mark first 10 lessons complete for demo student (Module 1: 4/4, Module 2: 4/4, Module 3: 2/4 = 10/20 = 50%)
  const insertProgress = db.prepare(
    `INSERT INTO lesson_progress (user_id, lesson_id, course_id, pages_viewed_json, max_page_reached, active_read_seconds, pdf_opened_at, is_completed, completed_via, completed_at)
     VALUES (?, ?, ?, '[1,2,3,4]', 4, 95, datetime('now', '-2 days'), 1, 'reading', datetime('now', '-1 day'))`
  );
  for (let i = 0; i < 10 && i < fullStackLessonIds.length; i++) {
    insertProgress.run(userIds.student, fullStackLessonIds[i], fullStackCourseId);
  }

  // Passed Module 1 & 2 quizzes for demo student
  db.prepare(
    `INSERT INTO quiz_attempts (user_id, quiz_id, course_id, answers_json, score_percent, correct_count, total_count, passed, duration_seconds)
     VALUES (?, ?, ?, '[0,1,1,0]', 100, 4, 4, 1, 145)`
  ).run(userIds.student, fullStackMod1QuizId, fullStackCourseId);

  db.prepare(
    `INSERT INTO quiz_attempts (user_id, quiz_id, course_id, answers_json, score_percent, correct_count, total_count, passed, duration_seconds)
     VALUES (?, ?, ?, '[0,1,1,0]', 75, 3, 4, 1, 190)`
  ).run(userIds.student, fullStackMod2QuizId, fullStackCourseId);

  // Demo Student also completed DSA Mastery (100% + Final Assessment + Certificate!)
  db.prepare(
    "INSERT INTO enrollments (user_id, course_id, last_lesson_id, completed_at) VALUES (?, ?, ?, datetime('now', '-3 days'))"
  ).run(userIds.student, dsaCourseId, dsaLessonIds[dsaLessonIds.length - 1]);

  for (const lid of dsaLessonIds) {
    insertProgress.run(userIds.student, lid, dsaCourseId);
  }
  db.prepare(
    `INSERT INTO quiz_attempts (user_id, quiz_id, course_id, answers_json, score_percent, correct_count, total_count, passed, duration_seconds)
     VALUES (?, ?, ?, '[0,0,0,0]', 100, 4, 4, 1, 210)`
  ).run(userIds.student, dsaFinalQuizId, dsaCourseId);

  db.prepare(
    `INSERT INTO certificates (certificate_uid, user_id, course_id, student_name, course_title, instructor_name, issued_at)
     VALUES ('SS-2026-DEMO01', ?, ?, 'Aarav Sharma', 'Data Structures and Algorithms Mastery', 'Dr. Vikram Mehta', datetime('now', '-3 days'))`
  ).run(userIds.student, dsaCourseId);

  // Enroll Maya in Full Stack & UI/UX
  db.prepare("INSERT INTO enrollments (user_id, course_id, last_lesson_id) VALUES (?, ?, ?)").run(
    userIds.maya,
    fullStackCourseId,
    fullStackLessonIds[0]
  );

  // Reviews across courses
  const insertReview = db.prepare(
    `INSERT INTO reviews (user_id, course_id, rating, comment, teacher_reply, teacher_replied_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  insertReview.run(
    userIds.student,
    fullStackCourseId,
    5,
    "The integrated PDF study guides and module quizzes make Full Stack Web Development feel super structured. Best free resource I have used!",
    "Thank you Aarav! Keep pushing through Module 3 JavaScript and let us know if you have questions in the topic discussions.",
    today
  );
  insertReview.run(
    userIds.maya,
    fullStackCourseId,
    5,
    "Clean curriculum from HTML basics to MongoDB integration. Love that reading progress updates automatically as I study the PDFs.",
    "",
    null
  );
  insertReview.run(
    userIds.student,
    dsaCourseId,
    5,
    "Passed the final assessment and downloaded my verified certificate in seconds. Clear explanations on dynamic programming and graphs!",
    "Congratulations on earning your certificate, Aarav!",
    today
  );

  // Bookmarks & Discussions
  db.prepare("INSERT INTO bookmarks (user_id, course_id) VALUES (?, ?)").run(userIds.student, 4);
  db.prepare("INSERT INTO bookmarks (user_id, course_id) VALUES (?, ?)").run(userIds.student, 7);

  db.prepare(
    "INSERT INTO discussions (course_id, lesson_id, user_id, content) VALUES (?, ?, ?, ?)"
  ).run(
    fullStackCourseId,
    fullStackLessonIds[0],
    userIds.student,
    "Tip for beginners: read pages 2 and 3 of the HTML study guide carefully—the form examples really clicked for me!"
  );
  db.prepare(
    "INSERT INTO discussions (course_id, lesson_id, user_id, content) VALUES (?, ?, ?, ?)"
  ).run(
    fullStackCourseId,
    fullStackLessonIds[0],
    userIds.teacher,
    "Great tip Aarav! Feel free to ask any questions about semantic HTML tags or CSS selectors right here."
  );

  // Streak logs for past 7 days
  for (let d = 0; d < 6; d++) {
    const dt = new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);
    db.prepare(
      "INSERT OR IGNORE INTO streak_days_log (user_id, activity_date, actions_count) VALUES (?, ?, ?)"
    ).run(userIds.student, dt, 2 + (d % 3));
  }

  // Notifications
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)"
  ).run(
    userIds.student,
    "Certificate Issued: SS-2026-DEMO01",
    'Your verified certificate for "Data Structures and Algorithms Mastery" is ready to download.',
    "certificate",
    "/certificates/SS-2026-DEMO01"
  );
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)"
  ).run(
    userIds.student,
    "Continue Full Stack Web Development",
    "You are 50% complete! Resume Module 3: DOM Manipulation.",
    "info",
    "/learn/full-stack-web-development"
  );
  db.prepare(
    "INSERT INTO notifications (user_id, title, message, type, link) VALUES (?, ?, ?, ?, ?)"
  ).run(
    userIds.admin,
    "New Course Pending Approval",
    '"AI Prompt Engineering & LLM Workflows" submitted by Prof. Elena Vance is awaiting review.',
    "warning",
    "/admin"
  );

  db.prepare("INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)").run(
    userIds.admin,
    "platform_seeded",
    `Seeded ${CATEGORIES.length} categories, ${allCourses.length} courses, and real study PDFs.`
  );

  console.log("SkillSphere seed complete!");
}

// Allow direct CLI execution: `node --experimental-strip-types src/db/seed.ts`
const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].replace(/\\/g, "/").endsWith("src/db/seed.ts");

if (isDirectRun) {
  seedDatabase();
}
