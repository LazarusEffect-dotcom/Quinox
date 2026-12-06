# zod-array-unique: Add array uniqueness validation check and ZodArray .unique() method

- **Format:** Harbor 0.25.x
- **Repository:** `https://github.com/colinhacks/zod`
- **Base Commit:** `b500a2ee95134f81d74da7911d7378dd2853d042` (`zod@4.6.7`)
- **Target Surface:** `v4 core + classic + mini`
- **Difficulty:** `medium`

## Harbor Validation Commands

```bash
harbor run -p tasks/zod-array-unique -a nop -k 1 -o runs/harbor/zod-array-unique-nop --no-delete -y
harbor run -p tasks/zod-array-unique -a oracle -k 1 -o runs/harbor/zod-array-unique-oracle --no-delete -y
```
