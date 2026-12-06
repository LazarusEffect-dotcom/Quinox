import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { CommandEvidence } from "../types.js";
import { writeLfFile } from "./fs.js";

let cachedEnrichedPath: string | null = null;

/** Build an environment with Machine+User Registry PATH appended on Windows so Docker/Harbor resolve cleanly. */
export function getEnrichedEnv(extraEnv?: Record<string, string>): NodeJS.ProcessEnv {
  const basePath = process.env.PATH ?? process.env.Path ?? "";
  if (process.platform === "win32" && cachedEnrichedPath === null) {
    try {
      const regOut = execFileSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-Command",
          "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')",
        ],
        { encoding: "utf8", timeout: 5000 }
      ).trim();
      const parts = [...basePath.split(";"), ...regOut.split(";")].filter(Boolean);
      cachedEnrichedPath = Array.from(new Set(parts)).join(";");
    } catch {
      cachedEnrichedPath = basePath;
    }
  }
  const mergedPath = process.platform === "win32" ? (cachedEnrichedPath ?? basePath) : basePath;
  return {
    ...process.env,
    PATH: mergedPath,
    Path: mergedPath,
    ...(extraEnv ?? {}),
  };
}

export interface RunCommandOptions {
  name: string;
  command: string[];
  cwd: string;
  timeoutMs?: number;
  logDir?: string;
  env?: Record<string, string>;
  streamOutput?: boolean;
}

export interface RunCommandOutput {
  evidence: CommandEvidence;
  stdout: string;
  stderr: string;
}

/** Execute a command via spawn without shell interpolation, capturing logs, exit code, and timeout state. */
export function runCommand(options: RunCommandOptions): Promise<RunCommandOutput> {
  const { name, command, cwd, timeoutMs = 120_000, logDir, env, streamOutput = false } = options;
  if (command.length === 0 || !command[0]) {
    throw new Error(`Empty command array for step "${name}"`);
  }
  const executable = command[0];
  const args = command.slice(1);
  const startedAt = new Date().toISOString();
  const startMs = Date.now();

  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let settled = false;

    const child = spawn(executable, args, {
      cwd,
      env: getEnrichedEnv(env),
      shell: false,
      windowsHide: true,
      detached: process.platform !== "win32",
    });

    let pipeGraceTimer: NodeJS.Timeout | undefined;
    const timer =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            if (child.pid !== undefined) {
              if (process.platform === "win32") {
                try {
                  execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
                    windowsHide: true,
                    stdio: "ignore",
                  });
                } catch {
                  try {
                    child.kill("SIGKILL");
                  } catch {
                    // ignore if already exited
                  }
                }
              } else {
                try {
                  process.kill(-child.pid, "SIGKILL");
                } catch {
                  try {
                    child.kill("SIGKILL");
                  } catch {
                    // ignore if already exited
                  }
                }
              }
            }
            pipeGraceTimer = setTimeout(() => {
              try {
                child.stdout?.destroy();
                child.stderr?.destroy();
                child.stdin?.destroy();
                child.unref();
              } catch {
                // ignore cleanup errors
              }
              finish(null);
            }, 2000);
          }, timeoutMs)
        : undefined;

    child.stdout?.on("data", (chunk: Buffer) => {
      const text = chunk.toString("utf8");
      stdout += text;
      if (streamOutput) process.stdout.write(text);
    });

    child.stderr?.on("data", (chunk: Buffer) => {
      const text = chunk.toString("utf8");
      stderr += text;
      if (streamOutput) process.stderr.write(text);
    });

    const finish = (exitCode: number | null) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      if (pipeGraceTimer) clearTimeout(pipeGraceTimer);

      const durationMs = Date.now() - startMs;
      const status = timedOut ? "timed_out" : exitCode === 0 ? "passed" : "failed";

      let stdoutPath: string | undefined;
      let stderrPath: string | undefined;
      if (logDir) {
        fs.mkdirSync(logDir, { recursive: true });
        stdoutPath = path.join(logDir, `${name}.stdout.txt`);
        stderrPath = path.join(logDir, `${name}.stderr.txt`);
        writeLfFile(stdoutPath, stdout);
        writeLfFile(stderrPath, stderr);
      }

      resolve({
        evidence: {
          name,
          command,
          cwd,
          startedAt,
          durationMs,
          exitCode,
          timedOut,
          stdoutPath,
          stderrPath,
          stdoutPreview: stdout.slice(-1000),
          stderrPreview: stderr.slice(-1000),
          status,
        },
        stdout,
        stderr,
      });
    };

    child.on("error", (err) => {
      stderr += `\nSpawn error: ${err.message}\n`;
      finish(null);
    });

    child.on("close", (code) => {
      finish(code);
    });
  });
}

/** Synchronous Git helper using execFileSync without shell interpolation. */
export function runGitSync(args: string[], cwd: string): string {
  return runGitSyncRaw(args, cwd).trimEnd();
}

/** Synchronous Git helper preserving trailing whitespace (essential for unified diffs). */
export function runGitSyncRaw(args: string[], cwd: string): string {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    env: getEnrichedEnv(),
    windowsHide: true,
    maxBuffer: 20 * 1024 * 1024,
  });
}
