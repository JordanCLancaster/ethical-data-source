// Topic questions (site problem 1, 19 Dec): people answer about their own case, one question at a time,
// then see the result for cases like theirs. Hand-written sets for flagship topics; lane defaults for the rest.
// Each question: id, question text, options [value, label]. key = used to match "cases like yours" (in priority order).

export type Q = { id: string; q: string; help?: string; opts: [string, string][]; key?: number; only?: "now" | "done" };
// Added 19 Dec from the agency intake-form research (MedWatch, FDA pet reporting, NPDS, NHTSA, CPSC):
const ONSET: Q = { id: "onset", q: "How soon after did the first signs show?", opts: [["none", "No signs at all"], ["lt1h", "Within an hour"], ["1-6h", "1 to 6 hours"], ["6-24h", "6 to 24 hours"], ["1-3d", "1 to 3 days"], ["gt3d", "Later than that"]] };
const ROUTE: Q = { id: "route", q: "How did it get in?", opts: [["swallowed", "Swallowed it"], ["skin", "On the skin or fur"], ["breathed", "Breathed it in"], ["eyes", "In the eyes"], ["several", "More than one way"], ["unsure", "Not sure"]] };
const DECHALLENGE: Q = { id: "dechal", q: "What happened when you stopped taking it?", help: "This is the standard check on whether a product caused a reaction.", opts: [["went-away", "It went away"], ["went-away-came-back", "It went away, then came back when I took it again"], ["stayed", "It didn't go away"], ["not-stopped", "I haven't stopped"], ["once", "I only took it once"]] };
const RX_FORM: Q = { id: "form", q: "What kind was it?", opts: [["brand", "Brand name"], ["generic", "Generic"], ["compounded", "Made by a compounding pharmacy"], ["otc", "Over the counter"], ["switched", "Recently switched to a different maker"], ["unsure", "Not sure"]] };
// Medicine outcomes (Jordan, 19 Dec): how sick people were, whether it worked, how long until better, and the
// side effects they actually had, so people can compare with the maker's label list.
const RX_SICK: Q = { id: "sick", key: 2, q: "How sick were you before you took it?", opts: [["mild", "Mild: annoying but managing"], ["moderate", "Moderate: hard to get through the day"], ["severe", "Severe: couldn't function"], ["prevent", "Not sick, it was to prevent something"]] };
const RX_WORKED: Q = { id: "worked", q: "Did it do what it was meant to?", opts: [["yes", "Yes"], ["partly", "Partly"], ["no", "No"], ["worse", "I got worse"], ["early", "Too early to tell"]] };
const RX_BETTER: Q = { id: "better", q: "How long until you felt better?", opts: [["hours", "Within hours"], ["1-2d", "1 to 2 days"], ["3-7d", "3 to 7 days"], ["1-4w", "1 to 4 weeks"], ["longer", "Longer than a month"], ["not-yet", "Not better yet"], ["never", "Never got better on it"]] };
const RX_SIDE: Q = { id: "side", q: "What side effects did you have?", help: "Pick the closest, or write your own.", opts: [["none", "None"], ["stomach", "Stomach upset, nausea or diarrhea"], ["sleep", "Sleep problems or drowsiness"], ["head", "Headache or dizziness"], ["mood", "Mood changes or anxiety"], ["skin", "Rash, itching or swelling"], ["heart", "Racing or pounding heart"]] };
export type QSet = { id: string; who: string; whoLike: (a: Record<string, string>, label: (id: string) => string) => string; qs: Q[]; mismatch?: (a: Record<string, string>) => string | null };

const AGO: Q = { id: "ago", q: "When did it happen?", opts: [["lt2h", "Less than 2 hours ago"], ["2-12h", "2 to 12 hours ago"], ["12-48h", "12 hours to 2 days ago"], ["2-7d", "2 to 7 days ago"], ["gt7d", "More than a week ago"]] };

