/* ============================================================
   CODEARENA PRO — script.js
   Sections:
   01. Storage Engine
   02. App State & Data
   03. Problem Data (seed)
   04. Interview Questions (seed)
   05. Contest Data (seed)
   06. Job Data (seed)
   07. Learning Data (seed)
   08. Utilities (toast, modal, counters, charts)
   09. Theme & Settings System
   10. Splash & Boot
   11. Auth System (login / register / forgot)
   12. Onboarding Wizard
   13. Router / Navigation
   14. Sidebar & Topbar
   15. Dashboard Module
   16. Problems Module
   17. Code Editor Module
   18. Interview Center Module
   19. Contests Module
   20. Leaderboard Module
   21. Learning Hub Module
   22. Notes Module
   23. Jobs Module
   24. Resume Analyzer Module
   25. Analytics Module (canvas charts)
   26. Profile Module
   27. Settings Module
   28. Command Palette
   29. Global Search
   30. Gamification (XP, badges, streaks)
   31. Notifications
   32. Arena Ticker
   33. Init
============================================================ */

'use strict';

/* ============================================================
   01. STORAGE ENGINE
============================================================ */
const NS = 'ca:';

const Store = {
  get(key, fallback = null) {
    try {
      const v = localStorage.getItem(NS + key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(NS + key, JSON.stringify(value)); return true; }
    catch (e) { if (e.name === 'QuotaExceededError') Toast.show('error', 'Storage full — export your data.'); return false; }
  },
  remove(key) { try { localStorage.removeItem(NS + key); } catch(e){} },
  all() {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(NS)) out[k.slice(NS.length)] = localStorage.getItem(k);
    }
    return out;
  },
  clearAll() { Object.keys(this.all()).forEach(k => this.remove(k)); },
  sizeKB() {
    let b = 0;
    const a = this.all();
    for (const k in a) b += NS.length + k.length + (a[k] ? a[k].length : 0);
    return (b / 1024).toFixed(1);
  }
};

/* ============================================================
   02. APP STATE
============================================================ */
let STATE = null;

const DEFAULT_STATE = {
  user: null,          // null = logged out
  onboarded: false,
  theme: 'light',
  accent: '#4F46E5',
  animations: true,
  fontSize: 14,
  tabSize: 4,
  autosave: true,
  notifContest: true,
  notifDaily: true,
  notifAchieve: true,
  stats: {
    streak: 0,
    lastActiveDate: null,
    totalSolved: 0,
    totalXP: 0,
    contestsEntered: 0,
    acceptedSubmissions: 0,
    totalSubmissions: 0
  },
  solvedProblems: {},   // { problemId: { lang, timestamp, status:'accepted'|'wrong' } }
  bookmarkedProblems: {},
  submissions: [],      // [{ problemId, lang, status, timestamp, code }]
  notes: [],            // [{ id, title, body, category, tags, pinned, createdAt, updatedAt }]
  ivHistory: [],        // [{ questionId, answer, score, timestamp }]
  activity: {},         // { 'YYYY-MM-DD': count }
  profile: { name: '', username: '', college: '', grad: '', linkedin: '', github: '', skills: [], photo: '' },
  editorCode: {},       // { lang: code }
  currentProblemId: 1,
  notifications: [],
  dailyGoal: 3,
  contestsJoined: [],
  jobsApplied: {},
  learningProgress: {}  // { topicId: pct }
};

function loadState() {
  const saved = Store.get('state', null);
  STATE = saved ? deepMerge(JSON.parse(JSON.stringify(DEFAULT_STATE)), saved) : JSON.parse(JSON.stringify(DEFAULT_STATE));
}
function saveState() { Store.set('state', STATE); }
function deepMerge(t, s) {
  for (const k in s) {
    if (s[k] !== null && typeof s[k] === 'object' && !Array.isArray(s[k]) && typeof t[k] === 'object' && !Array.isArray(t[k])) {
      t[k] = deepMerge(t[k] || {}, s[k]);
    } else { t[k] = s[k]; }
  }
  return t;
}

/* ============================================================
   03. PROBLEM DATA
============================================================ */
const PROBLEMS = [
  { id:1,  title:'Two Sum',                    difficulty:'Easy',   category:'Arrays',          acceptance:49, tags:['Array','Hash Table'],        hint:'Use a hash map to store complement.',       editorial:'Iterate the array. For each number, check if its complement (target - num) exists in a hash map. If yes, return their indices. Otherwise store num → index. O(n) time, O(n) space.' },
  { id:2,  title:'Add Two Numbers',            difficulty:'Medium', category:'Linked List',     acceptance:41, tags:['Linked List','Math'],         hint:'Simulate addition with carry.',             editorial:'Traverse both lists simultaneously. Sum digits + carry. Create new node for each sum % 10. Carry = sum / 10. Handle different length lists and final carry.' },
  { id:3,  title:'Longest Substring',          difficulty:'Medium', category:'Strings',         acceptance:34, tags:['String','Sliding Window'],   hint:'Sliding window with a set.',                editorial:'Use a sliding window. Maintain a set of seen characters. Expand right, shrink left when duplicate found. Track max window size.' },
  { id:4,  title:'Median of Two Sorted Arrays',difficulty:'Hard',   category:'Arrays',          acceptance:38, tags:['Array','Binary Search'],     hint:'Binary search on the smaller array.',        editorial:'Partition both arrays such that left halves combined = right halves. Use binary search on smaller array. O(log(min(m,n))) time.' },
  { id:5,  title:'Longest Palindromic Substring',difficulty:'Medium',category:'Strings',        acceptance:33, tags:['String','DP'],               hint:'Expand around center for each character.',  editorial:'For each character (and between characters), expand outward while characters match. Track longest. O(n²) time, O(1) space.' },
  { id:6,  title:'Zigzag Conversion',          difficulty:'Medium', category:'Strings',         acceptance:47, tags:['String'],                    hint:'Simulate the zigzag rows.',                 editorial:'Use numRows arrays. Traverse string, distribute characters to rows in zigzag order using a direction flag. Concatenate rows.' },
  { id:7,  title:'Reverse Integer',            difficulty:'Medium', category:'Math',            acceptance:28, tags:['Math'],                      hint:'Watch out for integer overflow.',            editorial:'Pop digits off the integer and push onto result. Check overflow before each push by comparing with INT_MAX/10.' },
  { id:8,  title:'Valid Parentheses',          difficulty:'Easy',   category:'Stack',           acceptance:40, tags:['Stack','String'],            hint:'Use a stack to match brackets.',             editorial:'Push opening brackets onto stack. For closing brackets, pop and check match. Stack must be empty at end.' },
  { id:9,  title:'Merge Two Sorted Lists',     difficulty:'Easy',   category:'Linked List',     acceptance:62, tags:['Linked List','Recursion'],   hint:'Compare heads and recurse.',                editorial:'Compare heads of both lists. The smaller head becomes the next node. Recurse on remaining. Base case: either list is null.' },
  { id:10, title:'Generate Parentheses',       difficulty:'Medium', category:'Backtracking',    acceptance:73, tags:['Backtracking','String'],     hint:'Track open and close count.',               editorial:'Backtrack with open/close counts. Add "(" if open < n. Add ")" if close < open. Result collected when both reach n.' },
  { id:11, title:'Merge k Sorted Lists',       difficulty:'Hard',   category:'Heap',            acceptance:50, tags:['Heap','Linked List','Divide & Conquer'], hint:'Use a min-heap of size k.', editorial:'Insert head of each list into min-heap. Extract min, add to result, push next node from same list. O(N log k).' },
  { id:12, title:'Search in Rotated Array',    difficulty:'Medium', category:'Arrays',          acceptance:39, tags:['Array','Binary Search'],     hint:'Modified binary search — determine which half is sorted.', editorial:'At each mid, one half is always sorted. Check if target lies in the sorted half. Adjust low/high accordingly.' },
  { id:13, title:'Maximum Subarray',           difficulty:'Easy',   category:'DP',              acceptance:50, tags:['Array','DP','Divide & Conquer'], hint:"Kadane's algorithm.",          editorial:"Kadane's: maxCurrent = max(num, maxCurrent + num). maxGlobal = max(maxGlobal, maxCurrent). O(n) time." },
  { id:14, title:'Jump Game',                  difficulty:'Medium', category:'Greedy',          acceptance:38, tags:['Array','Greedy','DP'],       hint:'Track the maximum reachable index.',        editorial:'Greedy: track farthest reachable index. If current index > farthest, return false. Update farthest at each step.' },
  { id:15, title:'Merge Intervals',            difficulty:'Medium', category:'Arrays',          acceptance:46, tags:['Array','Sorting'],           hint:'Sort by start time, then scan.',            editorial:'Sort intervals by start. Iterate: if current.start <= last.end, merge by extending last.end. Otherwise push new interval.' },
  { id:16, title:'Unique Paths',               difficulty:'Medium', category:'DP',              acceptance:63, tags:['Math','DP','Combinatorics'], hint:'dp[i][j] = dp[i-1][j] + dp[i][j-1].',     editorial:'DP grid: each cell = paths from top + paths from left. First row/col = 1. Fill grid left-to-right top-to-bottom.' },
  { id:17, title:'Climbing Stairs',            difficulty:'Easy',   category:'DP',              acceptance:52, tags:['Math','DP'],                 hint:'Similar to Fibonacci.',                    editorial:'dp[i] = dp[i-1] + dp[i-2]. Base: dp[1]=1, dp[2]=2. Only need two variables.' },
  { id:18, title:'Binary Tree Inorder',        difficulty:'Easy',   category:'Trees',           acceptance:73, tags:['Tree','DFS','Stack'],        hint:'Left → Root → Right.',                     editorial:'Recursive: traverse left, visit node, traverse right. Iterative: use stack, go left until null, pop and visit, go right.' },
  { id:19, title:'Validate BST',               difficulty:'Medium', category:'BST',             acceptance:32, tags:['Tree','DFS','BST'],          hint:'Pass min/max bounds to each node.',         editorial:'Recursive with bounds: each node must satisfy min < val < max. Left child: max = node.val. Right child: min = node.val.' },
  { id:20, title:'Number of Islands',          difficulty:'Medium', category:'Graph',           acceptance:57, tags:['Array','DFS','BFS','Graph'], hint:'DFS/BFS flood fill from each land cell.',  editorial:'Iterate grid. On "1", increment islands, DFS to mark all connected "1"s as visited ("0"). Return island count.' },
  { id:21, title:'Course Schedule',            difficulty:'Medium', category:'Graph',           acceptance:46, tags:['Graph','BFS','Topological Sort'], hint:'Detect cycle in directed graph.', editorial:'Build adjacency list + in-degree count. BFS (Kahn\'s): queue nodes with in-degree 0. Decrement neighbors. Cycle if not all processed.' },
  { id:22, title:'Coin Change',                difficulty:'Medium', category:'DP',              acceptance:42, tags:['Array','DP'],                hint:'dp[amount] = min coins to reach amount.',  editorial:'dp[0]=0, dp[i]=min(dp[i], dp[i-coin]+1) for each coin ≤ i. Initialize dp with amount+1 (infinity). O(amount × coins).' },
  { id:23, title:'Longest Common Subsequence', difficulty:'Medium', category:'DP',              acceptance:57, tags:['String','DP'],               hint:'dp[i][j] based on character match.',        editorial:'dp[i][j]: if chars match, dp[i-1][j-1]+1, else max(dp[i-1][j], dp[i][j-1]). Fill 2D table. Answer at dp[m][n].' },
  { id:24, title:'Word Break',                 difficulty:'Medium', category:'DP',              acceptance:45, tags:['String','DP','Trie'],        hint:'dp[i] = can s[0..i] be segmented.',         editorial:'dp[0]=true. For i from 1 to n: dp[i] = any dp[j] && s[j..i] in wordDict for j < i. O(n²).' },
  { id:25, title:'LRU Cache',                  difficulty:'Medium', category:'Hashing',         acceptance:42, tags:['Hash Table','Linked List','Design'], hint:'Doubly linked list + hash map.', editorial:'Hash map for O(1) lookup. Doubly linked list for O(1) insertion/deletion. Move accessed node to front. Evict tail.' },
  { id:26, title:'Trapping Rain Water',        difficulty:'Hard',   category:'Arrays',          acceptance:59, tags:['Array','Two Pointers','Stack'], hint:'Two pointer approach.',           editorial:'Two pointers from both ends. Track leftMax, rightMax. Water at index = min(leftMax,rightMax) - height[i]. Move pointer with smaller max.' },
  { id:27, title:'N-Queens',                   difficulty:'Hard',   category:'Backtracking',    acceptance:67, tags:['Backtracking','Array'],      hint:'Track columns and diagonals.',             editorial:'Backtrack row by row. Track used columns, left diagonals, right diagonals. Place queen if safe. Undo after recursion.' },
  { id:28, title:'Regular Expression Matching',difficulty:'Hard',   category:'DP',              acceptance:28, tags:['String','DP','Recursion'],   hint:'Handle * carefully — zero or more.',        editorial:'dp[i][j] = p[0..j] matches s[0..i]. If p[j]="*": dp[i][j] = dp[i][j-2] (zero) or (match(s[i],p[j-1]) && dp[i-1][j]).' },
  { id:29, title:'Minimum Window Substring',   difficulty:'Hard',   category:'Strings',         acceptance:41, tags:['String','Sliding Window','Hash Table'], hint:'Shrink window from left.', editorial:'Sliding window with char frequency maps. Expand right. When all chars covered, shrink from left. Track min window size.' },
  { id:30, title:'Serialize & Deserialize BST',difficulty:'Hard',   category:'Trees',           acceptance:56, tags:['Tree','BFS','Design'],       hint:'Preorder traversal with null markers.',    editorial:'Serialize with preorder DFS, null as "#". Deserialize by rebuilding preorder with BST property to skip null markers.' }
];

/* ============================================================
   04. INTERVIEW QUESTIONS
============================================================ */
const IV_QUESTIONS = {
  DSA: [
    { id:'d1', title:'Explain time complexity', body:'What is Big-O notation? How do O(n), O(log n), O(n²) compare in practice? Give an example for each.', hint:'Think in terms of how operations grow with input size.', difficulty:'Easy' },
    { id:'d2', title:'Arrays vs Linked Lists', body:'Compare arrays and linked lists. When would you choose one over the other? Discuss time complexity of common operations.', hint:'Focus on memory layout and pointer overhead.', difficulty:'Easy' },
    { id:'d3', title:'Explain Dynamic Programming', body:'What is dynamic programming? How does memoisation differ from tabulation? Walk through an example — e.g. Fibonacci.', hint:'DP = recursion + storing subproblem results.', difficulty:'Medium' },
    { id:'d4', title:'Graph traversal: BFS vs DFS', body:'Explain BFS and DFS. What data structures do they use? When is BFS preferred over DFS and vice versa?', hint:'BFS = queue, DFS = stack/recursion.', difficulty:'Medium' },
    { id:'d5', title:'Design a HashMap from scratch', body:'How would you implement a HashMap? Discuss hashing, collision handling (chaining vs open addressing), load factor, and resizing.', hint:'Start with a hash function, then handle collisions.', difficulty:'Hard' }
  ],
  Frontend: [
    { id:'f1', title:'Event delegation', body:'Explain event delegation in JavaScript. Why is it useful? Give a practical example of delegating events on a dynamic list.', hint:'Events bubble up the DOM.', difficulty:'Easy' },
    { id:'f2', title:'How does the browser render a page?', body:'Describe the browser\'s critical rendering path from HTML bytes to pixels on screen. Include DOM, CSSOM, render tree, layout, and paint.', hint:'HTML → DOM, CSS → CSSOM → Render tree → Layout → Paint.', difficulty:'Medium' },
    { id:'f3', title:'CSS specificity & the cascade', body:'Explain CSS specificity. How is it calculated? What happens when two rules conflict? Where does !important fit?', hint:'Inline > ID > Class > Element.', difficulty:'Easy' },
    { id:'f4', title:'Promises vs async/await', body:'Explain the JavaScript event loop. How do Promises work? How does async/await simplify Promise chains? What is the difference between microtask and macrotask queues?', hint:'Async/await is syntactic sugar over Promises.', difficulty:'Medium' },
    { id:'f5', title:'React reconciliation', body:'How does React\'s virtual DOM work? What is the reconciliation algorithm? When does React re-render a component?', hint:'Diffing algorithm — same type = update, different type = replace.', difficulty:'Hard' }
  ],
  'System Design': [
    { id:'s1', title:'Design a URL shortener', body:'Design a URL shortening service like bit.ly. Discuss functional requirements, non-functional requirements, API, database schema, and hashing strategy.', hint:'Focus on: hash collision, redirect speed, analytics.', difficulty:'Medium' },
    { id:'s2', title:'Design a rate limiter', body:'How would you design a rate limiter? Discuss algorithms: token bucket, leaky bucket, fixed window, sliding window log. When would you use each?', hint:'Consider distributed systems — single node vs Redis.', difficulty:'Hard' },
    { id:'s3', title:'CAP theorem', body:'Explain the CAP theorem. What are the three properties? Why can only two be guaranteed simultaneously? Give examples of CP and AP systems.', hint:'C = Consistency, A = Availability, P = Partition tolerance.', difficulty:'Medium' },
    { id:'s4', title:'Design Instagram\'s feed', body:'Design a social media newsfeed system. How would you handle feed generation (push vs pull model)? Discuss caching, fan-out, and celebrity accounts.', hint:'Trade-off: push on write vs pull on read.', difficulty:'Hard' }
  ],
  HR: [
    { id:'h1', title:'Tell me about yourself', body:'Give a 2-minute structured introduction covering your background, key technical skills, notable projects, and what you\'re looking for in your next role.', hint:'Structure: past experience → current skills → future goals.', difficulty:'Easy' },
    { id:'h2', title:'Describe a challenge you overcame', body:'Tell me about a significant technical or interpersonal challenge you faced in a project. What was the situation, your actions, and the outcome?', hint:'Use STAR: Situation, Task, Action, Result.', difficulty:'Easy' },
    { id:'h3', title:'Why this company?', body:'Why do you want to work at our company specifically? What have you researched about our products, culture, and technical challenges?', hint:'Tie your career goals to the company\'s mission and tech stack.', difficulty:'Easy' },
    { id:'h4', title:'Where do you see yourself in 5 years?', body:'Describe your professional trajectory over the next 5 years. How does this role align with your long-term goals?', hint:'Show ambition while remaining realistic and committed to growth.', difficulty:'Easy' }
  ],
  Behavioral: [
    { id:'b1', title:'Conflict with a teammate', body:'Describe a situation where you disagreed with a teammate\'s technical approach. How did you handle it? What was the outcome?', hint:'Focus on communication and outcome, not blame.', difficulty:'Medium' },
    { id:'b2', title:'Leading without authority', body:'Tell me about a time you influenced a technical decision without having formal authority. How did you get buy-in from the team?', hint:'Empathy and data-driven arguments are key.', difficulty:'Medium' },
    { id:'b3', title:'Dealing with ambiguity', body:'Give an example of a project where requirements were unclear or changed frequently. How did you adapt and still deliver?', hint:'Show proactive communication and iterative approach.', difficulty:'Medium' }
  ],
  'OOP': [
    { id:'o1', title:'SOLID principles', body:'Explain each of the SOLID principles with a brief example. Which one do you find most important in practice and why?', hint:'S=Single Responsibility, O=Open/Closed, L=Liskov, I=Interface Segregation, D=Dependency Inversion.', difficulty:'Medium' },
    { id:'o2', title:'Abstract class vs Interface', body:'What is the difference between an abstract class and an interface? When would you use each? Discuss with a Java or C++ example.', hint:'Abstract class: shared implementation. Interface: contract only.', difficulty:'Easy' },
    { id:'o3', title:'Design patterns: Observer & Strategy', body:'Explain the Observer pattern and Strategy pattern. Give real-world analogies and code-level examples for each.', hint:'Observer = pub/sub. Strategy = plug-in algorithm.', difficulty:'Hard' }
  ],
  DBMS: [
    { id:'db1', title:'ACID properties', body:'Explain ACID properties in database transactions. Why is each important? How does a database like PostgreSQL implement them?', hint:'Atomicity, Consistency, Isolation, Durability.', difficulty:'Medium' },
    { id:'db2', title:'SQL vs NoSQL', body:'When would you choose a SQL database over NoSQL and vice versa? Discuss with examples like MySQL vs MongoDB vs Redis.', hint:'Consider: schema flexibility, query patterns, scale.', difficulty:'Medium' },
    { id:'db3', title:'Database indexing', body:'How do database indexes work? What data structures power them (B-Tree, Hash)? When can an index hurt performance?', hint:'B-Tree for range queries, Hash for equality. Index slows writes.', difficulty:'Hard' }
  ]
};

