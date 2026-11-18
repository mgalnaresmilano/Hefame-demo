# Lightning orgs: Sales, Service, Loyalty, Agentforce, Data 360, Marketing Cloud Next

Everything that runs on the core platform (Lightning Experience) records the same way.

## Getting in

- **Through the sf CLI (preferred):** the org is authorised once (`sf org login web -a <alias>`); a scene
  calls `await ctx.openOrg('<alias>')`, which opens a frontdoor URL straight into Lightning and returns
  the origin. No password, no MFA prompt on camera. Do it in the first scene's `before`.
- **Unattended (Cursor Cloud) or either way:** declare the org in the config's `auth` and call
  `await ctx.signIn('<name>')`. It uses the alias when the sf CLI has it, else an sfdx auth URL from a Runtime
  Secret, else username + password. A password sign-in from an IP the org does not trust meets an identity
  check (code by e-mail), so give Cloud runs the sfdx auth URL ([cursor-cloud](../cursor-cloud.md#secrets)).
- **Orgs with SSO only:** `save-session.mjs <name> https://<mydomain>.my.salesforce.com --until=lightning` (local).
- Set the user's language and locale (Settings → Language & Time Zone) to the video's language before
  recording; the UI follows the user, not the browser.

## Lightning on camera

- Loads are slow and come in waves (spinners, lazy components). Navigate in `before` / `offCamera` and
  wait for a concrete element (`getByRole('heading', { name: … })`), never `networkidle` alone.
- Lightning web components use shadow DOM: role, text and CSS locators reach into open roots; XPath does
  not. `probe.mjs --org=<alias> /lightning/o/Account/list` lists roles and names.
- Related lists below the fold load lazily (spinners): scroll them into view off camera, wait for a real row,
  then show them. Hiding a card (`style.display='none'`) has to be repeated after it loads.
- Record-create forms render lower fields only when scrolled to; compound fields have inner names (Image URL is a
  group whose textbox is «URL»). A field leaving an error state moves the layout: blur it (Tab) before the next
  click, and check checkboxes with `isChecked()` before saving.
- Toasts disappear in seconds: point at them right after the action.
- Classic Setup pages render in iframes: `frameLocator('iframe[title*="…"]')`.
- Hide noise before recording: utility bar items, setup banners, «sandbox» notices, guided tours
  (dismiss them once; they stay dismissed for that user).
- List views and reports: create them beforehand with exactly the columns the script talks about.
- Data set-up: `sf data create record`, `sf data import tree`, Apex (`sf apex run`), or REST/Connect APIs
  in `prepare.mjs`.

## Agentforce (agents in Lightning, Experience Cloud or a storefront)

- Type the question visibly (`r.type`), then wait for the reply inside `offCamera`, then show it. A turn
  takes 5–40 s; topics with actions take longer.
- Answers vary between runs: script phrases that do not quote the reply word by word, or read it from the
  page and build the phrase from it. For a stable take, test the utterance in Agent Builder / Testing
  Center first.
- Agent Builder canvas (topics, actions, instructions): show a ready agent; editing on camera is slow.

## Loyalty Management

Members, tiers, points, vouchers, promotions, journals. Prepare member state by API (Loyalty program
process REST, journals, `sf data`). Point balances update asynchronously after a transaction: wait off
camera for the new balance. Show the member record's related lists rather than the processes themselves.

## Data 360 (Data Cloud)

The Data Cloud app in Lightning: Data Streams, Data Lake/Model Objects, Identity Resolution, Unified
Profiles, Calculated Insights, Segments, Activations, Data Graphs.

- **Everything heavy is asynchronous:** ingestion (minutes), identity resolution and calculated insights
  (scheduled runs), segment counts and publishing (minutes). Never wait on camera: run them before the
  recording and show the results (unified profile, segment population, last run time).
- **«Real-time» moments:** send the event off camera (Ingestion API or a storefront/Web SDK action),
  wait with `offCamera` polling for the profile or the Data Graph to show it, then reveal it.
- **Unified profile:** open the Unified Individual record or the Profile Explorer for the persona; check
  beforehand that the persona has resolved into one profile with the sources the script names.
- **Segment builder:** drag-and-drop on camera is fragile; build the segment beforehand and show its
  rules and population, or add one simple rule on camera.
- **Data spaces:** pick the right one before the scene (the selector is easy to miss on camera).
- Names in subtitles: «Data 360» is the current name (formerly Data Cloud); use whichever the audience
  knows, consistently, and keep the pronunciation rule for the Spanish voice.

## Marketing Cloud Next (Marketing on the core platform)

Marketing app in Lightning: campaigns, flows (journeys), content/email builder, segments from Data 360,
Agentforce for marketing (campaign briefs, content generation).

- Same entry as any org (`ctx.openOrg`). Its segments come from Data 360: prepare them there first.
- Generated content and agent briefs take seconds to minutes: `offCamera`, then show the draft.
- Showing the e-mail the customer receives: either the builder's preview, or the real inbox (a webmail
  session saved with `save-session.mjs`, after a send done off camera; delivery can take minutes), or the
  rendered HTML shown as a page with `ctx.show(html)` inside a phone frame (`mobile: true`).
- Flow canvas: show a finished flow and walk it with `point()`; avoid building it on camera.
- The product changes every release: probe every screen in the user's org instead of trusting labels.
