---
name: push
description: Use this skill before pushing tr-plugin-decision to GitHub. Pushing main is a release, because `total-recall plugin install <git url>` clones the default branch. Runs the tests on the Mac mini, the white-label scan and the manifest check, keeps versions in step, tags and pushes.
repo_scoped: true
---

# Push — tr-plugin-decision

No deploy step: `main` is what users install. Treat every push to `main` as a release.

## 1. Pre-flight (all must pass)

```bash
git status --short          # only the changes you mean to ship
```

Tests run on the Mac mini only (never the laptop): ship the tree and run `npm install && npm test` there
(`rsync -a --exclude node_modules --exclude .git ./ mac-mini:tr-gates/tr-plugin-decision/`, then
`total-recall mesh exec macmini "bash -lc 'cd ~/tr-gates/tr-plugin-decision && npm install --silent && npm test'"`).

White-label scan of shipped code (planning docs under `docs/` may name the apps they audit):

```bash
git grep -nE '/Users/[A-Za-z0-9._-]+/|~/(Github|github)/|\b100\.64\.[0-9]+\.[0-9]+\b|\bmacmini\b|festech|moogie|ultrachat' -- . ':!.agent/' ':!docs/'
```

Any match is a blocker. Manifest check:

```bash
tmp=$(mktemp -d) && mkdir -p "$tmp/.agent/skills/total-recall" \
  && (cd "$tmp" && total-recall plugin install "$OLDPWD" && total-recall plugin info decision) ; rm -rf "$tmp"
```

## 2. Version

Bump `version` in both `plugin.json` and `package.json` together whenever shipped behavior changes. Docs-only changes need no bump.

## 3. Commit, tag, push

```bash
git commit -m "<what changed and why>"
git tag v<version>          # only when the version changed
git push origin main --follow-tags
```
