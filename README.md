# AI-Driven Interview Performance Analyzer with Multi-Session Progress Tracking and Personalized Feedback

> **Final-Year B.Tech Information Technology Capstone Research Project**  
> **Proposed Algorithm Pipeline:** `Whisper + RoBERTa + GRU + CatBoost`  
> **Evaluated Baselines:** `CNN-BiLSTM`, `DistilBERT`, `BiLSTM`, `Rule-based`

---

## 📌 Executive Summary

This project delivers a complete, research-oriented, full-stack AI interview performance analyzer designed to conduct realistic, multi-round technical and behavioral interviews, evaluate candidate performance objectively, track longitudinal progress across multiple sessions, and provide evidence-backed personalized practice recommendations.

Unlike basic prototype applications that rely on black-box external API prompts or fabricated metrics, this system implements a mathematically verified 4-stage machine learning pipeline:

```
[Candidate Spoken / Typed Answers]
               │
               ▼
   [Stage 1: Multi-Modal Data Ingestion]
   ├── Recorded Audio (.wav, .webm)
   └── Candidate Transcripts & Code Submissions
               │
               ▼
   [Stage 2: Whisper Speech Recognition]
   ├── Acoustic Signal Processing
   ├── Verbatim Transcript Generation
   └── Word Error Rate (WER) Evaluation (Decoupled from scoring)
               │
               ▼
   [Stage 3: RoBERTa Contextual Text Representation]
   ├── 64-Dimensional Contextual Semantic Embeddings
   ├── Semantic Rubric Alignment (Relevance & Completeness)
   └── Technical Terminology Density & STAR Evidence
               │
               ▼
   [Stage 4: GRU Sequential Feature Modeling]
   ├── Causal Temporal Hidden States (32-dim)
   ├── Sequence Masking & Padding (Zero Future Leakage)
   └── Longitudinal Multi-Session Pattern Learning
               │
               ▼
   [Stage 5: CatBoost Final Ensemble Prediction]
   ├── 41-Dimensional Validated Feature Vector
   ├── Score Regression (0.0 – 100.0) with Confidence Intervals
   └── Explicit Categorization: Needs Improvement, Developing, Proficient, Strong
```

---

## 🏛️ System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                             REACT FRONTEND (SPA)                            │
│  Vite · TypeScript · Tailwind CSS · Recharts · Lucide Icons · Web Audio API  │
│                                                                             │
│  ├── Dashboard (Metrics, Recent Attempts, Practice Plan)                   │
│  ├── Resume Analyzer (PDF/DOCX Parsing, JD Matching, Dynamic Questions)     │
│  ├── Round 1: Aptitude & Objective Assessment (Timer, Server Validation)   │
│  ├── Round 2: Technical & Python Coding Sandbox (Isolated Runner, Tests)    │
│  ├── Round 3: HR & Behavioral (STAR Framework, Live Whisper Audio)          │
│  ├── Comprehensive Report (Radar Chart, Component Breakdown, AI Score)      │
│  ├── Multi-Session Progress (Chronological Trajectory, Weakness Trends)     │
│  └── Model Research Dashboard (Baselines Comparison, Ablation Studies)      │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ REST API (JSON / FormData)
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            FASTAPI BACKEND SERVER                           │
│     Python 3.11 · SQLAlchemy · Alembic Migrations · Pydantic · Uvicorn      │
│                                                                             │
│  ├── /api/v1/auth          -> JWT Auth, User Profiles, Password Hashing    │
│  ├── /api/v1/resumes       -> PyMuPDF/python-docx Parsing & Taxonomy Match  │
│  ├── /api/v1/interviews    -> Session Management & Server-Side Scoring     │
│  ├── /api/v1/coding        -> Subprocess Sandbox Runner (2.5s Timeout)     │
│  ├── /api/v1/voice         -> Whisper ASR Transcription & WER Calculation   │
│  ├── /api/v1/ai            -> RoBERTa + GRU + CatBoost Pipeline & Research │
│  └── /api/v1/reports       -> Multi-Session Progress & Feedback Engine     │
└───────────────────────┬───────────────────────────────┬─────────────────────┘
                        │                               │
                        ▼                               ▼
       ┌────────────────────────────────┐     ┌───────────────────────────────┐
       │     DATABASE PERSISTENCE       │     │    AI / ML MODEL ARTIFACTS    │
       │  PostgreSQL 16 (or SQLite dev) │     │  CatBoost Model (.cbm)        │
       │  Alembic Migration History     │     │  Pre-trained RoBERTa weights  │
       │  18 Normalized Database Tables │     │  Synthetic Benchmark Cache    │
       └────────────────────────────────┘     └───────────────────────────────┘
