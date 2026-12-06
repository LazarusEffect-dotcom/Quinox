# zod-string-collapse-whitespace: Add collapseWhitespace() string normalization check and ZodString method

- **Format:** Harbor 0.25.x
- **Repository:** `https://github.com/colinhacks/zod`
- **Base Commit:** `b500a2ee95134f81d74da7911d7378dd2853d042` (`zod@4.6.7`)
- **Target Surface:** `v4 core + classic + mini`
- **Difficulty:** `small`

## Harbor Validation Commands

```bash
harbor run -p tasks/zod-string-collapse-whitespace -a nop -k 1 -o runs/harbor/zod-string-collapse-whitespace-nop --no-delete -y
harbor run -p tasks/zod-string-collapse-whitespace -a oracle -k 1 -o runs/harbor/zod-string-collapse-whitespace-oracle --no-delete -y
```
