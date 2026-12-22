// Everything the site says lives in this file. Edit here, then `npm run build`.

export const me = {
  name: 'Pratyush Nandan',
  email: 'pnandan23@outlook.com',
  phone: '+91 9916824726',
  github: 'https://github.com/pratyush-n',
  linkedin: 'https://www.linkedin.com/in/pratyush-nandan-aa01122a3',
  resume: './resume/Pratyush_Nandan_AI_Engineer_Resume.pdf',
  resumeLong: './resume/Pratyush_Nandan_AI_Engineer_2Page.pdf',
}

const gh = (repo: string) => `https://github.com/pratyush-n/${repo}`

export const repos = {
  specguard: gh('SpecGuard'),
  clause: gh('ClauseSentinel'),
  drift: gh('driftshield'),
  nisar: gh('nisar-farm-canopy'),
  edu: gh('education-should-be-free'),
}
export const eduSite = 'https://pratyush-n.github.io/education-should-be-free/'

// SpecGuard: same YOLO11n checkpoint, Tesla T4, 640 x 640
export const runtimes: [string, number][] = [
  ['PyTorch', 84.5],
  ['ONNX Runtime', 170.6],
  ['TensorRT FP32', 197.3],
  ['TensorRT FP16', 230.8],
  ['TensorRT INT8', 280.1],
]

// ClauseSentinel: Recall@1 on 127 CUAD queries, with p95 latency on a laptop CPU
export const ablation: [string, number, string][] = [
  ['Fixed chunks, vector search', 47.2, '15 ms'],
  ['Parent and child chunks', 68.5, '25 ms'],
  ['Plus keyword search, fused', 74.0, '43 ms'],
  ['Plus cross-encoder reranking', 78.7, '4.9 s'],
]

// The sample contract that ships with the ClauseSentinel repo
export const contract: [string, string][] = [
  ['2.1', 'Initial Term and Automatic Renewal. The Initial Term of this Agreement is twelve (12) months from the Effective Date. Thereafter, this Agreement shall automatically renew for successive twelve (12) month Renewal Terms unless either party provides written notice of non-renewal at least ninety (90) days prior to the end of the then-current term.'],
  ['3.2', "Product Improvement and AI Training. Notwithstanding Section 3.1, Vendor may use Customer Data, user prompts, and workflow outputs to train, fine-tune, and improve Vendor's generalized artificial intelligence and machine learning models across its customer base unless Customer purchases the Enterprise Privacy Add-On."],
  ['4.2', "Security Incident Notification. In the event Vendor confirms a Security Incident affecting unencrypted Customer Personal Data, Vendor will use commercially reasonable efforts to notify Customer within seven (7) business days following completion of Vendor's internal forensic investigation."],
]
export const quotes: [string, string][] = [
  ['A real quote', "Vendor may use Customer Data, user prompts, and workflow outputs to train, fine-tune, and improve Vendor's generalized artificial intelligence"],
  ['A doctored one', "notify Customer within two (2) business days following completion of Vendor's internal forensic investigation"],
  ['A made-up one', 'Vendor shall never train models on Customer Data without prior written consent'],
]

// DriftShield: replayed operating points at a 0.5% false-block budget
// [approved %, sent for an extra check %, blocked %, net savings in dollars, fraud share of the check queue %]
export const routing: [number, number, number, number, number][] = [
  [75.07, 24.63, 0.3, 2385817, 4.2],
  [84.29, 15.4, 0.3, 2316111, 5.8],
  [89.56, 10.14, 0.3, 2177388, 7.6],
  [91.66, 8.04, 0.3, 2099910, 8.9],
  [96.74, 2.96, 0.3, 1642445, 15.2],
  [97.09, 2.61, 0.3, 1562862, 15.9],
]
export const routingDefault = 2

// Canopy height: RMSE in metres against about 21,000 hidden GEDI laser shots, 25 m patches
export const canopy: [string, number][] = [
  ['This model', 2.69],
  ['NISAR radar alone', 3.35],
  ['Meta / WRI map, refitted here', 3.57],
  ['Meta / WRI map, as published', 4.2],
  ['Guessing the average', 4.76],
  ['GLAD forest height 2019', 5.95],
]

