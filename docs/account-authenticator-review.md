# Ed’s authenticator sign-in

Account holders can add Ed’s to a TOTP authenticator using a locally rendered QR code or a setup key. Setup requires the current password and proof from the added authenticator. The account page offers one-time recovery codes and lets the owner remove an authenticator using their password and a valid authenticator or unused recovery code. No keys or QR payloads go to external services.

For an opted-in account, password, email-code sign-in, and password reset all require the registered authenticator or a recovery code before signing in. A password reset does not change the password until this step succeeds. Enabling the factor invalidates earlier sessions. Removing the factor updates the credential timestamp and revokes other sessions. The guest report path does not require an account.

Uses the pinned OTPAuth package with AES-GCM for seed storage, short-lived single-use challenges, per-account and per-attempt caps, atomic counter updates, and one-time digest-based recovery codes. Contact by email remains an existing first-factor fallback or recovery step, not an added MFA method. This does not implement SMS, support overrides, or factor recovery without a saved recovery code.

## Deployment

- In Cloudflare, provision a dedicated stable 32-byte key represented by 64 hexadecimal characters in the secret `ACCOUNT_TOTP_KEY`. Preserve it across versions; do not copy it into git, logs, or chats.
- Upload and verify a compatible version with `ACCOUNT_TOTP_ENROLL=0` and `PASSWORD_AUTH=1`. This creates the storage tables and still verifies any already enrolled account. Test normal sign-in, account pages, and anonymous reporting before opening opt-in.
- Enable opt-in by uploading the same verified code with `ACCOUNT_TOTP_ENROLL=1` and inheriting the same key. If enrollment needs to pause, roll back only to the compatible version with enrollment off. Never roll back to a version that lacks factor enforcement after anyone enrolls.
- The fixture exercises real SQLite statements, mock mail, opt-in, password/email-code/reset verification, replay rejection, emergency key-loss behavior, and removal. The service tests use local Workerd with D1. Live email delivery is not covered by mock email.
