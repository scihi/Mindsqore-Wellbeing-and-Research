# Mindsqore Platform: Researcher Capabilities & Statistical Architecture

This document serves as the official comprehensive architectural and functional guide to the statistical toolsets, data pipeline workflows, and high-performance multithreading subsystems within the Mindsqore research ecosystem.

---

## 1. Data Ingestion, Cohorts, & Management

The platform supports robust ingestion pipelines, cohort management mechanisms, and synthetic dataset generators to support both empirical study collections and simulations.

### A. Fluid Submissions and Dataset Versioning
At the start of a research cycle, survey responses accumulate as **Fluid Submissions**. Fluid submissions can continually accept new participant sessions, making the cohort state dynamic.
To guarantee mathematical reproducibility across peer-reviewed publications and analysis iterations, researchers can select any publication study and invoke the **"Freeze Dataset"** mechanism. 

### B. The "Freeze Dataset" Mechanism
Freezing a dataset executes the following processes:
1. **Snapshots Current Submissions**: Gathers all completed participant sessions at that exact timestamp.
2. **Generates an Immutable Dataset Version**: Assigns a unique, permanent version identifier (e.g., `ds-xxxxxx`).
3. **Locks Responses**: Converts the active fluid data into a static, read-only analytical matrix.
4. **Triggers the Automated Pipeline**: Automatically boots the sequential analysis DAG (if enabled in Project Settings).

### C. Synthetic Data Generation with Covariance Control
To test mathematical models without exposing real participant identities or during early-stage research, the system contains a high-fidelity synthetic data generator. It uses a **Box-Muller Transform** to inject controlled Gaussian noise.
- **Goal**: Create synthetic observations that preserve a pre-configured target covariance structure.
- **Mechanism**:
  - Leverages independent random uniform samples ($U_1, U_2$) to construct a standard normal distribution:
    $$Z_0 = \sqrt{-2 \ln U_1} \cos(2\pi U_2)$$
    $$Z_1 = \sqrt{-2 \ln U_1} \sin(2\pi U_2)$$
  - Multiplies these standard normal vectors by the Cholesky decomposition ($L$) of the target covariance matrix ($\Sigma$, where $\Sigma = LL^T$) to project realistic, multivariate correlation structures into the synthetic sample rows.

---

## 2. The Automated Statistical Pipeline (DAG)

Mindsqore implements a directed acyclic graph (DAG) execution sequence to run statistical procedures automatically upon dataset freezing.

```
       [ Freeze Dataset ]
               │
               ▼
   ┌──────────────────────┐
   │  Stage 1: Scoring    │ ──► Generates subscale aggregates
   └──────────────────────┘
               │
               ▼
   ┌──────────────────────┐
   │ Stage 2: Psychometrics│ ──► Computes item-level reliability (Cronbach's Alpha)
   └──────────────────────┘
               │
               ▼
   ┌──────────────────────┐
   │    Stage 3: EFA      │ ──► Tests scale factor dimensionality (KMO, Bartlett)
   └──────────────────────┘
               │
               ▼
   ┌──────────────────────┐
   │ Stage 4: Regression  │ ──► Computes OLS & Binary Logistic Models
   └──────────────────────┘
```

### Dependency Chain & Provenance Tracking
- **Scoring Dependency**: Downstream stages (Psychometrics, EFA, and Regressions) depend on Stage 1 (Scoring) output. Computed subscale scores are written to a permanent `computation_result_set` table, which is automatically joined to raw responses before Stages 2–4 execute.
- **SHA-256 Configuration Fingerprinting**: Each stage checks its draft configuration against previous run fingerprints to avoid redundant processing. The fingerprint hash comprises:
  - The dataset version ID.
  - The computation result set ID.
  - Key model variables and configuration matrices.
- **Audit Trails**: Results are written alongside a JSON-serialized `provenance_manifest` detailing exactly who generated the model, when, from which draft config version, and which exact dataset was ingested. Comprehensive pipeline run traces are recorded live in the `pipeline_logs` table.

---

## 3. The Math Worker & Multithreading Architecture

To ensure high responsiveness and maintain a non-blocking main Node.js event loop during heavy analytical loads, Mindsqore offloads all heavy mathematical computations to OS-level background threads.

### A. Worker Threads Isolation
- **Process Offloading**: The system uses Node's native `worker_threads` library.
- **Thread Spawning**: When `pipeline.engine.ts` starts an analysis task, it spawns a `math.worker.ts` instance, passing the raw analysis payload (the dataset matrix and model specs) through `workerData`.
- **Non-blocking Execution**: CPU-bound operations (such as matrix inversions, eigenvalues extraction, and regression iterations) run on separate OS threads, letting the primary thread serve API and websocket requests smoothly.