const DOG_SIZE: Q = { id: "size", key: 1, q: "How big is your dog?", help: "Pick the closest. Size changes what can pass and what gets stuck.", opts: [["toy", "Toy: under 10 lb"], ["small", "Small: 10 to 25 lb"], ["medium", "Medium: 25 to 50 lb"], ["large", "Large: 50 to 90 lb"], ["giant", "Giant: over 90 lb"]] };
const DOG_BREED: Q = { id: "breed", key: 3, q: "What kind of dog?", opts: [["toy-breed", "Toy breed (Chihuahua, Yorkie, Pomeranian…)"], ["terrier", "Terrier"], ["spaniel-small", "Spaniel, beagle or similar"], ["bulldog", "Bulldog, boxer or pit type"], ["retriever", "Lab or retriever"], ["shepherd", "Shepherd, husky or herding dog"], ["hound-large", "Large hound or doodle"], ["giant-breed", "Giant breed (Great Dane, Mastiff, Newfoundland…)"], ["mixed", "Mixed or not sure"]] };
const DOG_AGE: Q = { id: "age", q: "How old is your dog?", opts: [["puppy", "Puppy: under 1 year"], ["adult", "Adult: 1 to 7 years"], ["senior", "Senior: 8 years or older"]] };

const DOG_SOCK: QSet = {
  id: "pets.dog-sock.v1", who: "your dog",
  whoLike: (a, l) => `${l("size")} dogs, ${l("sock").toLowerCase()}`,
  qs: [
    DOG_SIZE, DOG_BREED, DOG_AGE,
    { id: "sock", key: 2, q: "What kind of sock was it?", opts: [["baby", "Baby or toddler sock"], ["ankle", "Ankle or no-show sock"], ["crew", "Regular adult sock"], ["tube", "Tube or knee-high sock"], ["thick", "Thick wool or hiking sock"], ["compression", "Compression or stretchy sock"], ["unsure", "Not sure"]] },
    { id: "count", q: "How many socks?", opts: [["one", "One"], ["two", "Two"], ["more", "More than two"], ["unsure", "Not sure"]] },
    AGO,
    { id: "signs", q: "What has your dog been doing since?", opts: [["normal", "Acting normal"], ["vomit", "Vomiting or trying to"], ["off-food", "Not eating"], ["belly", "Belly pain, hunched or restless"], ["straining", "Straining to poop or no poop"], ["lethargic", "Very tired or weak"]] },
  ],
  mismatch: (a) => dogMismatch(a),
};

function dogMismatch(a: Record<string, string>): string | null {
  const small = a.size === "toy" || a.size === "small", big = a.size === "large" || a.size === "giant";
  if (a.breed === "giant-breed" && small) return "You picked a giant breed and a small size.";
  if (a.breed === "toy-breed" && big) return "You picked a toy breed and a large size.";
  if (a.size === "toy" && (a.breed === "retriever" || a.breed === "shepherd" || a.breed === "hound-large")) return "You picked a big breed and a toy size.";
  return null;
}

const PETS: QSet = {
  id: "pets.default.v1", who: "your animal",
  whoLike: (a, l) => `${l("size")}, ${l("species").toLowerCase()}`,
  qs: [
    { id: "species", key: 1, q: "What kind of animal?", opts: [["dog", "Dog"], ["cat", "Cat"], ["bird", "Bird"], ["small", "Rabbit, guinea pig or other small pet"], ["reptile", "Reptile"], ["other", "Something else"]] },
    { id: "size", key: 2, q: "How big is your animal?", help: "Pick the closest. Size changes how much is too much.", opts: [["tiny", "Tiny: under 2 lb"], ["toy", "Under 10 lb"], ["small", "10 to 25 lb"], ["medium", "25 to 50 lb"], ["large", "50 to 90 lb"], ["giant", "Over 90 lb"]] },
    { id: "age", q: "How old?", opts: [["young", "Young: under 1 year"], ["adult", "Adult"], ["senior", "Older or senior"]] },
    { id: "amount", key: 3, q: "How much did it get?", opts: [["taste", "A lick or a taste"], ["little", "A little"], ["lot", "A lot"], ["unsure", "Not sure"]] },
    ROUTE, AGO, ONSET,
    { id: "signs", q: "How is your animal since?", opts: [["normal", "Acting normal"], ["vomit", "Vomiting or diarrhea"], ["off", "Not eating or hiding"], ["breathing", "Trouble breathing"], ["shaking", "Shaking, wobbly or seizures"], ["lethargic", "Very tired or weak"]] },
  ],
  mismatch: (a) => {
    if ((a.species === "cat" || a.species === "bird" || a.species === "small" || a.species === "reptile") && (a.size === "large" || a.size === "giant")) return "You picked a small kind of animal and a large size.";
    if (a.species === "bird" && a.size && a.size !== "tiny" && a.size !== "toy") return "Most pet birds are under 2 lb.";
    return null;
  },
};

