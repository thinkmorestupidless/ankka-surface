# Thin wrappers: every recipe is one command, and everything works without `just`.

# Enable the commit hooks once per clone.
hooks:
    git config core.hooksPath .githooks

# The Scala module's suites; the integration suites start Postgres in Docker.
test:
    sbt test

# The device package: type check and its tests.
test-device:
    cd device && npm ci && npm run typecheck && npm test

fmt:
    sbt scalafmtAll scalafmtSbt

# The living features, the glossary and the spec that names them.
check:
    uvx --from "git+https://github.com/thinkmorestupidless/speckit-bdd@v0.2.0#subdirectory=checker" speckit-bdd check --root . --glossary GLOSSARY.md --features features --specs specs

# Check every page, then build the site, llms.txt, llms-full.txt, docs-index.json and the skill
docs:
    uv run --project tools/docs docs build

# Refresh included samples and the rendered skill from their sources
docs-sync:
    uv run --project tools/docs docs sync

# The site with live reload, while writing
docs-serve:
    uv run --project tools/docs docs serve
