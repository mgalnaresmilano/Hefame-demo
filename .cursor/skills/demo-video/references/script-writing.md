# Writing the script

## Shape

**Short (< 5 min):** one persona, one story, start to finish (find → decide → buy / build → send → see the
result). Cover card, 6–10 scenes, closing. No chapter cards; maybe one benefits card at the end.

**Long (20–40 min):** a cover, a one-card map of what comes («three shoppers, eight moments»), then one
chapter per persona or per business capability, each opened by a `chapter` card with 3–6 points that the
chapter really shows, in that order. Close with a `recap` and the logos. Back office after front office:
first what the customer sees, then how the business runs it.

Per scene: 3–8 phrases, 30–90 s. One idea per phrase, 10–30 words. A phrase of more than ~190 characters
gets a smaller subtitle; split it instead.

## The voice and the screen

- Say what is happening as it happens: «She ticks milk and dairy, and saves.» while the click happens.
- Say before the screen jumps: the phrase that introduces a page starts while the page is still loading off
  camera (`before`, `offCamera`), so there is no dead air.
- Never narrate what the viewer cannot see, and never contradict the screen: counts («three shoppers»),
  names of recipes/products/segments, amounts, points, dates. If data changes between takes, read it from
  the page (`await loc.innerText()`) or from `prepare.mjs` and build the phrase from it.
- Benefits, not mechanics: say what the business gets («the shop warns her before she buys it»), not how
  the code does it. For recommendations and AI, name the product at most («Einstein», «Agentforce») and
  never explain the internals.
- No promises beyond the demo: «any language» only if the product does it; no «free from» claims, no
  numbers that are not on screen.
- Use the customer's vocabulary and the product's real names, written correctly in the subtitles; the
  pronunciation table fixes how the voice says them.
- Agree the wording with the user and keep a list of their corrections in the project (a `WORDING.md`):
  each correction applies to every later script.

## Integrations and synchronisation

When a video shows one system creating something in another (a promotion mastered in Loyalty Management and
synced to B2C Commerce, a segment activated to Marketing Cloud, an order sent to OMS), the voice must make the
direction and the moment explicit, because viewers will assume the target object already existed:

- right after saving at the source: «it does not exist yet in <target>: status pending»;
- while it syncs: «now <platform> creates it in <target>»;
- once synced: «now it exists in <target>, created from <source>», with the real time it took;
- never «already exists» or «already created» before the sync has finished.

## Personas and data

Each persona needs a reproducible starting state: account, addresses, saved card, points, past orders,
open baskets, segment memberships, preferences. Write `prepare.mjs` tasks that set and reset that state by
API (SCAPI/OCAPI, `sf data`, Apex, REST), and note which scenes spend data (orders, vouchers, sends) so a
re-take starts with `node prepare.mjs reset-<persona>`.

Use test addresses that the platform accepts (some APIs reject `@example.com`: use a plus-address of a
real domain the team owns, which the engine blurs on screen).

## Languages

One scene file serves every language:

- every phrase `say: t({ es: '…', en: '…' })`;
- every visible label used in a locator as a regex with all languages: `getByRole('button', { name: /^(Añadir|Add)$/ })`;
- URLs and data per language from `ctx.locale` / `ctx.lang` when the site has locale paths;
- a `videos` entry per language with its `locale`, `voice` and, if needed, `baseUrl`;
- translate for meaning and length, not word by word: the English phrase should take about as long as the
  Spanish one, or the action will wait or rush.

Spanish voices read English product names badly: the built-in table rewrites them (see voices.md). English
voices read them correctly and get no table.

## A short from a long

Pick one persona and the 5–8 moments with the most visible value; reuse the long video's scene code, with
new ids (`s-…`) and tighter phrases. A short must stand alone: its own cover and closing.
