// ankka-surface: a surface is the representation of what a person last asked for, held on the
// server as an event sourced entity, rendered by any number of devices and steered from any of
// them. One Scala module on ankka's published SDK, `com.thinkmorestupidless:ankka-surface_3`, and
// one TypeScript package beside it, `ankka-surface` on npm (`device/`), for the device that renders
// and steers. Released on its own cadence against a published ankka version (`V.ankka` in
// project/Dependencies.scala); `sbt -Dankka.version=<v>` picks another.

import Dependencies.*

ThisBuild / scalaVersion  := V.scala
ThisBuild / organization  := "com.thinkmorestupidless"
ThisBuild / versionScheme := Some("early-semver")

ThisBuild / homepage := Some(url("https://github.com/thinkmorestupidless/ankka-surface"))
ThisBuild / licenses := List("Apache-2.0" -> url("https://www.apache.org/licenses/LICENSE-2.0"))
ThisBuild / developers := List(
  Developer(
    "thinkmorestupidless",
    "Trevor Burton-McCreadie",
    "",
    url("https://github.com/thinkmorestupidless")
  )
)

// There is no `ThisBuild / version`, and there must never be one: the version is sbt-dynver's, from
// the nearest `v*` tag (a commit past it or a dirty tree is a -SNAPSHOT). Setting it anywhere
// silently overrides the tag, which is the one thing a release must not do.

// The local proof of the release path: `-Dsurface.release.local=<dir>` points `publish` at a
// Maven-layout directory in place of the Central Portal, so the published module, its sources,
// documentation and POM can be looked at before anything is public.
ThisBuild / publishTo := sys.props
  .get("surface.release.local")
  .map(dir =>
    Resolver.file("local-release", file(dir))(Patterns(true, Resolver.mavenStyleBasePattern))
  )
  .orElse((ThisBuild / publishTo).value)

// Tests are serialised: the integration suites share one Postgres and contend when they overlap.
Global / concurrentRestrictions += Tags.limit(Tags.Test, 1)

lazy val commonSettings = Seq(
  scalacOptions ++= Seq("-deprecation", "-feature", "-Wunused:all", "-Werror", "-source:3.7"),
  javacOptions ++= Seq("--release", "21"),
  Test / fork              := true,
  Test / parallelExecution := false,
  libraryDependencies ++= Seq(munit % Test)
)

/**
 * The surface: its entity, its rows, its endpoint, the interpreter seam and the vocabulary a
 * consumer declares.
 */
lazy val surface = project
  .in(file("surface"))
  .settings(commonSettings)
  .settings(
    name := "ankka-surface",
    description := "A surface: what a person last asked for, held as an ankka entity, rendered by any device and steered from any of them.",
    libraryDependencies ++= Seq(
      ankkaSdk,
      ankkaRuntime,
      ankkaHttp,
      ankkaTestkit % Test,
      logback      % Test
    )
  )

lazy val root = project
  .in(file("."))
  .aggregate(surface)
  .settings(name := "ankka-surface-root", publish / skip := true)
