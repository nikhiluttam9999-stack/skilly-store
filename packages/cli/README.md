# skilly-store CLI (`0.1.2`)

Official zero-dependency Node.js (`>=18`) CLI to search, inspect, scan, and install AI agent skills and coding rules from [Skilly Store](https://skilly-store.vercel.app) with `.skilly-lock.json` pinning and team allowlist enforcement.

## Usage

```bash
# Search catalog
npx skilly-store search resume

# Inspect trust score, security scan, and verified GitHub source
npx skilly-store inspect paramchoudhary-resumeskills

# Scan any local skill directory for prompt injection, hidden Unicode, or unsafe sinks
npx skilly-store scan ./my-skill

# Preview install path without modifying disk
npx skilly-store install paramchoudhary-resumeskills --agent claude-code --dry-run

# Install into Antigravity or Claude Code (runs pre-install security scan & pins SHA in .skilly-lock.json)
npx skilly-store install paramchoudhary-resumeskills --agent antigravity

# Enforce a Skilly Teams organization policy before installing
SKILLY_ORG_TOKEN=your-token npx skilly-store install paramchoudhary-resumeskills --org acme-sec --agent claude-code
```

## Security & Lockfile
- **Pre-install scan**: Stages downloaded repositories in a temporary directory, checks `SKILL.md` / `README.md` / `package.json` for prompt injection, zero-width Unicode, SSH/AWS credential sinks, and `curl | sh` patterns, and blocks `high`-severity findings unless `--allow-risky` is explicitly passed.
- **`.skilly-lock.json`**: Records the installed commit SHA, trust grade, target path, and timestamp for reproducible audits.

## Publishing to npm

```bash
cd packages/cli
npm login
npm publish --access public
```
