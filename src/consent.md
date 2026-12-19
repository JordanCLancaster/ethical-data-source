# Consent flow and deletion path (v1, 19 Dec 2026)

Status: approved by Jordan 19 Dec 2026 (consent, deletion, refunds); wording goes into the legal draft. Not legal advice. A lawyer should check the starred items (*) before money or health data from Washington residents comes in.

## Why the flow is shaped this way
- **Washington My Health My Data Act (MHMDA)** covers health data collected from Washington residents. It has no size threshold, it applies to small businesses, and people can sue under it directly. It requires opt-in consent to *collect* health data, a *separate* consent to *share* it, and a separate signed authorization to *sell* it. People have the right to withdraw consent and to have their data deleted. The site collects pet, human-health, drug and supplement experiences, so it follows these rules for everyone. That's simpler than detecting who lives in Washington.
- **FTC Health Breach Notification Rule** covers health apps and similar online services that aren't covered by HIPAA. If identifiable health data leaks, the site must notify people and the FTC. A breach-response plan is part of the security work.
- **FTC Act:** what the site promises (anonymity, no selling of contact info) must match what it does. Every consent screen says plainly what happens.

## Consent records
- Each consent is stored as: which box, the version of the text shown, and the month (no exact time, so submission time stays hidden). For accounts it's linked to the account; for anonymous reports it's linked to the report. Stored in the audit store, which can only be added to (see Deletion).
- Boxes are never pre-ticked. Required boxes are marked required. Optional boxes default to off.
- Changing the wording creates a new version. Old consents keep the version people actually agreed to.

## Step-by-step: submitting a report
1. **Emergency banner first** (already designed).
2. **One-line notice above the form:** "Your report is anonymous by default. We publish summaries only, never your report. Your answers are tracked ethically and never sold with your contact details." Links: Terms, Privacy.
3. **Topic-specific notice, only where it applies:**
   - Substance topics: "If a dangerous drug is reported, we share what was reported (the drug, area and outcome) with public health and safety agencies. We never share who you are."
   - Long topics: estimated time, plus "save and come back".
   - Willing Witness: "This goes nowhere public. We'll point you to the right official channel."
4. **At "Send", the check-and-send screen [D, Jordan 19 Dec]:**
   - The plain-language **consent statement** sits in a scroll box. It covers collecting the report (including any health information), the Terms and Privacy summary, and links to the full Terms and Privacy Policy.
   - **Two required boxes, unticked:** [ ] I'm 18 or older. [ ] I agree to the consent statement.
   - The consent box stays disabled until the person has scrolled to the end of the statement. Keyboard and screen-reader users unlock it by reaching the end marker.
   - **Nothing is stored until both are ticked.** Any draft before that stays in the person's own browser only. The server checks both again and refuses the report otherwise.
   - [optional, off] **Share for research:** "Include my report, with personal details removed, in data shared with approved researchers." This is kept separate because the law requires sharing consent to be separate from collection consent. (*) If paid research access counts as a "sale" under MHMDA, this becomes a signed authorization.
   - [optional] Follow-up: email me a private link, or "Truly anonymous: no email, code only".
5. **AI-relayed reports** (a report sent through the Claude or ChatGPT connector) show the same boxes on the confirmation card. Nothing counts until the person taps Confirm.

## Account and profile consents
- **Creating an account:** the same three required boxes, plus an email check by one-time code.
- **Sensitive profile questions** (religion, "Do you pray?") sit behind a separate optional consent: "These answers are optional, stored encrypted and separate from your reports, and never shown publicly in groups under 10." Skipping them changes nothing else.
- **Long-term studies:** a separate opt-in for each study, saying what the check-ins are, how often they come, and that the person can stop any time.
- **Observers** (a partner or friend invited into a study): their own invite link and their own consent screen. Neither side sees the other's answers.

## Withdrawing consent
- Turning off "share for research": reports are left out of all future research releases.
- Turning off a study: no more check-ins. They choose whether past answers stay or get deleted.
- Withdrawing consent to collect is the same as deleting the data (below).
- Already-published summaries and research releases sent before the withdrawal can't be recalled. They are left out of everything after.

## Deletion path
### What people can delete
- **One report:** from the private link or code, or from Account settings.
- **Everything:** Account settings > Delete account and all my data.
- **Anonymous report with no email ("truly anonymous"):** the code alone is proof of ownership.

### Protection against account takeover and malicious deletion
A hacker who gets into an account, or someone trying to wipe data to damage the site, must not be able to delete in one quick step. So:
1. **Check it's really them:** deleting needs a fresh sign-in plus a one-time code sent to the account email. A report deleted with a code also sends a code to the email, if one is on file.
2. **Grace period:** deleted items vanish from the person's view and from future summaries straight away. They are held hidden for **14 days** (one setting, per the 19 Dec call) with an "undo" link emailed to the owner. After 14 days they're permanently erased. (*) The 14 days has to fit inside the legal deadline for answering deletion requests; check this at build.
3. **Alert on every request:** an email goes to the account address saying "a deletion was requested; not you? undo it and secure your account."
4. **Mass-deletion tripwire:** unusual patterns (many reports deleted at once, many accounts deleting in a short window, deletes from a new device or country, deletes right after a password or email change) freeze the deletion. It stays frozen until the owner confirms from the email that was on file *before* any recent change.
5. **Limits:** caps on deletions per account per day, and a site-wide cap that alerts us if crossed.
6. **Append-only audit log:** every deletion is logged as a fingerprint (no content) in the audit store, which can only be added to. Use R2's write-once lock if it's available (check at build).
7. **Damage is limited by design:** published summaries already include past reports, and one account can only delete its own reports. Even a successful attack can't wipe the dataset.

### What permanent erasure covers
Contact details, the account, the report text and fields, profile answers, and study answers are removed from the live databases. Copies in backups expire as the backups rotate out (*). Research partners are told to drop the record from future use. Summaries already published stay as they are; the next release recalculates without the deleted data.

## Payments: why there are refund terms
The site takes money in three places: paid researcher data access, optional "support the site" payments, and later the vet-clinic trend reports. Stripe's website checklist asks businesses to state a refund policy. Proposed wording for the Terms:
- **Support payments:** non-refundable except where the law requires, or where a payment was clearly made by mistake and we're told within 14 days. Not tax-deductible.
- **Researcher and clinic subscriptions:** cancel any time; access runs to the end of the paid period; no partial refunds unless the contract says otherwise. One-time data purchases are non-refundable once delivered, because data can't be returned.
- **Disputes:** contact us first at hello@ethicaldatasource.com, with a reply within 5 business days.
