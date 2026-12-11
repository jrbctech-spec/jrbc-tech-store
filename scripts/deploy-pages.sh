#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
project=jrbc-tech-store
domain=loja.jrbctech.com.br
production_branch="${1:?Informe a branch de produção configurada no Cloudflare Pages.}"
if [[ -n "${WRANGLER_BIN:-}" ]]; then
  wrangler=("$WRANGLER_BIN")
else
  wrangler=(npx --no-install wrangler)
fi

projects="$("${wrangler[@]}" pages project list --json)"
if ! node -e '
  const projects = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
  const [name, domain] = process.argv.slice(1);
  process.exit(projects.some(project => project["Project Name"] === name &&
    project["Project Domains"].split(",").map(value => value.trim()).includes(domain)) ? 0 : 1);
' "$project" "$domain" <<< "$projects"; then
  echo "O domínio $domain não foi confirmado no projeto $project." >&2
  exit 1
fi

output=$(mktemp -d)
trap 'rm -rf -- "$output"' EXIT
./scripts/validate-store.sh --build "$output"
"${wrangler[@]}" pages deploy "$output" --project-name "$project" --branch "$production_branch"
