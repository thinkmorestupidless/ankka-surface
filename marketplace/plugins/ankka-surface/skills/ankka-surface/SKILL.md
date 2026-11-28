---
name: ankka-surface
description: What ankka-surface is and how to build on it — a surface, what a person last asked for, held on the server as an ankka event sourced entity so every device renders the same thing and any device steers it; declaring the vocabulary, writing the interpreter, serving the endpoint and its server-sent event streams, pending acts the consumer commits, the focus lane, and the TypeScript device package that renders and steers. Use for any question about adding a surface to an ankka service, a multi-device or voice-steered interface on ankka, SurfaceModel, moves, the rail, utterances, hear and say, or focus.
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

## Reference files

Open the one a task needs; each is one topic and stands alone.

### Start here

- `references/index.md` — What a surface is, why it is held on the server, the two halves that serve and render it, and where in this documentation to start.

### Get started

- `references/get-started/first-surface.md` — Add ankka-surface to an ankka service in Scala, declare a vocabulary and an interpreter, start it, and open, move, say to, show and stream a surface with curl.

### Concepts

- `references/concepts/how-it-works.md` — The components a consumer registers, the path a move and a say take from a device to the journal and back to every device, and what each half of the library owns.
- `references/concepts/the-surface.md` — The parts of a surface, how one move changes several of them together in a fixed order, how the rail keeps the way back, and what the version promises a renderer.
- `references/concepts/the-surface-never-acts.md` — Why an interpreter may only move the surface, how an act a person begins is held as pending until the consumer's own route commits it, and how hearing differs from saying.
- `references/concepts/devices.md` — How a device renders and steers a surface, what showing and a room mean, why a device applies its own moves before the server answers, and how it stays current across reconnects.
- `references/concepts/focus.md` — Why where the attention is now is kept beside the surface as its latest value only, how a device in a room follows a thumb on a phone, and what the focus lane costs.

### Build

- `references/build/declare-a-vocabulary.md` — Declare the shapes, anchor kinds, modifier keys, pending kinds, device classes, rail length and focus keys a surface may hold, and read the refusal a word outside them gets.
- `references/build/write-an-interpreter.md` — Implement the Interpreter seam that turns words said or typed into a move on the surface, hold acts as pending, write reasons a renderer can show, and test it.
- `references/build/serve-surfaces.md` — Register the surface entity, its rows and the optional focus lane in an ankka service, mount the endpoint under a prefix and an ACL, replace its clock, and list an owner's surfaces.
- `references/build/render-and-steer.md` — Use the device package's SurfaceModel to connect a device to a surface, draw every change, open it, move it with an instant local change, say words to it, and leave cleanly.
- `references/build/hear-before-you-say.md` — Steer a surface by voice from a device - say partial words under one utterance so the rail keeps one entry, try a recogniser's alternatives with hear, and plug in an ear of your own.
- `references/build/follow-the-focus.md` — Turn on the focus lane on a device, set where the attention is with a throttled send, and follow another device's focus from a television in a room.

### Reference

- `references/reference/http-api.md` — Every route the surface endpoint serves, with its body, its answer and each refusal, the JSON of every record, and the events of the surface and focus streams.
- `references/reference/device-package.md` — Every export of the ankka-surface npm package - SurfaceModel's options, methods and getters, applyMove, SurfaceError, eventData, and the record and seam types.
- `references/reference/scala-api.md` — Every public type of the ankka-surface Scala module - the companions a consumer extends, the endpoint, the vocabulary, the interpreter seam, and the records, commands and events.
- `references/reference/limitations.md` — What ankka-surface does not do today - releases, authorisation of owners, more than one person per surface, sockets, interpreters that wait, and the focus lane's edges.
- `references/reference/glossary.md` — Look up what each word means in ankka-surface, where every term has exactly one sense and no two words name the same thing.
