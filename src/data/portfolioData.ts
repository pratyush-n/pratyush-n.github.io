export type AstrolabeMode = 'astrolabe' | 'connectome' | 'orbital' | 'lattice'

export interface TelemetryMetric {
  value: string
  label: string
  detail: string
  accent: 'gold' | 'cyan' | 'mint' | 'coral'
}

export interface EvidenceAsset {
  src: string
  caption: string
  tag: string
}

export interface FlagshipProject {
  id: string
  code: string
  name: string
  subtitle: string
  domain: string
  artifactNode: string
  accentHex: string
  accentName: 'gold' | 'cyan' | 'mint' | 'coral'
  headlineMetric: { value: string; label: string }
  metrics: { value: string; label: string }[]
  summary: string
  architecture: string[]
  highlights: string[]
  stack: string[]
  githubUrl?: string
  liveUrl?: string
  visibility: 'public' | 'research' | 'private'
  evidence?: EvidenceAsset[]
}

export interface ArchiveProject {
  id: string
  name: string
  category: 'LLM & Agents' | 'Geospatial & CV' | 'MLOps & Quant' | 'Full-Stack & 3D'
  tagline: string
  impact: string
  stack: string[]
  githubUrl?: string
  liveUrl?: string
  badge?: string
  image?: string
}

export interface ExperienceItem {
  title: string
  organization: string
  location: string
  dates: string
  badge: string
  bullets1p: string[]
  bullets2p: string[]
}

export interface SkillDomain {
  id: string
  title: string
  shortLabel: string
  color: string
  summary: string
  items: string[]
}

export const PROFILE = {
  name: 'Pratyush Nandan',
  monogram: 'PN',
  headline: 'AI Engineer · LLM Systems, Agentic RAG, Production MLOps & Computer Vision',
  roleBadge: 'AI Engineer & IISc Research Intern',
  location: 'Bengaluru, India',
  email: 'pnandan23@outlook.com',
  phone: '+91 9916824726',
  githubHandle: 'pratyush-n',
  githubUrl: 'https://github.com/pratyush-n',
  linkedinUrl: 'https://www.linkedin.com/in/pratyush-nandan-aa01122a3',
  observatoryUrl: 'https://pratyush-n.github.io/education-should-be-free/',
  resume1pUrl: './resume/Pratyush_Nandan_AI_Engineer_Resume.pdf',
  resume2pUrl: './resume/Pratyush_Nandan_AI_Engineer_2Page.pdf',
  summary1p:
    'AI Engineer and IISc Research Intern delivering evaluated LLM, retrieval-augmented generation (RAG), MLOps, and computer vision systems end to end. Proven results include multi-agent RAG (78.7% Recall@1, 0.0% hallucinated citations on CUAD), sub-millisecond ONNX serving (0.083 ms p99, $2.34M replay savings on 1M applications), and 600-class satellite vision (98.89% accuracy).',
  summary2p:
    'AI Engineer and Research Intern at the Indian Institute of Science (IISc) delivering evaluated LLM, agentic RAG, MLOps, and computer vision systems end to end. Delivered a multi-agent contract-audit RAG platform (+31.5 percentage points Recall@1 on CUAD, 0.0% hallucinated citations), a zero-leakage fraud MLOps platform (0.083 ms p99 ONNX serving, $2.34M replay savings on 1M applications), a 42-test local GraphRAG framework, and 600-class temporal vision pipelines (98.89% accuracy).',
}

export const ASTROLABE_MODES: {
  id: AstrolabeMode
  label: string
  tag: string
  description: string
  accent: string
}[] = [
  {
    id: 'astrolabe',
    label: 'Astrolabe Core',
    tag: 'SYSTEMS OVERVIEW',
    description: 'Precision titanium-gold orbital gimbal framing applied AI, MLOps & vision.',
    accent: '#f5a623',
  },
  {
    id: 'connectome',
    label: 'Connectome Pulse',
    tag: 'NEUROFLY · 6,914 NEURONS',
    description: 'Synaptic spiking wave inspired by the Drosophila 250K-synapse flight controller.',
    accent: '#ff5d73',
  },
  {
    id: 'orbital',
    label: 'Orbital SAR Scan',
    tag: 'IISC · KSRSAC GEOAI',
    description: 'Multispectral PlanetScope, Sentinel & NISAR radar telemetry sweep.',
    accent: '#38e8ff',
  },
  {
    id: 'lattice',
    label: 'Conformal Lattice',
    tag: 'DRIFTSHIELD · 0.083 MS',
    description: 'High-frequency ONNX inference manifold & deterministic citation verification.',
    accent: '#34f5a8',
  },
]

