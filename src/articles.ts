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
  {
    slug: "dog-ate-grapes-or-raisins",
    title: "My dog ate grapes or raisins: how dangerous is it, and what to do",
    description: "What records of 31,425 dogs show after grapes or raisins, the warning signs and timing, what a vet does, and why getting them out early matters.",
    topic: "pets/dogs/raisins", lane: "pets", related: ["pets/dogs/single-grape", "pets/cats/grapes-or-raisins"],
    published: "2026-12-22", updated: "2026-12-22",
    short: "Call your vet or a pet poison line now, even if your dog seems fine. Most dogs in the studies lived, but every one of them had been taken to a vet, and grapes and raisins can cause kidney failure. Nobody can tell you an amount that is safe for every dog.",
    body: `## Why grapes and raisins are a problem
In some dogs they damage the kidneys. The leading suspect is tartaric acid, a natural acid in the fruit. How much is in a grape varies, so two dogs can eat the same number and end up very differently. Raisins, currants and sultanas count too, and so do foods made with them, like fruitcake and trail mix.

## What the records show
The largest study so far looked at emergency clinic records in the UK from 2018 to 2024.
- It found **31,425 likely cases in dogs**. 295 of them (0.9%) died or were put to sleep.
- Fresh grapes: 1.7% died. Raisins and other dried or cooked grapes: 0.5%. The dried-fruit cases also got more treatment, so this doesn't prove raisins are safer.
- Dogs over 11 died most often: 9.8%, against 0.2% of dogs 2 or younger.
- **22% of the dog cases came in December.**

Two smaller studies fit with that. In one, 138 of 139 dogs lived, and 8 of the 120 that had blood tests had a kidney injury. In the other, all 606 dogs lived to go home.

These numbers come from dogs that got to a vet. They can't tell you what happens to a dog that stays home.

## Signs and timing
- **Within 6 to 12 hours:** vomiting or diarrhea, then tiredness and not eating.
- **Within 1 to 3 days:** in the worst cases the kidneys stop working, and the dog makes little or no pee. Most dogs that reach that point don't survive.

A dog can look fine at first and still be in trouble, so don't wait for signs.

## What to do right now
- **Call your vet, an emergency vet, or a pet poison line.** Tell them what was eaten, roughly how much, when, and your dog's weight.
- **Ask before trying anything at home.** Vets have medicine made for bringing it up safely.
- Keep the packet, and move the rest out of reach.

## What a vet usually does
The first step is getting the fruit out, usually by making the dog vomit. In the large study, that was the treatment most strongly linked to survival, though dogs that arrive early may do better anyway. It can still be worth going later: in one study, fruit was still coming up more than 12 hours after it was eaten. After that a vet may give fluids through a vein and check the kidneys with blood tests.

## What other owners reported
Our counts come only from people who tell us what happened to their own dog. If this happened to you before, your answers help the next person decide.`,
    sources: [
      { name: "Grape ingestion in dogs and cats, 64 UK emergency centers (Front Vet Sci, 2026)", url: "https://doi.org/10.3389/fvets.2026.1812885", note: "31,425 dogs, 295 deaths (0.9%); fresh 1.7%, dried or cooked 0.5%; 9.8% over age 11; 22.0% of dog cases in December; emptying the stomach most strongly linked to survival, cause not proven." },
      { name: "Merck Veterinary Manual: Grape, Raisin, and Tamarind Toxicosis in Dogs (C. Hayes, DVM; reviewed Sep 2024)", url: "https://www.merckvetmanual.com/toxicology/food-hazards/grape-raisin-and-tamarind-vitis-spp-tamarindus-spp-toxicosis-in-dogs", note: "Tartaric acid is the proposed cause and varies; vomiting or diarrhea in 6 to 12 hours; kidney failure in 24 to 72 hours; prompt emptying of the stomach." },
      { name: "139 dogs that ate grapes or raisins (J Vet Emerg Crit Care, 2020)", url: "https://doi.org/10.1111/vec.12905", note: "138 lived, 1 died; 8 of 120 with blood tests had a kidney injury." },
      { name: "606 dogs at UK emergency clinics (J Vet Emerg Crit Care, 2021)", url: "https://doi.org/10.1111/vec.13025", note: "All 606 lived to go home; fruit found in vomit more than 12 hours after eating." },
    ],
  },
  {
    slug: "cat-ate-lily",
    title: "My cat ate a lily or got pollen on its fur: what to do now",
    description: "Why lilies can shut down a cat's kidneys, which ones are dangerous, why the first 18 hours matter, and what three studies of cats show.",
    topic: "pets/cats/lily-petal-or-flower-eaten", lane: "pets", related: ["pets/cats/lily-pollen-on-fur-or-nose", "pets/cats/lily-vase-water", "pets/cats/lily-bouquet-in-home-not-seen-eating"],
    published: "2026-12-22", updated: "2026-12-22",
    short: "This is an emergency. Go to a vet now and don't wait for signs. Any part of a true lily or daylily can cause kidney failure in a cat, including the pollen and the vase water. Cats treated early usually live. After about 18 hours without treatment, the kidney damage is usually permanent.",
    body: `## Which lilies are dangerous
- **Dangerous to a cat's kidneys:** true lilies (Easter, Asiatic, Japanese show and stargazer lilies) and daylilies.
- **Every part counts:** stem, leaves, flowers, pollen and the water in the vase. Licking a few grains of pollen off the fur can be enough.
- **Lilies in name only:** calla and peace lilies don't cause kidney failure in cats, but can still make them sick. **Lily of the valley** is different again: it can cause a dangerous heart rhythm, so treat that as an emergency too.

Not sure which one you have? Treat it as dangerous until a vet says otherwise.

## Signs and timing
- **First 12 hours:** drooling, vomiting, not eating, being quieter than usual.
- **1 to 3 days:** kidney failure.

## What to do right now
- **Go to your vet or an emergency vet.** Call on the way.
- **Take the plant or a photo of it,** kept where your cat can't reach it.
- Tell them when it could have happened, even if you only found chewed leaves or pollen.

## What a vet usually does
If it was recent, a vet may make the cat vomit to get the plant out. Then it's usually fluids through a vein to protect the kidneys, with blood tests to watch them.

## What the records show
- **25 cats treated within 48 hours of eating a lily:** all 25 lived to go home. Of the 23 kept on fluids, 17 had normal kidney tests the whole time.
- **112 cats seen after contact with lilies:** close to half had a kidney injury. Every cat kept in the hospital lived. Survival was lower among cats treated without a hospital stay.
- **57 cats whose owners called a poison line:** 87% had no signs or brief signs that passed, and 5% were put to sleep for kidney failure. 93% had been seen by a vet quickly. Only 27% of owners had known lilies were poisonous to cats.

Nearly all of these cats were seen by a vet. They can't tell you what happens to a cat that stays home.

## Can dogs get this too?
Lilies don't cause kidney failure in dogs, though a dog may get an upset stomach.

## What other owners reported
Our counts come only from people who tell us what happened to their own cat. If this happened to you before, your answers help the next person.`,
    sources: [
      { name: "FDA: Lovely Lilies and Curious Cats: A Dangerous Combination (2021)", url: "https://www.fda.gov/animal-veterinary/animal-health-literacy/lovely-lilies-and-curious-cats-dangerous-combination", note: "Which lilies are dangerous; every part, pollen and vase water; signs in 0 to 12 hours; kidney failure in 24 to 72 hours; delay of 18 hours or more." },
      { name: "UC Davis School of Veterinary Medicine: Lily toxicity in cats (updated Apr 2026)", url: "https://healthtopics.vetmed.ucdavis.edu/node/1496", note: "Bring the plant or a picture; vomiting if recent; IV fluids; dogs don't develop kidney failure." },
      { name: "25 cats treated after eating lilies (J Am Vet Med Assoc, 2013)", url: "https://doi.org/10.2460/javma.242.8.1110", note: "All 25 lived to go home; 17 of 23 kept on fluids had normal kidney tests throughout." },
      { name: "112 cats, hospital against outpatient care (J Am Vet Med Assoc, 2025)", url: "https://doi.org/10.2460/javma.24.05.0355", note: "Kidney injury in 45 of 96 hospital cats and 7 of 16 outpatients; all hospital cats lived." },
      { name: "57 cats exposed to lilies at home (J Am Anim Hosp Assoc, 2011)", url: "https://doi.org/10.5326/JAAHA-MS-5629", note: "87% no signs or brief signs; 5% put to sleep for kidney failure; 93% prompt care; 27% of owners knew." },
    ],
  },
];
