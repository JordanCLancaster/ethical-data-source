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
    slug: "vitamin-d-heart-palpitations",
    title: "Heart palpitations after starting vitamin D: what the studies show, and what to do",
    description: "Can vitamin D cause heart palpitations? What two big trials and the poisoning cases show, when to get help, and what to ask your doctor to check.",
    topic: "supplements/vitamin-d/heart-palpitations", lane: "supplements", related: ["supplements/vitamin-d/high-calcium-toxicity", "supplements/vitamin-d/anxiety-after-starting", "supplements/vitamin-d/with-k2", "supplements/vitamin-d/insomnia"],
    published: "2026-12-23", updated: "2026-12-23",
    short: "This hasn't been properly tested. We found no study that checked whether normal amounts of vitamin D cause palpitations. Far too much of it can upset the heart's rhythm by pushing calcium too high, but that is rare. Call 911 if you also have chest pain, trouble breathing, unusual sweating, dizziness, or you pass out.",
    body: `## When to get help
**Call 911 if your heart is pounding or racing and you have:**
- chest pain
- shortness of breath
- unusual sweating
- dizziness or lightheadedness
- fainting, or you can't stay alert

**Call your doctor right away if:**
- the palpitations are new or different
- your pulse is over 100 while you're resting, and you aren't anxious or feverish
- you often feel extra beats
- you have heart disease, diabetes, high blood pressure or high cholesterol

Most palpitations aren't serious, but a new one is worth a call.

## Can vitamin D cause it?
**At normal amounts, nobody knows for sure.** We searched PubMed and found no study that tested whether vitamin D causes palpitations. If yours began soon after you started it, that's worth telling your doctor. But the timing alone can't show whether the vitamin did it, or something else that changed around then.

**At very high amounts, yes, it can affect the heart.** Too much vitamin D pushes up the calcium in your blood. In extreme cases that can disturb the heart's rhythm, damage the kidneys, and even kill. A 2018 medical review lists a **slow** heartbeat and high blood pressure as the heart signs of poisoning. It doesn't list a racing heart.

**Very low vitamin D can do it too, but rarely.** In one published case, a 40-year-old woman had palpitations and nearly fainted. Her vitamin D was so low that her calcium had dropped. With calcium and vitamin D treatment, the palpitations stopped.

## What the big studies found
These trials looked at **atrial fibrillation,** an uneven heartbeat that a doctor can confirm. Their results are about that, not about palpitations.
- **25,119 adults aged 50 and over, about 5 years:** 3.7% of those taking vitamin D got atrial fibrillation, and 3.4% of those taking a dummy pill. That gap is small enough to be chance.
- **16,801 women past menopause, about 4 and a half years:** no difference between vitamin D with calcium and a dummy pill.
- **One thing to watch:** a later look at the first trial linked vitamin D to the longer-lasting kind of atrial fibrillation. It wasn't the main question, so it needs checking in another study.

## Signs that your vitamin D may be too high
Look for these along with the palpitations:
- feeling sick, vomiting or not wanting to eat
- being very thirsty and peeing a lot
- constipation or belly pain
- weakness, tiredness or confusion

Poisoning almost always comes from supplements, not food or sun. Sometimes the label is wrong. In one case, seven young children got sick from a fish oil that held about 4,000 times the vitamin D on its label.

## What to do next
- **Stop and ask.** If you have signs of high calcium, stop the supplement and call your doctor. If a doctor prescribed it, call them before you stop.
- **Ask about blood tests** for calcium and vitamin D. They can show if your level is too high.
- **Bring every bottle.** Add up the vitamin D in all of them, including multivitamins, calcium pills and fish oil.
- **Say what else you take.** Calcium pills can add to the risk. Vitamin D can also interact with some water pills (thiazides), steroids, statins and the weight-loss drug orlistat.
- **Look for other causes.** Caffeine, nicotine, alcohol, cold medicines, stress, fever and an overactive thyroid can all cause palpitations.
- **Write down the timing:** when you took it, when it started, how long it lasted, and whether it came back.

If your level really is too high, it can take weeks or months to come down after you stop. In the seven children, it took 2 to 3 months.

## What other people reported
The FDA has 3,550 reports that name a vitamin D product, back to 2004. Palpitations aren't among the five problems listed most. Those reports can't show what caused a problem or how common it is.

Our own counts come only from people who tell us what happened to them. If this happened to you, say whether it stopped when you quit. We didn't find that counted anywhere.`,
    sources: [
      { name: "MedlinePlus: Heart palpitations (reviewed June 2026)", url: "https://medlineplus.gov/ency/article/003081.htm", note: "When to call 911 or a provider; most palpitations aren't serious; other causes." },
      { name: "NIH Office of Dietary Supplements: Vitamin D (updated June 2025)", url: "https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/", note: "Too much can raise calcium and, in extreme cases, disturb the heart's rhythm; almost always from supplements; calcium pills and medicines that interact." },
      { name: "Vitamin D and atrial fibrillation, 25,119 adults (JAMA, 2021)", url: "https://doi.org/10.1001/jama.2021.1489", note: "469 on vitamin D (3.7%) and 431 on placebo (3.4%) got atrial fibrillation; not a significant difference. Read as a summary." },
      { name: "Vitamin D with calcium, 16,801 women (Am Heart J, 2019)", url: "https://doi.org/10.1016/j.ahj.2018.12.006", note: "No significant difference in atrial fibrillation over an average of 4.5 years. Read as a summary." },
      { name: "Later look at the 25,119-person trial (Circ Arrhythm Electrophysiol, 2023)", url: "https://doi.org/10.1161/CIRCEP.123.012334", note: "Vitamin D was linked with new, persistent atrial fibrillation. Read as a summary." },
      { name: "Vitamin D toxicity: a clinical perspective (Front Endocrinol, 2018)", url: "https://doi.org/10.3389/fendo.2018.00550", note: "Signs of poisoning; the heart signs listed are high blood pressure, a slow heartbeat and changes on a heart tracing; rare." },
      { name: "Review of vitamin D poisoning cases (Nutrients, 2018)", url: "https://doi.org/10.3390/nu10080953", note: "Signs in reported cases; label errors; stop and have calcium and vitamin D tested if signs appear." },
      { name: "Seven children and a wrongly made fish oil (Pediatrics, 2014)", url: "https://doi.org/10.1542/peds.2013-0711", note: "About 4,000 times the labeled vitamin D; levels came back to normal in 2 to 3 months. Read as a summary." },
      { name: "Palpitations from very low vitamin D, one case (BMJ Case Rep, 2020)", url: "https://doi.org/10.1136/bcr-2020-237157", note: "A 40-year-old woman with very low calcium; palpitations stopped after treatment. Read as a summary." },
      { name: "FDA reports that name a vitamin D product (openFDA, counted 19 Dec 2026)", url: "https://api.fda.gov/food/event.json?search=products.name_brand:%22vitamin+d%22&limit=1", note: "3,550 reports since 2004; most listed: choking, diarrhea, nausea, vomiting, trouble breathing." },
    ],
  },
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
  {
    slug: "dog-ate-xylitol",
    title: "My dog ate xylitol or sugar-free gum: how fast it acts, and what to do",
    description: "Xylitol (birch sugar) can crash a dog's blood sugar within an hour. Where it hides, the signs, and what happened to 295 dogs in three studies.",
    topic: "pets/dogs/xylitol-gum", lane: "pets", related: ["pets/dogs/xylitol-lozenges-mints", "pets/dogs/xylitol-gummy-vitamins", "pets/dogs/xylitol-melatonin", "pets/cats/xylitol-gum"],
    published: "2026-12-22", updated: "2026-12-22",
    short: "This is an emergency. Go to a vet now, even if your dog seems fine. Xylitol can drop a dog's blood sugar to a dangerous level within an hour, and it can hurt the liver a day or two later. Dogs seen by a vet early usually do well.",
    body: `## Where xylitol hides
Xylitol is a sweetener that is safe for people. Labels may also call it **birch sugar** or **wood sugar**. It can be in:
- sugar-free gum, mints and candy
- some peanut and nut butters
- chewable vitamins, cough syrup and other medicines
- toothpaste and mouthwash
- sugar-free baked goods and "skinny" ice cream

"Sugar-free" doesn't always mean xylitol, so check the ingredients. If you can't check, treat it as xylitol.

## Signs and timing
- **Often within 10 to 60 minutes:** blood sugar falls. Look for vomiting, weakness, staggering, collapse or seizures.
- **Sometimes much later:** some gum lets xylitol out slowly, so signs can take 12 to 18 hours.
- **After 1 to 2 days:** signs of liver damage, such as tiredness, vomiting, yellow gums or eyes, or bleeding. A dog can get liver damage without the early signs.

## What to do right now
- **Go to your vet or an emergency vet.** Call on the way.
- **Bring the packet.** The vet needs the ingredients, how much is missing, and when it was eaten.
- **Don't make your dog vomit at home unless a vet tells you to.** It isn't safe for a dog that already has signs.

## What a vet usually does
If your dog still seems normal, a vet may make it vomit. Then they check blood sugar every hour or two for at least 12 hours, give sugar through a vein if it drops, and check the liver over about three days.

## What the records show
- **192 dogs at three animal hospitals:** all 192 lived to go home. 1 in 5 had signs when they arrived, and 30 had low blood sugar at some point.
- **95 dogs in a newer study:** about half had liver tests go up, but none had liver failure. Dogs that were made to vomit were less likely to have liver trouble.
- **8 dogs that were already very sick:** this 2006 report was the first to link xylitol to liver failure. 5 of the 8 died or were put to sleep.

These dogs all got to a vet. The numbers can't tell you what happens to a dog that stays home.

## What about cats and ferrets?
Xylitol hasn't been shown to cause low blood sugar or liver damage in cats. Ferrets can get low blood sugar and seizures like dogs, so treat it as an emergency for them too.

## What other owners reported
Our counts come only from people who tell us what happened to their own dog. If this happened to you before, your answers help the next person.`,
    sources: [
      { name: "FDA: Paws Off Xylitol; It's Dangerous for Dogs (updated Dec 2025)", url: "https://www.fda.gov/consumers/consumer-updates/paws-xylitol-its-dangerous-dogs", note: "Products and other names; blood sugar falls in 10 to 60 minutes; signs; go to a vet at once; cats and ferrets." },
      { name: "Merck Veterinary Manual: Xylitol Toxicosis in Dogs (C. Hayes, DVM; reviewed Sep 2024)", url: "https://www.merckvetmanual.com/toxicology/food-hazards/xylitol-toxicosis-in-dogs", note: "Signs can be delayed 12 to 18 hours with some gum; liver signs after 24 to 48 hours; blood sugar and liver checks; vomiting under a vet's supervision; cats." },
      { name: "192 dogs that ate xylitol (J Vet Emerg Crit Care, 2015)", url: "https://doi.org/10.1111/vec.12350", note: "All lived to go home; 39 had signs on arrival; 30 had low blood sugar; 30 had raised liver values." },
      { name: "95 dogs and liver injury after xylitol (J Vet Emerg Crit Care, 2025)", url: "https://doi.org/10.1111/vec.70041", note: "47 of 95 had raised liver values; none had liver failure; less likely in dogs made to vomit." },
      { name: "Liver failure in 8 dogs after xylitol (J Am Vet Med Assoc, 2006)", url: "https://doi.org/10.2460/javma.229.7.1113", note: "3 put to sleep, 2 died, 2 recovered fully, 1 recovering when last seen." },
    ],
  },
  {
    slug: "dog-ate-rat-poison",
    title: "My dog ate rat or mouse poison: what to do, and why the type matters",
    description: "Call a vet now and find the packet. The four kinds of rat poison act differently, and one gives off a gas that can hurt people. What studies of dogs show.",
    topic: "pets/dogs/ate-rodent-bait", lane: "pets", related: ["pets/dogs/rat-poison-anticoagulant", "pets/dogs/rat-poison-bromethalin", "pets/dogs/ate-mole-gopher-bait", "pets/cats/rat-or-mouse-poison"],
    published: "2026-12-22", updated: "2026-12-22",
    short: "Call a vet or a pet poison line now, even if your dog seems fine. Signs can take days to show, and treatment works best before they do. Bring the packet: the kinds of poison act in different ways, and only some have an antidote.",
    body: `## What to do right now
- **Call your vet, an emergency vet, or a pet poison line.** Early treatment gives a dog the best chance.
- **Find the packet or take a photo of it.** The name under "active ingredient" matters most.
- **Don't make your dog vomit at home unless a vet tells you to.** With some poisons that can hurt you too.
- **If it could be mole or gopher bait:** don't give any food, and drive with the windows open. If your dog vomits, keep your face away from it and get everyone into fresh air. This kind can give off a poisonous gas.

## The four kinds
- **Blood thinners** (diphacinone, chlorophacinone, warfarin, brodifacoum, bromadiolone): these stop blood from clotting. Bleeding usually shows 3 to 7 days later. Look for tiredness, weakness, trouble breathing, nosebleeds, or blood in pee or poop. **There is an antidote,** vitamin K1 from a vet, often for 2 to 4 weeks.
- **Bromethalin:** this makes the brain and spinal cord swell. Look for shaking, seizures, wobbling, or weak back legs, from a few hours to 5 days later. **There is no antidote,** so getting it out early matters most.
- **Vitamin D3** (cholecalciferol): this pushes calcium too high and can damage the kidneys. Look for weakness, vomiting, not eating, or drinking and peeing a lot, often within 12 to 48 hours.
- **Zinc phosphide,** mostly mole and gopher bait: it turns into a poisonous gas in the stomach. Signs can start within minutes and can kill within hours.

Don't know which one? Tell the vet that. In one published case, a puppy was first thought to have eaten bromethalin. It was a blood thinner, and she got better quickly with plasma and vitamin K1.

## Why bromethalin comes up so often now
The newer, stronger blood thinners, such as brodifacoum, are no longer allowed in rat poison made for the public in the U.S. Of the dog rat poison cases reported to the ASPCA, bromethalin went from 19% in 2010 to 52% in 2020.

## What the records show
- **349 dogs that ate blood thinners, in Canada:** 245 had no signs when they arrived, and all of them lived. Of the 104 that already had signs, 91 lived (88%). Most had eaten a newer kind that isn't in U.S. store products now.
- **192 dogs that ate bromethalin:** 187 lived. Only 25 ever had signs, and half were at a vet within about 2 hours. The 5 that didn't live arrived with severe signs and were put to sleep.

Nearly all of these dogs got care. The numbers can't tell you what happens to a dog that stays home.

## What if my dog ate a poisoned mouse?
It's less common, but it can happen, mostly with blood thinners. Call your vet and tell them what bait was used.

## What other owners reported
Our counts come only from people who tell us what happened to their own dog. If this happened to you before, your answers help the next person.`,
    sources: [
      { name: "Merck Veterinary Manual: Anticoagulant Rodenticide Poisoning in Animals (D. Tauer, DVM; updated Nov 2025)", url: "https://www.merckvetmanual.com/toxicology/rodenticide-poisoning/anticoagulant-rodenticide-poisoning-in-animals", note: "Bleeding usually 3 to 7 days after eating it; signs; vitamin K1 for 2 to 4 weeks; poisoning from eating prey." },
      { name: "Merck Veterinary Manual: Bromethalin Poisoning in Animals (D. Tauer, DVM; updated Feb 2026)", url: "https://www.merckvetmanual.com/toxicology/rodenticide-poisoning/bromethalin-poisoning-in-animals", note: "Signs from 4 hours to 5 days; no antidote; early decontamination." },
      { name: "Merck Veterinary Manual: Cholecalciferol (Vitamin D3) Poisoning in Animals (updated Nov 2025)", url: "https://www.merckvetmanual.com/toxicology/rodenticide-poisoning/cholecalciferol-vitamin-d3-poisoning-in-animals", note: "Signs often in 12 to 48 hours; kidney damage." },
      { name: "Merck Veterinary Manual: Phosphide Poisoning in Animals (D. Tauer, DVM; updated Nov 2025)", url: "https://www.merckvetmanual.com/toxicology/rodenticide-poisoning/phosphide-zinc-magnesium-aluminum-poisoning-in-animals", note: "Mole and gopher bait; gas risk to people; open windows on the way; no food; signs within minutes, death possible within 5 hours." },
      { name: "EPA: Restrictions on Rodenticide Products (updated Sep 2026)", url: "https://www.epa.gov/rodenticides/restrictions-rodenticide-products", note: "Brodifacoum, bromadiolone, difenacoum and difethialone are no longer registered for consumer products." },
      { name: "349 dogs with blood thinner poisoning, Saskatchewan (Can Vet J, 2024)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11017940/", note: "All dogs without signs on arrival lived; 91 of 104 with signs lived; 92% ate a second-generation blood thinner." },
      { name: "192 dogs that ate bromethalin (J Vet Emerg Crit Care, 2021)", url: "https://doi.org/10.1111/vec.13026", note: "187 lived; 25 had signs; 5 put to sleep after arriving with severe signs; median 2 hours to reach a vet." },
      { name: "Case report and ASPCA figures (Can Vet J, 2023)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10581352/", note: "The puppy first thought to have eaten bromethalin; ASPCA share of dog cases by type, 2010 and 2020." },
    ],
  },
];