const BODY: Q = { id: "body", key: 2, q: "About how much do you weigh?", help: "Weight changes how strongly things hit you.", opts: [["lt120", "Under 120 lb"], ["120-180", "120 to 180 lb"], ["180-240", "180 to 240 lb"], ["gt240", "Over 240 lb"], ["skip", "Rather not say"]] };
const AGE_ADULT: Q = { id: "agegrp", key: 3, q: "How old are you?", opts: [["18-29", "18 to 29"], ["30-44", "30 to 44"], ["45-64", "45 to 64"], ["65+", "65 or older"]] };

const HEALTH = (who: string, id: string): QSet => ({
  id, who,
  whoLike: (a, l) => `${l("dose").toLowerCase()}, ${l("agegrp")}`,
  qs: [
    { id: "dose", key: 1, q: "How much did you take?", opts: [["label", "What the label or doctor says"], ["more", "A bit more than that"], ["double", "Double or more"], ["unsure", "Not sure"]] },
    { id: "how-long", q: "How long had you been taking it?", opts: [["once", "Just once"], ["days", "A few days"], ["weeks", "A few weeks"], ["months", "Months or longer"]] },
    { id: "with", q: "Anything else in your system at the time?", opts: [["none", "Nothing else"], ["alcohol", "Alcohol"], ["caffeine", "Lots of caffeine"], ["meds", "Other medicines"], ["unsure", "Not sure"]] },
    AGE_ADULT, BODY, AGO, ONSET, DECHALLENGE, ...(id.startsWith("prescriptions") ? [RX_FORM, RX_SICK, RX_WORKED, RX_BETTER, RX_SIDE] : []),
  ],
});

const CARS: QSet = {
  id: "cars.default.v1", who: "your car",
  whoLike: (a, l) => `cars ${l("vage").toLowerCase()}, ${l("miles").toLowerCase()}`,
  qs: [
    { id: "vage", key: 1, q: "How old is the vehicle?", opts: [["0-3", "0 to 3 years"], ["4-7", "4 to 7 years"], ["8-12", "8 to 12 years"], ["13+", "13 years or older"]] },
    { id: "miles", key: 2, q: "About how many miles?", opts: [["lt30", "Under 30,000"], ["30-80", "30,000 to 80,000"], ["80-150", "80,000 to 150,000"], ["150+", "Over 150,000"]] },
    { id: "upkeep", key: 3, q: "How has it been maintained?", opts: [["schedule", "On schedule"], ["mostly", "Mostly"], ["behind", "Behind"], ["unsure", "Not sure (bought used)"]] },
    { id: "warranty", q: "Was it under warranty?", opts: [["factory", "Factory warranty"], ["extended", "Extended warranty"], ["none", "No warranty"], ["unsure", "Not sure"]] },
    { id: "event", q: "What happened when it failed?", opts: [["none", "Nothing worse, I noticed it in time"], ["stranded", "Stranded or towed"], ["crash", "Crash or near-crash"], ["fire", "Smoke or fire"], ["injury", "Someone was hurt"]] },
    AGO,
  ],
};

