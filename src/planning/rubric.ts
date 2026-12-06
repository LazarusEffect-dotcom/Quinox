import type { RubricScore } from "../types.js";

/** Compute total rubric score and enforce threshold (>= 10/12, no zeros in testability/fit/reproducibility). */
export function scoreRubric(
  dims: Pick<
    RubricScore,
    "clarity" | "scope" | "testability" | "repositoryFit" | "regressionRisk" | "reproducibility" | "notes"
  >
): RubricScore {
  const total =
    dims.clarity +
    dims.scope +
    dims.testability +
    dims.repositoryFit +
    dims.regressionRisk +
    dims.reproducibility;
  const passed =
    total >= 10 && dims.testability > 0 && dims.repositoryFit > 0 && dims.reproducibility > 0;
  return {
    ...dims,
    total,
    passed,
  };
}
