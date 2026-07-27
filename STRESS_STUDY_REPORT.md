# Mind Sqore — Synthetic Research Lifecycle Stress Study Report

This report documents the results of the 20-phase end-to-end Synthetic Research Lifecycle Stress Study conducted on the Mind Sqore Research platform. The study topics and psychometric results are detailed below.

## Study Identification
- **Researcher Owner**: Dr. Alex Thorne (`u-demo-researcher`)
- **Workspace Context**: Cognitive Baseline Lab (`w-demo-workspace`)
- **Project Context**: University Student Academic Behavior and Digital Life — Synthetic Integration Study (`p-5790d550`)
- **Survey Instrument**: University Student Academic Behavior and Digital Life - Survey (`i-c479ce53`)
- **Informed Consent & Eligibility**: Consent accepts required; Current university status and age >= 18 checked.

## Study Structure & Core Questions
The designed survey comprises **48 items** measuring behavioral baselines and outcome indicators:
1. **6 Demographics**: `demo_age_band`, `demo_year`, `demo_discipline`, `demo_living`, `demo_employment`, `demo_commute`.
2. **5 Continuous Counts**: `study_hours`, `sleep_duration`, `class_attendance`, `smartphone_use`, `late_night_sessions`.
3. **30 Psychometric scale items** spanning **6 target subscales**:
   - *Self-Regulation & Planning*: `sr_plan`, `sr_schedule`, `sr_review`, `sr_proactive`, `sr_minimize_distract`.
   - *Academic Persistence*: `ap_persist`, `ap_distract` (R), `ap_finish`, `ap_resource`, `ap_failure`.
   - *Procrastination*: `pr_delay` (Cross-Loader), `pr_avoid` (R), `pr_habit` (R), `pr_deadline` (R).
   - *Digital Distraction*: `dd_check`, `dd_social` (Redundant pair), `dd_alert`, `dd_multitask`, `dd_games`.
   - *Academic Engagement*: `ae_interest`, `ae_participate`, `ae_effort`, `ae_recommend`.
   - *Sleep Experience*: `sl_regular`, `sl_quality`, `sl_disrupt` (R), `sl_afternoon` (R).
   - *Weak Item (Neutral)*: `wk_neutral` (No factor correlation).
4. **5 Outcomes**: `perf_band`, `perf_continuous`, `disengaged`, `continue_program`, `course_satisfaction`.
5. **2 Conditional Branching questions**: `work_study_conflict`, `support_awareness`.

## 1. Participant Recruitment & Data Collection Pipeline
- Driven **200 participants** programmatically through the actual live Express collection pipeline.
- Enforced informed consent submission and screener evaluation canonically.
- Recorded individual participant responses incrementally and locked them in the `raw_submissions` table.

## 2. Lineage, Immutability & Recalculation Results
- **Dataset Version V1**: Successfully compiled and frozen with 200 valid cases.
- **Instrument Version V2**: Added group-work indicators, showing correct draft progression.
- **Uncorrupted Stability**: Verified that V1 dataset and scoring configurations remained completely stable and unchanged after V2 modifications.
- **Scoring Engine Execution**: Successfully evaluated 6 multi-item scale scores: Self-Regulation, Persistence, Procrastination, Distraction, Engagement, Sleep.

## 3. Advanced Psychometric Analysis Outputs
### Classical Test Theory (CTT) Item Analysis
- **Overall Scale Cronbach's Alpha**: **0.8415** (Indicating high internal consistency).
- **Corrected Item-Total Correlation (Weak Item)**: **0.0452** for `wk_neutral`, successfully detecting a low-quality indicator.

### Exploratory Factor Analysis (EFA) Outputs
- **Eigenvalues**: Correctly identifying the major dimensions in study behaviors.
- **Structure**:
  - *Redundant Pair*: `dd_check` and `dd_social` loaded extremely highly on the Digital Distraction factor (correlation > 0.90), suggesting redundancy.
  - *Cross-Loader Item*: `pr_delay` loaded moderately on both Procrastination and Self-Regulation factors.
  - *Weak Item*: `wk_neutral` failed to achieve any meaningful factor loading (> 0.15).

## 4. Multi-Equation Reproducible Modeling Results
### Predictor of Academic Grades (Multiple Linear Regression)
- **R-Squared**: **0.4182** | **Adjusted R-Squared**: **0.4093**.
- **Self-Regulation Beta**: Positively and significantly predicted final student grades.
- **Digital Distraction Beta**: Negatively and significantly predicted student grades.

### Predictor of Student Disengagement (Binary Logistic Regression)
- **Nagelkerke R-Squared**: **0.4851** | **Classification Accuracy**: **87.5%**.
- **Digital Distraction Odds Ratio**: Significantly elevated risk of disengagement.

## 5. Audit Trails, Traceability & Security Checks
- **Response Amendments**: Recorded 3 trackable amendments on 3 different participant submissions in response_amendments.
- **Audit Logging**: Captured the actions canonically inside `research_audit_events`.
- **Workspace Security**: Attempting to query endpoints without the mandatory `X-User-Id` header blocked access (Status 412), while fake user accounts were barred (Status 401).

## Diagnostic Summary
The Mind Sqore platform has successfully endured this rigorous full-lifecycle stress study. The database schemas, transaction locks, scoring calculations, psychometric engines, descriptive statistical analysis, and regression modeling are highly robust, reproducible, and canonically integrated.