export const HEADLINE_METRICS: TelemetryMetric[] = [
  {
    value: '0.0%',
    label: 'Hallucinated Citations',
    detail: '456 CUAD clauses audited',
    accent: 'mint',
  },
  {
    value: '0.083 ms',
    label: 'ONNX CPU p99 Latency',
    detail: '22,300 RPS · 8.6× faster',
    accent: 'cyan',
  },
  {
    value: '98.89%',
    label: '600-Class Satellite Vision',
    detail: 'IISc temporal crop tracking',
    accent: 'gold',
  },
  {
    value: '$2.34M',
    label: 'Fraud Replay Savings',
    detail: '1M NeurIPS BAF applications',
    accent: 'mint',
  },
  {
    value: '48×',
    label: 'Connectome Control Lift',
    detail: '6,914-neuron spiking net',
    accent: 'coral',
  },
  {
    value: '741 pp',
    label: 'Open Math & Physics PDFs',
    detail: '99 ch. · 16 live WebGL labs',
    accent: 'cyan',
  },
]

export const FLAGSHIP_PROJECTS: FlagshipProject[] = [
  {
    id: 'clausesentinel',
    code: 'SYS-01',
    name: 'ClauseSentinel',
    subtitle: 'Autonomous Multi-Agent Vendor Contract & Security Triage RAG Platform',
    domain: 'Agentic RAG & Legal AI',
    artifactNode: 'Artifact_LegalShield',
    accentHex: '#34f5a8',
    accentName: 'mint',
    headlineMetric: { value: '0.0%', label: 'Hallucinated Citations (456 Clauses)' },
    metrics: [
      { value: '78.7%', label: 'Recall@1 (+31.5pp)' },
      { value: '96.9%', label: 'Recall@5 on CUAD' },
      { value: '43 ms', label: 'p95 Hybrid Latency' },
      { value: '$0.05', label: 'Cost / Contract' },
    ],
    summary:
      'Six-service containerized email-to-redline legal triage engine combining layout-aware PDF/DOCX parsing, parent-child contextual chunking, hybrid pgvector + BM25 + RRF search, ONNX cross-encoder reranking, Pydantic AI multi-agent auditing, and a React HITL workspace.',
    architecture: [
      'Layout-Aware Intake (ARQ + Redis)',
      'Parent-Child Contextual Chunks',
      'pgvector HNSW + BM25 + RRF (k=60)',
      'ONNX Cross-Encoder Rerank → Top-5',
      'Deterministic Exact + RapidFuzz Citation Guard',
    ],
    highlights: [
      'Benchmarked on 127 lawyer-annotated CUAD queries across 30 SEC contracts, raising Recall@1 from 47.2% to 78.7%, MRR@10 to 85.8%, and nDCG@5 to 88.4% gated in GitHub Actions CI.',
      'Deterministic exact & fuzzy verbatim alignment guardrail with auto-retry and confidence-gated human escalation eliminated hallucinations from 25.0% down to 0.0% across 456 clauses.',
      'Full split-screen React + TypeScript HITL workspace showing verbatim evidence highlights, retrieval provenance scores, and editable redline drafts.',
    ],
    stack: [
      'FastAPI',
      'Pydantic AI',
      'PostgreSQL',
      'pgvector',
      'BM25',
      'ONNX Cross-Encoder',
      'Redis / ARQ',
      'React',
      'TypeScript',
      'Docker',
    ],
    githubUrl: 'https://github.com/pratyush-n/ClauseSentinel',
    visibility: 'public',
    evidence: [
      {
        src: './evidence/clause_evidence.webp',
        caption: 'Split-screen HITL Evidence Workspace with deterministic VERIFIED EXACT 100% citation guard & provenance scores.',
        tag: 'LIVE UI',
      },
      {
        src: './evidence/clause_benchmarks.webp',
        caption: 'CUAD v1 RAG ablation telemetry comparing Dense, Hybrid RRF, and Cross-Encoder reranking stages.',
        tag: 'BENCHMARKS',
      },
    ],
  },
  {
    id: 'driftshield',
    code: 'SYS-02',
    name: 'DriftShield',
    subtitle: 'Temporal Fraud Decisioning, Conformal 3-Way Triage & Drift-Replay MLOps Engine',
    domain: 'Production MLOps & Conformal ML',
    artifactNode: 'Artifact_DriftManifold',
    accentHex: '#38e8ff',
    accentName: 'cyan',
    headlineMetric: { value: '0.083 ms', label: 'p99 ONNX CPU Serving (22.3K RPS)' },
    metrics: [
      { value: '$2.34M', label: 'Net Replay Savings' },
      { value: '0.001', label: 'ECE (from 0.533)' },
      { value: '0.18%', label: 'False Block Rate' },
      { value: '+$95K', label: 'Auto-Retrain ROI' },
    ],
    summary:
      'Zero-leakage, CPU-first production fraud decisioning platform evaluated on 1,000,000 real NeurIPS 2022 Bank Account Fraud applications. Replaces brittle binary cutoffs with MAPIE conformal 3-way routing, closed-loop PSI auto-retraining, and sub-millisecond ONNX serving.',
    architecture: [
      'DuckDB & Polars PIT SQL (1 PRECEDING)',
      '135-Trial Walk-Forward Optuna + MLflow',
      'Isotonic + MAPIE Conformal 3-Way Routing',
      '12-Week PSI / TreeSHAP Drift Replay',
      '175 KB ONNX + FastAPI + Redis + Prometheus',
    ],
    highlights: [
      'Automated future-mutation tests guarantee 0.000000 point-in-time leakage across strict chronological train → calibration → replay splits.',
      'MAPIE conformal 3-way routing (AUTO_APPROVE / STEP_UP_2FA / AUTO_BLOCK) cut calibration error from 0.533 to 0.001 and lifted net savings from $883K to $2.34M (+$95K from 4 drift-triggered retrains under 1-week label delay) at 0.18% false blocks.',
      'Deployed a 175 KB ONNX model (5.36e-7 max parity diff, 0.083 ms p99, 22,300 RPS, 8.6× faster) with FastAPI, Redis velocity store, SQLite audit ledger, Prometheus monitoring, Fraud Ops Console, and TreeSHAP reason codes.',
    ],
    stack: [
      'LightGBM',
      'XGBoost',
      'CatBoost',
      'DuckDB',
      'Polars',
      'MAPIE',
      'Optuna',
      'MLflow',
      'ONNX Runtime',
      'TreeSHAP',
      'FastAPI',
      'Redis',
      'Prometheus',
    ],
    githubUrl: 'https://github.com/pratyush-n/driftshield',
    visibility: 'public',
    evidence: [
      {
        src: './evidence/drift_frontier.webp',
        caption: 'Asymmetric financial cost-savings frontier comparing binary cutoffs vs. MAPIE conformal 3-way risk routing.',
        tag: 'CONFORMAL ROI',
      },
      {
        src: './evidence/drift_psi.webp',
        caption: '12-week closed-loop PSI & TreeSHAP rank-shift drift replay showing automated retraining recovery.',
        tag: 'DRIFT REPLAY',
      },
    ],
  },
  {
    id: 'geospatial-iisc',
    code: 'SYS-03',
    name: 'IISc & KSRSAC GeoAI',
    subtitle: 'Multi-Sensor Satellite Vision, SAR Radar Fusion & 600-Class Temporal Crop Intelligence',
    domain: 'Geospatial AI & Remote Sensing',
    artifactNode: 'Artifact_OrbitalSat',
    accentHex: '#f5a623',
    accentName: 'gold',
    headlineMetric: { value: '98.89%', label: '600-Class Temporal Vision Accuracy' },
    metrics: [
      { value: '99%', label: 'KSRSAC Land-Cover' },
      { value: '1,844', label: 'Cloud-Free Scenes' },
      { value: '−75%', label: 'Label Error (Hungarian)' },
      { value: '220', label: 'GeoTIFF Products' },
    ],
    summary:
      'Production remote-sensing AI research delivered at the Indian Institute of Science (IISc) and Karnataka State Remote Sensing Applications Centre (KSRSAC), fusing PlanetScope 8-band optical, Sentinel-1/2, and NISAR L-band SAR radar.',
    architecture: [
      'PlanetScope 8-Band + Sentinel + NISAR SAR',
      'Hungarian Cost-Matching Label Association',
      'SLIC Object-Based Clustering + Deep Seg',
      'Spatially Buffered CV & Placebo Audits',
      '47-Week Multi-Farm Unified Phenology Grid',
    ],
    highlights: [
      'Scaled temporal crop-tracking models from 100 to 600 classes, lifting accuracy from 68% to 98.89% while cutting label association errors 75% via Hungarian cost matching.',
      'Joint KSRSAC–IISc pipeline fused object-aware SLIC K-Means clustering with deep semantic segmentation to reach 99% land-cover accuracy with sharp agricultural & urban boundaries.',
      'Built spatially cross-validated models for soil moisture (80%), NISAR+optical tree height (75%), crop disease (95%), and 44-class hierarchical land cover (85.2% weighted accuracy).',
    ],
    stack: [
      'PyTorch',
      'GDAL',
      'Rasterio',
      'GeoPandas',
      'PlanetScope 8-Band',
      'NISAR L-Band SAR',
      'Sentinel-1/2',
      'OpenCV',
      'SLIC OBIA',
      'scikit-learn',
    ],
    visibility: 'research',
    evidence: [
      {
        src: './evidence/ksrsac_obia.webp',
        caption: 'Object-Based Image Analysis (OBIA) pairing SLIC superpixels with deep semantic segmentation for crisp boundaries.',
        tag: 'KSRSAC / IISC',
      },
      {
        src: './evidence/ksrsac_spectral.webp',
        caption: 'Multi-band hyperspectral & temporal phenology cube modeling across 1,844 screened satellite scenes.',
        tag: 'SPECTRAL CUBE',
      },
    ],
  },
  {
    id: 'neurofly',
    code: 'SYS-04',
    name: 'NeuroFly Connectome',
    subtitle: 'Biologically Constrained 6,914-Neuron Drosophila Spiking Neural Network Controller',
    domain: 'Computational Neuroscience & SNN',
    artifactNode: 'Artifact_Connectome',
    accentHex: '#ff5d73',
    accentName: 'coral',
    headlineMetric: { value: '48×', label: 'Held-Out Flight Control Lift (0.12 → 5.75)' },
    metrics: [
      { value: '6,914', label: 'Connectome Neurons' },
      { value: '250K', label: 'Biological Synapses' },
      { value: '300+', label: 'Evolution Generations' },
      { value: '3.55×', label: 'Over Shuffled Controls' },
    ],
    summary:
      'Extracted a vision-to-flight subgraph directly from the male Drosophila CNS connectome with neurotransmitter-derived excitatory/inhibitory sign constraints—freezing real biological wiring so only the linear motor readout learns.',
    architecture: [
      'Male CNS Connectome Feather Extraction',
      'Neurotransmitter Dale Sign Constraints',
      'Leaky Integrate-and-Fire (LIF) Reservoir',
      'Behavioral Cloning Warm-Start',
      '300+ Gen Evolution Strategies + Shuffled Controls',
    ],
    highlights: [
      'Demonstrates genuine structural computational capacity in frozen biological connectome topology: real wiring achieved 5.75 held-out control score versus 1.62 for degree-matched shuffled controls.',
      'Upgraded rate-based dynamics to leaky integrate-and-fire spiking neurons with refractory dynamics and sparse synaptic propagation in pure vectorized NumPy.',
      'Built custom real-time telemetry visualizer & recording suite to audit spiking population activity and descending neuron firing patterns during closed-loop flight.',
    ],
    stack: [
      'Python',
      'NumPy',
      'Spiking Neural Networks',
      'LIF Dynamics',
      'Reservoir Computing',
      'Evolution Strategies',
      'Connectome Graph Data',
    ],
    visibility: 'research',
  },
  {
    id: 'ragforge',
    code: 'SYS-05',
    name: 'RAGForge',
    subtitle: 'Zero-API-Key Local RAG, Knowledge-Graph RAG & 30-Metric Evaluation Suite',
    domain: 'Retrieval & Evaluation Infrastructure',
    artifactNode: 'Artifact_GraphCrystal',
    accentHex: '#f5a623',
    accentName: 'gold',
    headlineMetric: { value: '0.94 MRR', label: '1.00 Recall@3 · 1.00 Faithfulness' },
    metrics: [
      { value: '10', label: 'Chunking Strategies' },
      { value: '30+', label: 'Eval Metrics' },
      { value: '42', label: 'Passing Pytest Suites' },
      { value: '100%', label: 'Local CPU Execution' },
    ],
    summary:
      'End-to-end local RAG research and benchmarking platform uniting 10 adaptive chunkers, dense + BM25 + ColBERT MaxSim + MMR retrieval, NetworkX Knowledge-Graph RAG, and an agentic self-correcting loop with zero cloud API keys.',
    architecture: [
      '10 Structure-Aware Chunking Strategies',
      'Dense + BM25 + ColBERT MaxSim + MMR',
      'NetworkX Entity-Relation GraphRAG',
      'Plan → Retrieve → Grade → Rewrite → Abstain',
      '30-Metric Non-Circular Eval + FastAPI/Streamlit',
    ],
    highlights: [
      'Evaluates retrieval, faithfulness, multi-hop reasoning, conflict detection, provenance, abstention, and LLM-as-a-judge on a non-circular 231-chunk Wikipedia gold corpus.',
      'Runs completely offline on laptop CPU using Qwen2.5-0.5B, sentence-transformers, ChromaDB, and rank-bm25 behind both FastAPI REST endpoints and Streamlit benchmarking dashboards.',
      '42 automated pytest suites verify chunking invariants, graph extraction, abstention boundaries, and retrieval regressions.',
    ],
    stack: [
      'Python',
      'Qwen2.5',
      'sentence-transformers',
      'ChromaDB',
      'rank-bm25',
      'NetworkX',
      'ColBERT MaxSim',
      'FastAPI',
      'Streamlit',
      'pytest',
    ],
    githubUrl: 'https://github.com/pratyush-n/Ragandchunk',
    visibility: 'public',
  },
  {
    id: 'observatory',
    code: 'SYS-06',
    name: 'Education Should Be Free',
    subtitle: 'Zero-to-PhD 741-Page Mathematics & Physics Encyclopedia + 3D WebGL Observatory',
    domain: 'Open Science & Interactive WebGL',
    artifactNode: 'Artifact_Observatory',
    accentHex: '#38e8ff',
    accentName: 'cyan',
    headlineMetric: { value: '741 Pages', label: '99 Chapters · 23,603 KaTeX Equations' },
    metrics: [
      { value: '334 pp', label: 'Mathematics (36 ch.)' },
      { value: '407 pp', label: 'Physics (63 ch.)' },
      { value: '16', label: 'Interactive Labs' },
      { value: '100%', label: 'Free & Open Forever' },
    ],
    summary:
      'Open-access scientific publishing platform authored and engineered from scratch: proof-driven Mathematics and Physics encyclopedias from foundations to General Relativity, QFT, and Stochastic Calculus, paired with a live 3D WebGL Observatory.',
    architecture: [
      'LaTeX / Automated Build Pipeline',
      '23,603 CI-Validated KaTeX Expressions',
      'Three.js 3D Interactive Observatory',
      '16 Live Browser Physics & Math Labs',
      'Zero-Paywall GitHub Pages Deployment',
    ],
    highlights: [
      'Compiles 36 Mathematics chapters (334-page PDF) and 63 Physics chapters (407-page PDF) with automated CI verification across all 23,603 mathematical equations.',
      'Includes 16 interactive browser laboratories for visual intuition across linear algebra, probability, differential equations, quantum mechanics, and relativity.',
      'Deployed live on GitHub Pages for students and self-taught engineers worldwide.',
    ],
    stack: ['Three.js', 'WebGL', 'KaTeX', 'LaTeX', 'Python', 'JavaScript', 'GitHub Actions', 'GitHub Pages'],
    githubUrl: 'https://github.com/pratyush-n/education-should-be-free',
    liveUrl: 'https://pratyush-n.github.io/education-should-be-free/',
    visibility: 'public',
  },
]

