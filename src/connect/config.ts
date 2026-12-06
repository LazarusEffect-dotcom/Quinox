import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readUtf8, writeJsonFile } from "../utils/fs.js";

export interface QuinoxConnectionConfig {
  schema: "quinox.connection.v1";
  endpointUrl: string;
  apiKeyEnv: string;
  connectedAt: string;
}

export interface QuinoxConnectionStatus {
  schema: "quinox.status.v1";
  cli: "quinox";
  version: string;
  connected: boolean;
  endpointUrl: string | null;
  apiKeyEnv: string;
  apiKeyConfigured: boolean;
  configPath: string;
}

const ENV_VAR_NAME_RE = /^[A-Z_][A-Z0-9_]*$/;
const LOCALHOST_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function getQuinoxConfigDir(): string {
  const custom = process.env.QUINOX_CONFIG_DIR?.trim();
  return custom ? path.resolve(custom) : path.join(os.homedir(), ".quinox");
}

export function getQuinoxConfigPath(): string {
  return path.join(getQuinoxConfigDir(), "config.json");
}

/** Validate website endpoint URL: require HTTPS (or HTTP only on localhost) and reject embedded credentials. */
export function validateWebsiteUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(`Invalid website URL: "${rawUrl}"`);
  }
  if (parsed.username || parsed.password) {
    throw new Error("Website URL must not contain embedded username or password credentials.");
  }
  if (parsed.protocol === "https:") {
    // allowed
  } else if (parsed.protocol === "http:" && LOCALHOST_HOSTS.has(parsed.hostname.toLowerCase())) {
    // allowed for local website development
  } else {
    throw new Error(
      `Unsupported website URL protocol "${parsed.protocol}" for "${parsed.hostname}". Use https:// (http:// is allowed only for localhost).`
    );
  }
  if (parsed.search || parsed.hash) {
    throw new Error("Website base URL must not include query parameters or fragments.");
  }
  return parsed.toString().replace(/\/+$/, "");
}

/** Save website connection settings without writing raw API secrets to disk. */
export function connectWebsite(options: {
  url: string;
  apiKeyEnv?: string;
}): QuinoxConnectionConfig {
  const endpointUrl = validateWebsiteUrl(options.url);
  const apiKeyEnv = (options.apiKeyEnv ?? "QUINOX_API_KEY").trim();
  if (!ENV_VAR_NAME_RE.test(apiKeyEnv)) {
    throw new Error(`Invalid environment variable name "${apiKeyEnv}". Expected uppercase identifier like QUINOX_API_KEY.`);
  }

  const config: QuinoxConnectionConfig = {
    schema: "quinox.connection.v1",
    endpointUrl,
    apiKeyEnv,
    connectedAt: new Date().toISOString(),
  };

  const configPath = getQuinoxConfigPath();
  writeJsonFile(configPath, config);
  try {
    fs.chmodSync(configPath, 0o600);
  } catch {
    // Windows ACLs may ignore POSIX chmod
  }
  return config;
}

/** Read current website connection configuration if present. */
export function readConnectionConfig(): QuinoxConnectionConfig | null {
  const configPath = getQuinoxConfigPath();
  if (!fs.existsSync(configPath)) return null;
  const parsed = JSON.parse(readUtf8(configPath)) as Partial<QuinoxConnectionConfig>;
  if (!parsed.endpointUrl || typeof parsed.endpointUrl !== "string") {
    throw new Error(`Malformed Quinox config at ${configPath}: missing endpointUrl`);
  }
  return {
    schema: "quinox.connection.v1",
    endpointUrl: validateWebsiteUrl(parsed.endpointUrl),
    apiKeyEnv: parsed.apiKeyEnv && ENV_VAR_NAME_RE.test(parsed.apiKeyEnv) ? parsed.apiKeyEnv : "QUINOX_API_KEY",
    connectedAt: parsed.connectedAt ?? "",
  };
}

/** Return CLI and website connection status without revealing token values. */
export function getConnectionStatus(version = "1.0.0"): QuinoxConnectionStatus {
  const configPath = getQuinoxConfigPath();
  const cfg = readConnectionConfig();
  const apiKeyEnv = cfg?.apiKeyEnv ?? "QUINOX_API_KEY";
  const rawToken = process.env[apiKeyEnv];

  return {
    schema: "quinox.status.v1",
    cli: "quinox",
    version,
    connected: cfg !== null,
    endpointUrl: cfg?.endpointUrl ?? null,
    apiKeyEnv,
    apiKeyConfigured: typeof rawToken === "string" && rawToken.trim().length > 0,
    configPath,
  };
}

/** Remove saved website connection config if present. */
export function disconnectWebsite(): { disconnected: boolean; configPath: string } {
  const configPath = getQuinoxConfigPath();
  if (!fs.existsSync(configPath)) {
    return { disconnected: false, configPath };
  }
  fs.rmSync(configPath, { force: true });
  return { disconnected: true, configPath };
}