export const more: { name: string; what: string; result: string; url?: string; live?: string }[] = [
  { name: 'LOOM', what: 'A chip design for the Jane Street and Tiny Tapeout contest. Its four lanes can be programmed to speak UART, SPI, I2C, CAN or low-speed USB.', result: '27 of 27 model tests pass. Not yet manufactured', url: gh('loom-v2-asic') },
  { name: 'Rust trading platform', what: 'Research and paper trading for Indian stocks in 26,000 lines of Rust. Backtests can’t see the future, and they pay real taxes and brokerage.', result: '168 paper portfolios updated from 450 stock quotes in under 1 ms' },
  { name: 'RAGForge', what: 'Local retrieval toolkit with ten chunking strategies, graph retrieval and a self-correcting loop. No API keys.', result: '0.94 MRR on a 231-chunk test set, 42 tests', url: gh('Ragandchunk') },
  { name: 'Long context on a laptop', what: 'Quantized LLMs with 128K tokens of context on 10 GB of RAM and integrated graphics.', result: '6.45 tokens/s at 128K. Runs a 27B model without running out of memory' },
  { name: 'Annadhatha', what: 'A robot that sorts food waste into bioproducts, using YOLO, a vision-language model and an ESP32.', result: '95% less sorting time. First prize, Anveshana 2025' },
  { name: 'Drone route planner', what: 'Plans survey flights with a dueling DQN and compares them with A* and a genetic algorithm. A partner to the stitching above.', result: 'Runs as a desktop app' },
  { name: 'Cybershield', what: 'Chrome extension that finds personal data in text and images and masks it before it leaks.', result: '30% better precision than rules alone. Top 10 of 170 teams, SmashHack 2024' },
  { name: 'Architech', what: 'Edit a photo of a room by describing the change. Grounded-SAM finds it, Stable Diffusion repaints it.', result: 'Over 100 rooms edited' },
  { name: 'PageTrust', what: 'Chrome extension that scores a shop’s trustworthiness and points out dark patterns.', result: 'Flags false urgency, price anchoring and fake social proof' },
  { name: 'Resume Evidence API', what: 'Matches a resume to a job post and links every match to the line that supports it.', result: 'Async workers, immutable snapshots', url: gh('resume-evidence-api') },
  { name: 'Tidebreaker', what: 'A short film generated from Python scripts in Blender, sound design included.', result: 'Blender, Remotion, FFmpeg' },
  { name: '75 Hard', what: 'Public scoreboard and photo log for a 75-day challenge.', result: 'Next.js, Supabase, row-level security', url: gh('75_hard'), live: 'https://75hard-psi.vercel.app' },
]
export const jobs = [
  {
    where: 'Indian Institute of Science',
    role: 'Research intern, computer vision and remote sensing',
    when: 'May 2025 to now',
    did: [
      'Took a crop-tracking model on satellite imagery from 100 classes to 600, and from 68% accuracy to 98.89%.',
      'Rebuilt how labels are matched to fields with Hungarian cost matching, which cut labelling errors by 75%.',
      'Built models for soil moisture, tree height and crop disease from several satellites, checked with spatially buffered splits and placebo tests.',
      'Reworked training with class balancing and augmentation, which cut instability by 40% and doubled convergence speed.',
      'Screened 1,844 cloud-free scenes over 16 farms, and trained a land-cover model that labels each pixel as finely as it can with confidence, from 44 classes down to 4: 85.2% weighted accuracy on held-out field data.',
    ],
  },
  {
    where: 'Karnataka State Remote Sensing Applications Centre',
    role: 'Project intern, joint work with IISc',
    when: 'September to December 2025',
    did: ['Built the land-cover segmentation pipeline, pairing SLIC clustering with deep segmentation for cleaner edges between farms and city.'],
  },
  {
    where: 'Dr. Ambedkar Institute of Technology',
    role: 'B.E. in Computer Science and Business Systems, CGPA 8.3',
    when: '2022 to 2026',
    did: [],
  },
]

export const awards: [string, string][] = [
  ['First prize, Anveshana 2025', 'for Annadhatha, the food-waste robot.'],
  ['Top 10 of 170 teams, SmashHack 2024', 'for Cybershield, a Chrome extension that finds and masks personal data in text and images.'],
  ['Certificates', 'IBM and Coursera in data science and data analytics, Udemy in full-stack web development.'],
]

export const tools: [string, string][] = [
  ['Vision', 'PyTorch, OpenCV, YOLO, RT-DETR, SAM, TensorRT, OpenVINO, ONNX Runtime, GStreamer, quantization, pruning, distillation, DVC'],
  ['Language models', 'pgvector, BM25, cross-encoders, ColBERT, GraphRAG, Pydantic AI, llama.cpp, GGUF quantization'],
  ['Machine learning', 'scikit-learn, LightGBM, XGBoost, CatBoost, TensorFlow, TreeSHAP'],
  ['Serving and MLOps', 'FastAPI, Docker, MLflow, Optuna, MAPIE, Prometheus, GitHub Actions, AWS'],
  ['Data and maps', 'PostgreSQL, Redis, DuckDB, Polars, GDAL, Rasterio, COLMAP, PlanetScope, Sentinel, NISAR'],
  ['Languages', 'Python, SQL, C++, Rust, TypeScript, Verilog'],
]
