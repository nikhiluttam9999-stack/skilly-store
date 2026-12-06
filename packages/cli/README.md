# skilly-store CLI

Official zero-dependency Node.js (`>=18`) CLI to search, inspect, and install verified AI agent skills and coding rules from [Skilly Store](https://skilly-store.vercel.app).

## Usage

```bash
# Search catalog
npx skilly-store search resume

# Inspect trust score, security scan, and verified GitHub source
npx skilly-store inspect paramchoudhary-resumeskills

# Preview install path without modifying disk
npx skilly-store install paramchoudhary-resumeskills --agent claude-code --dry-run

# Install into Antigravity or Claude Code
npx skilly-store install paramchoudhary-resumeskills --agent antigravity
```

## Publishing to npm

```bash
cd packages/cli
npm login
npm publish --access public
```
