#!/usr/bin/env bash
set -euo pipefail

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
npm pack --silent --pack-destination "$work"

check() {
  local nest=$1 mode=$2 dir="$work/$1-$2"
  local skipLibCheck=false
  local packages=("@nestjs/common@$nest" "@nestjs/core@$nest" "@nestjs/platform-express@$nest")
  if [[ $mode == graphql ]]; then
    # Apollo declarations reference optional gateway and schema tooling.
    skipLibCheck=true
    if [[ $nest == 11 ]]; then
      packages+=(@nestjs/graphql@13 @nestjs/apollo@13.1.0 graphql@16 @apollo/server@4)
    else
      packages+=(@nestjs/graphql@14 @nestjs/apollo@14 graphql@16 @apollo/server@5 @as-integrations/express5@1)
    fi
  fi
  echo "Testing NestJS $nest ($mode)"
  mkdir "$dir"
  cp test/compatibility/{app,"$mode"}.ts "$dir/"
  (
    cd "$dir"
    echo '{"private":true}' > package.json
    npm install --no-audit --no-fund ../*.tgz "${packages[@]}"
    npm ls @nestjs/common @nestjs/core
    tsc --strict --skipLibCheck "$skipLibCheck" --experimentalDecorators --emitDecoratorMetadata --esModuleInterop \
      --target es2022 --module commonjs "$mode.ts"
    node "$mode.js" > request.log
    node -e '
      const assert = require("node:assert/strict");
      const logs = require("node:fs").readFileSync("request.log", "utf8").trim().split("\n").map(JSON.parse);
      assert.deepEqual(logs.map(r => r.direction), ["inbound", "outbound"]);
      assert.equal(logs[0].route, process.argv[1] === "graphql" ? "/graphql" : "/items/:id");
    ' "$mode"
  )
}

for nest in ${1:-11 12}; do
  check "$nest" rest
  check "$nest" graphql
done
