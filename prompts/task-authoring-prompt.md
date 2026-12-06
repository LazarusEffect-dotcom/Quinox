You are helping author one benchmark task for the supplied Zod repository.

Use only the repository files and test structure that have actually been inspected. Do not invent APIs, file paths, symbols, current behaviour, or maintainer intent.

Repository facts must be checked against the current pinned checkout. The task must target one clear feature and be implementable without a broad rewrite.

Return:
1. candidate title and target package/surface;
2. source paths and existing test paths supporting the proposal;
3. current behaviour, with relevant symbol names;
4. concise feature requirements;
5. observable acceptance criteria;
6. valid, invalid, boundary and type-level cases as relevant;
7. compatibility risks, including classic/mini/core/v3 boundaries;
8. non-goals;
9. proposed targeted test commands;
10. complexity estimate and reasons.

Reject the proposal if it is already implemented, duplicates an existing API, is not deterministic, needs network access in tests, is too broad, or cannot be verified objectively.

Do not implement the feature in this step. Wait for human approval.
