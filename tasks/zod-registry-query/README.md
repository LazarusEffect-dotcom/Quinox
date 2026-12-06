# zod-registry-query: Add getById(), entries(), and find() query APIs to $ZodRegistry

- **Format:** Harbor 0.25.x
- **Repository:** `https://github.com/colinhacks/zod`
- **Base Commit:** `b500a2ee95134f81d74da7911d7378dd2853d042` (`zod@4.6.7`)
- **Target Surface:** `v4 core`
- **Difficulty:** `medium`

## Harbor Validation Commands

```bash
harbor run -p tasks/zod-registry-query -a nop -k 1 -o runs/harbor/zod-registry-query-nop --no-delete -y
harbor run -p tasks/zod-registry-query -a oracle -k 1 -o runs/harbor/zod-registry-query-oracle --no-delete -y
```
