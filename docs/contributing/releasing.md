---
title: Releasing
description: What pushing a version tag publishes, what each part needs outside the repository, how to prove the release path locally first, and what to check afterwards.
kind: contributing
related: [contributing/documentation.md, reference/scala-api.md, reference/device-package.md]
---

# Releasing

A release is a tag. Pushing `v1.2.3` to the repository publishes everything a version of
ankka-surface consists of, and nothing else ever publishes: not a merge, not a commit to `main`.
The workflow is
[`.github/workflows/release.yml`](https://github.com/thinkmorestupidless/ankka-surface/blob/main/.github/workflows/release.yml).

## What a tag publishes

| Job | Publishes | To |
|---|---|---|
| `release-page` | the release page, with generated notes | GitHub releases |
| `library` | `ankka-surface_3`, signed, with sources and documentation | Maven Central, group `com.thinkmorestupidless` |
| `device` | the device package `ankka-surface` | npm |
| `marketplace` | the documentation as a Claude Code plugin, at this version | the repository `thinkmorestupidless/ankka-marketplace` |

Both halves carry the tag's version, because they speak one contract: `device` waits for `library`,
so a version whose Scala half did not reach Maven Central is not on npm either.

The documentation site is not part of this workflow. `docs.yml` publishes it, and the plugin a
release publishes is the documentation as it stood at the tag.

A tag with a hyphen, such as `v1.3.0-rc.1`, is a pre-release. It gets the release page, marked as a
pre-release, and nothing reaches a registry.

## The version is the tag

The version comes from git and from nowhere else. sbt-dynver reads the nearest tag: on the commit
tagged `v1.2.3` the build's version is `1.2.3`, and a commit past it or a tree with a changed file
is a `-SNAPSHOT`. Two rules follow.

- `version` is never set in the build. Setting it overrides the tag without saying so.
- No tracked file holds the version. `device/package.json` and the plugin's manifest say `0.0.0` in
  the tree, and each job writes the version into its own checkout.

The `library` job refuses a build whose version is not the tag's, so a dirty checkout fails by name
and does not publish a snapshot.

## What nothing can undo

A version on Maven Central or npm cannot be replaced, and the two names are permanent once
published. So:

- never move or re-push a tag that has published;
- never publish by hand, with the one exception [the first release](#the-first-release) needs;
- a mistake in a release is fixed by the next version.

A re-run of the workflow for a tag is safe: the `library` job asks Maven Central whether the version
is there and uploads nothing a second time, the `device` job asks npm the same, and the
`marketplace` job finds nothing to commit.

## When a release fails part-way

`library`, `marketplace` and `release-page` are independent, so a release can publish some things
and not others. A re-run of a failed job runs the workflow as it was at the tag, which is enough
when the cause was outside the repository, such as a secret that was missing: fix that and re-run
the job.

When the cause is in the workflow or the build, the tag cannot be mended, because a tag is not moved.
Fix it on `main` and release the next version. The version that failed keeps whatever it did
publish, and the notes on its release page should say what it lacks.

## What has to exist outside the repository

| Needed | For | What it is |
|---|---|---|
| `PGP_SECRET` | `library` | the family's signing key: `gpg --armor --export-secret-keys <id> \| base64`. Its public half is on `keyserver.ubuntu.com`, where the portal looks |
| `PGP_PASSPHRASE` | `library` | that key's passphrase |
| `SONATYPE_USERNAME`, `SONATYPE_PASSWORD` | `library` | a user token from the Central Portal, its username and password; the namespace `com.thinkmorestupidless` is already claimed there |
| `MARKETPLACE_REPO_TOKEN` | `marketplace` | a token with `contents: write` on `thinkmorestupidless/ankka-marketplace` |
| the environment `npm` | `device` | a GitHub environment of that name on the repository; a required reviewer goes here if one is wanted |
| the trusted publisher on npm | `device` | set on the package after [the first release](#the-first-release) |

The five secrets are repository secrets, the same ones ankka's own release uses. The `device` job
holds no token: npm trusts the workflow itself. A job whose secret is missing fails and says which.

## The first release

npm attaches a trusted publisher only to a package that exists, so the first version of the device
package is published by hand, once, after that tag's `library` job is green. The tag's `device` job
fails until it is done.

```bash
git checkout v1.2.3 && cd device
npm version 1.2.3 --no-git-tag-version && npm ci && npm test && npm run build
mkdir -p dist-pack && npm pack --pack-destination dist-pack
npm publish ./dist-pack/ankka-surface-1.2.3.tgz --access public
git checkout -- package.json package-lock.json && git switch main
```

Then, in the package's settings on npmjs.com, add a trusted publisher for GitHub Actions: owner
`thinkmorestupidless`, repository `ankka-surface`, workflow `release.yml`, environment `npm`, with
`npm publish` allowed. Set the package to require two-factor authentication and disallow tokens.
Re-run the tag's `device` job: it finds the version on npm and passes. From the next tag the job
publishes.

## Prove the path before the tag

Everything a release does except the upload can be run on a laptop.

What the `library` job would publish, into a directory in place of Maven Central:

```bash
sbt -Dsurface.release.local=/tmp/surface-release publish
find /tmp/surface-release -name '*.pom'
```

```text
/tmp/surface-release/com/thinkmorestupidless/ankka-surface_3/<version>/ankka-surface_3-<version>.pom
```

One module and no second: the job checks the same of the bundle it uploads. The tarball the `device`
job would publish, with the files it carries listed:

```bash
cd device && npm ci && npm run build && npm pack --dry-run
```

And the plugin the `marketplace` job would copy is current when the documentation check passes:

```bash
just docs
```

## Cut a release

From `main`, with the pull request that leads to it merged and green:

```bash
git switch main && git pull
git tag v1.2.3
git push origin v1.2.3
```

Then check each thing it published:

- the workflow run for the tag, every job green;
- the release page;
- `https://repo1.maven.org/maven2/com/thinkmorestupidless/ankka-surface_3/1.2.3/`, which follows the
  upload by minutes to an hour;
- `npm view ankka-surface version`, which answers the tag's version;
- the `ankka-surface` entry in ankka-marketplace's manifest, at the version.
