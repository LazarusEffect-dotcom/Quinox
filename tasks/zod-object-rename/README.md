# zod-object-rename: Add ZodObject .rename() method with key collision checks and static type mapping

- **Format:** Harbor 0.25.x
- **Repository:** `https://github.com/colinhacks/zod`
- **Base Commit:** `b500a2ee95134f81d74da7911d7378dd2853d042` (`zod@4.6.7`)
- **Target Surface:** `v4 core + classic`
- **Difficulty:** `large`

## Harbor Validation Commands

```bash
harbor run -p tasks/zod-object-rename -a nop -k 1 -o runs/harbor/zod-object-rename-nop --no-delete -y
harbor run -p tasks/zod-object-rename -a oracle -k 1 -o runs/harbor/zod-object-rename-oracle --no-delete -y
```
