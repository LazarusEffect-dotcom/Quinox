# Quinox Website Integration Contract

Quinox is a standalone CLI tool (`quinox`) designed like CodeRabbit CLI: developers run it locally from any repository directory, and it can optionally connect to a remote **Quinox Website / Backend** to publish validated Harbor `0.25.x` benchmark tasks without storing raw secrets on disk.

---

## 1. CLI Connection Lifecycle

```bash
# Connect to a Quinox website endpoint (HTTPS required; HTTP allowed only for localhost)
quinox connect --url https://api.quinox.dev

# Optionally override the environment variable name holding the bearer token
quinox connect --url https://api.quinox.dev --api-key-env MY_QUINOX_TOKEN

# Inspect connection status (token value is never printed)
quinox status

# Preview payload locally without network I/O (solution patch withheld by default)
quinox publish --task tasks/zod-array-unique --dry-run

# Upload task to the connected website ($QUINOX_API_KEY must be set in environment)
quinox publish --task tasks/zod-array-unique

# Disconnect local CLI configuration
quinox disconnect
```

---

## 2. Local Configuration File (`~/.quinox/config.json`)

Override directory with `QUINOX_CONFIG_DIR` for isolated profiles or tests.

```json
{
  "schema": "quinox.connection.v1",
  "endpointUrl": "https://api.quinox.dev",
  "apiKeyEnv": "QUINOX_API_KEY",
  "connectedAt": "2026-12-06T11:00:00.000Z"
}
```

- **Zero Secrets on Disk:** Only the endpoint URL and environment variable *name* (`apiKeyEnv`) are persisted (file mode `0o600`). The token itself is read exclusively from `process.env[apiKeyEnv]` at `publish` time.
- **URL Validation:** Rejects embedded credentials (`https://user:pass@...`), query strings/fragments, and non-HTTPS origins (except `http://localhost`, `http://127.0.0.1`, `http://[::1]` for local website development).

---

## 3. Website API Contract (`POST /api/v1/tasks`)

When `quinox publish` uploads a task, it sends:

- **Method & Path:** `POST <endpointUrl>/api/v1/tasks`
- **Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <token from process.env[apiKeyEnv]>`
  - `User-Agent: quinox-cli/1.0.0`
- **Request Body (`quinox.task.v1`):**
  ```json
  {
    "schema": "quinox.task.v1",
    "taskId": "zod-array-unique",
    "baseCommit": "b500a2ee95134f81d74da7911d7378dd2853d042",
    "taskToml": "...",
    "instructionMd": "...",
    "tests": {
      "failToPass": ["packages/zod/src/v4/classic/tests/array-unique.test.ts"],
      "passToPass": ["..."]
    },
    "validationReport": { "...": "Harbor nop/oracle/mutation report" }
  }
  ```
- **Blind Benchmark Protection:** `solutionPatch` (`solution/reference.patch`) is **omitted by default** and included only when `--include-solution` is explicitly passed.