export const ARCHIVE_PROJECTS: ArchiveProject[] = [
  {
    id: 'krishi-sathi',
    name: 'Krishi-Sathi',
    category: 'Geospatial & CV',
    tagline: 'Satellite-to-field precision agriculture platform built for the AMD Pervasive AI Contest.',
    impact: 'Sentinel-2 STAC + Open-Meteo + PyTorch-to-ONNX Ryzen AI NPU + 5-language farmer nudges + Three.js 3D globe.',
    stack: ['Python', 'Flask', 'ONNX', 'Three.js', 'Leaflet', 'Sentinel-2'],
    githubUrl: 'https://github.com/pratyush-n/krishi-sathi',
    badge: 'AMD Pervasive AI',
  },
  {
    id: 'local-llm',
    name: 'Local LLM 256K & 1.75-bit Quantization Lab',
    category: 'LLM & Agents',
    tagline: 'Sustained 128K–256K context & Qwen 27B (IQ1_S) on a constrained 10 GB RAM + Vega 8 laptop.',
    impact: '6.45 tok/s at 128K and 4.32 tok/s at 256K on Spark-4B with Vulkan offload, KV-cache quantization & zero OOMs.',
    stack: ['llama.cpp', 'GGUF', 'Vulkan', 'KV-Cache Quant', 'OpenAI API'],
    badge: 'Edge Inference',
  },
  {
    id: 'drone-photogrammetry',
    name: 'Drone SfM Orthomosaic & Dueling DQN Planner',
    category: 'Geospatial & CV',
    tagline: 'Resumable COLMAP structure-from-motion pipeline paired with a Deep RL coverage policy.',
    impact: 'Registered 328/335 images (97.9%) at 0.314 px error into a 46.45 MP (7 cm) orthomosaic (SSIM 0.856 vs. ODM).',
    stack: ['COLMAP', 'OpenCV', 'PyTorch DQN', 'Flask', 'Shapely', 'Rasterio'],
    badge: '3D Vision + RL',
  },
  {
    id: 'annadhatha',
    name: 'ANNADHATHA & ARCHITECH',
    category: 'Geospatial & CV',
    tagline: 'Autonomous food-waste-to-bioproducts robotics (1st Prize ANVESHANA 2025) & prompt room editor.',
    impact: 'Cut manual sorting time 95% at 98% repeatability (YOLO + VLM + ESP32); Grounded-SAM + SD edited 100+ rooms.',
    stack: ['YOLO', 'VLM', 'Grounded-SAM', 'Stable Diffusion', 'ESP32', 'React'],
    badge: '1st Prize ANVESHANA 2025',
  },
  {
    id: 'stock-test',
    name: 'NSE Quant ML & Event-Driven Backtester',
    category: 'MLOps & Quant',
    tagline: 'Strict t → t+1 no-lookahead quantitative research engine, 73 strategies, and paper trading console.',
    impact: 'Purged walk-forward LightGBM CV, transaction-cost sensitivity, 1,214 passing checks & FastAPI dashboard.',
    stack: ['Python', 'LightGBM', 'FastAPI', 'SQLite', 'Walk-Forward CV', 'pytest'],
    badge: '1,214 Checks',
  },
  {
    id: 'pagetrust',
    name: 'PageTrust Dark-Pattern & Trust Analyzer',
    category: 'LLM & Agents',
    tagline: 'Manifest V3 Chrome extension + FastAPI service scoring website trustworthiness in real time.',
    impact: '10 chunked LLM policy assessments + 0–100% trust score + urgency, price-anchoring & social-proof detectors.',
    stack: ['FastAPI', 'Groq LLMs', 'Selenium', 'Chrome MV3', 'JavaScript'],
    badge: 'Chrome Extension',
  },
  {
    id: 'resume-evidence-api',
    name: 'Resume Evidence API',
    category: 'MLOps & Quant',
    tagline: 'Deterministic evidence-linked job skill matcher with immutable snapshots & async workers.',
    impact: 'SQLite WAL persistence, boundary-aware skill aliasing, Celery + Redis queues, Dockerized with Pytest CI.',
    stack: ['FastAPI', 'Celery', 'Redis', 'SQLite WAL', 'Docker', 'pytest'],
    githubUrl: 'https://github.com/pratyush-n/resume-evidence-api',
    badge: 'Async Backend',
  },
  {
    id: 'tidebreaker',
    name: 'Tidebreaker — Automated Blender 5.3 Cinematics',
    category: 'Full-Stack & 3D',
    tagline: 'End-to-end procedural 3D ocean cinematic rendered in Blender 5.3 EEVEE Next with automated Foley.',
    impact: 'Python-scripted ocean modifier, AgX compositor, Remotion overlays & custom spatial audio mix.',
    stack: ['Blender 5.3', 'EEVEE Next', 'Python bpy', 'Remotion', 'FFmpeg'],
    badge: '3D Cinematics',
    image: './evidence/pacific_tidebreaker.webp',
  },
  {
    id: '75-hard',
    name: '75 Hard Accountability Tracker',
    category: 'Full-Stack & 3D',
    tagline: 'Public 75-day discipline scoreboard & media proof gallery with server-verified auth.',
    impact: 'Next.js 14 App Router, Supabase Auth + Postgres RLS policies, and browser-side 1600px image optimization.',
    stack: ['Next.js 14', 'TypeScript', 'Tailwind CSS', 'Supabase', 'Postgres RLS'],
    githubUrl: 'https://github.com/pratyush-n/75_hard',
    liveUrl: 'https://75hard-psi.vercel.app',
    badge: 'Live App',
  },
]

