---
name: ankka-surface
description: What ankka-surface is and how to build on it — a surface, what a person last asked for, held on the server as an ankka event sourced entity so every device renders the same thing and any device steers it; declaring the vocabulary, writing the interpreter, serving the endpoint and its server-sent event streams, pending acts the consumer commits, the focus lane, and the TypeScript device package that renders and steers. Use for any question about adding a surface to an ankka service, a multi-device or voice-steered interface on ankka, SurfaceModel, moves, the rail, utterances, hear and say, or focus.
pages:
  - index.md
  - get-started/first-surface.md
  - concepts/how-it-works.md
  - concepts/the-surface.md
  - concepts/the-surface-never-acts.md
  - concepts/devices.md
  - concepts/focus.md
  - build/declare-a-vocabulary.md
  - build/write-an-interpreter.md
  - build/serve-surfaces.md
  - build/render-and-steer.md
  - build/hear-before-you-say.md
  - build/follow-the-focus.md
  - reference/http-api.md
  - reference/device-package.md
  - reference/scala-api.md
  - reference/limitations.md
  - reference/glossary.md
---

# ankka-surface

A surface is the representation of what a person last asked for: a shape, an anchor, modifiers, a
pending act, a rail of the last requests, the devices showing it, and a version. The server half is a
Scala library a consumer registers in its own ankka service; the device half is a TypeScript package
that holds one surface on one device. They speak one HTTP API.

## Rules

1. **The words are the consumer's.** Every shape, anchor kind, modifier key, pending kind, device
   class and focus key is declared in a `Vocabulary`; a word outside it is refused with `400` naming
   it. Never put a product's words into the library, and never invent a word a renderer does not
   draw.
2. **The surface never acts.** An interpreter returns a move or a reason, and does nothing else. An act
   a person begins is a `pending` on the surface; committing it is a route of the consumer's own,
   which then clears it with `clearPending`. Never write an interpreter that places, sends or pays.
3. **A move is one change with several parts**, applied in the fold's order: shape, anchor
   (`clearAnchor` wins), modifiers cleared then set, pending (`clearPending` wins), then the request
   onto the rail. One move is one event and one version. Do not split a change into several moves.
4. **The version decides.** A device takes a surface from an answer or the stream only at a higher
   version than it holds. Never reorder by arrival time.
5. **A device applies its own move locally, never a say.** `SurfaceModel.move` does it; a refusal
   restores the surface and throws `SurfaceError`. `say` waits for the interpreter.
6. **A device fetches before it streams**, on every connect and reconnect, and calls `show` on
   connect and `hide` on leaving. `SurfaceModel` does all of it; a hand-written device must too.
7. **Hear before you say.** `hear` asks the interpreter with nothing kept; `say(text, utterance)`
   under one utterance leaves one rail entry. An interpreter fed partial words must be safe on a
   prefix.
8. **Focus is not the surface.** Where the attention is goes to the focus lane, a key value entity
   with the latest value only, never into a move or a modifier. It needs `focusKeys` in the vocabulary,
   the `FocusLane` on the endpoint and `focus: true` on the device.
9. **The ACL is the consumer's.** The library holds the owner's name only and does not compare it
   with the caller. `Acl.AllowAll` is for tests.
10. **Register the projection runtime.** Without `ProjectionRuntime()` moves succeed and no device is
    streamed anything.
11. **Every command carries its time**, stamped by the endpoint from a clock the consumer may replace.
    A consumer calling the entity directly stamps its own.

## Before writing

- What are the shapes, and which one does a surface open on?
- What is each shape about (anchor kinds), and how is it qualified (modifier keys)?
- Which acts can a person begin from the surface, and which route commits each?
- Does any device follow another's attention? Then the focus lane, and its keys.
- Who may reach whose surface? That is the endpoint's ACL, or a route in front of it.

## Mistakes to check for

- `/say` on a surface nobody opened answers `404`, where `/moves` answers `409`.
- A `railLength` on the device that differs from the vocabulary's makes the local fold disagree with
  the server until the answer arrives.
- Closing a surface does not clear its focus.
- `GET /?owner=` reads the view and lags; read `GET /{id}` for the current surface.
- Calling a browser's `fetch` detached from the window throws "Illegal invocation"; the model wraps it.
