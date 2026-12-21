import assert from "node:assert/strict";
import { test } from "node:test";
import { getHelpDestinations, normalizeUsSearchArea } from "../public/help-destinations.mjs";

const routes = [
  ["human-emergency", ["tel:911"], "hospital emergency department"],
  ["animal-emergency", ["tel:+18884264435", "tel:+18557647661"], "emergency veterinary hospital"],
  ["human-poison", ["tel:911", "tel:+18002221222"], "poison control center"],
  ["animal-poison", ["tel:+18884264435", "tel:+18557647661"], "emergency veterinary hospital"],
];

function mapQuery(href) {
  const map = new URL(href);
  assert.equal(map.origin, "https://www.google.com");
  assert.equal(map.pathname, "/maps/search/");
  assert.equal(map.hash, "");
  assert.deepEqual([...map.searchParams.keys()], ["api", "query"]);
  assert.equal(map.searchParams.get("api"), "1");
  return map.searchParams.get("query");
}

test("each selected path prioritizes the correct U.S. phone numbers without location", () => {
  for (const [kind, hrefs, query] of routes) {
    const out = getHelpDestinations(kind);
    assert.deepEqual(out.phones.map((line) => line.href), hrefs);
    for (const line of out.phones) {
      assert.equal(line.region, "U.S.");
      assert.equal(line.available, "24/7");
      assert.equal(line.feeMayApply, line.label.includes("animals") || line.label === "Pet Poison Helpline");
      assert.match(line.source, /^https:\/\//);
    }
    assert.equal(mapQuery(out.maps.href), query);
    assert.equal(out.maps.choice, "general");
    assert.equal(out.maps.href, out.maps.fallbackHref);
    assert.match(out.outsideUs, /local emergency number/);
    assert.match(out.maps.disclosure, /Call the listed facility to confirm its hours/);
  }
  assert.match(getHelpDestinations("human-emergency").instruction, /^If someone is in immediate danger, call the local emergency number now/);
});

test("only approved destination names resolve", () => {
  for (const kind of [undefined, "", "other", "constructor", "toString", "__proto__", { kind: "human-emergency" }]) {
    assert.equal(getHelpDestinations(kind), null);
  }
});

test("only accepted coarse U.S. areas reach the external maps query", () => {
  assert.equal(normalizeUsSearchArea(" 02108 "), "02108");
  assert.equal(normalizeUsSearchArea("  St.  Louis, mo "), "St. Louis, MO");
  assert.equal(normalizeUsSearchArea("Winston-Salem, nc"), "Winston-Salem, NC");
  const route = getHelpDestinations("animal-emergency", { mapChoice: "manual", area: "St. Louis, MO" });
  assert.equal(route.maps.choice, "manual");
  assert.equal(mapQuery(route.maps.href), "emergency veterinary hospital in St. Louis, MO, United States");
  assert.equal(mapQuery(route.maps.fallbackHref), "emergency veterinary hospital");
});

test("blank or unsupported areas leave a usable map without including input", () => {
  for (const area of [undefined, "", "00000", "SW1A 1AA", "M5V 3L9", "02108-2043", "Springfield", "Springfield, ZZ",
    "123 Example St, CA", "1.23, 4.56", "https://example.invalid", "City\nName, CA", "City/Name, CA", { latitude: 1, longitude: 2 }, "A".repeat(81)]) {
    assert.equal(normalizeUsSearchArea(area), null);
    const { maps } = getHelpDestinations("human-emergency", { mapChoice: "manual", area });
    assert.equal(maps.choice, "general");
    assert.equal(maps.href, maps.fallbackHref);
    assert.equal(mapQuery(maps.href), "hospital emergency department");
    assert.match(maps.areaError, /5-digit U.S. ZIP/);
  }
});

test("provider location is opt-in, conveys no coordinates, and retains a place-free fallback", () => {
  for (const [kind, _phones, query] of routes) {
    const approx = { latitude: 1.23, longitude: 4.56 };
    const { maps } = getHelpDestinations(kind, { mapChoice: "provider-location", area: "02108", ...approx });
    assert.equal(mapQuery(maps.href), query + " near me");
    assert.equal(mapQuery(maps.fallbackHref), query);
    assert.match(maps.disclosure, /Maps may use or ask for your location/);
    assert.match(maps.disclosure, /This site does not request or receive it/);
    const wrongMode = getHelpDestinations(kind, { mapChoice: "other", area: "02108" });
    assert.equal(wrongMode.maps.href, maps.fallbackHref);
  }
});