export const SKILL_DOMAINS: SkillDomain[] = [
  {
    id: 'llm',
    title: 'LLM & Agentic AI',
    shortLabel: 'LLM / RAG',
    color: '#34f5a8',
    summary: 'Deterministic retrieval, multi-agent auditing, guardrails, and quantized local inference.',
    items: [
      'Agentic RAG',
      'Parent-Child Chunking',
      'pgvector + BM25 + RRF',
      'Cross-Encoder Reranking',
      'GraphRAG',
      'ColBERT MaxSim',
      'Pydantic AI',
      'Citation Guardrails',
      'LLM-as-a-Judge',
      'GGUF / llama.cpp',
      'Vulkan Offload',
    ],
  },
  {
    id: 'ml',
    title: 'ML & Deep Learning',
    shortLabel: 'ML / DL',
    color: '#ff5d73',
    summary: 'Gradient boosting, computer vision, generative editing, deep RL, and spiking networks.',
    items: [
      'PyTorch',
      'TensorFlow',
      'LightGBM',
      'XGBoost',
      'CatBoost',
      'Transformers',
      'BGE Embeddings',
      'YOLO',
      'Grounded-SAM',
      'Stable Diffusion',
      'Dueling DQN',
      'Spiking Neural Nets',
    ],
  },
  {
    id: 'mlops',
    title: 'MLOps & Sub-ms Serving',
    shortLabel: 'MLOPS',
    color: '#38e8ff',
    summary: 'Zero-leakage validation, conformal routing, drift monitoring, and high-throughput ONNX APIs.',
    items: [
      'FastAPI',
      'ONNX Runtime',
      'Docker & Compose',
      'MLflow',
      'Optuna',
      'MAPIE Conformal',
      'Isotonic Calibration',
      'PSI / KS Drift',
      'TreeSHAP',
      'Walk-Forward CV',
      'Prometheus',
      'GitHub Actions CI',
    ],
  },
  {
    id: 'geo',
    title: 'Geospatial & 3D Vision',
    shortLabel: 'GEOAI / 3D',
    color: '#f5a623',
    summary: 'Multi-sensor satellite fusion, SAR radar, drone SfM photogrammetry, and WebGL/Blender 3D.',
    items: [
      'PlanetScope 8-Band',
      'Sentinel-1/2',
      'NISAR L-Band SAR',
      'GDAL & Rasterio',
      'GeoPandas',
      'COLMAP SfM',
      'OpenCV',
      'SLIC OBIA',
      'Three.js / WebGL',
      'Blender 5.3 bpy',
    ],
  },
  {
    id: 'fullstack',
    title: 'Languages, Data & Full-Stack',
    shortLabel: 'SYSTEMS',
    color: '#a78bfa',
    summary: 'High-performance analytical stores, async queues, and polished operator interfaces.',
    items: [
      'Python',
      'TypeScript',
      'SQL',
      'C++',
      'PostgreSQL',
      'DuckDB & Polars',
      'Redis & ARQ / Celery',
      'ChromaDB',
      'React & Next.js',
      'AWS (EC2, S3, Lambda)',
      'Linux',
    ],
  },
]