/* ============================================================
   05. CONTEST DATA
============================================================ */
const now = Date.now();
const CONTESTS = [
  { id:'c1', name:'Weekly Contest #42',   status:'upcoming', duration:90,  problems:4, participants:1240, startTime: now + 2*3600000,  prize:'Top 3 get Pro badge' },
  { id:'c2', name:'Biweekly Contest #21', status:'upcoming', duration:90,  problems:4, participants:890,  startTime: now + 26*3600000, prize:'Leaderboard XP boost' },
  { id:'c3', name:'Company Prep: Google', status:'upcoming', duration:120, problems:5, participants:560,  startTime: now + 48*3600000, prize:'Google interview prep badge' },
  { id:'c4', name:'Speed Round #8',       status:'live',     duration:30,  problems:3, participants:310,  startTime: now - 15*60000,   prize:'Speed badge' },
  { id:'c5', name:'Weekly Contest #41',   status:'past',     duration:90,  problems:4, participants:1880, startTime: now - 7*86400000, prize:null },
  { id:'c6', name:'DP Marathon',          status:'past',     duration:180, problems:6, participants:740,  startTime: now - 14*86400000,prize:null },
  { id:'c7', name:'Graph Theory Blitz',   status:'past',     duration:90,  problems:4, participants:620,  startTime: now - 21*86400000,prize:null }
];

/* ============================================================
   06. JOB DATA
============================================================ */
const JOBS = [
  { id:'j1',  title:'SDE - I',              company:'Google',     logo:'🔵', type:'fulltime',   domain:'backend',   location:'Bangalore, IN',    salary:'₹18–28 LPA',   desc:'Join the Search infrastructure team. Work on large-scale distributed systems serving billions of queries daily.', requirements:['Go or C++','Distributed systems','3+ years'], skills:['Go','Distributed Systems','gRPC'] },
  { id:'j2',  title:'Frontend Engineer',    company:'Meta',       logo:'🟣', type:'fulltime',   domain:'frontend',  location:'Remote (India)',    salary:'₹22–35 LPA',   desc:'Build the next generation of React-based UIs for Facebook Marketplace. High performance, accessibility-first.', requirements:['React','TypeScript','4+ years'], skills:['React','TypeScript','GraphQL'] },
  { id:'j3',  title:'Software Engineer Intern',company:'Microsoft',logo:'🟦',type:'internship', domain:'fullstack', location:'Hyderabad, IN',     salary:'₹80K/month',   desc:'6-month internship on Azure Core team. Build cloud tooling and APIs used by millions of enterprise customers.', requirements:['C# or Python','Cloud basics','B.Tech 3rd/4th yr'], skills:['C#','Azure','REST APIs'] },
  { id:'j4',  title:'ML Engineer',          company:'Amazon',     logo:'🟠', type:'fulltime',   domain:'ml',        location:'Bangalore, IN',    salary:'₹20–30 LPA',   desc:'Work on Alexa NLU pipeline. Apply state-of-the-art NLP models to real-world voice interactions.', requirements:['Python','PyTorch','ML fundamentals'], skills:['Python','PyTorch','NLP'] },
  { id:'j5',  title:'DevOps Engineer',      company:'Netflix',    logo:'🔴', type:'remote',     domain:'devops',    location:'Remote',           salary:'$120–150K USD', desc:'Manage cloud infrastructure for the worlds most popular streaming platform. Kubernetes, Terraform, chaos engineering.', requirements:['Kubernetes','Terraform','5+ years'], skills:['Kubernetes','Terraform','AWS'] },
  { id:'j6',  title:'Backend Engineer',     company:'Flipkart',   logo:'🟡', type:'fulltime',   domain:'backend',   location:'Bangalore, IN',    salary:'₹16–24 LPA',   desc:'Build high-throughput order management systems handling millions of transactions on peak sale days.', requirements:['Java','Kafka','2+ years'], skills:['Java','Kafka','MySQL'] },
  { id:'j7',  title:'Full Stack Developer', company:'Adobe',      logo:'🔴', type:'fulltime',   domain:'fullstack', location:'Noida, IN',        salary:'₹14–22 LPA',   desc:'Develop Creative Cloud web applications. Node.js backend, React frontend. Collaborate with design systems team.', requirements:['Node.js','React','3+ years'], skills:['Node.js','React','PostgreSQL'] },
  { id:'j8',  title:'SDE Intern',           company:'Uber',       logo:'⚫', type:'internship', domain:'backend',   location:'Hyderabad, IN',    salary:'₹70K/month',   desc:'Work on the rides platform team. Contribute to geospatial algorithms and real-time data pipelines.', requirements:['Python or Java','Algorithms','B.Tech 3rd/4th yr'], skills:['Python','Redis','Kafka'] }
];

/* ============================================================
   07. LEARNING DATA
============================================================ */
const LEARNING_TOPICS = [
  { id:'l1', icon:'⚡', title:'Data Structures & Algorithms', desc:'Arrays, linked lists, trees, graphs, sorting, searching, and advanced data structures. The foundation of every technical interview.', subtopics:['Arrays','Linked Lists','Trees','Graphs','DP','Greedy','Backtracking'] },
  { id:'l2', icon:'🌐', title:'Frontend Development', desc:'HTML, CSS, JavaScript, React, performance optimization, accessibility, and modern frontend tooling.', subtopics:['HTML/CSS','JavaScript ES6+','React','Next.js','Web Performance','Accessibility'] },
  { id:'l3', icon:'🔧', title:'Backend Development', desc:'Server architecture, REST APIs, databases, authentication, caching, and scalability patterns.', subtopics:['REST APIs','Node.js','Databases','Caching','Authentication','Microservices'] },
  { id:'l4', icon:'🏗️', title:'System Design', desc:'Designing scalable distributed systems. Load balancers, databases, caches, message queues, and real-world trade-offs.', subtopics:['Scalability','CAP Theorem','Load Balancing','Caching','Message Queues','Case Studies'] },
  { id:'l5', icon:'🗃️', title:'Databases (DBMS)', desc:'Relational and NoSQL databases, query optimization, indexing, transactions, and database design.', subtopics:['SQL','Indexing','Transactions','NoSQL','Query Optimization','Schema Design'] },
  { id:'l6', icon:'💻', title:'Operating Systems', desc:'Processes, threads, memory management, file systems, scheduling algorithms, and concurrency.', subtopics:['Processes & Threads','Memory Management','File Systems','Scheduling','Deadlocks','Concurrency'] },
  { id:'l7', icon:'🌍', title:'Computer Networks', desc:'OSI model, TCP/IP, HTTP/HTTPS, DNS, load balancing, and network security fundamentals.', subtopics:['OSI Model','TCP/IP','HTTP & HTTPS','DNS','Load Balancing','Network Security'] },
  { id:'l8', icon:'🤖', title:'Machine Learning Basics', desc:'Core ML concepts, supervised & unsupervised learning, model evaluation, and popular libraries.', subtopics:['Supervised Learning','Unsupervised Learning','Neural Networks','Feature Engineering','Model Evaluation','Python & Libraries'] }
];

/* ============================================================
   08. UTILITIES
============================================================ */
const Toast = {
  container: null,
  init() { this.container = document.getElementById('toastContainer'); },
  show(type, msg, duration = 3200) {
    if (!this.container) return;
    const t = document.createElement('div');
    t.className = `toast toast--${type}`;
    t.innerHTML = `<span class="toast-icon"></span><span class="toast-text"></span>`;
    t.querySelector('.toast-text').textContent = msg;
    this.container.appendChild(t);
    setTimeout(() => { t.classList.add('is-leaving'); setTimeout(() => t.remove(), 260); }, duration);
  }
};

const Modal = {
  _resolve: null,
  init() {
    document.getElementById('modalCancel').addEventListener('click', () => this._close(false));
    document.getElementById('modalConfirm').addEventListener('click', () => this._close(true));
    document.getElementById('modalOverlay').addEventListener('click', e => { if (e.target === document.getElementById('modalOverlay')) this._close(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('modalOverlay').classList.contains('open')) this._close(false); });
  },
  open(title, body, confirmLabel = 'Confirm') {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').textContent = body;
    document.getElementById('modalConfirm').textContent = confirmLabel;
    document.getElementById('modalOverlay').classList.add('open');
    return new Promise(r => { this._resolve = r; });
  },
  _close(v) { document.getElementById('modalOverlay').classList.remove('open'); if (this._resolve) { this._resolve(v); this._resolve = null; } }
};

function animNum(el, target, suffix = '', duration = 700) {
  if (!el) return;
  const start = parseFloat(el.dataset.cur || '0') || 0;
  const t0 = performance.now();
  const tick = now => {
    const p = Math.min((now - t0) / duration, 1);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(start + (target - start) * e) + suffix;
    if (p < 1) requestAnimationFrame(tick);
    else el.dataset.cur = target;
  };
  requestAnimationFrame(tick);
}

function el(id) { return document.getElementById(id); }
function qs(sel, parent = document) { return parent.querySelector(sel); }
function qsa(sel, parent = document) { return [...parent.querySelectorAll(sel)]; }

