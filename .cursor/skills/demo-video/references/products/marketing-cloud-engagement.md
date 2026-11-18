# Marketing Cloud Engagement (Email Studio, Content Builder, Journey Builder, Mobile, CloudPages)

## Getting in

- `mc.exacttarget.com` / `mc.s<N>.exacttarget.com` with MFA or SSO: the user saves a session once,
  `! node <engine>/save-session.mjs mce https://mc.exacttarget.com --until="exacttarget.com/cloud/"`,
  and the video starts with `session: 'mce'`. Sessions are short (≈ hours); save it just before recording.
- Pick the business unit off camera (top-right switcher) before the first scene; say which one it is in
  the brief, and never show BUs of other customers.

## The UI on camera

- **Every studio lives in an iframe** inside the app shell: `r.page.frameLocator('iframe').first()`, or by
  title. Explore it with `probe.mjs --session=mce <url> --frame="iframe"`. Locators must chain through the
  frame (`frame.getByRole(...)`).
- Loads are slow (several seconds per studio): navigate in `before`, wait for a concrete element in the
  frame inside `offCamera`.
- **Journey Builder canvas:** drag-and-drop is fragile to automate and slow to watch. Build the journey
  beforehand; on camera open it, `point()` at the entry source, decision splits and activities, and open
  one activity's configuration. Activation and validation take time: do them off camera or cut the wait.
- **Content Builder:** show a finished email; on camera change one block (headline, image) and use
  Preview and Test with a subscriber. Einstein Content features (subject lines, copy) take seconds: cut.
- **Data extensions / Contact Builder:** prepare rows by API (REST `/data/v1/async`, SOAP) in
  `prepare.mjs`; show the DE with only demo subscribers (filter it) and blur e-mails with `privacy.blur`.
- **Sends:** a real send reaches a real inbox; use addresses the team owns. Delivery takes seconds to
  minutes: send off camera, then show the inbox (webmail session) or the email preview.
- **Mobile (SMS / push):** show the message in a phone frame: render it as HTML with `ctx.show()` and
  `mobile: true`, or record a phone emulator page.
- **Automation Studio / SQL activities:** run off camera; show the result and the last run status.

## Engagement + Commerce stories

Typical arc: a shopper browses or abandons a basket in B2C Commerce (recorded on the storefront) → the
event reaches Marketing Cloud (Data 360 or Commerce connectors; minutes) → the journey sends an e-mail →
the e-mail shown → back to the storefront through its link. Trigger the event off camera ahead of time so
the e-mail already exists when the voice gets there; say «a few minutes later» rather than waiting.
