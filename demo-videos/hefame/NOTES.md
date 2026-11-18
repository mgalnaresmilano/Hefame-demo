# Recording notes

Where the recording stands, so anyone can pick it up.

## The org

- Sign-in `auth.hefame`: sf alias `hefame` locally; in Cursor Cloud `HEFAME_SFDX_AUTH_URL` (Runtime Secret,
  preferred) or `HEFAME_LOGIN_URL` + `HEFAME_USERNAME` + `HEFAME_PASSWORD`. The org trusts only four IP ranges,
  so a password sign-in from a Cloud VM meets an e-mailed identity code: without the auth URL, stop and say so.
- Open Lightning through `/lightning/app/c__RLM_Revenue_Cloud` first: the Hefame record pages are assigned in
  that app only (the Agentforce Studio app shows the standard pages, without «Farmacia 360» or the case tab).
- The UI labels are in English (the user's language); the Hefame components are in Spanish.
- Leave out the Agentforce panels (home «Análisis del territorio», opportunity «Quoting Agent»): their answers
  are fixed demo stubs that contradict the case figures (312 farmacias, «Territorio Levante»).
- The screen wins over the live-demo script: tramos 612,69 / 812,69 / 1.062,69 €/mes, caros adicionales
  182 ud/año, margen Hefame 8 %. The home greeting changes with the time of day.

## Scenes

| Scene | State | Data |
|---|---|---|
| cover, hoy, home, farmacia-360, caso, recap, closing | rehearsed locally 18/11/2026 | none |
| propuesta | written, not rehearsed: «Crear propuesta» creates the quote; lines and labels of the quote page to probe | 1 quote, opportunity products re-synced |
| configurador (after approval) | to write: open the quote's configurator, Importe por unidad 6 €/ud → limit error, 4 €/ud → 1.100 € | same quote |
| firma (after approval) | to write: contract from the quote, path to Signed, wait off camera (≈3 min) for Activated, then order, orchestration plan, 11 assets, opportunity Closed Won | contract, order, plan, assets |

## Data

- `node prepare.mjs status` before and after every take; `node prepare.mjs reset` restores the starting state
  (Restart demo on every contract of the pharmacy, no quotes, opportunity in Proposal/Quote).
- Reset after the last take: the org is used for live demos.

## Takes

- Recorded and reviewed:
- Data spent:
- Next: user approval of the script, then the Cloud run.