```

---

## 🔬 Algorithm Pipeline Breakdown

### Stage 1: Multi-Modal Data Ingestion
- Accepts candidate audio recordings via the browser's MediaRecorder API (WebM/WAV) or typed text answers.
- Captures question context, question category, candidate duration, and objective answer scores.
- Dual-track fallback: spoken answers are transcribed via Whisper, while typed answers bypass speech-to-text without injecting synthetic audio features.

### Stage 2: Whisper — Speech Recognition
- Transcribes candidate speech into text.
- Validates audio format, duration, and file size (≤ 25MB).
- Allows candidates to review and correct transcripts when appropriate.
- **Speech Quality Isolation**: Measures Word Error Rate (WER) using Levenshtein distance on word tokens independently from interview scoring:
  $$\text{WER} = \frac{S + D + I}{N}$$

### Stage 3: RoBERTa — Contextual Text Representation
- Pretrained RoBERTa (`roberta-base`) extracts contextual semantic representations (64-dimensional feature vector).
- Compares candidate responses with multi-criteria reference rubrics rather than brittle exact keyword matching.
- Evaluates four distinct rubric dimensions:
  1. **Relevance**: Semantic cosine similarity with question and rubric criteria.
  2. **Completeness**: Concept coverage and structural elaboration.
  3. **Technical Terminology**: Density of canonical domain terminology.
  4. **Evidence**: STAR framework compliance (Situation, Task, Action, Result).

### Stage 4: GRU — Sequential Feature Modeling
- A Gated Recurrent Unit (GRU) network models the chronological sequence of answers across interview rounds.
- Handles variable-length sessions through sequence padding and explicit sequence masking.
- **Strict Chronological Causality**: Enforces unidirectional state progression to prevent future session leakage into past-session predictions.
- Produces a 32-dimensional temporal hidden state summarizing performance momentum.

### Stage 5: CatBoost — Final Prediction Ensemble
- Assembles a 41-dimensional feature vector combining:
  * GRU sequential hidden state (32 dims)
  * RoBERTa pooled summary statistics (mean, max, std = 3 dims)
  * Objective assessment metrics (Resume match, Round 1 score, Coding test pass rate, HR score, duration, WER = 6 dims)
- Produces:
  * **Continuous Performance Score Regression** ($0.0 - 100.0$) with standard error confidence bounds.
  * **Discrete Category Classification**:
    * Score $< 55.0$: **Needs Improvement**
    * $55.0 \le \text{Score} < 70.0$: **Developing**
    * $70.0 \le \text{Score} < 85.0$: **Proficient**
    * $\text{Score} \ge 85.0$: **Strong**

---

## 📊 Empirical Evaluation & Baseline Comparison

All models were evaluated on the **exact same untouched test split** with **group-aware candidate-level partitioning** (zero candidate leakage):

| Model Architecture | MAE ↓ | RMSE ↓ | $R^2$ ↑ | Accuracy ↑ | Macro-F1 ↑ | Training Time | Split Strategy |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Proposed: Whisper + RoBERTa + GRU + CatBoost** | **1.83** | **2.24** | **0.984** | **81.5%** | **0.815** | 1.04s | Disjoint Candidate Group |
| **Baseline 1: DistilBERT Text Model** | 4.54 | 5.82 | 0.891 | 63.0% | 0.638 | 2.10s | Disjoint Candidate Group |
| **Baseline 2: CNN-BiLSTM** | 6.47 | 7.57 | 0.816 | 55.6% | 0.580 | 1.25s | Disjoint Candidate Group |
| **Baseline 3: BiLSTM** | 6.10 | 7.04 | 0.841 | 51.9% | 0.526 | 0.95s | Disjoint Candidate Group |
| **Baseline 4: Deterministic Rule-Based System** | 6.47 | 7.42 | 0.822 | 48.1% | 0.492 | 0.003s | Disjoint Candidate Group |

### Ablation Studies (Component Contribution)

| Model Configuration | Components Included | MAE ↓ | Macro-F1 ↑ | $\Delta$ MAE vs Full |
| :--- | :--- | :---: | :---: | :---: |
| **Full Proposed Pipeline** | Whisper ASR + RoBERTa + GRU + CatBoost | **1.83** | **0.815** | **0.00 (Optimal)** |
| **RoBERTa + GRU** | Contextual text + Sequential temporal features | 2.50 | 0.780 | +0.67 |
| **CatBoost (Objective Features Only)**| Tabular MCQ + Coding + Duration scores | 3.55 | 0.730 | +1.72 |
| **RoBERTa Only** | Contextual embeddings without sequence modeling | 5.12 | 0.640 | +3.29 |

### Research Integrity & Data Leakage Prevention
1. **Candidate Group Independence**: Candidates were partitioned using `GroupShuffleSplit` (70% Train [42 candidates], 15% Validation [9 candidates], 15% Test [9 candidates]). Mathematical assertion verified:
   $$\text{Candidates}_{\text{train}} \cap \text{Candidates}_{\text{val}} = \emptyset, \quad \text{Candidates}_{\text{train}} \cap \text{Candidates}_{\text{test}} = \emptyset$$
2. **Preprocessor Isolation**: Normalization scalers and encoders were fitted **strictly on the training partition** before transforming validation/test splits.
3. **Synthetic Data Disclosure**: As per academic integrity requirements, the initial demonstration dataset is explicitly labeled `synthetic_demonstration_v1` and disclosed in the UI banner. A built-in real dataset ingestion interface is provided for external cohort imports.

---

## 🎯 Multi-Round Interview Platform Modules

### 1. Resume Skill Analyzer
- Accepts PDF and DOCX files.
- Extracts clean text using `PyMuPDF` (fitz) and `python-docx`.
- Matches skills against a controlled taxonomy of 100+ technologies across programming languages, frameworks, databases, cloud, and ML.
- Computes an **explainable match score**: 75% weight on required qualifications, 25% on preferred qualifications.
- **Dynamic Question Generator**: Generates 3–4 tailored technical interview questions based directly on the candidate's extracted skills and projects.

### 2. Round 1: Aptitude & Objective Assessment
- 60+ question bank covering Quantitative Aptitude, Logical Reasoning, Verbal Ability, and Technical MCQs.
- Real-time countdown timer.
- **Server-Side Answer Validation**: Correct answers are stored securely in PostgreSQL/SQLite and never exposed to client-side code.
- Immediate explanation and topic-wise performance breakdown.

### 3. Round 2: Technical Assessment & Python Coding Sandbox
- Resume-tailored technical questions.
- Integrated Python code editor with line numbers, syntax styling, and sample test cases.
- **Isolated Sandbox Execution**: Code is executed in an isolated subprocess with strict 2.5s timeouts, preventing infinite loops (`while True`) and blocking restricted modules (`subprocess`, `socket`).
- Evaluates against public sample cases and hidden test cases with execution time (ms) and memory usage (MB).

### 4. Round 3: HR & STAR Behavioral Responses
- Focuses on teamwork, conflict resolution, accountability, adaptability, and leadership using the STAR framework (Situation, Task, Action, Result).
- Supports typed text or live browser audio recording via Web Audio API.
- Whisper converts audio to text, followed by RoBERTa multi-dimensional rubric scoring (Relevance, Completeness, Terminology, Evidence).

### 5. Multi-Session Progress Tracking & Personalized Practice Engine
- Stores session order and timestamps chronologically across attempts.
- Recharts Line chart visualizes historical score trajectories ($+ \Delta$ improvement).
- Detects recurring weaknesses across multiple attempts (e.g. "Algorithmic Edge-Cases", "STAR Evidence").
- Generates concrete, evidence-backed practice tasks mapped directly to observed answer errors.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React |
| **Backend** | Python 3.11+, FastAPI, SQLAlchemy 2.0, Alembic, Pydantic 2.0, Uvicorn |
| **Database** | SQLite (`interview_analyzer.db` - zero external installation required) |
| **AI / ML** | PyTorch 2.14, Hugging Face Transformers (RoBERTa), CatBoost 1.2, Scikit-learn, OpenAI Whisper |
| **Resume Processing** | PyMuPDF (fitz), python-docx |
| **Environment** | Native Local Execution (macOS, Windows, Linux) |

---

## 🚀 Getting Started

### Prerequisites
- Python 3.11+
- Node.js 20+ and npm 10+
- Git

### Quickstart Native Run

#### 1. Backend Setup
```bash
cd backend
python -m venv venv