export const EXPERIENCE: ExperienceItem[] = [
  {
    title: 'Research Intern — AI, Computer Vision & Remote Sensing',
    organization: 'Indian Institute of Science (IISc)',
    location: 'Bengaluru',
    dates: 'May 2025 – Present',
    badge: 'CURRENT RESEARCH',
    bullets1p: [
      'Scaled temporal crop-tracking models on high-resolution satellite imagery from 100 to 600 classes, lifting accuracy from 68% to 98.89%; redesigned label association with Hungarian cost matching, cutting labeling errors by 75%.',
      'Optimized class-balanced, augmented PyTorch and scikit-learn training pipelines, reducing training instability by 40% and doubling convergence speed.',
      'Developed spatially cross-validated models for soil moisture (80%), tree height (75% fusing PlanetScope, Sentinel, and NISAR radar), and crop disease (95%) with probability calibration and placebo checks.',
      'Delivered multi-sensor pipelines processing 1,844 cloud-screened scenes across 16 farms on a unified weekly grid, plus a 44-class hierarchical land-cover model (85.2% weighted accuracy across 220 GeoTIFF products).',
    ],
    bullets2p: [
      'Scaled temporal crop-tracking models on high-resolution satellite imagery from 100 to 600 classes, lifting classification accuracy from 68% to 98.89%; redesigned label association with Hungarian cost matching, reducing labeling errors by 75%.',
      'Optimized class-balanced, augmented PyTorch and scikit-learn training pipelines, cutting training instability by 40% and doubling convergence speed.',
      'Developed satellite AI models for soil moisture (80%), tree height (75% fusing PlanetScope, Sentinel, and NISAR radar), and crop disease detection (95%), validated under spatially buffered splits, calibration, and placebo checks.',
      'Delivered multi-farm phenology and land-cover pipelines: screened 1,844 cloud-free 8-band scenes across 16 farms into 47 weekly bins and trained a 44-class hierarchical land-cover classifier (85.2% weighted accuracy across 220 GeoTIFFs).',
    ],
  },
  {
    title: 'Project Intern — Computer Vision & Geospatial AI',
    organization: 'Karnataka State Remote Sensing Applications Centre (KSRSAC, IISc Collaboration)',
    location: 'Bengaluru',
    dates: 'Sep 2025 – Dec 2025',
    badge: 'JOINT IISC COLLABORATION',
    bullets1p: [
      'Created the joint KSRSAC and IISc land-cover segmentation pipeline pairing object-aware SLIC K-Means clustering with deep semantic segmentation, achieving 99% classification accuracy and sharper urban and agricultural boundaries.',
    ],
    bullets2p: [
      'Created an end-to-end land-cover segmentation pipeline for the joint KSRSAC and IISc collaboration pairing object-aware SLIC K-Means clustering with deep semantic segmentation, achieving 99% classification accuracy and sharper urban and agricultural boundaries.',
    ],
  },
]

