// Pure destination data for the Two Paths help choices. This module does not
// use location APIs, fetch, storage, analytics, or report / account fields.
const phone = (label, number, href, source, feeMayApply = false) => Object.freeze({
  label, number, href, source, region: "U.S.", available: "24/7", feeMayApply,
});

const emergency = phone("Emergency services", "911", "tel:911",
  "https://www.911.gov/calling-911/");
const poisonHelp = phone("Poison Help (people)", "1-800-222-1222", "tel:+18002221222",
  "https://poisonhelp.hrsa.gov/faq/calling-poison-help");
const aspca = phone("ASPCA Poison Control (animals)", "888-426-4435", "tel:+18884264435",
  "https://www.aspca.org/pet-care/aspca-poison-control", true);
const petPoison = phone("Pet Poison Helpline", "855-764-7661", "tel:+18557647661",
  "https://www.petpoisonhelpline.com/faq/", true);

const humanUrgent = "If someone is in immediate danger, call the local emergency number now. In the U.S., call 911.";
const destinations = Object.freeze({
  "human-emergency": {
    instruction: humanUrgent,
    phones: Object.freeze([emergency]),
    search: "hospital emergency department",
  },
  "animal-emergency": {
    instruction: "Call your veterinarian or an emergency veterinary hospital now. If poisoning might be involved, animal poison control can help.",
    phones: Object.freeze([aspca, petPoison]),
    search: "emergency veterinary hospital",
  },
  "human-poison": {
    instruction: humanUrgent + " For possible poisoning in the U.S., call Poison Help.",
    phones: Object.freeze([emergency, poisonHelp]),
    search: "poison control center",
  },
  "animal-poison": {
    instruction: "Call a veterinarian or animal poison control now for possible poisoning.",
    phones: Object.freeze([aspca, petPoison]),
    search: "emergency veterinary hospital",
  },
});

const states = new Set("AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC".split(" "));
const areaHelp = "Enter a 5-digit U.S. ZIP code or a city and 2-letter state, such as Springfield, IL. Do not enter a street address.";
const away = "Opens Google Maps, a separate service. Call the listed facility to confirm its hours and that it can help.";
const locationAway = "Opens Google Maps, a separate service. Maps may use or ask for your location under its own settings and permissions. This site does not request or receive it. Call the listed facility to confirm its hours and that it can help.";

// Accept coarse U.S. searches only. This is a shape check, not a ZIP/city directory.
export function normalizeUsSearchArea(input) {
  if (typeof input !== "string" || input.length > 80 || /[\p{Cc}\p{Cf}]/u.test(input)) return null;
  const value = input.normalize("NFC").trim().replace(/ {2,}/g, " ");
  if (/^[0-9]{5}$/.test(value) && value !== "00000") return value;
  const match = /^([\p{L}\p{M}][\p{L}\p{M} .’'-]{0,49}), *([A-Za-z]{2})$/u.exec(value);
  if (!match || !states.has(match[2].toUpperCase())) return null;
  return match[1].trim() + ", " + match[2].toUpperCase();
}

function mapHref(query) {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set("query", query);
  return url.href;
}

/**
 * Supplies phone options first and a separately actionable map link. Unknown route kinds fail closed.
 * mapChoice: "general" (default), "manual" (typed ZIP/city), or "provider-location".
 * The caller uses "provider-location" only after a person chooses that option. It adds
 * the words "near me", never coordinates, and Google Maps handles any location permissions.
 * Merely constructing the URL does not contact Google Maps; the person must open the link.
 */
export function getHelpDestinations(kind, { mapChoice = "general", area } = {}) {
  if (typeof kind !== "string" || !Object.hasOwn(destinations, kind)) return null;
  const selected = destinations[kind];
  const manualArea = mapChoice === "manual" ? normalizeUsSearchArea(area) : null;
  const choice = mapChoice === "provider-location" ? "provider-location" : manualArea ? "manual" : "general";
  const query = choice === "provider-location" ? selected.search + " near me"
    : manualArea ? selected.search + " in " + manualArea + ", United States" : selected.search;
  return {
    instruction: selected.instruction,
    phones: selected.phones,
    outsideUs: "Outside the U.S., use your local emergency number, poison service, or emergency vet as appropriate.",
    maps: {
      choice,
      href: mapHref(query),
      fallbackHref: mapHref(selected.search),
      label: choice === "provider-location" ? "Use my location in Google Maps" : "Open Google Maps (optional)",
      disclosure: choice === "provider-location" ? locationAway : away,
      areaError: mapChoice === "manual" && !manualArea ? areaHelp : "",
    },
  };
}
