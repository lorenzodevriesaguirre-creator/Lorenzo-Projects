#!/usr/bin/env bash
# Run after committing the complete release, including any Netlify function changes.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ $(git branch --show-current) != main || -n $(git status --porcelain -- .) ]]; then
  echo 'Commit all Lorenzo Stack changes on main before publishing.' >&2
  exit 1
fi

for test in test*.mjs; do
  node "$test"
done

git push origin HEAD:refs/heads/main
if [[ $(git ls-remote origin refs/heads/main | cut -f1) != "$(git rev-parse HEAD)" ]]; then
  echo 'GitHub could not verify this version. Publication stopped.' >&2
  exit 1
fi
netlify deploy --site ccba1d61-7797-4468-b8e5-e1362effcd6a --prod --message "Lorenzo Stack $(git rev-parse --short HEAD)"