const APPLIANCES: QSet = {
  id: "appliances.default.v1", who: "your device",
  whoLike: (a, l) => `${l("dage").toLowerCase()} old, ${l("use").toLowerCase()}`,
  qs: [
    { id: "dage", key: 1, q: "How old is it?", opts: [["lt1", "Under a year"], ["1-3", "1 to 3 years"], ["4-7", "4 to 7 years"], ["8+", "8 years or more"]] },
    { id: "use", key: 2, q: "How much was it used?", opts: [["daily", "Every day"], ["weekly", "A few times a week"], ["rare", "Rarely"]] },
    { id: "hazard", key: 3, q: "What happened?", opts: [["stopped", "It stopped working"], ["smoke", "Smoke, melting or a burning smell"], ["fire", "Fire"], ["shock", "Electric shock"], ["burn", "Someone was burned or hurt"], ["leak", "Leak or water damage"]] },
    { id: "parts", q: "Any parts or chargers that weren't original?", opts: [["original", "All original"], ["aftermarket", "Some aftermarket"], ["unsure", "Not sure"]] },
    { id: "warranty", q: "Was it under warranty?", opts: [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]] },
    AGO,
  ],
};

const DIY: QSet = {
  id: "diy.default.v1", who: "you",
  whoLike: (a, l) => `${l("air").toLowerCase()}, ${l("time").toLowerCase()}`,
  qs: [
    { id: "air", key: 1, q: "Where were you?", opts: [["outside", "Outdoors"], ["open", "Inside, window open or fan on"], ["closed", "Inside, closed room"], ["small", "Small space (bathroom, closet)"]] },
    { id: "time", key: 2, q: "How long were you around it?", opts: [["lt5", "Under 5 minutes"], ["5-30", "5 to 30 minutes"], ["30+", "Over 30 minutes"]] },
    ROUTE,
    { id: "gear", q: "Were you wearing any protection?", opts: [["mask", "Mask or respirator"], ["gloves", "Gloves only"], ["none", "Nothing"]] },
    { id: "others", key: 3, q: "Who else was there?", opts: [["alone", "Just me"], ["adults", "Other adults"], ["kids-pets", "Kids or pets too"]] },
    AGO,
  ],
};

const OTHER: QSet = {
  id: "other.default.v1", who: "you",
  whoLike: (a, l) => `${l("serious").toLowerCase()} cases`,
  qs: [
    { id: "serious", key: 1, q: "How serious did it seem at the time?", opts: [["minor", "Minor"], ["moderate", "Moderate"], ["serious", "Serious"]] },
    { id: "first", q: "Had this happened to you before?", opts: [["no", "No, first time"], ["yes", "Yes"]] },
    AGO,
  ],
};

export const PORCH_THEFT_TOPIC = "other/delivery/porch-theft-camera-evidence";
const PORCH_THEFT: QSet = {
  id: "other.delivery.porch-theft.v1", who: "this porch theft",
  whoLike: () => "similar porch theft reports",
  qs: [
    { id: "firsthand_role", q: "How do you know what happened?", opts: [
      ["affected", "It was my package or property"], ["direct_witness", "I saw it happen myself"],
    ] },
    { id: "camera", q: "Is there camera footage of the theft?", key: 2,
      help: "Only tell us whether it exists. Do not send footage or a link.",
      opts: [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]] },
    { id: "police_status", q: "What happened with the police report?", key: 1, opts: [
      ["not_reported", "Not reported to police"], ["no_response_yet", "Reported; no response yet"],
      ["responded", "Police responded"], ["unsure", "I don't know"],
    ] },
    { id: "suspect_status", q: "As far as you know, was anyone identified or caught?", opts: [
      ["not_identified", "No one was identified"], ["identified_not_caught", "Someone was identified but not caught"],
      ["caught", "Someone was caught"], ["unsure", "I don't know"],
    ] },
    { id: "package_recovery", q: "Was the package recovered?", opts: [
      ["not_recovered", "No, it has not been recovered"], ["recovered", "Yes, it was recovered"], ["unsure", "I don't know"],
    ] },
  ],
};

const BY_TOPIC: Record<string, QSet> = { "pets/dogs/sock": DOG_SOCK, [PORCH_THEFT_TOPIC]: PORCH_THEFT };
const BY_LANE: Record<string, QSet> = {
  pets: PETS, supplements: HEALTH("you", "supplements.default.v1"), prescriptions: HEALTH("you", "prescriptions.default.v1"),
  cars: CARS, appliances: APPLIANCES, diy: DIY, other: OTHER,
};