export const EDUCATION = {
  degree: 'Bachelor of Engineering (B.E.) in Computer Science & Business Systems',
  school: 'Dr. Ambedkar Institute of Technology',
  location: 'Bengaluru, India',
  dates: '2022 – 2026',
  gpa: 'CGPA: 8.3 / 10',
  schooling: 'AECS MMPS (CBSE) — Class XII: 86.2% (PCMC) · Class X: 78.67%',
}

export const HONORS = [
  {
    title: '1st Prize — ANVESHANA 2025',
    detail: 'Won first place for ANNADHATHA: autonomous YOLO, vision-language agent, and ESP32 waste-to-bioproducts robotics pipeline (95% faster sorting, 98% repeatability).',
    tag: '1ST PLACE',
  },
  {
    title: 'Top 10 of 170 Teams — SmashHack 2024',
    detail: 'Created CYBERSHIELD, an automated text & image PII detection and masking Chrome extension (+30% precision over rule-based baseline).',
    tag: 'TOP 10 / 170',
  },
  {
    title: 'Open-Science Author & WebGL Creator',
    detail: 'Authored and deployed a free 741-page Mathematics & Physics observatory spanning 99 chapters, 23,603 CI-validated equations, and 16 interactive WebGL browser labs.',
    tag: 'OPEN SCIENCE',
  },
  {
    title: 'Industry Certifications',
    detail: 'IBM & Coursera Data Science and Data Analytics Professional Certifications; Udemy Full-Stack Web Developer.',
    tag: 'CERTIFIED',
  },
]
