---
title: Focus
description: Why where the attention is now is kept beside the surface as its latest value only, how a device in a room follows a thumb on a phone, and what the focus lane costs.
kind: concept
halves: [surface, device]
related: [build/follow-the-focus.md, concepts/the-surface.md, concepts/devices.md]
---

# Focus

Focus is where the attention is now: the card under a thumb, the outcome a finger rests on. It is
kept beside the surface and apart from it, as the latest value only, so a television can follow a
phone's thumb across a shelf without the surface recording every movement.

## Why focus is not part of the surface

What was asked for and where the attention is change at different speeds. A person asks for a shelf
once and moves their thumb across it many times a second. If focus were a modifier on the surface,
every movement would be a move, an event in the journal and a new version, and the rail and every
renderer would churn with it. So the surface holds what was asked for, journaled and versioned, and
focus is a second lane beside it.

A finger never writes the journal.

## The latest value only

Focus is a key value entity, one per surface, under the surface's id. It holds the device that set it,
its fields, when, and a version of its own. It keeps no history: a slow device that misses some values
is given the latest, which is the only one that matters for where the attention is now.

Its keys are the vocabulary's `focusKeys`, and a key the vocabulary lacks is refused, as the
surface's words are. Empty fields mean nothing is focused.

```json
{"id":"ada","device":"phone-1","fields":{"card":"m1"},"at":"2026-11-13T09:00:12Z","version":1}
```

## Following the focus

A device with the focus lane on streams the focus beside the surface and takes a streamed focus only
at a higher version. A steering device applies its own focus at once and sends it at most once per
interval, with the last value in a window always sent, so a thumb crossing a shelf costs one write
per window and nothing in the journal.

## What it costs

The focus lane is two more components, the focus entity and its rows, registered beside the surface's
two, and a second stream per device. A consumer that does not register it has no focus routes, and a
device that does not turn it on opens no second stream.
