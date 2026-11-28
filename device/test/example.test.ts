// The samples the documentation shows, run against the fakes so a page never shows code that does
// not work. Each region between `docs:start` and `docs:end` is copied into a page by `docs sync`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SurfaceModel } from "../src/index.ts";
import type { Hearing, SurfaceModelOptions } from "../src/index.ts";
import { FakeEventSource, asEventSource, fakeFetch, surface, tick } from "./fakes.ts";

// docs:start steer
async function steer(model: SurfaceModel, draw: (text: string) => void): Promise<void> {
  model.subscribe((surface) => {
    draw(surface === null ? "nothing to show" : `${surface.shape} ${surface.anchor?.id ?? ""}`.trim());
  });
  await model.connect();
  if (model.surface === null) await model.open("ada");

  await model.move({ shape: "item", anchor: { kind: "market", id: "m1" }, request: "show me the market" });

  const said = await model.say("sort by newest");
  if (!said.understood) draw(said.reason ?? "not understood");
}
// docs:end steer

// docs:start hearing
async function onHearing(model: SurfaceModel, utterance: string, hearing: Hearing): Promise<void> {
  if (hearing.kind === "partial") {
    await model.say(hearing.text, utterance);
  } else if (hearing.kind === "final") {
    const said = await model.say(hearing.text, utterance);
    if (said.understood) return;
    for (const alternative of hearing.alternatives) {
      const heard = await model.hear(alternative);
      if (heard.understood) {
        await model.say(alternative, utterance);
        return;
      }
    }
  }
}
// docs:end hearing

test("the documentation's device steers a surface it had to open", async () => {
  FakeEventSource.reset();
  const { fetch, calls } = fakeFetch([
    { status: 404, body: "not found" },
    { status: 200, body: surface({ owner: "ada", shape: "home", version: 1 }) },
    { status: 200, body: surface({ owner: "ada", shape: "home", version: 2 }) },
    { status: 200, body: surface({ shape: "item", anchor: { kind: "market", id: "m1" }, version: 3 }) },
    {
      status: 200,
      body: { understood: false, reason: "nothing sorts by newest here", surface: surface({ shape: "item", version: 3 }) },
    },
  ]);
  const drawn: string[] = [];
  // docs:start construct
  const options: SurfaceModelOptions = {
    baseUrl: "/api/surfaces",
    id: "ada",
    device: "kitchen-tv",
    deviceClass: "tv",
    room: true,
  };
  // docs:end construct
  const model = new SurfaceModel({ ...options, fetch, EventSource: asEventSource });

  await steer(model, (text) => drawn.push(text));

  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url}`),
    [
      "GET /api/surfaces/ada",
      "POST /api/surfaces/ada/open",
      "POST /api/surfaces/ada/show",
      "POST /api/surfaces/ada/moves",
      "POST /api/surfaces/ada/say",
    ],
  );
  assert.deepEqual(calls[2]!.body, { device: "kitchen-tv", deviceClass: "tv", room: true });
  // Drawn: nothing, the opened home, the local fold of the move, the server's answer, the reason.
  assert.deepEqual(drawn, ["nothing to show", "home", "home", "item m1", "item m1", "nothing sorts by newest here"]);
  assert.equal(model.surface?.version, 3);
});

test("the documentation's ear says partials under one utterance and tries the alternatives", async () => {
  FakeEventSource.reset();
  const said = (understood: boolean, version: number) => ({
    status: 200,
    body: { understood, reason: understood ? null : "no", surface: surface({ version }) },
  });
  const { fetch, calls } = fakeFetch([
    said(true, 2),
    said(false, 2),
    { status: 200, body: { understood: false, reason: "no", move: null } },
    { status: 200, body: { understood: true, reason: null, move: { anchor: { kind: "theme", id: "newcastle" } } } },
    said(true, 3),
  ]);
  const model = new SurfaceModel({ baseUrl: "/api/surfaces", id: "ada", device: "phone-1", deviceClass: "phone", fetch, EventSource: asEventSource });

  await onHearing(model, "u-1", { kind: "partial", text: "new" });
  await onHearing(model, "u-1", { kind: "final", text: "new castle", alternatives: ["new car sale", "newcastle"] });

  assert.deepEqual(
    calls.map((c) => [c.url.split("/").at(-1), c.body]),
    [
      ["say", { text: "new", utterance: "u-1" }],
      ["say", { text: "new castle", utterance: "u-1" }],
      ["hear", { text: "new car sale" }],
      ["hear", { text: "newcastle" }],
      ["say", { text: "newcastle", utterance: "u-1" }],
    ],
  );
  assert.equal(model.surface?.version, 3);
});

test("the documentation's focus is shown at once and sent to the server", async () => {
  FakeEventSource.reset();
  const { fetch, calls } = fakeFetch([
    { status: 200, body: surface({ version: 1 }) },
    { status: 200, body: surface({ version: 2 }) },
    { status: 200, body: { id: "ada", device: "", fields: {}, at: "1970-01-01T00:00:00Z", version: 0 } },
    { status: 200, body: { id: "ada", device: "phone-1", fields: { card: "m1" }, at: "t", version: 1 } },
  ]);
  const highlighted: Array<string | undefined> = [];
  const highlight = (card: string | undefined) => highlighted.push(card);
  // docs:start focus
  const options: SurfaceModelOptions = {
    baseUrl: "/api/surfaces",
    id: "ada",
    device: "phone-1",
    deviceClass: "phone",
    focus: true,
  };
  // docs:end focus
  const model = new SurfaceModel({ ...options, fetch, EventSource: asEventSource, focusIntervalMs: 0 });
  // docs:start focus-use
  model.subscribeFocus((focus) => highlight(focus.fields["card"]));
  await model.connect();

  // Under the thumb now: shown here at once, sent at most once per interval.
  model.focus({ card: "m1" });
  // docs:end focus-use
  await tick();

  assert.deepEqual(calls[3], { url: "/api/surfaces/ada/focus", method: "PUT", body: { device: "phone-1", fields: { card: "m1" } } });
  assert.equal(FakeEventSource.last.url, "/api/surfaces/ada/focus/stream");
  assert.deepEqual(highlighted, [undefined, "m1", "m1"]);
  assert.equal(model.focused?.version, 1);
  await model.disconnect().catch(() => undefined);
});
