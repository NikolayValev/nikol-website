#!/bin/sh
# Vercel preview build (branch vercel-preview only; HostGator is still the real
# host). Copies exactly the files in deploy-manifest.txt, minus .htaccess and
# README.md, into public/, so _source/, tools/ and docs/ are never served.
set -e
rm -rf public
grep -v '^#' tools/deploy-manifest.txt | grep -v '^[[:space:]]*$' \
  | grep -vx '.htaccess' | grep -vx 'README.md' \
  | while IFS= read -r f; do
      mkdir -p "public/$(dirname "$f")"
      cp "$f" "public/$f"
    done
