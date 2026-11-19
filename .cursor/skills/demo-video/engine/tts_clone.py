"""Local voice clone (Chatterbox Multilingual) for several phrases at once.
Args: reference wav ('' = the model's own voice), language id (es, en, …), JSON [{text, out}], JSON options.
Runs offline once the model is cached; the reference recording never leaves the machine."""
import json, sys
import torch
import torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

reference, lang, jobs = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3]))
opts = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}
device = 'mps' if torch.backends.mps.is_available() else 'cuda' if torch.cuda.is_available() else 'cpu'
_load = torch.load
torch.load = lambda *a, **k: _load(*a, **{**k, 'map_location': torch.device(device)})
model = ChatterboxMultilingualTTS.from_pretrained(device=device)
if opts.get('seed') is not None:
    torch.manual_seed(int(opts['seed']))
for job in jobs:
    wav = model.generate(
        job['text'], language_id=lang, audio_prompt_path=reference or None,
        exaggeration=float(opts.get('exaggeration', 0.5)), cfg_weight=float(opts.get('cfg_weight', 0.5)),
        temperature=float(opts.get('temperature', 0.8)),
    )
    ta.save(job['out'], wav, model.sr)