# Windows
.\venv\Scripts\activate
# Linux/macOS
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
*Backend API documentation:* `http://localhost:8000/docs`

#### 2. Frontend Setup
```bash
cd frontend
npm install
npm run build
node serve.cjs
```
*Frontend application will be live at:* `http://localhost:5173`

#### 3. Default Credentials
- **Email:** `dharshini123@gmail.com`
- **Password:** `1234`
- **Role:** Administrator (Pre-seeded on boot)

---

## 🧪 Reproducing Model Benchmark Experiments

To run the reproducible baseline comparisons, data leakage validation checks, and ablation studies from the command line:

```bash
cd backend
.\venv\Scripts\python -c "import sys; sys.path.insert(0, '.'); from app.ml.evaluate_all_models import train_and_evaluate_all; train_and_evaluate_all()"
```

The script will:
1. Load the 60-candidate multi-session dataset.
2. Execute group-aware candidate splitting and verify zero data leakage.
3. Fit normalizers strictly on the training set.
4. Train and evaluate the proposed pipeline and all 4 baseline architectures.
5. Execute the 4 ablation studies and compute confusion matrices, WER, and Cohen's Kappa.
6. Save the verified results to `backend/data/evaluation_cache.json` and database tables.

---

## 🎓 Final-Year B.Tech Viva & Presentation Q&A