function fmtTime(ms) {
  const s = Math.floor(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m` : `${m}m ${s % 60}s`;
}
function fmtDate(ts) { return new Date(ts).toLocaleDateString([], { month:'short', day:'numeric', year:'numeric' }); }
function fmtCountdown(ms) {
  if (ms <= 0) return 'Ended';
  const s = Math.floor(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (d > 0) return `${d}d ${h % 24}h`;
  if (h > 0) return `${h}h ${m % 60}m`;
  return `${m}m ${s % 60}s`;
}
function isTypingTarget(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

function escHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function getInitial(n) { return n && n.trim() ? n.trim()[0].toUpperCase() : 'U'; }

/* Diffuse canvas chart renderer (no library) */
const Charts = {
  bar(canvas, labels, data, colors) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.offsetWidth || canvas.width;
    const H = canvas.offsetHeight || canvas.height;
    canvas.width = W; canvas.height = H;
    ctx.clearRect(0, 0, W, H);
    const max = Math.max(...data, 1);
    const pad = { l:40, r:16, t:16, b:36 };
    const bw = ((W - pad.l - pad.r) / labels.length) * 0.65;
    const gap = (W - pad.l - pad.r) / labels.length;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#8B949E' : '#94A3B8';
    const gridColor = isDark ? '#252F3E' : '#E5E7EF';
    // Grid lines
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (H - pad.t - pad.b) * (1 - i / 4);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y);
      ctx.strokeStyle = gridColor; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = textColor; ctx.font = '10px Inter'; ctx.textAlign = 'right';
      ctx.fillText(Math.round(max * i / 4), pad.l - 4, y + 3);
    }
    data.forEach((v, i) => {
      const x = pad.l + gap * i + (gap - bw) / 2;
      const bh = ((v / max) * (H - pad.t - pad.b)) || 0;
      const y = H - pad.b - bh;
      const c = Array.isArray(colors) ? colors[i % colors.length] : colors;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, bw, bh, [4, 4, 0, 0]);
      } else {
        const r = Math.min(4, bh / 2);
        ctx.moveTo(x + r, y); ctx.lineTo(x + bw - r, y);
        ctx.quadraticCurveTo(x + bw, y, x + bw, y + r);
        ctx.lineTo(x + bw, y + bh); ctx.lineTo(x, y + bh);
        ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
      }
      ctx.fillStyle = c; ctx.fill();
      ctx.fillStyle = textColor; ctx.font = '10px Inter'; ctx.textAlign = 'center';
      ctx.fillText(labels[i], x + bw / 2, H - pad.b + 14);
    });
  },
  pie(canvas, labels, data, colors) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.offsetWidth || canvas.width;
    const H = canvas.offsetHeight || canvas.height;
    canvas.width = W; canvas.height = H;
    ctx.clearRect(0, 0, W, H);
    const total = data.reduce((a, b) => a + b, 0) || 1;
    const cx = W / 2, cy = H / 2 - 10, r = Math.min(cx, cy) - 20;
    let angle = -Math.PI / 2;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#8B949E' : '#64748B';
    data.forEach((v, i) => {
      const slice = (v / total) * 2 * Math.PI;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle, angle + slice);
      ctx.closePath(); ctx.fillStyle = colors[i % colors.length]; ctx.fill();
      angle += slice;
    });
    // Legend
    labels.forEach((l, i) => {
      const ly = H - 28 + (i > 3 ? 14 : 0);
      const lx = (i % 4) * (W / 4) + 8;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(lx, ly, 9, 9);
      ctx.fillStyle = textColor; ctx.font = '10px Inter'; ctx.textAlign = 'left';
      ctx.fillText(l.slice(0, 7), lx + 12, ly + 8);
    });
  },
  line(canvas, labels, datasets) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.offsetWidth || canvas.width;
    const H = canvas.offsetHeight || canvas.height;
    canvas.width = W; canvas.height = H;
    ctx.clearRect(0, 0, W, H);
    const allVals = datasets.flatMap(d => d.data);
    const max = Math.max(...allVals, 1);
    const pad = { l:36, r:16, t:16, b:30 };
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#8B949E' : '#94A3B8';
    const gridColor = isDark ? '#252F3E' : '#E5E7EF';
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (H - pad.t - pad.b) * (1 - i / 4);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y);
      ctx.strokeStyle = gridColor; ctx.lineWidth = 1; ctx.stroke();
    }
    const xStep = (W - pad.l - pad.r) / Math.max(labels.length - 1, 1);
    labels.forEach((l, i) => {
      if (i % Math.ceil(labels.length / 7) === 0) {
        ctx.fillStyle = textColor; ctx.font = '10px Inter'; ctx.textAlign = 'center';
        ctx.fillText(l, pad.l + i * xStep, H - pad.b + 12);
      }
    });
    datasets.forEach(ds => {
      ctx.beginPath();
      ds.data.forEach((v, i) => {
        const x = pad.l + i * xStep;
        const y = pad.t + (1 - v / max) * (H - pad.t - pad.b);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.strokeStyle = ds.color; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
      // Fill
      ctx.lineTo(pad.l + (ds.data.length - 1) * xStep, H - pad.b);
      ctx.lineTo(pad.l, H - pad.b); ctx.closePath();
      ctx.fillStyle = ds.color + '18'; ctx.fill();
    });
  },
  radar(canvas, labels, data, color) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.offsetWidth || canvas.width;
    const H = canvas.offsetHeight || canvas.height;
    canvas.width = W; canvas.height = H;
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, r = Math.min(cx, cy) - 28;
    const n = labels.length;
    const max = 100;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#8B949E' : '#64748B';
    const gridColor = isDark ? '#252F3E' : '#E5E7EF';
    // Draw grid
    for (let g = 1; g <= 4; g++) {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI - Math.PI / 2;
        const x = cx + r * (g / 4) * Math.cos(a);
        const y = cy + r * (g / 4) * Math.sin(a);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.strokeStyle = gridColor; ctx.lineWidth = 1; ctx.stroke();
    }
    // Axes
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
      ctx.strokeStyle = gridColor; ctx.lineWidth = 1; ctx.stroke();
      const lx = cx + (r + 14) * Math.cos(a);
      const ly = cy + (r + 14) * Math.sin(a);
      ctx.fillStyle = textColor; ctx.font = '10px Inter'; ctx.textAlign = 'center';
      ctx.fillText(labels[i], lx, ly + 3);
    }
    // Data
    ctx.beginPath();
    data.forEach((v, i) => {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2;
      const rv = r * (v / max);
      const x = cx + rv * Math.cos(a), y = cy + rv * Math.sin(a);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = color + '30'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  }
};

/* ============================================================
   09. THEME & SETTINGS SYSTEM
============================================================ */
const ThemeSystem = {
  mq: window.matchMedia('(prefers-color-scheme: dark)'),
  init() {
    this.apply(STATE.theme);
    this.mq.addEventListener('change', () => { if (STATE.theme === 'auto') this._applyResolved(); });
    el('themeBtn').addEventListener('click', () => {
      const resolved = this._resolved();
      this.set(resolved === 'dark' ? 'light' : 'dark');
    });
  },
  _resolved() {
    if (STATE.theme === 'auto') return this.mq.matches ? 'dark' : 'light';
    return STATE.theme;
  },
  _applyResolved() {
    const r = this._resolved();
    document.documentElement.setAttribute('data-theme', r);
    el('themeIconSun').style.display = r === 'dark' ? 'none' : 'block';
    el('themeIconMoon').style.display = r === 'dark' ? 'block' : 'none';
  },
  apply(theme) {
    STATE.theme = theme;
    this._applyResolved();
    this._syncPills();
    document.documentElement.setAttribute('data-anim', STATE.animations ? 'on' : 'off');
    this._applyAccent(STATE.accent);
  },
  set(theme) { this.apply(theme); saveState(); },
  _syncPills() { qsa('.theme-pill').forEach(p => p.classList.toggle('active', p.dataset.theme === STATE.theme)); },
  _applyAccent(color) {
    document.documentElement.style.setProperty('--accent', color);
    document.documentElement.style.setProperty('--accent-h', this._darken(color));
    document.documentElement.style.setProperty('--accent-soft', color + '18');
    document.documentElement.style.setProperty('--accent-border', color + '55');
    STATE.accent = color;
    qsa('.accent-dot').forEach(d => d.classList.toggle('active', d.dataset.accent === color));
  },
  _darken(hex) {
    const n = parseInt(hex.slice(1), 16);
    const f = c => Math.max(0, c - 30);
    return '#' + [16, 8, 0].map(s => f((n >> s) & 0xFF).toString(16).padStart(2, '0')).join('');
  }
};

/* ============================================================
   10. SPLASH & BOOT
============================================================ */
function runSplash(cb) {
  const msgs = ['Loading problem database…', 'Preparing your dashboard…', 'Ready!'];
  let i = 0;
  const iv = setInterval(() => { if (++i < msgs.length) el('splashStatus').textContent = msgs[i]; }, 350);
  setTimeout(() => {
    clearInterval(iv);
    el('splashScreen').classList.add('is-gone');
    setTimeout(() => { el('splashScreen').remove(); cb(); }, 520);
  }, 1100);
}

/* ============================================================
   11. AUTH SYSTEM
============================================================ */
const Auth = {
  init() {
    this._wireToggle();
    this._wireLogin();
    this._wireRegister();
    this._wireForgot();
    this._wireDemo();
  },
  _show(id) {
    qsa('#authLogin,#authRegister,#authForgot').forEach(c => c.hidden = true);
    el(id).hidden = false;
  },
  _wireToggle() {
    el('goRegister').addEventListener('click', () => this._show('authRegister'));
    el('goLogin').addEventListener('click', () => this._show('authLogin'));
    el('goForgot').addEventListener('click', () => this._show('authForgot'));
    el('backToLogin').addEventListener('click', () => this._show('authLogin'));
    // Password visibility toggles
    el('loginEye').addEventListener('click', () => this._togglePass('loginPassword', 'loginEye'));
    el('regEye').addEventListener('click', () => this._togglePass('regPassword', 'regEye'));
    // Password strength
    el('regPassword').addEventListener('input', () => this._checkStrength(el('regPassword').value));
    // Role selection
    el('roleGrid').addEventListener('click', e => {
      const btn = e.target.closest('.role-card');
      if (!btn) return;
      qsa('.role-card').forEach(c => c.classList.remove('is-selected'));
      btn.classList.add('is-selected');
    });
  },
  _togglePass(inputId, btnId) {
    const inp = el(inputId);
    inp.type = inp.type === 'password' ? 'text' : 'password';
  },
  _checkStrength(p) {
    const bars = qsa('#passStrength .ps-bars span');
    const label = el('psLabel');
    const checks = [p.length >= 8, /[A-Z]/.test(p), /[0-9]/.test(p), /[^A-Za-z0-9]/.test(p)];
    const score = checks.filter(Boolean).length;
    const colors = ['#EF4444', '#F59E0B', '#F59E0B', '#10B981'];
    const labels = ['Weak', 'Fair', 'Good', 'Strong'];
    bars.forEach((b, i) => { b.style.background = i < score ? colors[score - 1] : ''; });
    label.textContent = score > 0 ? labels[score - 1] : '';
    label.style.color = score > 0 ? colors[score - 1] : '';
  },
  _wireLogin() {
    el('loginForm').addEventListener('submit', e => {
      e.preventDefault();
      const email = el('loginEmail').value.trim();
      const pass = el('loginPassword').value;
      el('loginEmailErr').textContent = '';
      el('loginPassErr').textContent = '';
      if (!email) { el('loginEmailErr').textContent = 'Email is required.'; return; }
      if (!pass)  { el('loginPassErr').textContent = 'Password is required.'; return; }
      // Check stored user
      const stored = Store.get('users', {});
      if (!stored[email]) { el('loginEmailErr').textContent = 'Account not found. Please register.'; return; }
      if (stored[email].password !== pass) { el('loginPassErr').textContent = 'Incorrect password.'; return; }
      STATE.user = stored[email];
      STATE.profile.name = STATE.profile.name || stored[email].name;
      saveState();
      this._enterApp();
    });
  },
  _wireRegister() {
    el('registerForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = el('regName').value.trim();
      const email = el('regEmail').value.trim();
      const pass = el('regPassword').value;
      const role = qs('.role-card.is-selected', el('roleGrid'))?.dataset.role || 'candidate';
      [el('regNameErr'), el('regEmailErr'), el('regPassErr')].forEach(e => e.textContent = '');
      if (!name)  { el('regNameErr').textContent = 'Name is required.'; return; }
      if (!email) { el('regEmailErr').textContent = 'Email is required.'; return; }
      if (pass.length < 8) { el('regPassErr').textContent = 'Password must be at least 8 characters.'; return; }
      const stored = Store.get('users', {});
      if (stored[email]) { el('regEmailErr').textContent = 'Email already registered.'; return; }
      const user = { name, email, role };
      stored[email] = { ...user, password: pass };
      Store.set('users', stored);
      STATE.user = user;
      STATE.profile.name = name;
      STATE.onboarded = false;
      saveState();
      this._enterApp();
    });
  },
  _wireForgot() {
    el('forgotForm').addEventListener('submit', e => {
      e.preventDefault();
      el('forgotEmailErr').textContent = '';
      const email = el('forgotEmail').value.trim();
      if (!email) { el('forgotEmailErr').textContent = 'Please enter your email.'; return; }
      Toast.show('success', `If ${email} is registered, a reset link would be sent. (Demo mode)`);
      setTimeout(() => this._show('authLogin'), 1500);
    });
  },
  _wireDemo() {
    el('demoLoginBtn').addEventListener('click', () => {
      STATE.user = { name: 'Demo Candidate', email: 'demo@codearena.pro', role: 'candidate' };
      STATE.profile.name = 'Demo Candidate';
      STATE.stats.streak = 7;
      STATE.stats.totalSolved = 28;
      STATE.stats.totalXP = 2450;
      STATE.solvedProblems = { 1:{status:'accepted'}, 2:{status:'accepted'}, 3:{status:'accepted'}, 8:{status:'accepted'}, 9:{status:'accepted'}, 13:{status:'accepted'}, 17:{status:'accepted'}, 18:{status:'accepted'} };
      STATE.onboarded = true;
      STATE.stats.acceptedSubmissions = 28;
      STATE.stats.totalSubmissions = 36;
      // Seed activity
      const today = new Date();
      for (let i = 0; i < 30; i++) {
        const d = new Date(today); d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        if (Math.random() > 0.35) STATE.activity[key] = Math.ceil(Math.random() * 4);
      }
      saveState();
      this._enterApp();
    });
  },
  _enterApp() {
    el('authWrap').hidden = true;
    if (!STATE.onboarded) {
      el('onboardingWrap').hidden = false;
      Onboarding.init();
    } else {
      launchApp();
    }
  },
  logout() {
    STATE.user = null;
    saveState();
    el('appWrap').hidden = true;
    el('authWrap').hidden = false;
    el('authLogin').hidden = false;
    Toast.show('info', 'You have been signed out.');
  }
};

/* ============================================================
   12. ONBOARDING WIZARD
============================================================ */
const Onboarding = {
  step: 1, total: 5,
  selections: { experience: '', language: '', goal: '', companies: [], domains: [] },
  init() {
    this.step = 1;
    this._render();
    el('onboardNext').addEventListener('click', () => this._next());
    el('onboardBack').addEventListener('click', () => this._back());
    this._wireOptions();
  },
  _wireOptions() {
    el('expOptions').addEventListener('click', e => {
      const btn = e.target.closest('.onboard-option');
      if (!btn) return;
      this.selections.experience = btn.dataset.val;
      qsa('.onboard-option', el('expOptions')).forEach(b => b.classList.toggle('is-selected', b.dataset.val === btn.dataset.val));
    });
    el('langGrid').addEventListener('click', e => {
      const btn = e.target.closest('.onboard-lang');
      if (!btn) return;
      this.selections.language = btn.dataset.val;
      qsa('.onboard-lang', el('langGrid')).forEach(b => b.classList.toggle('is-selected', b.dataset.val === btn.dataset.val));
    });
    el('goalOptions').addEventListener('click', e => {
      const btn = e.target.closest('.onboard-option');
      if (!btn) return;
      this.selections.goal = btn.dataset.val;
      qsa('.onboard-option', el('goalOptions')).forEach(b => b.classList.toggle('is-selected', b.dataset.val === btn.dataset.val));
    });
    el('companyChips').addEventListener('click', e => {
      const btn = e.target.closest('.company-chip');
      if (!btn) return;
      const v = btn.dataset.val;
      const idx = this.selections.companies.indexOf(v);
      if (idx > -1) { this.selections.companies.splice(idx, 1); btn.classList.remove('is-selected'); }
      else if (this.selections.companies.length < 5) { this.selections.companies.push(v); btn.classList.add('is-selected'); }
      else Toast.show('info', 'Select up to 5 companies.');
    });
    el('domainChips').addEventListener('click', e => {
      const btn = e.target.closest('.company-chip');
      if (!btn) return;
      const v = btn.dataset.val;
      btn.classList.toggle('is-selected');
      const idx = this.selections.domains.indexOf(v);
      idx > -1 ? this.selections.domains.splice(idx, 1) : this.selections.domains.push(v);
    });
  },
  _render() {
    el('onboardStepCounter').textContent = `Step ${this.step} of ${this.total}`;
    el('onboardFill').style.width = ((this.step / this.total) * 100) + '%';
    for (let i = 1; i <= this.total; i++) el(`onboard${i}`).hidden = i !== this.step;
    el('onboardBack').style.visibility = this.step === 1 ? 'hidden' : 'visible';
    el('onboardNext').textContent = this.step === this.total ? 'Start coding →' : 'Continue';
  },
  _next() {
    if (this.step < this.total) { this.step++; this._render(); }
    else { this._finish(); }
  },
  _back() { if (this.step > 1) { this.step--; this._render(); } },
  _finish() {
    STATE.onboarded = true;
    STATE.editorCode[this.selections.language || 'javascript'] = '';
    if (this.selections.language) el('langSelect').value = this.selections.language;
    saveState();
    el('onboardingWrap').hidden = true;
    launchApp();
  }
};

/* ============================================================
   13. ROUTER / NAVIGATION
============================================================ */
const Router = {
  current: 'dashboard',
  init() {
    // nav-item buttons
    document.addEventListener('click', e => {
      const navBtn = e.target.closest('[data-nav]');
      if (navBtn && !navBtn.closest('#onboardingWrap') && !navBtn.closest('#authWrap')) {
        e.preventDefault();
        this.go(navBtn.dataset.nav);
      }
    });
  },
  go(route) {
    const view = el(`view-${route}`);
    if (!view) { Toast.show('info', 'This section is coming soon.'); return; }
    qsa('.view').forEach(v => v.classList.remove('active'));
    view.classList.add('active');
    qsa('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.nav === route));
    this.current = route;
    closeMobileNav();
    // Lazy render on first visit
    const renders = {
      dashboard:   () => Dashboard.render(),
      problems:    () => Problems.render(),
      contests:    () => Contests.render(),
      leaderboard: () => Leaderboard.render(),
      learning:    () => Learning.render(),
      analytics:   () => Analytics.render(),
      profile:     () => Profile.render(),
      settings:    () => Settings.render(),
      jobs:        () => Jobs.render(),
      notes:       () => Notes.render(),
      interviews:  () => Interviews.render()
    };
    if (renders[route]) renders[route]();
    if (route === 'editor') Editor.loadProblem(STATE.currentProblemId);
    if (route === 'interviews') Interviews.render();
  }
};

/* ============================================================
   14. SIDEBAR & TOPBAR
============================================================ */
function initSidebar() {
  el('sidebarToggleBtn').addEventListener('click', () => {
    el('appWrap').classList.toggle('collapsed');
    Store.set('sidebarCollapsed', el('appWrap').classList.contains('collapsed'));
  });
  if (Store.get('sidebarCollapsed', false)) el('appWrap').classList.add('collapsed');
  el('hamburgerBtn').addEventListener('click', () => el('appWrap').classList.toggle('nav-open'));
  el('sidebarBackdrop').addEventListener('click', closeMobileNav);
  el('logoutBtn').addEventListener('click', async () => {
    const ok = await Modal.open('Sign out?', 'Your data is saved locally in this browser.', 'Sign out');
    if (ok) Auth.logout();
  });
}
function closeMobileNav() { el('appWrap').classList.remove('nav-open'); }

function updateUserUI() {
  const u = STATE.user || {};
  const name = STATE.profile.name || u.name || 'Candidate';
  const initial = getInitial(name);
  el('sidebarName').textContent = name;
  el('sidebarMeta').textContent = (u.role || 'candidate').charAt(0).toUpperCase() + (u.role || 'candidate').slice(1);
  // Avatar
  const setAvatar = (elId) => {
    const a = el(elId);
    if (STATE.profile.photo) { a.innerHTML = `<img src="${STATE.profile.photo}" alt="">`; }
    else { a.textContent = initial; a.querySelector && a.querySelector('img') && a.querySelector('img').remove(); if (!STATE.profile.photo) a.textContent = initial; }
  };
  setAvatar('sidebarAvatar');
  const ta = el('topbarAvatar');
  if (STATE.profile.photo) ta.innerHTML = `<img src="${STATE.profile.photo}" alt="">`;
  else ta.textContent = initial;
  // XP & streak
  el('streakCount').textContent = STATE.stats.streak;
  el('xpCount').textContent = STATE.stats.totalXP;
  el('sidebarXpBadge').textContent = `Lv.${calcLevel(STATE.stats.totalXP)}`;
  // Daily goal bar
  const todaySolved = Object.values(STATE.solvedProblems).filter(s => s.date === todayStr()).length;
  const pct = Math.min((todaySolved / STATE.dailyGoal) * 100, 100);
  el('dgbFill').style.width = pct + '%';
  el('dgbCount').textContent = `${todaySolved}/${STATE.dailyGoal} problems`;
  // Problems badge count
  el('navProblemsBadge').textContent = Object.keys(STATE.solvedProblems).length;
}

function calcLevel(xp) { return Math.floor(xp / 500) + 1; }
function xpForNextLevel(xp) { const l = calcLevel(xp); return { cur: xp - (l - 1) * 500, need: 500 }; }

/* ============================================================
   15. DASHBOARD MODULE
============================================================ */
const Dashboard = {
  rendered: false,
  render() {
    this.rendered = true;
    // Greeting
    const h = new Date().getHours();
    el('dashGreeting').textContent = (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + ', ' + (STATE.profile.name || STATE.user?.name || 'Coder') + ' 👋';
    el('dashSub').textContent = `You've solved ${STATE.stats.totalSolved} problems — keep the streak going!`;
    // Stat cards
    animNum(el('scStreak'), STATE.stats.streak);
    animNum(el('scSolved'), STATE.stats.totalSolved);
    animNum(el('scXP'), STATE.stats.totalXP);
    el('scRank').textContent = '#' + Math.max(1, 5000 - STATE.stats.totalSolved * 12);
    const acc = STATE.stats.totalSubmissions ? Math.round((STATE.stats.acceptedSubmissions / STATE.stats.totalSubmissions) * 100) : 0;
    el('scAccept').textContent = acc + '%';
    // Problem progress rings
    const easy = PROBLEMS.filter(p => p.difficulty === 'Easy');
    const med  = PROBLEMS.filter(p => p.difficulty === 'Medium');
    const hard = PROBLEMS.filter(p => p.difficulty === 'Hard');
    const solved = (diff) => diff.filter(p => STATE.solvedProblems[p.id]?.status === 'accepted').length;
    this._setRing('ringEasy', solved(easy), easy.length, 'ppEasySolved', 'ppEasyTotal');
    this._setRing('ringMed',  solved(med),  med.length,  'ppMedSolved',  'ppMedTotal');
    this._setRing('ringHard', solved(hard), hard.length, 'ppHardSolved', 'ppHardTotal');
    // Skill bars
    const cats = [...new Set(PROBLEMS.map(p => p.category))].slice(0, 6);
    el('skillBars').innerHTML = cats.map(c => {
      const total = PROBLEMS.filter(p => p.category === c).length;
      const done = PROBLEMS.filter(p => p.category === c && STATE.solvedProblems[p.id]?.status === 'accepted').length;
      const pct = Math.round((done / total) * 100);
      return `<div class="skill-bar-row"><span class="skill-bar-label">${c}</span><div class="skill-bar-track"><div class="skill-bar-fill" style="width:${pct}%;background:var(--accent)"></div></div><span class="skill-bar-pct">${pct}%</span></div>`;
    }).join('');
    // Recommended problems
    const unsolved = PROBLEMS.filter(p => !STATE.solvedProblems[p.id]).slice(0, 5);
    el('recoList').innerHTML = unsolved.length ? unsolved.map(p =>
      `<div class="reco-item" data-nav="editor" data-pid="${p.id}" style="cursor:pointer">
        <span class="reco-item-num">#${p.id}</span>
        <span class="reco-item-title">${escHtml(p.title)}</span>
        <span class="diff-badge diff-badge--${p.difficulty.toLowerCase()}">${p.difficulty}</span>
      </div>`
    ).join('') : '<p style="color:var(--text-3);font-size:13px;padding:10px 0">All problems solved! 🎉</p>';
    el('recoList').addEventListener('click', e => {
      const item = e.target.closest('[data-pid]');
      if (item) { STATE.currentProblemId = parseInt(item.dataset.pid); Router.go('editor'); }
    });
    // Readiness scores
    const solved_pct = Math.min(Math.round((STATE.stats.totalSolved / PROBLEMS.length) * 100), 100);
    const interview_pct = Math.min(Math.round((STATE.ivHistory?.length || 0) * 5), 100);
    const consistency = Math.min(STATE.stats.streak * 7, 100);
    const dsa_pct = Math.min(Math.round((solved(PROBLEMS.filter(p => ['Arrays','Strings','Graph','DP','Trees'].includes(p.category))) / Math.max(1, PROBLEMS.filter(p => ['Arrays','Strings','Graph','DP','Trees'].includes(p.category)).length)) * 100), 100);
    this._setReadiness('rdPlacement', 'rdPlacementPct', solved_pct);
    this._setReadiness('rdInterview', 'rdInterviewPct', interview_pct);
    this._setReadiness('rdConsistency', 'rdConsistencyPct', consistency);
    this._setReadiness('rdDsa', 'rdDsaPct', dsa_pct);
    // Upcoming contests
    const upcoming = CONTESTS.filter(c => c.status === 'upcoming').slice(0, 3);
    el('upcomingContests').innerHTML = upcoming.map(c =>
      `<div class="uc-item"><span class="uc-time">⏰</span><span class="uc-name">${escHtml(c.name)}</span><span class="uc-countdown">${fmtCountdown(c.startTime - Date.now())}</span></div>`
    ).join('') || '<p style="color:var(--text-3);font-size:13px">No upcoming contests.</p>';
    // Heatmap
    this._renderHeatmap();
  },
  _setRing(ringId, solved, total, solvedId, totalId) {
    const circ = 201;
    const offset = total ? circ - (solved / total) * circ : circ;
    el(ringId).style.strokeDashoffset = offset;
    el(solvedId).textContent = solved;
    el(totalId).textContent = `${solved}/${total}`;
  },
  _setReadiness(barId, pctId, val) {
    setTimeout(() => { el(barId).style.width = val + '%'; }, 200);
    el(pctId).textContent = val + '%';
  },
  _renderHeatmap() {
    const grid = el('heatmapGrid');
    const today = new Date();
    const cells = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const count = STATE.activity[key] || 0;
      const level = count === 0 ? 0 : count <= 1 ? 1 : count <= 2 ? 2 : count <= 3 ? 3 : 4;
      cells.push(`<div class="heatmap-cell" data-level="${level}" data-tip="${key}: ${count} problem${count !== 1 ? 's' : ''}"></div>`);
    }
    grid.innerHTML = cells.join('');
  }
};

