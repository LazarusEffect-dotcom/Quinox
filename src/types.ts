export type CommandStatus = "passed" | "failed" | "timed_out" | "not_run";

export interface CommandEvidence {
  name: string;
  command: string[];
  cwd: string;
  startedAt: string;
  durationMs: number;
  exitCode: number | null;
  timedOut: boolean;
  stdoutPath?: string;
  stderrPath?: string;
  stdoutPreview?: string;
  stderrPreview?: string;
  status: CommandStatus;
}

export interface RepositoryDescriptor {
  repositoryUrl: string;
  localPath: string;
  baseCommit: string;
  commitVerified: boolean;
  workingTreeClean: boolean;
  packageName: string;
  packageVersion: string;
  nodeVersionRequired: string;
  nodeVersionActual: string;
  packageManager: string;
  packageManagerVersion: string;
  workspaces: string[];
  scripts: Record<string, string>;
  inspectedAt: string;
}

export interface RepositoryMap {
  baseCommit: string;
  workspaces: Record<string, { name: string; path: string; version?: string }>;
  zodSurfaces: {
    v3: string[];
    v4Core: string[];
    v4Classic: string[];
    v4Mini: string[];
    locales: string[];
  };
  testFiles: {
    v3: string[];
    v4Core: string[];
    v4Classic: string[];
    v4Mini: string[];
    other: string[];
  };
}

export interface RubricScore {
  clarity: 0 | 1 | 2;
  scope: 0 | 1 | 2;
  testability: 0 | 1 | 2;
  repositoryFit: 0 | 1 | 2;
  regressionRisk: 0 | 1 | 2;
  reproducibility: 0 | 1 | 2;
  total: number;
  passed: boolean;
  notes?: string;
}

export interface TaskCandidate {
  id: string;
  source?: "curated" | "dynamic";
  packageName: string;
  title: string;
  difficulty: "small" | "medium" | "large";
  category: "feature-development";
  targetSurface: "v4 core" | "v4 classic" | "v4 mini" | "v4 core + classic" | "v4 core + classic + mini";
  sourcePaths: string[];
  relatedTestPaths: string[];
  publicSurface: string[];
  behaviourToAdd: string;
  compatibilityRisks: string[];
  alreadyExistsInRepo: boolean;
  existingSymbolHits: string[];
  rubric: RubricScore;
  approved: boolean;
}

export interface FileEdit {
  filePath: string;
  anchor: string;
  mode: "replace" | "insertAfter" | "insertBefore";
  content: string;
}

export interface TaskBlueprint {
  id: string;
  packageName: string;
  title: string;
  description: string;
  difficulty: "small" | "medium" | "large";
  targetSurface: TaskCandidate["targetSurface"];
  keywords: string[];
  sourcePaths: string[];
  relatedTestPaths: string[];
  publicSurface: string[];
  behaviourToAdd: string;
  compatibilityRisks: string[];
  absentSymbolsToVerify: string[];
  featureTestRepoPath: string;
  featureTestContent: string;
  failToPassTests: string[];
  passToPassTests: string[];
  referenceEdits: FileEdit[];
  mutationDescription: string;
  mutationEdits: FileEdit[];
  instructionMarkdown: string;
  rubric: RubricScore;
}

export interface PatchHygieneResult {
  valid: boolean;
  changedFiles: string[];
  violations: string[];
}

export interface SpecValidationResult {
  taskDir: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
  baseCommit?: string;
  harborLintExitCode?: number | null;
  harborLintOutput?: string;
}

export interface VerifierDetails {
  reward: number;
  regression: {
    passed: number;
    failed: number;
    total: number;
    exitCode: number;
  };
  feature: {
    passed: number;
    failed: number;
    total: number;
    exitCode: number;
  };
}

export interface HarborRunOutcome {
  mode: "nop" | "oracle" | "mutation";
  exitCode: number | null;
  timedOut: boolean;
  durationMs: number;
  reward: number | null;
  details?: VerifierDetails;
  jobDir: string;
  passedExpectation: boolean;
  error?: string;
}

export interface TaskValidationReport {
  taskId: string;
  baseCommit: string;
  validatedAt: string;
  specValidation: SpecValidationResult;
  patchHygiene: PatchHygieneResult;
  nop?: HarborRunOutcome;
  oracle?: HarborRunOutcome;
  mutation?: HarborRunOutcome & { mutationDescription: string };
  overallStatus: "ready" | "validation_failed" | "draft";
}