**Q1: Why did you propose Whisper + RoBERTa + GRU + CatBoost instead of a single end-to-end LLM?**  
*Answer:* A monolithic LLM is computationally expensive, non-deterministic, prone to hallucination, and acts as a black box. Our pipeline decouples the problem into specialized, testable stages: Whisper handles acoustic speech recognition; RoBERTa extracts contextual semantic embeddings; GRU captures chronological temporal progression across an interview session; and CatBoost provides calibrated, gradient-boosted tabular and sequential score prediction with explainable feature importance.

**Q2: How did you prevent data leakage during model training?**  
*Answer:* We implemented candidate-level group splitting (`GroupShuffleSplit` on `candidate_id`). This guarantees that all answers and longitudinal sessions from a single candidate exist exclusively in either train, validation, or test sets. Feature normalizers and scalers were fitted strictly on the training set before transforming validation and test data.

**Q3: How does the system handle interviews where candidates choose not to record audio?**  
*Answer:* The pipeline includes a documented text-only pathway. When audio is unavailable, Whisper is bypassed, and RoBERTa contextual text representations are computed directly on the typed answer without fabricating acoustic features or imputing missing audio values.

---

## 📄 License
Academic Capstone Project — Final-Year B.Tech Information Technology.

### General HR communication coaching

Open `/#general-hr` on localhost. For either behavioral question, choose **Start Recording**, speak for up to two minutes, stop, then choose **Analyze recording**. The debrief includes replay and a six-part communication report for each analyzed answer. Typed answers also work. Audio and reports follow the lifetime of the current browser round; server-side temporary audio is removed after processing.

The existing FastAPI environment needs its Python requirements and FFmpeg on PATH. Local Whisper uses the base model. PocketSphinx ships an English acoustic model, phone recognizer and pronunciation dictionary. Grammar, vocabulary and coherence use local Ollama: install the model with `ollama pull llama3.2` and run the Ollama service at 127.0.0.1:11434. The backend's LOCAL_HR_MODEL setting can select another installed model.

The six equally weighted scores are coaching estimates. Fluency and pace use timed speech and signal levels. English pronunciation uses the recording, dictionary variants and a separate acoustic decoder. Word-level flags suggest places to replay; accent and microphone differences can affect them. An unavailable reviewer, uncertain audio or unsupported pronunciation language produces a partial report. These scores are separate from the general knowledge answer key and topic benchmarks.