export const CARE: [string, string][] = [["none", "None, it passed on its own"], ["home", "Home care or first aid"], ["called", "Called a vet, doctor or poison line"], ["visit", "Clinic or vet visit"], ["er", "Emergency room or emergency vet"], ["admitted", "Kept overnight or admitted"]];
// The stored answer keys are the same everywhere; only the words change, so a car page doesn't ask about a vet.
// Pets keep the original wording.
const HEALTH_CARE: [string, string][] = [["none", "None, it passed on its own"], ["home", "Home care or first aid"], ["called", "Called a doctor or poison line"], ["visit", "Clinic or doctor visit"], ["er", "Emergency room"], ["admitted", "Kept overnight or admitted"]];
const HURT_CARE: [string, string][] = [["none", "None, nobody was hurt"], ["home", "Home care or first aid"], ["called", "Called a doctor or poison line"], ["visit", "Clinic or doctor visit"], ["er", "Emergency room"], ["admitted", "Kept overnight or admitted"]];
// Topics about a thing or a deal (a car, a dishwasher, a lost package), where the answer isn't mainly about someone's health.
const THING_GROUPS = new Set(["delivery", "housing", "insurance", "moving", "payments", "returns", "subscriptions", "telecom", "warranty"]);
export function aboutThing(topic: string): boolean {
  const [lane, group] = topic.split("/");
  return lane === "cars" || lane === "appliances" || (lane === "other" && THING_GROUPS.has(group)) || (lane === "diy" && group !== "exposure");
}
export function careFor(topic: string): [string, string][] {
  return topic.startsWith("pets/") ? CARE : aboutThing(topic) ? HURT_CARE : HEALTH_CARE;
}
export function careQuestion(topic: string): string {
  return aboutThing(topic) ? "Was anyone hurt? If so, what was the most care needed?" : "What was the most care needed?";
}
export function lastingQuestion(topic: string): string {
  return aboutThing(topic) ? "Did anyone have lasting harm from it?" : "Did it leave any lasting harm?";
}
export function storyHint(topic: string): string {
  return topic.startsWith("pets/") ? "What you did, what the vet or doctor said, how long it took"
    : aboutThing(topic) ? "What you did, what the company or repair shop said, what it cost, how long it took" : "What you did, what the doctor said, how long it took";
}
export const LASTING: [string, string][] = [["no", "No lasting harm"], ["yes", "Yes, some lasting harm"], ["early", "Too early to tell"]];

export function questionsFor(topic: string, lane: string): QSet {
  if (BY_TOPIC[topic]) return BY_TOPIC[topic];
  // Any other dog topic gets the dog size/breed/age questions in place of species and size.
  if (lane === "pets" && topic.startsWith("pets/dogs/")) {
    return { ...PETS, id: "pets.dog.v1", who: "your dog", whoLike: (a, l) => `${l("size")} dogs`, qs: [DOG_SIZE, DOG_BREED, DOG_AGE, ...PETS.qs.filter((q) => ["amount", "route", "ago", "onset", "signs"].includes(q.id))], mismatch: dogMismatch };
  }
  return BY_LANE[lane] ?? OTHER;
}

// Questions where our options aren't the only answers (Jordan, 19 Dec): they get "Something else" with a box to type in.
// Ranges (size, age, time, amounts) stay closed, because every answer already fits one of them.
export const WRITE_IN = new Set(["breed", "species", "sock", "signs", "route", "with", "form", "dechal", "event", "hazard", "parts", "air", "gear", "others", "upkeep", "side"]);
export const OTHER_LABEL = "Something else";
export function labelOf(set: QSet, a: Record<string, string>) {
  return (id: string) => a[id] === "other" && WRITE_IN.has(id) ? (a[`${id}_other`] || OTHER_LABEL) : set.qs.find((q) => q.id === id)?.opts.find(([v]) => v === a[id])?.[1]?.replace(/:.*$/, "") ?? "";
}
