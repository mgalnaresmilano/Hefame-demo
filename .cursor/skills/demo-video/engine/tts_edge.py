"""Microsoft neural voices (edge-tts) for several phrases at once. Args: voice, rate ('+0%'), JSON [{text, out}]."""
import asyncio, json, sys
import edge_tts

voice, rate, jobs = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3]))

async def one(job):
    for attempt in range(4):
        try:
            await edge_tts.Communicate(job['text'], voice, rate=rate).save(job['out'])
            return
        except Exception:
            if attempt == 3:
                raise
            await asyncio.sleep(2 + attempt * 3)

async def every():
    await asyncio.gather(*(one(j) for j in jobs))

asyncio.run(every())
