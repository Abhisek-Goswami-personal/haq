import { test } from "node:test";
import assert from "node:assert/strict";
import { patterns } from "../../app/phone/lib/patterns.js";
test("patterns across several apps", () => {
  const rows = [
    { id: "1", app: "A", sensor: "contacts" }, { id: "2", app: "A", sensor: "photos" }, { id: "3", app: "A", sensor: "location", times: 80, what: "location" },
    { id: "4", app: "B", sensor: "location" }, { id: "5", app: "C", sensor: "location" },
    { id: "6", kind: "tracker", company: "Meta", app: "A" }, { id: "7", kind: "tracker", company: "Meta", app: "B" },
  ];
  const t = patterns(rows).map((p) => p.text).join("\n");
  assert.match(t, /A shows up with 3 different kinds/); assert.match(t, /A has contacts and photos/); assert.match(t, /3 of your apps have location access/); assert.match(t, /Meta shows up with 2 apps/); assert.match(t, /A used location 80 times/);
  assert.deepEqual(patterns([]), []);
});
