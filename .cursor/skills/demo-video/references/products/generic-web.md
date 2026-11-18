# Any other web product

Anything that runs in Chromium can be recorded: SaaS consoles, intranets, partner apps, Figma or Slack
web, local prototypes (`file://` or `http://localhost`). Native desktop and phone apps cannot (show a
phone flow as a phone-sized web page with `mobile: true`, or ask for a recording and add it as a clip).

1. `probe.mjs <url>` on every screen of the script: roles, names, iframes.
2. Sign-in: scripted if it is a plain form (credentials from `ctx.secrets`), else `save-session.mjs`.
3. Find what is slow and what is random (feeds, AI replies, recommendations) and decide per screen:
   prepare it, cut it, or read it from the page into the phrase.
4. Remove noise: cookie banners (`ctx.acceptCookies`), onboarding tours, chat widgets, notifications.
   Dismiss them once per persona in `prepare.mjs`, or hide them in a `before` with
   `r.page.addStyleTag({ content: '.intercom-launcher{display:none!important}' })`.
5. Brand the cards with the product's logo and accent colour, and name the systems in `systems`.
