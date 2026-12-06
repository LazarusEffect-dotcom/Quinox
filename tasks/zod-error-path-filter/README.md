# zod-error-path-filter: Add groupErrorByPath() and filterError() error inspection utilities

- **Format:** Harbor 0.25.x
- **Repository:** `https://github.com/colinhacks/zod`
- **Base Commit:** `b500a2ee95134f81d74da7911d7378dd2853d042` (`zod@4.6.7`)
- **Target Surface:** `v4 core + classic + mini`
- **Difficulty:** `medium`

## Harbor Validation Commands

```bash
harbor run -p tasks/zod-error-path-filter -a nop -k 1 -o runs/harbor/zod-error-path-filter-nop --no-delete -y
harbor run -p tasks/zod-error-path-filter -a oracle -k 1 -o runs/harbor/zod-error-path-filter-oracle --no-delete -y
```
