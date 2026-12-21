# Report identity and follow-up

Put **How would you like to send this?** inside **Before you send**. Give the choices one radio group, not a row of competing buttons.

| Choice | What the person sees | What the site does |
| --- | --- | --- |
| **Stay anonymous** | No email or account. Save your private code to update the report. | Never creates an account link or a follow-up subscription. Default while signed out. |
| **Stay anonymous with follow-up** | Use a private link to check back, or separately request follow-up emails. No account is created. | Keeps follow-up contact out of report records, research, and public results. Email is optional and used only for this report; stopping or deleting the report removes the contact. |
| **Create an account or sign in** | Verify a six-digit email code, then return to this report. Save it privately to your account by choosing this option and pressing Send. | Keep the report editor open during verification. Do not put answers in links or send or link drafts automatically. Confirm the session before submitting in account mode. An existing account default still applies to a new form while signed in. |

On a shared device, don't silently put draft text into persistent browser storage. Keep the editor open during sign-in, and let users return to it manually if the account flow opens a separate tab. No report gets sent when someone chooses or switches a mode. Show the selected mode and any missing step beside Send. All modes keep the private report code and use the same age and report-consent checks, separate from optional research use.

## Account questions

Ask only for an email, age eligibility and agreement at sign-up. Verify the email with the existing code. Afterward, let users choose their save-by-default preference and which topics to follow. Keep those preferences skippable and editable. Don't require a name, address, birth date, or connection to an AI account. Don't silently add anonymous reports to an account after sign-up.

When someone creates a topic through the account path, follow that specific topic automatically. Say so before Send: **We'll follow this topic for you so you can see when it gets updated.** Follow the private nomination through review and move the subscription to the approved topic if it's merged. Deduplicate subscriptions; include an unfollow control. Default to account updates, with a separate email preference rather than a marketing subscription. Account creation on its own never follows a topic; successfully submitting the topic does. Both anonymous paths remain account-free.

## Historical reports

Keep the initial outcome separate. Offer **Anything you’d like to add about what happened later?** only as an optional follow-up, with Skip and Not sure. Preserve approximate intervals and distinguish “no problems noticed” from “no information.” A later death is a separate observation with the connection unknown, not a complication attributed to the original incident. Never switch someone into follow-up solely because they add later information.

## Release checks

- Same answers and consent selections when changing modes or returning from account verification; no answers in query strings.
- Signed-out default has no follow-up contact or account link. Switching back from follow-up clears unused email data.
- Follow-up links don't publish or approve a held submission. Review and publication rules apply to new follow-up data.
- Email and private links don't appear in public output or research data; cancellation and deletion work.
- No confirmation page labels a held new-topic report as already counted.
- Test sign-up, returning sign-in, expired code, no JavaScript, lost session, and report receipts with synthetic data before enabling production email or changing consent/storage.
