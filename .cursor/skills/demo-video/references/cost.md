# What a video costs, and how to spend less

A narrated demo video is one of the most expensive things to make with an agent: hours of work, many
review rounds, a long conversation. Know the order of magnitude before starting, and tell the user.

## Reference numbers (real videos, Claude Opus 5.5, list prices)

| Video | Length | Rounds | Tokens | Cost | Cache writes | Cache reads | Output |
|---|---|---|---|---|---|---|---|
| Order management · carrier balancing (OMS, Lightning, B2C, a custom app) | 14 min, 3 versions | ~8 voice and pronunciation rounds, one rescript to 15 min | ≈ 232 M | ≈ $125 | 58 % | 35 % | 7 % |
| Grocery storefront (guest + loyalty member) | 35 min | 1 full re-take | ≈ 215 M | ≈ $100–110 | 51 % | 42 % | 7 % |

Prices used: $4 / M input, $20 / M output, $5 / M cache write (5-minute TTL), $0.20 / M cache read. On
Amazon Bedrock or under a company agreement the real invoice can differ; the proportions don't.

## Where the money goes

Almost none of it is the text the agent writes (output ≈ 7 %). It is the **conversation being re-read**:

- every turn re-reads the whole context from the prompt cache (cheap per token, but 200+ M tokens add up);
- the cache lives **5 minutes**. Every wait longer than that (a recording, an assembly, the user watching
  the video) makes the next turn **rewrite the whole context into the cache** at 1.25× the input price.
  With a 150 K-token context that is ≈ $0.75 each time, and a video project has hundreds of such waits.

So cost ≈ context size × number of turns, and the cache writes are the biggest part. Both levers below act
on one of those two factors.

## Levers, biggest first

1. **Start the video in a fresh session.** The carrier-balancing video began at the end of a 3-day session about the
   solution itself, so every video turn dragged that whole context along. Write what the video needs into
   the project (`NOTES.md`: environments, personas, data, decisions) and start clean, or `/compact` first.
2. **Agree everything that forces a re-render before recording**: script, length, focus, voice, the
   pronunciation of every product name (`--estimate`, voice samples of the tricky words). In that video each
   «it still says X wrong» was a re-voice, a re-assembly and a review round. Most of them would have been
   one round with a sample of every English term up front.
3. **Batch the feedback.** Ask the user to watch the whole cut and send every fix at once; apply them in one
   pass, re-take only the affected scenes (`--only=`) and `--assemble`.
4. **Keep big things out of the conversation**: logs, JSON, screenshots, file listings. Whatever enters the
   context is paid again on every later turn. `tail`, `grep`, contact sheets.
5. **Run long jobs in the background and wait for the notification** instead of checking on them; each
   check is a turn on the full context. If the user asks «how is it going?», answer from the log tail.
6. **Reuse what is already paid for**: the voice cache (`out/_voice`) makes re-takes free on the TTS side,
   and scene clips let you re-voice or trim without recording again. Don't delete them until the video is
   closed.

## Measuring a session

In Cursor (IDE or Cloud Agent), the cost of each run is in the dashboard (cursor.com → Usage), per request and
model; read it at the start and at the end of the video and report the difference. Cloud runs add no
separate charge for Builds. The method below is for Claude Code sessions.

The Claude Code session transcript is `~/.claude/projects/<project-folder>/<session-id>.jsonl`.

- Entries with `"type":"cost-state"` carry Claude Code's own running total for the session
  (`totalCostUSD`, tokens per model).
- Each assistant entry carries `message.usage` (`input_tokens`, `cache_creation_input_tokens`,
  `cache_read_input_tokens`, `output_tokens`). The same message can appear several times: deduplicate by
  `message.id` + `requestId`. To cost only the video part of a mixed session, sum the entries between the
  timestamps of the user prompts that start and end it.

```bash
python3 -I - "$HOME/.claude/projects/<project-folder>/<session-id>.jsonl" 2026-11-09T09:17 2026-11-10T15:23 <<'EOF'
import json, sys
f, start, end = sys.argv[1:4]
seen = {}
for line in open(f):
    try: d = json.loads(line)
    except ValueError: continue
    m = d.get('message') or {}
    if d.get('type') == 'assistant' and m.get('usage') and start <= d.get('timestamp', '') < end:
        seen[(m.get('id'), d.get('requestId'))] = m['usage']
k = ('input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens', 'output_tokens')
price = (4, 5, 0.20, 20)  # $/M: input, cache write, cache read, output (Opus 5.5 list)
tot = [sum(u.get(x, 0) for u in seen.values()) for x in k]
print(len(seen), 'requests', f'{sum(tot):,} tokens', f'${sum(t * p for t, p in zip(tot, price)) / 1e6:,.2f}')
EOF
```

At delivery, tell the user what the video cost alongside what demo data it spent.