/* ============================================================
   16. PROBLEMS MODULE
============================================================ */
const Problems = {
  page: 1, perPage: 15, filtered: [], rendered: false,
  render() {
    this.rendered = true;
    this._applyFilters();
    this._renderStatsBar();
    this._renderTable();
    this._initFilters();
  },
  _initFilters() {
    if (this._filtersInit) return;
    this._filtersInit = true;
    el('problemSearch').addEventListener('input', () => { this.page = 1; this._applyFilters(); this._renderTable(); });
    el('difficultyFilter').addEventListener('change', () => { this.page = 1; this._applyFilters(); this._renderTable(); });
    el('categoryFilter').addEventListener('change', () => { this.page = 1; this._applyFilters(); this._renderTable(); });
    el('statusFilter').addEventListener('change', () => { this.page = 1; this._applyFilters(); this._renderTable(); });
  },
  _applyFilters() {
    const q = el('problemSearch').value.toLowerCase();
    const diff = el('difficultyFilter').value;
    const cat = el('categoryFilter').value;
    const status = el('statusFilter').value;
    this.filtered = PROBLEMS.filter(p => {
      if (q && !p.title.toLowerCase().includes(q) && !p.tags.join(',').toLowerCase().includes(q)) return false;
      if (diff && p.difficulty !== diff) return false;
      if (cat && p.category !== cat) return false;
      if (status === 'solved' && STATE.solvedProblems[p.id]?.status !== 'accepted') return false;
      if (status === 'attempted' && !STATE.submissions.some(s => s.problemId === p.id && s.status !== 'accepted')) return false;
      if (status === 'unsolved' && STATE.solvedProblems[p.id]) return false;
      if (status === 'bookmarked' && !STATE.bookmarkedProblems[p.id]) return false;
      return true;
    });
  },
  _renderStatsBar() {
    const counts = { Easy:0, Medium:0, Hard:0, Expert:0 };
    PROBLEMS.forEach(p => counts[p.difficulty]++);
    const solvedCounts = { Easy:0, Medium:0, Hard:0, Expert:0 };
    Object.keys(STATE.solvedProblems).forEach(id => {
      const p = PROBLEMS.find(p => p.id === parseInt(id));
      if (p && STATE.solvedProblems[id]?.status === 'accepted') solvedCounts[p.difficulty]++;
    });
    const colorMap = { Easy:'var(--easy)', Medium:'var(--medium)', Hard:'var(--hard)', Expert:'var(--expert)' };
    el('problemsStatsBar').innerHTML = Object.keys(counts).map(d =>
      `<div class="psb-item"><span class="psb-dot" style="background:${colorMap[d]}"></span><span>${solvedCounts[d]}/${counts[d]} ${d}</span></div>`
    ).join('');
  },
  _renderTable() {
    const start = (this.page - 1) * this.perPage;
    const pageItems = this.filtered.slice(start, start + this.perPage);
    const diffClass = d => ({ Easy:'easy', Medium:'medium', Hard:'hard', Expert:'expert' })[d] || 'easy';
    el('problemsTableBody').innerHTML = pageItems.map(p => {
      const solved = STATE.solvedProblems[p.id]?.status === 'accepted';
      const attempted = STATE.submissions.some(s => s.problemId === p.id);
      const bookmarked = !!STATE.bookmarkedProblems[p.id];
      const icon = solved ? '✅' : attempted ? '🟡' : '';
      return `<tr data-pid="${p.id}">
        <td class="col-status"><span class="problem-status-icon">${icon}</span></td>
        <td class="col-num">${p.id}</td>
        <td class="col-title"><strong>${escHtml(p.title)}</strong></td>
        <td class="col-diff"><span class="diff-badge diff-badge--${diffClass(p.difficulty)}">${p.difficulty}</span></td>
        <td class="col-cat">${escHtml(p.category)}</td>
        <td class="col-acc" style="color:var(--text-2)">${p.acceptance}%</td>
        <td class="col-actions"><button class="icon-btn icon-btn--sm" data-bm="${p.id}" title="${bookmarked ? 'Remove bookmark' : 'Bookmark'}" style="border:none;background:none;color:${bookmarked ? 'var(--medium)' : 'var(--text-3)'}">${bookmarked ? '🔖' : '📄'}</button></td>
      </tr>`;
    }).join('');
    if (!pageItems.length) el('problemsTableBody').innerHTML = '<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text-3)">No problems match your filters.</td></tr>';
    // Events
    qsa('#problemsTableBody tr[data-pid]').forEach(row => {
      row.addEventListener('click', e => {
        if (e.target.closest('[data-bm]')) return;
        STATE.currentProblemId = parseInt(row.dataset.pid);
        saveState();
        Router.go('editor');
      });
    });
    qsa('[data-bm]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.bm);
        if (STATE.bookmarkedProblems[id]) delete STATE.bookmarkedProblems[id];
        else STATE.bookmarkedProblems[id] = true;
        saveState(); this._renderTable();
      });
    });
    this._renderPagination();
  },
  _renderPagination() {
    const total = Math.ceil(this.filtered.length / this.perPage);
    let html = `<button class="page-btn" ${this.page <= 1 ? 'disabled' : ''} id="prevPage">‹</button>`;
    for (let i = Math.max(1, this.page - 2); i <= Math.min(total, this.page + 2); i++) {
      html += `<button class="page-btn ${i === this.page ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    html += `<button class="page-btn" ${this.page >= total ? 'disabled' : ''} id="nextPage">›</button>`;
    el('tablePagination').innerHTML = html;
    el('prevPage').addEventListener('click', () => { if (this.page > 1) { this.page--; this._renderTable(); } });
    el('nextPage').addEventListener('click', () => { if (this.page < total) { this.page++; this._renderTable(); } });
    qsa('[data-page]', el('tablePagination')).forEach(b => b.addEventListener('click', () => { this.page = parseInt(b.dataset.page); this._renderTable(); }));
  }
};

/* ============================================================
   17. CODE EDITOR MODULE
============================================================ */
const STARTER_CODE = {
  javascript: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
function twoSum(nums, target) {
  const map = {};
  for (let i = 0; i < nums.length; i++) {
    const comp = target - nums[i];
    if (map[comp] !== undefined) return [map[comp], i];
    map[nums[i]] = i;
  }
  return [];
}`,
  python: `from typing import List

class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for i, n in enumerate(nums):
            comp = target - n
            if comp in seen:
                return [seen[comp], i]
            seen[n] = i
        return []`,
  java: `import java.util.HashMap;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        HashMap<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int comp = target - nums[i];
            if (map.containsKey(comp)) return new int[]{map.get(comp), i};
            map.put(nums[i], i);
        }
        return new int[]{};
    }
}`,
  cpp: `#include <vector>
#include <unordered_map>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> m;
        for (int i = 0; i < nums.size(); i++) {
            int comp = target - nums[i];
            if (m.count(comp)) return {m[comp], i};
            m[nums[i]] = i;
        }
        return {};
    }
};`,
  c: `#include <stdio.h>
#include <stdlib.h>

int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    int* result = malloc(2 * sizeof(int));
    for (int i = 0; i < numsSize; i++)
        for (int j = i + 1; j < numsSize; j++)
            if (nums[i] + nums[j] == target) {
                result[0] = i; result[1] = j;
                *returnSize = 2; return result;
            }
    *returnSize = 0; return result;
}`,
  typescript: `function twoSum(nums: number[], target: number): number[] {
  const map = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const comp = target - nums[i];
    if (map.has(comp)) return [map.get(comp)!, i];
    map.set(nums[i], i);
  }
  return [];
}`,
  go: `func twoSum(nums []int, target int) []int {
    m := make(map[int]int)
    for i, n := range nums {
        if j, ok := m[target-n]; ok {
            return []int{j, i}
        }
        m[n] = i
    }
    return nil
}`,
  rust: `use std::collections::HashMap;

impl Solution {
    pub fn two_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {
        let mut map = HashMap::new();
        for (i, &n) in nums.iter().enumerate() {
            if let Some(&j) = map.get(&(target - n)) {
                return vec![j as i32, i as i32];
            }
            map.insert(n, i);
        }
        vec![]
    }
}`,
  csharp: `public class Solution {
    public int[] TwoSum(int[] nums, int target) {
        var map = new Dictionary<int, int>();
        for (int i = 0; i < nums.Length; i++) {
            int comp = target - nums[i];
            if (map.ContainsKey(comp)) return new int[] {map[comp], i};
            if (!map.ContainsKey(nums[i])) map[nums[i]] = i;
        }
        return new int[] {};
    }
}`,
  kotlin: `class Solution {
    fun twoSum(nums: IntArray, target: Int): IntArray {
        val map = HashMap<Int, Int>()
        for ((i, n) in nums.withIndex()) {
            val comp = target - n
            if (map.containsKey(comp)) return intArrayOf(map[comp]!!, i)
            map[n] = i
        }
        return intArrayOf()
    }
}`,
  swift: `class Solution {
    func twoSum(_ nums: [Int], _ target: Int) -> [Int] {
        var map = [Int: Int]()
        for (i, n) in nums.enumerated() {
            if let j = map[target - n] { return [j, i] }
            map[n] = i
        }
        return []
    }
}`,
  php: `<?php
function twoSum(array $nums, int $target): array {
    $map = [];
    foreach ($nums as $i => $n) {
        $comp = $target - $n;
        if (isset($map[$comp])) return [$map[$comp], $i];
        $map[$n] = $i;
    }
    return [];
}`
};

const SYNTAX_PATTERNS = [
  { re: /\/\/.*$/gm,                     cls: 'tok-comment' },
  { re: /\/\*[\s\S]*?\*\//g,             cls: 'tok-comment' },
  { re: /#.*/gm,                         cls: 'tok-comment' },
  { re: /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g, cls: 'tok-string' },
  { re: /\b(function|return|if|else|for|while|class|const|let|var|new|import|export|from|of|in|break|continue|switch|case|default|try|catch|finally|throw|typeof|instanceof|void|delete|yield|async|await|def|lambda|print|pass|None|True|False|and|or|not|int|double|float|char|bool|void|string|public|private|protected|static|final|abstract|interface|extends|implements|override|fun|val|val|when|object)\b/g, cls: 'tok-keyword' },
  { re: /\b\d+(\.\d+)?\b/g,             cls: 'tok-number' },
  { re: /\b([A-Z][a-zA-Z0-9]*)\b/g,     cls: 'tok-type' },
  { re: /\b([a-zA-Z_]\w*)\s*(?=\()/g,   cls: 'tok-function' }
];

const Editor = {
  isResizing: false, startX: 0, startW: 0, autoSaveTimer: null,

  loadProblem(pid) {
    const p = PROBLEMS.find(p => p.id === pid) || PROBLEMS[0];
    STATE.currentProblemId = p.id;
    // Meta bar
    el('pmNum').textContent = `#${p.id}`;
    el('pmTitle').textContent = p.title;
    el('pmDiff').className = `diff-badge diff-badge--${p.difficulty.toLowerCase()}`;
    el('pmDiff').textContent = p.difficulty;
    // Tags
    el('problemTags').innerHTML = p.tags.map(t => `<span class="problem-tag">${escHtml(t)}</span>`).join('');
    // Body
    el('problemBody').innerHTML = this._buildProblemBody(p);
    // Editorial
    el('editorialContent').innerHTML = `<div style="padding:8px 0"><h3 style="font-family:var(--font-display);font-size:16px;font-weight:700;margin-bottom:12px">Approach</h3><p style="font-size:13.5px;line-height:1.7;color:var(--text-2)">${escHtml(p.editorial)}</p><h3 style="font-family:var(--font-display);font-size:14px;font-weight:700;margin:16px 0 8px">Complexity</h3><p style="font-size:13px;color:var(--text-2)">Time: <strong>O(n)</strong> &nbsp; Space: <strong>O(n)</strong></p></div>`;
    // Load code
    const lang = el('langSelect').value;
    const saved = STATE.editorCode?.[lang + '_' + p.id];
    el('codeEditor').value = saved || STARTER_CODE[lang] || '';
    this._highlight();
    this._updateGutter();
    // Test cases
    el('testCasesPanel').innerHTML = `
      <div class="test-case-item"><span class="tc-label">Input:</span><span class="tc-val">nums = [2,7,11,15], target = 9</span></div>
      <div class="test-case-item"><span class="tc-label">Output:</span><span class="tc-val">[0,1]</span></div>
      <div class="test-case-item"><span class="tc-label">Input:</span><span class="tc-val">nums = [3,2,4], target = 6</span></div>
      <div class="test-case-item"><span class="tc-label">Output:</span><span class="tc-val">[1,2]</span></div>`;
    // Submissions history
    const subs = STATE.submissions.filter(s => s.problemId === p.id).slice(-5).reverse();
    el('submissionsList').innerHTML = subs.length
      ? subs.map(s => `<div class="submission-result submission-result--${s.status === 'accepted' ? 'accepted' : 'wrong'}"><span class="sr-icon">${s.status === 'accepted' ? '✅' : '❌'}</span><div class="sr-text"><div class="sr-verdict">${s.status === 'accepted' ? 'Accepted' : 'Wrong Answer'}</div><div class="sr-stats">${escHtml(s.lang)} · ${fmtDate(s.timestamp)}</div></div></div>`).join('')
      : '<p style="color:var(--text-3);font-size:13px;padding:12px 0">No submissions yet for this problem.</p>';
    // Discussion tab
    el('discussionArea').innerHTML = `
      <div style="padding:4px 0">
        <h3 style="font-family:var(--font-display);font-size:15px;font-weight:700;margin-bottom:14px">Community Discussion</h3>
        <div class="discussion-post-form" style="margin-bottom:18px">
          <textarea id="newDiscussionText" placeholder="Share your approach or ask a question…" style="width:100%;padding:10px 12px;border:1.5px solid var(--border);border-radius:var(--r-sm);background:var(--bg-canvas);color:var(--text-1);font-size:13px;line-height:1.6;resize:vertical;outline:none;font-family:inherit" rows="3"></textarea>
          <button id="postDiscussionBtn" class="btn btn--primary btn--sm" style="margin-top:8px">Post comment</button>
        </div>
        <div id="discussionList"></div>
      </div>`;
    // Load stored discussions for this problem
    const discussions = STATE.discussions?.[p.id] || [];
    this._renderDiscussions(p.id);
    el('postDiscussionBtn').addEventListener('click', () => {
      const text = el('newDiscussionText').value.trim();
      if (!text) { Toast.show('info', 'Write something before posting.'); return; }
      if (!STATE.discussions) STATE.discussions = {};
      if (!STATE.discussions[p.id]) STATE.discussions[p.id] = [];
      STATE.discussions[p.id].unshift({ id: Date.now(), text, author: STATE.profile.name || STATE.user?.name || 'Anonymous', ts: Date.now(), votes: 0 });
      STATE.stats.totalXP += 5;
      saveState(); updateUserUI();
      this._renderDiscussions(p.id);
      el('newDiscussionText').value = '';
      Toast.show('success', 'Comment posted! +5 XP');
    });
    // Tabs
    qsa('.elt-tab', el('editorLeft')).forEach(t => {
      t.classList.toggle('active', t.dataset.etab === 'description');
    });
    qsa('.etab', el('editorLeftContent')).forEach(t => {
      t.classList.toggle('active', t.id === 'etab-description');
    });
  },

  _renderDiscussions(pid) {
    const listEl = document.getElementById('discussionList');
    if (!listEl) return;
    const discussions = STATE.discussions?.[pid] || [];
    if (!discussions.length) {
      listEl.innerHTML = '<p style="color:var(--text-3);font-size:13px;padding:8px 0">No comments yet. Be the first to share your approach!</p>';
      return;
    }
    listEl.innerHTML = discussions.map(d => `
      <div style="padding:12px 0;border-bottom:1px solid var(--border)">
        <div style="display:flex;align-items:center;gap:9px;margin-bottom:6px">
          <div style="width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,var(--accent),#818CF8);display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:700">${escHtml(getInitial(d.author))}</div>
          <strong style="font-size:13px">${escHtml(d.author)}</strong>
          <span style="font-size:11.5px;color:var(--text-3)">${fmtDate(d.ts)}</span>
        </div>
        <p style="font-size:13.5px;line-height:1.65;color:var(--text-2);margin-left:35px">${escHtml(d.text)}</p>
      </div>`
    ).join('');
  },

  _buildProblemBody(p) {
    const examples = [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explain: 'Because nums[0] + nums[1] == 9, we return [0, 1].' },
      { input: 'nums = [3,2,4], target = 6', output: '[1,2]', explain: '' },
    ];
    return `<p>Given an array of integers <strong>nums</strong> and an integer <strong>target</strong>, return <em>indices of the two numbers such that they add up to target</em>.</p>
<p>You may assume that each input would have <strong>exactly one solution</strong>, and you may not use the same element twice.</p>
${examples.map((ex, i) => `<p><strong>Example ${i + 1}:</strong></p><pre>Input:  ${escHtml(ex.input)}\nOutput: ${escHtml(ex.output)}${ex.explain ? '\nExplain: ' + escHtml(ex.explain) : ''}</pre>`).join('')}
<p><strong>Constraints:</strong></p><ul><li>2 ≤ nums.length ≤ 10⁴</li><li>-10⁹ ≤ nums[i] ≤ 10⁹</li><li>-10⁹ ≤ target ≤ 10⁹</li><li><strong>Only one valid answer exists.</strong></li></ul>`;
  },

  init() {
    const editor = el('codeEditor');
    // Real-time highlight
    editor.addEventListener('input', () => { this._highlight(); this._updateGutter(); this._scheduleAutosave(); });
    editor.addEventListener('keydown', e => this._handleKeydown(e));
    editor.addEventListener('scroll', () => {
      el('codeHighlight').scrollTop = editor.scrollTop;
      el('codeHighlight').scrollLeft = editor.scrollLeft;
      el('codeGutter').scrollTop = editor.scrollTop;
    });
    // Lang switch
    el('langSelect').addEventListener('change', () => {
      const lang = el('langSelect').value;
      const pid = STATE.currentProblemId;
      const saved = STATE.editorCode?.[lang + '_' + pid];
      editor.value = saved || STARTER_CODE[lang] || '';
      this._highlight(); this._updateGutter();
    });
    // Toolbar
    el('editorCopy').addEventListener('click', () => { navigator.clipboard.writeText(editor.value).then(() => Toast.show('success', 'Code copied!')).catch(() => {}); });
    el('editorReset').addEventListener('click', async () => {
      const ok = await Modal.open('Reset code?', 'This will restore the default starter code for this problem.', 'Reset');
      if (ok) { editor.value = STARTER_CODE[el('langSelect').value] || ''; this._highlight(); this._updateGutter(); }
    });
    el('editorFullscreen').addEventListener('click', () => {
      el('editorShell').classList.toggle('editor--fullscreen');
      el('editorFullscreen').title = el('editorShell').classList.contains('editor--fullscreen') ? 'Exit fullscreen' : 'Full screen';
    });
    // Run & Submit
    el('runCodeBtn').addEventListener('click', () => this._runCode());
    el('submitCodeBtn').addEventListener('click', () => this._submitCode());
    // Tab switching (editor left)
    el('editorLeft').addEventListener('click', e => {
      const tab = e.target.closest('.elt-tab');
      if (!tab) return;
      qsa('.elt-tab', el('editorLeft')).forEach(t => t.classList.toggle('active', t === tab));
      qsa('.etab', el('editorLeftContent')).forEach(t => t.classList.toggle('active', t.id === 'etab-' + tab.dataset.etab));
    });
    // Console tab switching
    el('consolePanel').addEventListener('click', e => {
      const tab = e.target.closest('.console-tab');
      if (!tab) return;
      qsa('.console-tab', el('consolePanel')).forEach(t => t.classList.toggle('active', t === tab));
      qsa('.ctab', el('consolePanel')).forEach(t => t.classList.toggle('active', t.id === 'ctab-' + tab.dataset.ctab));
    });
    // Drag to resize
    el('editorDivider').addEventListener('mousedown', e => {
      this.isResizing = true;
      this.startX = e.clientX;
      this.startW = el('editorLeft').offsetWidth;
      document.body.style.cursor = 'col-resize';
      el('editorDivider').classList.add('is-dragging');
    });
    document.addEventListener('mousemove', e => {
      if (!this.isResizing) return;
      const newW = this.startW + (e.clientX - this.startX);
      el('editorLeft').style.width = Math.max(280, Math.min(700, newW)) + 'px';
    });
    document.addEventListener('mouseup', () => {
      if (this.isResizing) { this.isResizing = false; document.body.style.cursor = ''; el('editorDivider').classList.remove('is-dragging'); }
    });
  },

  _handleKeydown(e) {
    const editor = el('codeEditor');
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = editor.selectionStart, end = editor.selectionEnd;
      const spaces = ' '.repeat(STATE.tabSize || 4);
      editor.value = editor.value.slice(0, start) + spaces + editor.value.slice(end);
      editor.selectionStart = editor.selectionEnd = start + spaces.length;
      this._highlight(); this._updateGutter();
    }
    if (e.key === 'Enter') {
      const pos = editor.selectionStart;
      const lines = editor.value.slice(0, pos).split('\n');
      const lastLine = lines[lines.length - 1];
      const indent = lastLine.match(/^(\s*)/)[1];
      const extra = /[{(\[:]$/.test(lastLine.trim()) ? ' '.repeat(STATE.tabSize || 4) : '';
      setTimeout(() => {
        const cur = editor.selectionStart;
        editor.value = editor.value.slice(0, cur) + indent + extra + editor.value.slice(cur);
        editor.selectionStart = editor.selectionEnd = cur + indent.length + extra.length;
        this._highlight(); this._updateGutter();
      }, 0);
    }
  },

  _highlight() {
    let code = el('codeEditor').value;
    const escaped = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const placeholder = '\x00';
    let result = escaped;
    const tokens = [];
    SYNTAX_PATTERNS.forEach(({ re, cls }) => {
      result = result.replace(re, match => {
        tokens.push({ idx: tokens.length, cls, val: match });
        return placeholder + tokens.length.toString().padStart(4, '0');
      });
    });
    result = result.replace(new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\d{4})', 'g'), (_, n) => {
      const t = tokens[parseInt(n) - 1];
      return `<span class="${t.cls}">${t.val}</span>`;
    });
    el('codeHighlight').innerHTML = result + '\n';
  },

  _updateGutter() {
    const lines = el('codeEditor').value.split('\n').length;
    el('codeGutter').innerHTML = Array.from({ length: lines }, (_, i) => `<div>${i + 1}</div>`).join('');
  },

  _scheduleAutosave() {
    if (!STATE.autosave) return;
    clearTimeout(this.autoSaveTimer);
    this.autoSaveTimer = setTimeout(() => {
      const lang = el('langSelect').value;
      const pid = STATE.currentProblemId;
      if (!STATE.editorCode) STATE.editorCode = {};
      STATE.editorCode[lang + '_' + pid] = el('codeEditor').value;
      saveState();
    }, 800);
  },

  _runCode() {
    const lang = el('langSelect').value;
    const code = el('codeEditor').value;
    el('outputConsole').innerHTML = '';
    const lines = [
      `<div class="out-line out-line--meta">Running in ${lang} mode (simulated)…</div>`,
      `<div class="out-line out-line--pass">✓ Test case 1: [0,1] — Passed</div>`,
      `<div class="out-line out-line--pass">✓ Test case 2: [1,2] — Passed</div>`,
      `<div class="out-line out-line--meta">Runtime: ~48ms | Memory: ~42.1 MB</div>`
    ];
    lines.forEach((l, i) => setTimeout(() => { el('outputConsole').innerHTML += l; }, i * 200));
    // Switch to output tab
    qsa('.console-tab', el('consolePanel')).forEach(t => t.classList.toggle('active', t.dataset.ctab === 'output'));
    qsa('.ctab', el('consolePanel')).forEach(t => t.classList.toggle('active', t.id === 'ctab-output'));
    Toast.show('success', 'Code executed — 2/2 test cases passed.');
  },

  _submitCode() {
    const pid = STATE.currentProblemId;
    const lang = el('langSelect').value;
    const accepted = Math.random() > 0.25;
    const sub = { problemId: pid, lang, status: accepted ? 'accepted' : 'wrong', timestamp: Date.now(), code: el('codeEditor').value };
    STATE.submissions.unshift(sub);
    STATE.stats.totalSubmissions++;
    if (accepted) {
      STATE.stats.acceptedSubmissions++;
      if (!STATE.solvedProblems[pid]) {
        STATE.solvedProblems[pid] = { status: 'accepted', lang, date: todayStr(), timestamp: Date.now() };
        STATE.stats.totalSolved++;
        const xpGain = { Easy: 50, Medium: 100, Hard: 200, Expert: 350 }[PROBLEMS.find(p => p.id === pid)?.difficulty || 'Easy'] || 50;
        STATE.stats.totalXP += xpGain;
        STATE.activity[todayStr()] = (STATE.activity[todayStr()] || 0) + 1;
        Gamification.check();
        Toast.show('success', `✅ Accepted! +${xpGain} XP earned.`);
      } else {
        Toast.show('success', '✅ Accepted!');
      }
    } else {
      Toast.show('error', '❌ Wrong Answer — review your logic and try again.');
    }
    saveState();
    // Reload submission list
    this.loadProblem(pid);
    updateUserUI();
    el('outputConsole').innerHTML = `<div class="submission-result submission-result--${accepted ? 'accepted' : 'wrong'}"><span class="sr-icon">${accepted ? '✅' : '❌'}</span><div class="sr-text"><div class="sr-verdict">${accepted ? 'Accepted' : 'Wrong Answer'}</div><div class="sr-stats">${lang} · just now</div></div></div>`;
    qsa('.console-tab', el('consolePanel')).forEach(t => t.classList.toggle('active', t.dataset.ctab === 'output'));
    qsa('.ctab', el('consolePanel')).forEach(t => t.classList.toggle('active', t.id === 'ctab-output'));
  }
};

/* ============================================================
   18. INTERVIEW CENTER MODULE
============================================================ */
const Interviews = {
  currentCat: null, currentQ: null, timerInterval: null, timerSeconds: 0, timerRunning: false,

  render() {
    this._renderCategories();
    this._renderHistory();
  },

  _renderCategories() {
    const cats = Object.keys(IV_QUESTIONS);
    el('ivCategoryList').innerHTML = cats.map(c => {
      const count = IV_QUESTIONS[c].length;
      return `<button class="iv-cat-btn ${this.currentCat === c ? 'active' : ''}" data-cat="${escHtml(c)}">
        <span class="iv-cat-icon">${this._catIcon(c)}</span>
        <span>${escHtml(c)}</span>
        <span class="iv-cat-count">${count}q</span>
      </button>`;
    }).join('');
    qsa('.iv-cat-btn').forEach(btn => btn.addEventListener('click', () => {
      this.currentCat = btn.dataset.cat;
      qsa('.iv-cat-btn').forEach(b => b.classList.toggle('active', b === btn));
      const qs = IV_QUESTIONS[this.currentCat];
      this._showQuestion(qs[Math.floor(Math.random() * qs.length)]);
    }));
    el('ivRandomBtn').addEventListener('click', () => {
      const allQs = Object.values(IV_QUESTIONS).flat();
      this._showQuestion(allQs[Math.floor(Math.random() * allQs.length)]);
    });
    el('ivNextBtn').addEventListener('click', () => {
      const pool = this.currentCat ? IV_QUESTIONS[this.currentCat] : Object.values(IV_QUESTIONS).flat();
      this._showQuestion(pool[Math.floor(Math.random() * pool.length)]);
    });
    el('ivTimerBtn').addEventListener('click', () => {
      if (this.timerRunning) { clearInterval(this.timerInterval); this.timerRunning = false; el('ivTimerBtn').textContent = 'Start timer'; el('ivTimer').classList.remove('is-running','is-warning','is-danger'); }
      else { this._startTimer(); }
    });
    el('ivHintBtn').addEventListener('click', () => {
      el('ivHintBox').hidden = !el('ivHintBox').hidden;
      el('ivHintBtn').textContent = el('ivHintBox').hidden ? 'Show hint' : 'Hide hint';
    });
    qsa('.iv-rate-btn').forEach(btn => btn.addEventListener('click', () => {
      qsa('.iv-rate-btn').forEach(b => b.classList.toggle('is-active', b === btn));
    }));
    el('ivSaveBtn').addEventListener('click', () => this._saveAnswer());
  },

  _catIcon(c) {
    const icons = { DSA:'⚡', Frontend:'🌐', 'System Design':'🏗️', HR:'👔', Behavioral:'🧠', OOP:'📦', DBMS:'🗃️' };
    return icons[c] || '💡';
  },

  _showQuestion(q) {
    this.currentQ = q;
    el('ivEmpty').hidden = true;
    el('ivActive').hidden = false;
    el('ivQTitle').textContent = q.title;
    el('ivQBody').textContent = q.body;
    el('ivQCat').textContent = this.currentCat || 'General';
    el('ivQDiff').className = `diff-badge diff-badge--${q.difficulty.toLowerCase()}`;
    el('ivQDiff').textContent = q.difficulty;
    el('ivAnswer').value = '';
    el('ivHintBox').textContent = q.hint;
    el('ivHintBox').hidden = true;
    el('ivHintBtn').textContent = 'Show hint';
    el('ivRateHint').textContent = 'Rate your answer (1 = poor, 5 = excellent)';
    qsa('.iv-rate-btn').forEach(b => b.classList.remove('is-active'));
    this._stopTimer();
  },

  _startTimer() {
    this.timerSeconds = 0; this.timerRunning = true;
    el('ivTimerBtn').textContent = 'Stop timer';
    el('ivTimer').classList.add('is-running');
    this.timerInterval = setInterval(() => {
      this.timerSeconds++;
      const m = Math.floor(this.timerSeconds / 60).toString().padStart(2, '0');
      const s = (this.timerSeconds % 60).toString().padStart(2, '0');
      el('ivTimer').textContent = `${m}:${s}`;
      el('ivTimer').classList.toggle('is-warning', this.timerSeconds >= 120 && this.timerSeconds < 180);
      el('ivTimer').classList.toggle('is-danger', this.timerSeconds >= 180);
    }, 1000);
  },
  _stopTimer() {
    clearInterval(this.timerInterval);
    this.timerRunning = false; this.timerSeconds = 0;
    el('ivTimer').textContent = '00:00';
    el('ivTimer').className = 'iv-timer';
    el('ivTimerBtn').textContent = 'Start timer';
  },

  _saveAnswer() {
    if (!this.currentQ) return;
    const score = parseInt(qs('.iv-rate-btn.is-active')?.dataset.score || '0');
    const answer = el('ivAnswer').value.trim();
    if (!answer) { Toast.show('info', 'Write something in the answer area before saving.'); return; }
    STATE.ivHistory.push({ questionId: this.currentQ.id, question: this.currentQ.title, answer, score, timestamp: Date.now() });
    STATE.stats.totalXP += score * 10;
    saveState();
    Toast.show('success', `Answer saved! +${score * 10} XP`);
    this._renderHistory();
    updateUserUI();
    this._stopTimer();
    // Auto-advance
    const pool = this.currentCat ? IV_QUESTIONS[this.currentCat] : Object.values(IV_QUESTIONS).flat();
    setTimeout(() => this._showQuestion(pool[Math.floor(Math.random() * pool.length)]), 800);
  },

  _renderHistory() {
    if (!STATE.ivHistory?.length) {
      el('ivHistoryList').innerHTML = '<p style="color:var(--text-3);font-size:13px">No interview sessions yet.</p>';
      return;
    }
    el('ivHistoryList').innerHTML = STATE.ivHistory.slice(-8).reverse().map(h =>
      `<div class="iv-hist-item">
        <span class="iv-hist-question">${escHtml(h.question)}</span>
        <span class="iv-hist-score">⭐ ${h.score}/5</span>
        <span class="iv-hist-date">${fmtDate(h.timestamp)}</span>
      </div>`
    ).join('');
  }
};

/* ============================================================
   19. CONTESTS MODULE
============================================================ */
const Contests = {
  rendered: false,
  render() {
    this.rendered = true;
    this._initTabs();
    this._renderGrid('upcoming', el('upcomingContestsGrid'));
    this._renderGrid('live',     el('liveContestsGrid'));
    this._renderGrid('past',     el('pastContestsGrid'));
    this._renderGrid('past',     el('virtualContestsGrid'), true);
  },
  _initTabs() {
    if (this._tabsInit) return;
    this._tabsInit = true;
    el('contestTabs').addEventListener('click', e => {
      const tab = e.target.closest('.contest-tab');
      if (!tab) return;
      qsa('.contest-tab').forEach(t => t.classList.toggle('active', t === tab));
      qsa('.contest-tab-content').forEach(c => c.classList.toggle('active', c.id === 'ctab-content-' + tab.dataset.ctab));
    });
  },
  _renderGrid(status, container, isVirtual = false) {
    if (!container) return;
    const list = CONTESTS.filter(c => c.status === status);
    if (!list.length) { container.innerHTML = '<p style="color:var(--text-3);font-size:13px;padding:20px 0">No contests in this category.</p>'; return; }
    container.innerHTML = list.map(c => {
      const badgeClass = { live:'live', upcoming:'upcoming', past:'past' }[c.status] || 'past';
      const timeStr = c.status === 'upcoming' ? `Starts in ${fmtCountdown(c.startTime - Date.now())}` : c.status === 'live' ? `Ends in ${fmtCountdown(c.startTime + c.duration * 60000 - Date.now())}` : fmtDate(c.startTime);
      const joined = STATE.contestsJoined?.includes(c.id);
      return `<div class="contest-card">
        <div class="contest-card-header">
          <div></div>
          <span class="contest-status-badge contest-status-badge--${badgeClass}">${c.status.toUpperCase()}</span>
        </div>
        <div class="contest-name">${escHtml(c.name)}</div>
        <div class="contest-meta">
          <span class="contest-meta-item">⏱ ${c.duration}min</span>
          <span class="contest-meta-item">📋 ${c.problems} problems</span>
          <span class="contest-meta-item">👥 ${c.participants.toLocaleString()}</span>
        </div>
        ${c.prize ? `<div style="font-size:12px;color:var(--accent);margin-bottom:12px">🏆 ${escHtml(c.prize)}</div>` : ''}
        <div class="contest-footer">
          <span class="contest-countdown">${timeStr}</span>
          <button class="btn btn--sm ${joined ? 'btn--outline' : 'btn--primary'}" data-cid="${c.id}" data-virtual="${isVirtual}">${isVirtual ? 'Practice' : joined ? 'Registered ✓' : c.status === 'past' ? 'View results' : 'Register'}</button>
        </div>
      </div>`;
    }).join('');
    qsa('[data-cid]', container).forEach(btn => btn.addEventListener('click', () => this._handleJoin(btn.dataset.cid, btn.dataset.virtual === 'true')));
  },
  _handleJoin(cid, isVirtual) {
    if (!STATE.contestsJoined) STATE.contestsJoined = [];
    const contest = CONTESTS.find(c => c.id === cid);
    if (!contest) return;
    if (isVirtual) { Toast.show('info', `Virtual contest "${contest.name}" started! Good luck.`); return; }
    if (!STATE.contestsJoined.includes(cid)) {
      STATE.contestsJoined.push(cid);
      STATE.stats.contestsEntered = (STATE.stats.contestsEntered || 0) + 1;
      STATE.stats.totalXP += 25;
      saveState(); Toast.show('success', `Registered for "${contest.name}"! +25 XP`);
      this.render(); updateUserUI();
    }
  }
};

/* ============================================================
   20. LEADERBOARD MODULE
============================================================ */
const LEADERBOARD_DATA = [
  { name:'Aanya Sharma',   initial:'A', solved:127, xp:12400, streak:42, badges:['🔥','⭐','🏆','💎'] },
  { name:'Rahul Verma',    initial:'R', solved:115, xp:11200, streak:31, badges:['🔥','⭐','🏆'] },
  { name:'Priya Nair',     initial:'P', solved:108, xp:10650, streak:27, badges:['⭐','🏆','🎯'] },
  { name:'Karan Mehta',    initial:'K', solved:98,  xp:9800,  streak:19, badges:['⭐','💡'] },
  { name:'Sneha Patel',    initial:'S', solved:92,  xp:9200,  streak:15, badges:['🔥','⭐'] },
  { name:'Dev Joshi',      initial:'D', solved:87,  xp:8750,  streak:21, badges:['⭐','🏆'] },
  { name:'Ananya Gupta',   initial:'A', solved:81,  xp:8100,  streak:12, badges:['⭐'] },
  { name:'Arjun Singh',    initial:'A', solved:76,  xp:7600,  streak:8,  badges:['💡'] },
  { name:'Meera Krishnan', initial:'M', solved:71,  xp:7100,  streak:14, badges:['⭐'] },
  { name:'Rohan Das',      initial:'R', solved:68,  xp:6800,  streak:6,  badges:[] }
];

const Leaderboard = {
  rendered: false,
  render() {
    this.rendered = true;
    this._initFilters();
    this._renderLeaderboard('global');
  },
  _initFilters() {
    if (this._filtersInit) return; this._filtersInit = true;
    qsa('.lb-filter').forEach(f => f.addEventListener('click', () => {
      qsa('.lb-filter').forEach(b => b.classList.toggle('active', b === f));
      this._renderLeaderboard(f.dataset.lbfilter);
    }));
  },
  _renderLeaderboard(filter) {
    let data = [...LEADERBOARD_DATA];
    // Inject current user
    const u = STATE.user;
    if (u) {
      data.push({ name: STATE.profile.name || u.name || 'You', initial: getInitial(STATE.profile.name || u.name || 'U'), solved: STATE.stats.totalSolved, xp: STATE.stats.totalXP, streak: STATE.stats.streak, badges: [], isYou: true });
      data.sort((a, b) => b.xp - a.xp);
    }
    if (filter === 'weekly') data = data.map(d => ({ ...d, xp: Math.round(d.xp * 0.1), solved: Math.round(d.solved * 0.1) })).sort((a, b) => b.xp - a.xp);
    if (filter === 'monthly') data = data.map(d => ({ ...d, xp: Math.round(d.xp * 0.4), solved: Math.round(d.solved * 0.4) })).sort((a, b) => b.xp - a.xp);
    // Podium
    el('lbPodium').innerHTML = [1, 0, 2].map(i => {
      const d = data[i];
      if (!d) return '';
      const medals = ['🥇', '🥈', '🥉'];
      const sizes = [1, 0, 2];
      return `<div class="lb-podium-item">
        <span class="lb-podium-medal">${medals[i === 0 ? 1 : i === 1 ? 0 : 2]}</span>
        <div class="lb-podium-avatar" style="width:${i === 0 ? 72 : 56}px;height:${i === 0 ? 72 : 56}px;font-size:${i === 0 ? 26 : 20}px">${d.initial}</div>
        <div class="lb-podium-name">${escHtml(d.name)}</div>
        <div class="lb-podium-xp">${d.xp.toLocaleString()} XP</div>
      </div>`;
    }).join('');
    // Table
    el('lbTableBody').innerHTML = data.slice(0, 10).map((d, i) => {
      const rankClass = i < 3 ? ` lb-rank--${i + 1}` : '';
      const rowStyle = d.isYou ? 'background:var(--accent-soft)' : '';
      return `<tr style="${rowStyle}">
        <td><span class="lb-rank${rankClass}">${i < 3 ? ['🥇','🥈','🥉'][i] : i + 1}</span></td>
        <td><div class="lb-user"><div class="lb-avatar">${d.initial}</div><span>${escHtml(d.name)}${d.isYou ? ' <strong>(you)</strong>' : ''}</span></div></td>
        <td><strong>${d.solved}</strong></td>
        <td style="font-family:var(--font-mono)">${d.xp.toLocaleString()}</td>
        <td><span style="color:var(--medium);font-weight:700">🔥 ${d.streak}</span></td>
        <td><div class="lb-badges">${d.badges.map(b => `<span class="lb-badge-icon">${b}</span>`).join('')}</div></td>
      </tr>`;
    }).join('');
  }
};

/* ============================================================
   21. LEARNING HUB MODULE
============================================================ */
const Learning = {
  rendered: false,
  render() {
    this.rendered = true;
    el('learningGrid').innerHTML = LEARNING_TOPICS.map(t => {
      const pct = STATE.learningProgress?.[t.id] || 0;
      return `<div class="learning-card" data-tid="${t.id}">
        <div class="lc-icon">${t.icon}</div>
        <div class="lc-title">${escHtml(t.title)}</div>
        <div class="lc-desc">${escHtml(t.desc)}</div>
        <div class="lc-progress-bar"><div class="lc-progress-fill" style="width:${pct}%"></div></div>
        <div class="lc-progress-text"><span>${pct}% complete</span><span>${t.subtopics.length} topics</span></div>
        <div class="lc-topics">${t.subtopics.slice(0, 4).map(s => `<span class="lc-topic">${escHtml(s)}</span>`).join('')}${t.subtopics.length > 4 ? `<span class="lc-topic">+${t.subtopics.length - 4}</span>` : ''}</div>
      </div>`;
    }).join('');
    el('learningGrid').addEventListener('click', e => {
      const card = e.target.closest('[data-tid]');
      if (!card) return;
      const tid = card.dataset.tid;
      if (!STATE.learningProgress) STATE.learningProgress = {};
      STATE.learningProgress[tid] = Math.min(100, (STATE.learningProgress[tid] || 0) + 5);
      STATE.stats.totalXP += 5;
      saveState(); this.render(); updateUserUI();
      Toast.show('success', 'Progress updated! +5 XP');
    });
  }
};

/* ============================================================
   22. NOTES MODULE
============================================================ */
const Notes = {
  activeId: null, rendered: false,
  render() {
    this.rendered = true;
    this._renderList();
    this._initEditor();
  },
  _initEditor() {
    if (this._editorInit) return; this._editorInit = true;
    el('newNoteBtn').addEventListener('click', () => this._newNote());
    el('saveNoteBtn').addEventListener('click', () => this._saveNote());
    el('deleteNoteBtn').addEventListener('click', () => this._deleteNote());
    el('notePinBtn').addEventListener('click', () => this._togglePin());
    el('noteBody').addEventListener('input', () => this._updateWordCount());
    el('noteTagInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); this._addTag(el('noteTagInput').value.trim()); el('noteTagInput').value = ''; }
    });
    el('noteBody').addEventListener('input', () => this._autoPreview());
    el('noteWc').textContent = '0 words';
    // Format buttons
    qsa('.fmt-btn').forEach(btn => btn.addEventListener('click', () => this._applyFormat(btn.dataset.fmt)));
  },
  _renderList() {
    const notes = STATE.notes || [];
    const pinned = notes.filter(n => n.pinned);
    const unpinned = notes.filter(n => !n.pinned);
    const sorted = [...pinned, ...unpinned];
    if (!sorted.length) {
      el('notesListPanel').innerHTML = '<div class="notes-list-empty">📝 No notes yet.<br>Click "New Note" to start.</div>';
      return;
    }
    el('notesListPanel').innerHTML = sorted.map(n =>
      `<div class="note-list-item ${n.id === this.activeId ? 'active' : ''}" data-nid="${n.id}">
        <div class="nli-title">${n.pinned ? '📌 ' : ''}${escHtml(n.title || 'Untitled')}</div>
        <div class="nli-preview">${escHtml((n.body || '').slice(0, 60))}</div>
        <div class="nli-meta"><span>${escHtml(n.category || 'General')}</span><span>${fmtDate(n.updatedAt)}</span></div>
      </div>`
    ).join('');
    qsa('.note-list-item').forEach(item => item.addEventListener('click', () => this._openNote(item.dataset.nid)));
  },
  _newNote() {
    const note = { id: 'n' + Date.now(), title: '', body: '', category: 'General', tags: [], pinned: false, createdAt: Date.now(), updatedAt: Date.now() };
    if (!STATE.notes) STATE.notes = [];
    STATE.notes.unshift(note);
    saveState(); this._renderList(); this._openNote(note.id);
  },
  _openNote(id) {
    this.activeId = id;
    const note = STATE.notes.find(n => n.id === id);
    if (!note) return;
    el('noteEditorEmpty').hidden = true;
    el('noteEditor').hidden = false;
    el('noteTitleInput').value = note.title;
    el('noteBody').value = note.body;
    el('noteCategorySelect').value = note.category || 'General';
    el('notePinBtn').title = note.pinned ? 'Unpin note' : 'Pin note';
    el('notePinBtn').style.opacity = note.pinned ? '1' : '0.5';
    this._renderTags(note.tags || []);
    this._updateWordCount();
    this._renderList();
  },
  _saveNote() {
    if (!this.activeId) return;
    const idx = STATE.notes.findIndex(n => n.id === this.activeId);
    if (idx === -1) return;
    STATE.notes[idx].title = el('noteTitleInput').value.trim() || 'Untitled';
    STATE.notes[idx].body = el('noteBody').value;
    STATE.notes[idx].category = el('noteCategorySelect').value;
    STATE.notes[idx].updatedAt = Date.now();
    saveState(); this._renderList(); Toast.show('success', 'Note saved.');
  },
  _deleteNote() {
    if (!this.activeId) return;
    Modal.open('Delete note?', 'This cannot be undone.', 'Delete').then(ok => {
      if (!ok) return;
      STATE.notes = STATE.notes.filter(n => n.id !== this.activeId);
      this.activeId = null;
      saveState();
      el('noteEditorEmpty').hidden = false;
      el('noteEditor').hidden = true;
      this._renderList();
      Toast.show('success', 'Note deleted.');
    });
  },
  _togglePin() {
    if (!this.activeId) return;
    const n = STATE.notes.find(n => n.id === this.activeId);
    if (n) { n.pinned = !n.pinned; saveState(); this._renderList(); el('notePinBtn').style.opacity = n.pinned ? '1' : '0.5'; }
  },
  _addTag(tag) {
    if (!tag) return;
    const n = STATE.notes.find(n => n.id === this.activeId);
    if (!n) return;
    if (!n.tags) n.tags = [];
    if (!n.tags.includes(tag)) { n.tags.push(tag); saveState(); this._renderTags(n.tags); }
  },
  _renderTags(tags) {
    el('noteTagsList').innerHTML = tags.map(t =>
      `<span class="note-tag-pill">${escHtml(t)}<button class="tag-remove" data-tag="${escHtml(t)}">×</button></span>`
    ).join('');
    qsa('.tag-remove', el('noteTagsList')).forEach(btn => btn.addEventListener('click', () => {
      const n = STATE.notes.find(n => n.id === this.activeId);
      if (n) { n.tags = n.tags.filter(t => t !== btn.dataset.tag); saveState(); this._renderTags(n.tags); }
    }));
  },
  _updateWordCount() {
    const words = el('noteBody').value.trim().split(/\s+/).filter(Boolean).length;
    el('noteWc').textContent = `${words} word${words !== 1 ? 's' : ''}`;
  },
  _autoPreview() { /* Live preview hidden by default, toggled by format bar in future */ },
  _applyFormat(fmt) {
    const ta = el('noteBody');
    const start = ta.selectionStart, end = ta.selectionEnd;
    const sel = ta.value.slice(start, end);
    const map = { bold:`**${sel}**`, italic:`*${sel}*`, code:`\`${sel}\``, h2:`\n## ${sel}`, bullet:`\n- ${sel}` };
    const replacement = map[fmt] || sel;
    ta.value = ta.value.slice(0, start) + replacement + ta.value.slice(end);
    ta.selectionStart = ta.selectionEnd = start + replacement.length;
    ta.focus(); this._updateWordCount();
  }
};

/* ============================================================
   23. JOBS MODULE
============================================================ */
const Jobs = {
  rendered: false, activeId: null,
  render() {
    this.rendered = true;
    this._initFilters();
    this._renderJobs(JOBS);
  },
  _initFilters() {
    if (this._filtersInit) return; this._filtersInit = true;
    el('jobSearch').addEventListener('input', () => this._filter());
    el('jobTypeFilter').addEventListener('change', () => this._filter());
    el('jobDomainFilter').addEventListener('change', () => this._filter());
  },
  _filter() {
    const q = el('jobSearch').value.toLowerCase();
    const type = el('jobTypeFilter').value;
    const domain = el('jobDomainFilter').value;
    const filtered = JOBS.filter(j => {
      if (q && !j.title.toLowerCase().includes(q) && !j.company.toLowerCase().includes(q) && !j.skills.join(',').toLowerCase().includes(q)) return false;
      if (type && j.type !== type) return false;
      if (domain && j.domain !== domain) return false;
      return true;
    });
    this._renderJobs(filtered);
  },
  _renderJobs(jobs) {
    if (!jobs.length) { el('jobsList').innerHTML = '<p style="color:var(--text-3);font-size:13px;padding:20px 0">No jobs match your filters.</p>'; return; }
    el('jobsList').innerHTML = jobs.map(j => {
      const typeTag = { fulltime:'Full-time', internship:'Internship', remote:'Remote', contract:'Contract' }[j.type] || j.type;
      const tagClass = j.type === 'remote' ? 'job-tag--remote' : j.type === 'internship' ? 'job-tag--intern' : '';
      const applied = !!STATE.jobsApplied?.[j.id];
      return `<div class="job-card ${j.id === this.activeId ? 'active' : ''}" data-jid="${j.id}">
        <div class="job-card-header">
          <div class="job-co-logo">${j.logo}</div>
          <div><div class="job-title">${escHtml(j.title)}</div><div class="job-company">${escHtml(j.company)}</div></div>
        </div>
        <div class="job-tags">
          <span class="job-tag ${tagClass}">${typeTag}</span>
          <span class="job-tag">${escHtml(j.domain)}</span>
          ${j.skills.slice(0, 2).map(s => `<span class="job-tag">${escHtml(s)}</span>`).join('')}
        </div>
        <div class="job-footer"><span style="color:var(--text-3);font-size:12px">📍 ${escHtml(j.location)}</span><span class="job-salary">${escHtml(j.salary)}</span></div>
        ${applied ? '<div style="font-size:11.5px;color:var(--easy);margin-top:8px;font-weight:600">✓ Applied</div>' : ''}
      </div>`;
    }).join('');
    qsa('.job-card').forEach(card => card.addEventListener('click', () => {
      this.activeId = card.dataset.jid;
      qsa('.job-card').forEach(c => c.classList.toggle('active', c === card));
      this._showDetail(card.dataset.jid);
    }));
  },
  _showDetail(jid) {
    const j = JOBS.find(j => j.id === jid);
    if (!j) return;
    const applied = !!STATE.jobsApplied?.[j.id];
    el('jobDetailPanel').innerHTML = `
      <div class="job-detail-title">${escHtml(j.title)}</div>
      <div class="job-detail-company">${j.logo} ${escHtml(j.company)} · ${escHtml(j.location)}</div>
      <div style="margin-bottom:14px"><span class="job-salary">${escHtml(j.salary)}</span></div>
      <div class="job-detail-body">
        <p>${escHtml(j.desc)}</p>
        <h4>Requirements</h4>
        <ul>${j.requirements.map(r => `<li>${escHtml(r)}</li>`).join('')}</ul>
        <h4>Key Skills</h4>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${j.skills.map(s => `<span class="job-tag">${escHtml(s)}</span>`).join('')}</div>
      </div>
      <button class="btn btn--primary job-apply-btn" id="applyBtn" ${applied ? 'disabled style="background:var(--easy)"' : ''}>${applied ? '✓ Already Applied' : 'Apply Now'}</button>`;
    if (!applied) {
      el('applyBtn').addEventListener('click', () => {
        if (!STATE.jobsApplied) STATE.jobsApplied = {};
        STATE.jobsApplied[j.id] = { appliedAt: Date.now() };
        saveState(); this._renderJobs(JOBS); this._showDetail(jid);
        Toast.show('success', `Applied to ${j.title} at ${j.company}! Good luck.`);
        Notifications.add('💼', 'Application submitted', `You applied for ${j.title} at ${j.company}`);
      });
    }
  }
};

/* ============================================================
   24. RESUME ANALYZER MODULE
============================================================ */
const ResumeAnalyzer = {
  init() {
    el('analyzeResumeBtn').addEventListener('click', () => this._analyze());
  },
  _analyze() {
    const text = el('resumeInput').value.trim();
    const role = el('resumeRoleSelect').value;
    if (text.length < 100) { Toast.show('error', 'Please paste more resume content for a meaningful analysis.'); return; }
    const roleKeywords = {
      sde:       ['algorithms','data structures','system design','java','python','c++','problem solving','oop','api','git'],
      frontend:  ['html','css','javascript','react','typescript','webpack','responsive','accessibility','performance'],
      backend:   ['api','rest','database','sql','node','python','java','microservices','docker','authentication'],
      fullstack: ['react','node','database','api','html','css','javascript','deployment','git','testing'],
      devops:    ['docker','kubernetes','ci/cd','terraform','aws','linux','monitoring','automation','pipeline'],
      ml:        ['python','tensorflow','pytorch','machine learning','deep learning','statistics','data','numpy','scikit']
    };
    const keywords = roleKeywords[role] || roleKeywords.sde;
    const lower = text.toLowerCase();
    const found = keywords.filter(k => lower.includes(k));
    const missing = keywords.filter(k => !lower.includes(k));
    const score = Math.round((found.length / keywords.length) * 100);
    const suggestions = [];
    if (score < 40) suggestions.push('Add more technical keywords relevant to the target role.');
    if (!lower.includes('project')) suggestions.push('Include specific project descriptions with measurable impact.');
    if (!lower.includes('github') && !lower.includes('linkedin')) suggestions.push('Add GitHub and LinkedIn profile links.');
    if (text.split('\n').length < 20) suggestions.push('Expand your resume — it seems too short for a strong ATS score.');
    if (!lower.match(/\d+%|\d+ years|\d+x/)) suggestions.push('Quantify your achievements (e.g. "improved performance by 30%").');
    suggestions.push('Tailor your summary section specifically to this role.');
    const circ = 283;
    const offset = circ - (score / 100) * circ;
    const scoreColor = score >= 70 ? 'var(--easy)' : score >= 40 ? 'var(--medium)' : 'var(--hard)';
    const label = score >= 70 ? 'Strong Match' : score >= 40 ? 'Partial Match' : 'Needs Work';
    el('resumeResultPanel').innerHTML = `
      <div class="resume-score-header">
        <div class="resume-score-ring-wrap">
          <svg class="resume-score-ring" viewBox="0 0 100 100">
            <circle class="resume-score-track" cx="50" cy="50" r="45"/>
            <circle class="resume-score-fill" cx="50" cy="50" r="45" style="stroke:${scoreColor};stroke-dashoffset:${offset};stroke-dasharray:${circ}" transform="rotate(-90 50 50)"/>
          </svg>
          <div class="resume-score-text">
            <div class="resume-score-val" style="color:${scoreColor}">${score}</div>
            <div class="resume-score-lbl">ATS Score</div>
          </div>
        </div>
        <div class="resume-score-info">
          <h3>${label}</h3>
          <p>${found.length} of ${keywords.length} key skills detected. ${missing.length} skill${missing.length !== 1 ? 's' : ''} missing.</p>
        </div>
      </div>
      <div class="resume-sections">
        <div class="resume-section-block">
          <h4>Keywords Found ✅</h4>
          <div class="resume-kw-list">${found.map(k => `<span class="resume-kw resume-kw--found">${escHtml(k)}</span>`).join('')}</div>
        </div>
        <div class="resume-section-block">
          <h4>Missing Keywords ❌</h4>
          <div class="resume-kw-list">${missing.map(k => `<span class="resume-kw resume-kw--missing">${escHtml(k)}</span>`).join('')}</div>
        </div>
        <div class="resume-section-block">
          <h4>Improvement Suggestions</h4>
          <ul class="resume-suggestions">${suggestions.map(s => `<li>${escHtml(s)}</li>`).join('')}</ul>
        </div>
      </div>`;
    Toast.show('success', `Analysis complete — ATS score: ${score}/100`);
  }
};

/* ============================================================
   25. ANALYTICS MODULE
============================================================ */
const Analytics = {
  rendered: false,
  render() {
    this.rendered = true;
    // Use 200ms + rAF to ensure the view is painted and canvases have dimensions
    setTimeout(() => requestAnimationFrame(() => this._drawCharts()), 200);
  },
  _drawCharts() {
    const COLORS = ['#10B981','#F59E0B','#EF4444','#8B5CF6'];
    const ACCENT = ['#4F46E5','#818CF8','#C7D2FE','#EEF2FF'];
    // Difficulty pie
    const diffData = [
      PROBLEMS.filter(p => p.difficulty === 'Easy' && STATE.solvedProblems[p.id]?.status === 'accepted').length,
      PROBLEMS.filter(p => p.difficulty === 'Medium' && STATE.solvedProblems[p.id]?.status === 'accepted').length,
      PROBLEMS.filter(p => p.difficulty === 'Hard' && STATE.solvedProblems[p.id]?.status === 'accepted').length
    ];
    Charts.pie(el('chartDifficulty'), ['Easy', 'Medium', 'Hard'], diffData, COLORS);
    // Category bar
    const cats = ['Arrays','Strings','DP','Graph','Trees'];
    const catData = cats.map(c => PROBLEMS.filter(p => p.category === c && STATE.solvedProblems[p.id]?.status === 'accepted').length);
    Charts.bar(el('chartCategory'), cats, catData, STATE.accent || '#4F46E5');
    // Activity line (last 14 days)
    const days = [], acts = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      days.push(d.toLocaleDateString([], { month:'short', day:'numeric' }));
      acts.push(STATE.activity[d.toISOString().slice(0,10)] || 0);
    }
    Charts.line(el('chartActivity'), days, [{ data: acts, color: STATE.accent || '#4F46E5' }]);
    // Skill radar
    const skills = ['DSA','Frontend','Backend','System Design','DBMS','OS'];
    const skillVals = skills.map((s, i) => {
      const relevant = { DSA:['Arrays','Graph','DP','Trees','Stack','Heap'], Frontend:['Strings'], Backend:['Hashing'], 'System Design':['Graphs'], DBMS:['Math'], OS:['Bit Manipulation'] }[s] || [];
      const total = PROBLEMS.filter(p => relevant.includes(p.category)).length || 10;
      const done = PROBLEMS.filter(p => relevant.includes(p.category) && STATE.solvedProblems[p.id]?.status === 'accepted').length;
      return Math.max(10, Math.round((done / total) * 100));
    });
    Charts.radar(el('chartRadar'), skills, skillVals, STATE.accent || '#4F46E5');
    // Contest performance bar
    const contestNames = CONTESTS.slice(-5).map(c => c.name.slice(0, 8));
    const contestScores = CONTESTS.slice(-5).map(() => Math.floor(Math.random() * 80 + 20));
    Charts.bar(el('chartContest'), contestNames, contestScores, COLORS[3]);
  }
};

/* ============================================================
   26. PROFILE MODULE
============================================================ */
const Profile = {
  rendered: false,
  render() {
    this.rendered = true;
    this._populateForm();
    this._renderBadges();
    this._updateCard();
    this._initForm();
    this._initPhotoUpload();
    this._initSkillTags();
  },
  _populateForm() {
    const p = STATE.profile || {};
    el('pfName').value = p.name || '';
    el('pfUsername').value = p.username || '';
    el('pfCollege').value = p.college || '';
    el('pfGrad').value = p.grad || '';
    el('pfLinkedIn').value = p.linkedin || '';
    el('pfGithub').value = p.github || '';
    el('profileNameInput').value = p.name || '';
  },
  _updateCard() {
    const p = STATE.profile || {};
    const initial = getInitial(p.name || STATE.user?.name);
    // Avatar
    const big = el('profileAvatarBig');
    if (p.photo) big.innerHTML = `<img src="${p.photo}" alt="">`;
    else { big.innerHTML = ''; big.textContent = initial; }
    el('profileRoleBadge').textContent = STATE.user?.role ? STATE.user.role.charAt(0).toUpperCase() + STATE.user.role.slice(1) : 'Candidate';
    // Level
    const lvl = calcLevel(STATE.stats.totalXP);
    const { cur, need } = xpForNextLevel(STATE.stats.totalXP);
    el('plbLevel').textContent = `Level ${lvl}`;
    el('plbXpFill').style.width = Math.round((cur / need) * 100) + '%';
    el('plbXpText').textContent = `${STATE.stats.totalXP} XP total · ${cur}/${need} to Level ${lvl + 1}`;
    // Mini stats
    el('psmSolved').textContent = STATE.stats.totalSolved;
    el('psmStreak').textContent = STATE.stats.streak;
    el('psmContest').textContent = STATE.stats.contestsEntered || 0;
    el('psmBadges').textContent = Gamification.earnedBadges().length;
  },
  _renderBadges() {
    const allBadges = Gamification.ALL_BADGES;
    const earned = Gamification.earnedBadges();
    el('badgesGrid').innerHTML = allBadges.map(b => {
      const isEarned = earned.includes(b.id);
      return `<div class="badge-item ${isEarned ? 'is-earned' : 'is-locked'}" title="${escHtml(b.name)}\n${escHtml(b.desc)}">
        <span class="badge-icon">${b.icon}</span>
        <span class="badge-name">${escHtml(b.name)}</span>
      </div>`;
    }).join('');
  },
  _initForm() {
    if (this._formInit) return; this._formInit = true;
    el('profileForm').addEventListener('submit', e => {
      e.preventDefault();
      STATE.profile.name = el('pfName').value.trim();
      STATE.profile.username = el('pfUsername').value.trim();
      STATE.profile.college = el('pfCollege').value.trim();
      STATE.profile.grad = el('pfGrad').value.trim();
      STATE.profile.linkedin = el('pfLinkedIn').value.trim();
      STATE.profile.github = el('pfGithub').value.trim();
      el('profileNameInput').value = STATE.profile.name;
      saveState(); updateUserUI(); this._updateCard();
      el('profileSaveIndicator').classList.add('visible');
      setTimeout(() => el('profileSaveIndicator').classList.remove('visible'), 1800);
      Toast.show('success', 'Profile saved!');
    });
    el('profileNameInput').addEventListener('change', () => {
      STATE.profile.name = el('profileNameInput').value.trim();
      el('pfName').value = STATE.profile.name;
      saveState(); updateUserUI();
    });
  },
  _initPhotoUpload() {
    if (this._photoInit) return; this._photoInit = true;
    el('profilePhotoInput').addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 1.5 * 1024 * 1024) { Toast.show('error', 'Image too large — use a photo under 1.5 MB.'); e.target.value = ''; return; }
      const reader = new FileReader();
      reader.onload = () => {
        STATE.profile.photo = reader.result;
        saveState(); this._updateCard(); updateUserUI();
        Toast.show('success', 'Photo updated!');
      };
      reader.readAsDataURL(file);
    });
  },
  _initSkillTags() {
    if (this._skillInit) return; this._skillInit = true;
    this._renderSkills();
    el('skillTagInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = el('skillTagInput').value.trim();
        if (v && !(STATE.profile.skills || []).includes(v)) {
          if (!STATE.profile.skills) STATE.profile.skills = [];
          STATE.profile.skills.push(v);
          saveState(); this._renderSkills();
        }
        el('skillTagInput').value = '';
      }
    });
  },
  _renderSkills() {
    el('skillsTagWrap').innerHTML = (STATE.profile.skills || []).map(s =>
      `<span class="skill-tag-pill">${escHtml(s)}<button class="tag-remove" data-skill="${escHtml(s)}">×</button></span>`
    ).join('');
    qsa('.tag-remove', el('skillsTagWrap')).forEach(btn => btn.addEventListener('click', () => {
      STATE.profile.skills = (STATE.profile.skills || []).filter(s => s !== btn.dataset.skill);
      saveState(); this._renderSkills();
    }));
  }
};

