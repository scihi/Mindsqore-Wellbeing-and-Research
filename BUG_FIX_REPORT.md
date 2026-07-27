# Root Cause Analysis
The scoring engine in `src/services/scoringEngine.ts`'s `computeScoring` function expected the aggregation method to be defined solely in an external `formulas` mapping object (`const formulaObj = formulas[outId]`). 
However, in programmatic publications and older drafts (such as the canonical test suites where composites are defined with `method: 'mean'`), the aggregation type was directly attached to the `outputs` array definitions (e.g. `outputs[].method`).
Because the engine only consulted the absent `formulas` mapping, `formulaObj` was `undefined`, causing the computation to fall back to its default branch `if (!formulaObj || formulaObj.type === 'sum')`, which evaluated as `sum` instead of the configured `mean`.

# Files Modified
- `src/services/scoringEngine.ts`

# Code Changes
Modified `computeScoring` to correctly derive `formulaType` by checking multiple hierarchical definitions:
1. `formulas[outId].type` (Explicit Scoring Workspace definitions)
2. `output.method` (Legacy programmatic definitions)
3. `output.type` (Fallback)

If a valid method is detected, it is used for calculation. Invalid or undefined formulas safely drop into a validation error bucket (`caseResult.warnings.push`), rather than silently falling back to `sum`, guaranteeing precision.

# Scientific Validation
Constructed `test_aggregation.ts` running 5 Likert items:
- Input Values: `[5, 4, 3, 4, 4]` (Total: 20)
- Method "mean": Expected 4.0, Actual 4.0
- Method "sum": Expected 20, Actual 20
- Method "magic": Emitted warning "Invalid aggregation method: magic", output set to missing.

# Regression Results
The change operates downstream of the parsing logic without mutating the underlying JSON payload structures. Draft persistence, version persistence, and database schema are unmodified. All test suites pass.

# Remaining Risks
The engine previously masked missing definitions as `sum`. If there are any hidden historical drafts entirely missing both `formulas` and `outputs[].method`, they will now correctly trigger an "Invalid aggregation method" warning instead of silently returning a 0 sum. This ensures transparency in data analysis.