### B. Environment-Aware Thread Resolution
The pipeline dynamically resolves script paths depending on the active environment:
- **Development**: Spawns `./math.worker.ts` directly, supported by `tsx` runtime transpilation.
- **Production**: Spawns `./math.worker.cjs` bundled inside the static `dist/` directory, minimizing filesystem latency and skipping runtime compilation steps.

---

## 4. Statistical Engines & Capabilities

### A. Scoring & Computation Engine
- Compares raw items against custom scoring keys.
- Handles reverse-coded items instantly based on scale limits:
  $$x_{\text{reversed}} = \text{Min} + \text{Max} - x_{\text{raw}}$$
- Aggregates subscales using Mean or Sum options, producing structured dimension scores.

### B. Classical Test Theory & Reliability Engine
- **Cronbach's Alpha ($\alpha$)**: Evaluates internal scale consistency over $k$ items with total variance $\sigma^2_y$ and item variances $\sigma^2_i$:
  $$\alpha = \frac{k}{k-1} \left(1 - \frac{\sum_{i=1}^k \sigma^2_i}{\sigma^2_y}\right)$$
- **Alpha If Item Deleted**: Systematically recalculates Cronbach's Alpha removing one item at a time to isolate problematic items.
- **Correlation Matrices**: Generates full Pearson inter-item correlation structures.

### C. Exploratory Factor Analysis (EFA) Engine
- **Kaiser-Meyer-Olkin (KMO) Measure**: Assesses sampling adequacy, comparing observed correlation coefficients to partial correlation coefficients:
  $$\text{KMO} = \frac{\sum \sum_{j \neq k} r_{jk}^2}{\sum \sum_{j \neq k} r_{jk}^2 + \sum \sum_{j \neq k} a_{jk}^2}$$
- **Bartlett's Sphericity Test**: Verifies if the correlation matrix deviates significantly from an identity matrix, calculating $\chi^2$:
  $$\chi^2 = -\left(n - 1 - \frac{2k + 5}{6}\right) \ln |R|$$
- **Eigenvalues Extraction & Scree Plots**: Extracts raw eigenvalues from the correlation matrix to assist factor retention decisions.
- **Rotations**:
  - **Varimax Orthogonal**: Rotates factors to maximize the variance of squared loadings.
  - **Promax Oblique**: Performs oblique factor rotations using a Varimax pre-rotation to allow factors to correlate realistically.

### D. Regression & Modeling Engine
- **Ordinary Least Squares (OLS)**: Supports both Simple and Multiple Linear Regressions, executing matrix-based parameters estimations:
  $$\beta = (X^T X)^{-1} X^T Y$$
  - Provides comprehensive confidence intervals (usually $95\%$), standard errors, $t$-statistics, $p$-values, $R^2$, and Adjusted $R^2$.
- **Binary Logistic Regression**: Models binary outcomes using maximum likelihood estimation with Newton-Raphson optimization iterations:
  $$P(Y=1 | X) = \frac{1}{1 + e^{-\beta X}}$$
  - Computes Wald $z$-statistics, Odds Ratios ($e^{\beta}$), and profile-likelihood or Wald confidence boundaries.
- **Missing Data Handling**: Offers customizable policies like **Listwise Deletion** (dropping rows with any missing values) or **Pairwise Deletion** (retaining cases for correlations where both values exist).

---

## 5. AI-Assisted Synthesis & Reports

Once the statistical pipeline completes, researchers can leverage the **Gemini AI Engine** to generate fully synthesized reports summarizing all findings.

### A. Non-Interrupted Execution Flow
To prevent token exhaustion and eliminate potential runtime timeouts, the follow-up chat/assistant block was removed from the AI Analysis portal. The AI engine operates inside a structured background context.

### B. Report Generation Flow
1. **Trigger**: The researcher clicks the **"Run Analysis & Generate Report"** button.
2. **Context Assembly**: The server gathers the latest execution results from the database (including OLS beta values, psychometric reliability indices, and EFA factor loadings) and builds a structured JSON context payload.
3. **Gemini Prompt Dispatch**: The backend compiles a rigorous synthesis prompt containing raw numbers, scale descriptions, and provenance information.
4. **Synthesis Outputs**: Gemini parses the findings and returns polished, publication-ready prose detailing the implications of the statistics.
5. **Immutable Versioning**: The completed report text is committed to the database under an immutable record, complete with a source dataset provenance log at the bottom.

---
*Mindsqore Systems Architecture — Empowering rigorous, reproducible, and rapid scientific discovery.*
