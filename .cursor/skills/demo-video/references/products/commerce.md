# Salesforce Commerce

## Storefronts (B2C: Storefront Next / PWA Kit on Managed Runtime, SFRA; B2B/D2C on LWR)

- **URL and locale:** Storefront Next and PWA Kit paths carry site and locale (`/<site>/<locale>/…`):
  put them in `baseUrl` per video. SFRA: `/s/<SiteID>/…` or the site's alias; the locale comes from the
  alias or from `?lang=`.
- **Cookie and consent banners:** `ctx.go` accepts the common ones (OneTrust, buttons «Accept» / «Aceptar»
  …). Custom ones: click them in a `before`.
- **Shopper sign-in:** script it in a helper that runs off camera, and check whether it is needed (a
  registered SLAS session sets `cc-nx` cookies; a guest one sets `cc-nx-g`). Before switching persona:
  `ctx.signOut()`, then sign in; leftover `localStorage` keeps baskets, store choice and dismissed banners.
- **Personas by API (prepare.mjs):** SLAS shopper login + SCAPI baskets/orders, or OCAPI Data for
  customers and promotions. Some SCAPI calls reject `@example.com` e-mails.
- **Slow things:** search suggestions, Einstein recommendations, payment iframes, order placement, agent
  replies: wait for the result inside `offCamera` and show it settled.
- **Payment forms** are iframes (Adyen, Stripe, Salesforce Payments): `frameLocator`. Use the provider's
  test cards; blur card numbers with `privacy.blur` if they are typed on camera.
- **Page Designer / content changes** to show on the storefront: publish off camera, then reload; caches
  (CDN, MRT) can take a minute.
- **Real effects:** placing orders spends inventory and coupons and may push to OMS and e-mail: reset with
  `prepare.mjs`, and say in the delivery note what was spent.
- **Agentforce shopper agents** (embedded chat): open the panel, type visibly, wait for the reply inside
  `offCamera` (replies take 5–40 s), then point at what it says. Wait for a specific element of the reply,
  not a fixed time.

## Business Manager

- **Sign-in:** Account Manager with MFA: cannot be scripted. The user saves a session once:
  `! node <engine>/save-session.mjs bm https://<instance>/on/demandware.store/Sites-Site/default/ViewApplication-DisplayWelcomePage --until="ViewApplication|SiteNavigationBar"`,
  then `session: 'bm'` in the video. Sessions last hours; re-save when a scene lands on the login page.
- **Site context:** pick the site in a `before` (site selector in the header) or open Merchant Tools URLs
  that carry the site.
- **Pages are classic HTML** (tables, forms, frames in some modules): `probe.mjs --session=bm`; the
  Merchant Tools search box is the fastest way to a module on camera.
- **Jobs and imports** take minutes: run them off camera (`b2c` CLI or OCAPI) and show the result.
- **Merchant/AI tools inside BM** (generative descriptions, translations, agents): their replies are slow;
  same pattern as agents above.
- English UI: the user's BM language is a user preference; set it before recording a video in another
  language, or the screen will not match the voice.

## Order Management, Omnichannel Inventory

Lightning apps in the core org: see [salesforce-platform.md](salesforce-platform.md). Orders pushed from
B2C appear after a delay (seconds to minutes): place them before the scene and show them, or cut the wait.
