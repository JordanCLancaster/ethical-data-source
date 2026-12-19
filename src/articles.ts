// Articles (started 19 Dec 2026). Jordan: the site writes its own articles on questions that haven't been
// investigated enough; each says it comes from this company, which gathers ethical data from individual
// people's reports, and links into the topic survey. SEO research (research/2026-12-19-seo-aeo-plan.md):
// short answer first, our own counts, expert sources, emergency box, link to the survey, no dose numbers,
// 2-3 a week at most, never mass-produced. Every fact below was checked against the source it cites.

export type Article = {
  slug: string; title: string; description: string; topic: string; lane: string; related?: string[];
  published: string; updated: string;
  short: string; // the quick answer, in plain words
  body: string;  // tiny markdown: ## headings, - lists, **bold**, [links](https://...)
  sources: { name: string; url: string; note: string }[];
};

export const ARTICLES: Article[] = [
  {
    slug: "dog-ate-ibuprofen",
    title: "My dog ate ibuprofen (Advil, Motrin): what happens and what to do",
    description: "Why ibuprofen is dangerous for dogs, the signs to watch for, what a vet usually does, and what other owners reported.",
    topic: "pets/dogs/ibuprofen", lane: "pets",
    published: "2026-12-19", updated: "2026-12-19",
    short: "Ibuprofen is a human painkiller that dogs handle badly, so call your vet or a pet poison line now, even if your dog seems fine. Signs often take hours to show, and early treatment protects the stomach and kidneys.",
    body: `## Why it's a problem for dogs
Ibuprofen belongs to the same family of painkillers as aspirin and naproxen (NSAIDs). In dogs it blocks the body chemicals that keep blood flowing to the stomach lining and the kidneys. At lower amounts that tends to mean stomach irritation and ulcers. At higher amounts the kidneys can be hurt too, and very large amounts can affect the brain.

Vets rarely prescribe it for dogs, because there are dog-specific painkillers with a much wider safety margin. Never give a dog a human painkiller without a vet telling you to.

## Signs to watch for
- Vomiting, sometimes with blood or dark "coffee grounds"
- Black, tarry stools
- Not eating, belly pain, weakness, pale gums
- Drinking and peeing much more, or much less, than usual
- Wobbliness, dullness or seizures after large amounts

Signs can start within hours or take a few days, so a dog that looks normal right now isn't necessarily in the clear.

## What to do right now
- **Call your vet, an emergency vet, or a pet poison line.** Have the package ready: the strength of the tablets, how many could be missing, when it happened, and your dog's weight.
- **Don't make your dog vomit unless a vet tells you to.**
- Keep the rest of the pills out of reach, and check whether anything else was chewed.

## What a vet usually does
If it was recent, a vet may make the dog vomit and give activated charcoal to soak up what's left. Then it's usually stomach-protecting medicine and, depending on the amount, IV fluids and blood tests to watch the kidneys over a few days. How it goes depends on the amount and how quickly treatment starts; in some dogs the kidney or liver damage is permanent.

## What other owners reported
Our counts come only from people who tell us what happened to their own dog. Answer a few quick questions about your dog to see the cases most like yours, and your answers help the next person.`,
    sources: [
      { name: "Pet Poison Helpline: Ibuprofen", url: "https://www.petpoisonhelpline.com/poison/ibuprofen/", note: "Signs (stomach ulcers, kidney problems, neurological signs); call line and fee." },
      { name: "PDSA: Ibuprofen poisoning in dogs and cats", url: "https://www.pdsa.org.uk/pet-help-and-advice/pet-health-hub/conditions/ibuprofen-poisoning-in-dogs-and-cats", note: "Lower amounts affect the stomach, higher amounts the kidneys; activated charcoal only helps if recent." },
      { name: "Veterinary Partner (VIN): Ibuprofen toxicity", url: "https://veterinarypartner.vin.com/doc/?id=5276921", note: "Narrow safety margin in dogs; rarely prescribed; stomach then kidney effects." },
      { name: "VCA Animal Hospitals: Ibuprofen poisoning in dogs", url: "https://vcahospitals.com/know-your-pet/ibuprofen-poisoning-in-dogs", note: "Most cases come from dogs getting into owners' medicine; liver or kidney damage can be permanent in some recovered dogs." },
      { name: "A case-control study of acute ibuprofen toxicity in dogs (Prev Vet Med, 1998)", url: "https://pubmed.ncbi.nlm.nih.gov/9646335/", note: "Even small amounts may need aggressive treatment in some dogs." },
    ],
  },
  {
    slug: "dog-ate-chocolate",
    title: "My dog ate chocolate: which kinds are dangerous and what to do",
    description: "Why chocolate is toxic to dogs, why dark and baking chocolate are worse than milk chocolate, the signs and timing, and what other owners reported.",
    topic: "pets/dogs/dark-chocolate", lane: "pets", related: ["pets/dogs/milk-chocolate", "pets/dogs/chocolate-chip-cookies"],
    published: "2026-12-19", updated: "2026-12-19",
    short: "Chocolate contains theobromine and caffeine, which dogs clear slowly. Baking chocolate and cocoa powder are the most dangerous, dark next, milk chocolate much less, white chocolate barely at all. Call your vet or a pet poison line with the type and amount.",
    body: `## Why chocolate is toxic
Chocolate contains two stimulants, theobromine and caffeine. Dogs process them slowly, so they build up and overstimulate the heart and nervous system.

## Which chocolate matters most
- **Most dangerous:** unsweetened baking chocolate and cocoa powder
- **Next:** semisweet and dark chocolate
- **Much less:** milk chocolate
- **Barely any:** white chocolate

So "a bite of a milk chocolate bar" and "half a bar of baking chocolate" are very different situations. The size of your dog matters as much as the amount.

## Signs and timing
Signs usually show **6 to 12 hours** after eating: thirst, vomiting, diarrhea, a swollen belly and restlessness. With larger amounts it can move on to a racing or irregular heartbeat, tremors, overheating and seizures. In bad cases signs can last up to three days.

## What to do right now
- **Call your vet or a pet poison line** with the wrapper: the type of chocolate, roughly how much, when, and your dog's weight.
- If it was very recent and your dog is still acting normal, a vet may make them vomit. **Don't do it at home unless a vet tells you to.**

## What a vet usually does
There's no antidote, so care is about calming the effects: controlling vomiting and tremors, watching and treating the heart rhythm, fluids to help flush it out, and managing temperature. Getting it out early tends to make the whole thing milder.

## What other owners reported
Our counts come only from people who tell us what happened to their own dog. Answer a few quick questions about your dog and the chocolate to see the cases most like yours.`,
    sources: [
      { name: "Merck Veterinary Manual: Chocolate Toxicosis in Animals (C. Hayes, DVM, ASPCA APCC; reviewed Sep 2024, updated Feb 2026)", url: "https://www.merckvetmanual.com/toxicology/food-hazards/chocolate-toxicosis-in-animals", note: "Theobromine and caffeine; ranking of chocolate types; signs 6-12 hours, up to 72 hours; vomiting only if recent; supportive care." },
    ],
  },
  {
    slug: "dog-swallowed-a-sock",
    title: "My dog swallowed a sock: will it pass, and when is it an emergency?",
    description: "Why socks can block a dog's gut, the warning signs, why you shouldn't make your dog vomit at home, what vets do, and what other owners reported.",
    topic: "pets/dogs/sock", lane: "pets",
    published: "2026-12-19", updated: "2026-12-19",
    short: "Some socks pass, but cloth can bunch up and block the stomach or intestines, which can become life-threatening. Call your vet as soon as you know, even if your dog seems fine, and don't make your dog vomit unless the vet says so.",
    body: `## Why socks are a problem
A sock doesn't digest. It can sit in the stomach, or move into the intestines and bunch up, blocking food, water and gas. Long thin things like string or a stretched-out sock are worse, because the gut can bunch around them and tear. A blockage that isn't treated can lead to infection inside the belly.

## Warning signs
- Vomiting, especially again and again
- Not eating, or not keeping water down
- Belly pain, a hunched back, restlessness
- Straining with little or no poop, or diarrhea
- Very tired or weak

These can show within hours or only after a day or more, so keep watching even if your dog seems normal at first.

## What to do right now
- **Call your vet.** Tell them roughly when it happened, what kind and size of sock, and whether it was swallowed whole or chewed up.
- **Don't make your dog vomit at home unless your vet tells you to.** Some objects do more damage coming back up than going down.
- If your vet says to watch at home, check every poop and watch for any of the signs above.

## What vets usually do
If it was recent, a vet may make the dog vomit safely, or pull the sock out of the stomach with a camera (endoscopy) under anesthesia. X-rays or ultrasound help find it. If it has moved on and is blocking the gut, surgery is usually needed. Small objects that aren't causing a full blockage are sometimes watched in hospital with fluids.

## What other owners reported
Our counts come only from people who tell us what happened to their own dog. Size, breed and the kind of sock all matter, so answer a few quick questions about your dog and the sock to see the cases most like yours.`,
    sources: [
      { name: "Cornell Riney Canine Health Center: Gastrointestinal foreign body obstruction in dogs (updated Dec 2024)", url: "https://www.vet.cornell.edu/departments-centers-and-institutes/riney-canine-health-center/canine-health-topics/gastrointestinal-foreign-body-obstruction-dogs", note: "Socks and clothing as common objects; signs; imaging; surgery vs endoscopy vs monitoring; risks of linear objects." },
      { name: "PetMD: What to do if your dog swallowed something (reviewed by M. Boldan, DVM, Dec 2025)", url: "https://www.petmd.com/dog/emergency/common-emergencies/e_dg_swallowed_objects", note: "Call the vet right away; don't induce vomiting unless a vet says to." },
      { name: "American Kennel Club: Intestinal blockage in dogs", url: "https://www.akc.org/expert-advice/health/intestinal-blockage-in-dogs", note: "Vomiting as the most common sign; when to contact the vet." },
    ],
  },
];