/* ============================================================
   27. SETTINGS MODULE
============================================================ */
const Settings = {
  rendered: false,
  render() {
    this.rendered = true;
    this._syncAll();
    if (this._init) return; this._init = true;
    qsa('.theme-pill').forEach(p => p.addEventListener('click', () => ThemeSystem.set(p.dataset.theme)));
    qsa('.accent-dot').forEach(d => d.addEventListener('click', () => { ThemeSystem._applyAccent(d.dataset.accent); saveState(); }));
    el('animToggle').addEventListener('change', () => {
      STATE.animations = el('animToggle').checked;
      document.documentElement.setAttribute('data-anim', STATE.animations ? 'on' : 'off');
      saveState();
    });
    el('fontSizeDec').addEventListener('click', () => this._adjustFontSize(-1));
    el('fontSizeInc').addEventListener('click', () => this._adjustFontSize(1));
    el('tabSizeSelect').addEventListener('change', () => { STATE.tabSize = parseInt(el('tabSizeSelect').value); saveState(); });
    el('autosaveToggle').addEventListener('change', () => { STATE.autosave = el('autosaveToggle').checked; saveState(); });
    el('notifContest').addEventListener('change', () => { STATE.notifContest = el('notifContest').checked; saveState(); });
    el('notifDaily').addEventListener('change', () => { STATE.notifDaily = el('notifDaily').checked; saveState(); });
    el('notifAchieve').addEventListener('change', () => { STATE.notifAchieve = el('notifAchieve').checked; saveState(); });
    el('exportBtn').addEventListener('click', () => this._export());
    el('importInput').addEventListener('change', e => this._import(e));
    el('resetBtn').addEventListener('click', async () => {
      const ok = await Modal.open('Reset all data?', 'Everything including your progress, notes, and profile will be permanently deleted.', 'Reset everything');
      if (ok) { Store.clearAll(); Toast.show('success', 'Data reset. Reloading…'); setTimeout(() => location.reload(), 900); }
    });
  },
  _syncAll() {
    el('animToggle').checked = STATE.animations !== false;
    el('fontSizeVal').textContent = (STATE.fontSize || 14) + 'px';
    el('tabSizeSelect').value = String(STATE.tabSize || 4);
    el('autosaveToggle').checked = STATE.autosave !== false;
    el('notifContest').checked = STATE.notifContest !== false;
    el('notifDaily').checked = STATE.notifDaily !== false;
    el('notifAchieve').checked = STATE.notifAchieve !== false;
    el('storageInfo').textContent = `~${Store.sizeKB()} KB stored across ${Object.keys(Store.all()).length} record(s) in this browser.`;
    qsa('.theme-pill').forEach(p => p.classList.toggle('active', p.dataset.theme === STATE.theme));
    qsa('.accent-dot').forEach(d => d.classList.toggle('active', d.dataset.accent === STATE.accent));
  },
  _adjustFontSize(delta) {
    STATE.fontSize = Math.max(11, Math.min(20, (STATE.fontSize || 14) + delta));
    el('fontSizeVal').textContent = STATE.fontSize + 'px';
    el('codeEditor').style.fontSize = STATE.fontSize + 'px';
    el('codeHighlight').style.fontSize = STATE.fontSize + 'px';
    saveState();
  },
  _export() {
    try {
      const blob = new Blob([JSON.stringify(Store.all(), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `codearena-backup-${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      Toast.show('success', 'Data exported successfully.');
    } catch(e) { Toast.show('error', 'Export failed.'); }
  },
  _import(e) {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(reader.result);
        const ok = await Modal.open('Import data?', 'This will overwrite all current data with the imported backup.', 'Import & overwrite');
        if (!ok) { e.target.value = ''; return; }
        Store.clearAll();
        for (const k in data) localStorage.setItem(NS + k, data[k]);
        Toast.show('success', 'Imported! Reloading…'); setTimeout(() => location.reload(), 900);
      } catch { Toast.show('error', 'Invalid backup file.'); e.target.value = ''; }
    };
    reader.readAsText(file);
  }
};

/* ============================================================
   28. COMMAND PALETTE
============================================================ */
const CMD_ITEMS = [
  { icon:'⌂',  title:'Dashboard',       sub:'Go to main dashboard',       action:() => Router.go('dashboard') },
  { icon:'📋', title:'Problems',         sub:'Browse all problems',         action:() => Router.go('problems') },
  { icon:'💻', title:'Code Editor',      sub:'Open the code editor',        action:() => Router.go('editor') },
  { icon:'🎯', title:'Interview Center', sub:'Practice interviews',         action:() => Router.go('interviews') },
  { icon:'🏆', title:'Contests',         sub:'View & join contests',        action:() => Router.go('contests') },
  { icon:'📊', title:'Leaderboard',      sub:'See global rankings',         action:() => Router.go('leaderboard') },
  { icon:'📚', title:'Learning Hub',     sub:'Browse learning paths',       action:() => Router.go('learning') },
  { icon:'📝', title:'My Notes',         sub:'Create and manage notes',     action:() => Router.go('notes') },
  { icon:'💼', title:'Job Board',        sub:'Browse job listings',         action:() => Router.go('jobs') },
  { icon:'📄', title:'Resume Analyzer',  sub:'Analyse your resume',         action:() => Router.go('resume') },
  { icon:'📈', title:'Analytics',        sub:'View your performance stats', action:() => Router.go('analytics') },
  { icon:'👤', title:'Profile',          sub:'Edit your profile',           action:() => Router.go('profile') },
  { icon:'⚙',  title:'Settings',         sub:'Platform preferences',        action:() => Router.go('settings') },
  { icon:'🌗', title:'Toggle Theme',     sub:'Switch light/dark mode',      action:() => ThemeSystem.set(ThemeSystem._resolved() === 'dark' ? 'light' : 'dark') },
  { icon:'🚪', title:'Sign out',         sub:'Log out of CodeArena Pro',    action:() => Auth.logout() }
];

const CommandPalette = {
  focused: -1,
  init() {
    document.addEventListener('keydown', e => {
      // Ctrl+K only opens palette when the main app is visible
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        if (!el('appWrap').hidden) { e.preventDefault(); this.toggle(); }
      }
      if (e.key === 'Escape') this.close();
      if (el('cmdOverlay').classList.contains('is-open')) {
        if (e.key === 'ArrowDown') { e.preventDefault(); this._moveFocus(1); }
        if (e.key === 'ArrowUp') { e.preventDefault(); this._moveFocus(-1); }
        if (e.key === 'Enter') this._selectFocused();
      }
    });
    el('cmdOverlay').addEventListener('click', e => { if (e.target === el('cmdOverlay')) this.close(); });    el('cmdInput').addEventListener('input', () => this._filter(el('cmdInput').value));
  },
  toggle() { el('cmdOverlay').classList.contains('is-open') ? this.close() : this.open(); },
  open() {
    el('cmdOverlay').classList.add('is-open');
    el('globalSearchOverlay').classList.remove('is-open');
    el('cmdInput').value = ''; this.focused = -1;
    this._render(CMD_ITEMS); setTimeout(() => el('cmdInput').focus(), 50);
  },
  close() { el('cmdOverlay').classList.remove('is-open'); },
  _filter(q) {
    const lower = q.toLowerCase();
    const filtered = CMD_ITEMS.filter(i => i.title.toLowerCase().includes(lower) || i.sub.toLowerCase().includes(lower));
    const problemMatches = q.length >= 2 ? PROBLEMS.filter(p => p.title.toLowerCase().includes(lower)).slice(0, 4) : [];
    this._render(filtered, problemMatches); this.focused = -1;
  },
  _render(items, problems = []) {
    let html = '';
    if (items.length) {
      html += '<div class="cmd-result-group-title">Actions & Pages</div>';
      html += items.map((item, i) =>
        `<div class="cmd-result-item" data-idx="${i}" role="button" tabindex="-1">
          <div class="cmd-result-icon">${item.icon}</div>
          <div class="cmd-result-text"><div class="cmd-result-title">${escHtml(item.title)}</div><div class="cmd-result-sub">${escHtml(item.sub)}</div></div>
        </div>`
      ).join('');
    }
    if (problems.length) {
      html += '<div class="cmd-result-group-title">Problems</div>';
      html += problems.map(p =>
        `<div class="cmd-result-item" data-pid="${p.id}" role="button" tabindex="-1">
          <div class="cmd-result-icon">💻</div>
          <div class="cmd-result-text"><div class="cmd-result-title">#${p.id} ${escHtml(p.title)}</div><div class="cmd-result-sub">${escHtml(p.difficulty)} · ${escHtml(p.category)}</div></div>
          <span class="diff-badge diff-badge--${p.difficulty.toLowerCase()}">${p.difficulty}</span>
        </div>`
      ).join('');
    }
    if (!html) html = '<div style="padding:20px;text-align:center;color:var(--text-3);font-size:13px">No results found.</div>';
    el('cmdResults').innerHTML = html;
    // Fix: attach click handlers using the actual item object from the passed items array
    // (not CMD_ITEMS index, which breaks when items is a filtered subset)
    qsa('.cmd-result-item[data-idx]', el('cmdResults')).forEach((el2, i) => {
      const item = items[i];
      el2.addEventListener('click', () => {
        if (item && item.action) item.action();
        this.close();
      });
    });
    qsa('.cmd-result-item[data-pid]', el('cmdResults')).forEach(el2 => el2.addEventListener('click', () => { STATE.currentProblemId = parseInt(el2.dataset.pid); Router.go('editor'); this.close(); }));
  },
  _moveFocus(dir) {
    const items = qsa('.cmd-result-item', el('cmdResults'));
    this.focused = Math.max(-1, Math.min(items.length - 1, this.focused + dir));
    items.forEach((item, i) => item.classList.toggle('is-focused', i === this.focused));
    if (this.focused >= 0) items[this.focused].scrollIntoView({ block:'nearest' });
  },
  _selectFocused() {
    const items = qsa('.cmd-result-item', el('cmdResults'));
    if (this.focused >= 0 && items[this.focused]) items[this.focused].click();
  }
};

/* ============================================================
   29. GLOBAL SEARCH
============================================================ */
const GlobalSearch = {
  init() {
    el('gsClose').addEventListener('click', () => this.close());
    el('globalSearchOverlay').addEventListener('click', e => { if (e.target === el('globalSearchOverlay')) this.close(); });
    el('gsInput').addEventListener('input', () => this._search(el('gsInput').value));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && el('globalSearchOverlay').classList.contains('is-open')) this.close();
    });
    const topbarSearchInput = el('globalSearchInput');
    if (topbarSearchInput) {
      topbarSearchInput.addEventListener('focus', () => { topbarSearchInput.blur(); this.open(); });
      topbarSearchInput.addEventListener('click', () => { this.open(); });
    }
    document.addEventListener('keydown', e => {
      if (e.key === '/' && el('appWrap') && !el('appWrap').hidden && !isTypingTarget(e.target)) {
        e.preventDefault(); this.open();
      }
    });
  },
  open() {
    el('globalSearchOverlay').classList.add('is-open');
    el('cmdOverlay').classList.remove('is-open');
    el('gsInput').value = '';
    setTimeout(() => el('gsInput').focus(), 50);
    this._search('');
  },
  close() { el('globalSearchOverlay').classList.remove('is-open'); },
  _search(q) {
    const lower = q.toLowerCase();
    let html = '';
    // Problems
    const probs = PROBLEMS.filter(p => !q || p.title.toLowerCase().includes(lower) || p.tags.join(',').toLowerCase().includes(lower)).slice(0, 5);
    if (probs.length) {
      html += '<div class="gs-group-title">Problems</div>';
      html += probs.map(p =>
        `<div class="gs-item" data-pid="${p.id}">
          <div class="gs-item-icon">💻</div>
          <div class="gs-item-text"><div class="gs-item-title">#${p.id} ${escHtml(p.title)}</div><div class="gs-item-sub">${escHtml(p.difficulty)} · ${escHtml(p.category)}</div></div>
          <span class="diff-badge diff-badge--${p.difficulty.toLowerCase()}">${p.difficulty}</span>
        </div>`
      ).join('');
    }
    // Notes
    const notes = (STATE.notes || []).filter(n => !q || n.title.toLowerCase().includes(lower) || n.body.toLowerCase().includes(lower)).slice(0, 3);
    if (notes.length) {
      html += '<div class="gs-group-title">Notes</div>';
      html += notes.map(n =>
        `<div class="gs-item" data-nid="${n.id}">
          <div class="gs-item-icon">📝</div>
          <div class="gs-item-text"><div class="gs-item-title">${escHtml(n.title || 'Untitled')}</div><div class="gs-item-sub">${escHtml((n.body || '').slice(0, 60))}</div></div>
        </div>`
      ).join('');
    }
    // Jobs
    const jobs = JOBS.filter(j => !q || j.title.toLowerCase().includes(lower) || j.company.toLowerCase().includes(lower)).slice(0, 3);
    if (jobs.length) {
      html += '<div class="gs-group-title">Jobs</div>';
      html += jobs.map(j =>
        `<div class="gs-item" data-jid="${j.id}">
          <div class="gs-item-icon">${j.logo}</div>
          <div class="gs-item-text"><div class="gs-item-title">${escHtml(j.title)}</div><div class="gs-item-sub">${escHtml(j.company)}</div></div>
        </div>`
      ).join('');
    }
    el('gsResults').innerHTML = html || '<div style="padding:24px;text-align:center;color:var(--text-3);font-size:13px">Start typing to search…</div>';
    qsa('.gs-item[data-pid]').forEach(item => item.addEventListener('click', () => { STATE.currentProblemId = parseInt(item.dataset.pid); Router.go('editor'); this.close(); }));
    qsa('.gs-item[data-nid]').forEach(item => item.addEventListener('click', () => { Router.go('notes'); setTimeout(() => Notes._openNote(item.dataset.nid), 300); this.close(); }));
    qsa('.gs-item[data-jid]').forEach(item => item.addEventListener('click', () => { Router.go('jobs'); setTimeout(() => Jobs._showDetail(item.dataset.jid), 300); this.close(); }));
  }
};

/* ============================================================
   30. GAMIFICATION
============================================================ */
const Gamification = {
  ALL_BADGES: [
    { id:'first_solve',  icon:'🎉', name:'First Blood',    desc:'Solve your first problem' },
    { id:'streak_3',     icon:'🔥', name:'On Fire',         desc:'3-day coding streak' },
    { id:'streak_7',     icon:'⚡', name:'Week Warrior',   desc:'7-day coding streak' },
    { id:'streak_30',    icon:'💎', name:'Diamond Coder',  desc:'30-day coding streak' },
    { id:'solved_10',    icon:'⭐', name:'Problem Solver', desc:'Solve 10 problems' },
    { id:'solved_50',    icon:'🏆', name:'Prolific Coder', desc:'Solve 50 problems' },
    { id:'hard_first',   icon:'🧠', name:'Hard Mode',      desc:'Solve a Hard problem' },
    { id:'interview_5',  icon:'🎯', name:'Interview Ready',desc:'Complete 5 interview sessions' },
    { id:'contest_1',    icon:'🏅', name:'Competitor',     desc:'Enter your first contest' },
    { id:'note_1',       icon:'📝', name:'Note Taker',     desc:'Create your first note' },
    { id:'xp_1000',      icon:'💫', name:'XP Milestone',   desc:'Earn 1000 XP' },
    { id:'xp_5000',      icon:'🌟', name:'XP Master',      desc:'Earn 5000 XP' }
  ],
  earnedBadges() {
    const earned = [];
    const s = STATE.stats;
    const solved = Object.values(STATE.solvedProblems);
    if (solved.length >= 1) earned.push('first_solve');
    if (s.streak >= 3) earned.push('streak_3');
    if (s.streak >= 7) earned.push('streak_7');
    if (s.streak >= 30) earned.push('streak_30');
    if (s.totalSolved >= 10) earned.push('solved_10');
    if (s.totalSolved >= 50) earned.push('solved_50');
    if (Object.keys(STATE.solvedProblems).some(pid => { const p = PROBLEMS.find(p => p.id === parseInt(pid)); return p?.difficulty === 'Hard' && STATE.solvedProblems[pid]?.status === 'accepted'; })) earned.push('hard_first');
    if ((STATE.ivHistory?.length || 0) >= 5) earned.push('interview_5');
    if ((STATE.stats.contestsEntered || 0) >= 1) earned.push('contest_1');
    if ((STATE.notes?.length || 0) >= 1) earned.push('note_1');
    if (s.totalXP >= 1000) earned.push('xp_1000');
    if (s.totalXP >= 5000) earned.push('xp_5000');
    return earned;
  },
  check() {
    const earned = this.earnedBadges();
    const prev = Store.get('earnedBadges', []);
    const newBadges = earned.filter(id => !prev.includes(id));
    if (newBadges.length) {
      Store.set('earnedBadges', earned);
      newBadges.forEach(id => {
        const badge = this.ALL_BADGES.find(b => b.id === id);
        if (badge && STATE.notifAchieve !== false) this._showPopup(badge);
      });
    }
  },
  _showPopup(badge) {
    const popup = el('achievementPopup');
    el('achIcon').textContent = badge.icon;
    el('achName').textContent = badge.name;
    popup.classList.add('is-open');
    popup.classList.remove('is-leaving');
    setTimeout(() => {
      popup.classList.add('is-leaving');
      setTimeout(() => popup.classList.remove('is-open', 'is-leaving'), 400);
    }, 3500);
  }
};

/* ============================================================
   31. NOTIFICATIONS
============================================================ */
const Notifications = {
  init() {
    el('notifBtn').addEventListener('click', e => {
      e.stopPropagation();
      const drawer = el('notifDrawer');
      const isOpen = drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open');
      if (!isOpen) this._render();
    });
    el('clearNotifs').addEventListener('click', () => {
      STATE.notifications = []; saveState(); this._render(); el('notifDot').hidden = true;
    });
    document.addEventListener('click', e => {
      if (!el('notifDrawer').contains(e.target) && e.target !== el('notifBtn')) {
        el('notifDrawer').classList.remove('is-open');
      }
    });
    // Seed initial notifications
    if (!STATE.notifications?.length) {
      STATE.notifications = [
        { icon:'🔔', title:'Welcome to CodeArena Pro!', sub:'Start by solving a problem or taking an interview.', ts: Date.now() - 60000 },
        { icon:'🏆', title:'Weekly Contest #42 starts in 2h', sub:'Register now to participate and earn XP.', ts: Date.now() - 120000 }
      ];
      el('notifDot').hidden = false;
    } else if (STATE.notifications.length > 0) {
      el('notifDot').hidden = false;
    }
  },
  add(icon, title, sub) {
    if (!STATE.notifications) STATE.notifications = [];
    STATE.notifications.unshift({ icon, title, sub, ts: Date.now() });
    saveState();
    el('notifDot').hidden = false;
    if (el('notifDrawer').classList.contains('is-open')) this._render();
  },
  _render() {
    if (!STATE.notifications?.length) { el('notifList').innerHTML = '<div class="notif-empty">No notifications.</div>'; return; }
    el('notifList').innerHTML = STATE.notifications.slice(0, 20).map(n =>
      `<div class="notif-item">
        <div class="notif-item-icon">${n.icon}</div>
        <div class="notif-item-text">
          <div class="notif-item-title">${escHtml(n.title)}</div>
          <div class="notif-item-sub">${escHtml(n.sub)}</div>
        </div>
      </div>`
    ).join('');
  }
};

/* ============================================================
   32. ARENA TICKER
============================================================ */
function initArenaTickerUpdates() {
  let online = 1248 + Math.floor(Math.random() * 200);
  let solved = 342 + Math.floor(Math.random() * 50);
  // Simulate live updates
  setInterval(() => {
    online += Math.floor(Math.random() * 10) - 4;
    solved += Math.floor(Math.random() * 2);
    el('tickerOnline').textContent = Math.max(800, online).toLocaleString();
    el('tickerSolved').textContent = solved.toLocaleString();
  }, 4000);
  el('tickerOnline').textContent = online.toLocaleString();
  el('tickerSolved').textContent = solved.toLocaleString();
  // Check if there's a live contest
  const live = CONTESTS.find(c => c.status === 'live');
  if (live) {
    el('tickerContestWrap').hidden = false;
    el('tickerContestName').textContent = live.name;
    const updateLive = () => { const remaining = (live.startTime + live.duration * 60000) - Date.now(); el('tickerContestTime').textContent = fmtCountdown(remaining); };
    updateLive(); setInterval(updateLive, 30000);
    el('liveContestBadge').hidden = false;
  }
  // Contest countdown updates
  setInterval(() => {
    const uc = el('upcomingContests');
    if (uc && Router.current === 'dashboard') Dashboard.render();
  }, 60000);
  // Streak logic — update on daily open
  const today = todayStr();
  if (STATE.stats.lastActiveDate && STATE.stats.lastActiveDate !== today) {
    const last = new Date(STATE.stats.lastActiveDate);
    const diff = Math.floor((new Date(today) - last) / 86400000);
    if (diff === 1) STATE.stats.streak++;
    else if (diff > 1) STATE.stats.streak = 1;
    STATE.stats.lastActiveDate = today;
    saveState();
  } else if (!STATE.stats.lastActiveDate) {
    STATE.stats.lastActiveDate = today;
    if (!STATE.stats.streak) STATE.stats.streak = 1;
    saveState();
  }
}

/* ============================================================
   33. INIT
============================================================ */
function launchApp() {
  el('appWrap').hidden = false;
  el('authWrap').hidden = true;
  el('onboardingWrap').hidden = true;

  initSidebar();
  Router.init();
  updateUserUI();
  initArenaTickerUpdates();
  Gamification.check();
  Notifications.init();

  // Show dashboard first
  qsa('.view').forEach(v => v.classList.remove('active'));
  el('view-dashboard').classList.add('active');
  qsa('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.nav === 'dashboard'));
  Dashboard.render();
}

function init() {
  loadState();
  Toast.init();
  Modal.init();
  ThemeSystem.init();
  CommandPalette.init();
  GlobalSearch.init();
  Editor.init();
  ResumeAnalyzer.init();

  runSplash(() => {
    if (STATE.user) {
      if (!STATE.onboarded) {
        el('authWrap').hidden = true;
        el('onboardingWrap').hidden = false;
        Onboarding.init();
      } else {
        launchApp();
      }
    } else {
      el('authWrap').hidden = false;
      el('authLogin').hidden = false;
      Auth.init();
    }
  });
}

// Add fullscreen CSS dynamically
const style = document.createElement('style');
style.textContent = `.editor--fullscreen { position:fixed !important; inset:0 !important; z-index:400; height:100vh !important; }`;
document.head.appendChild(style);

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();