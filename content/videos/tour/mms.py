# Narration for Yoruba and Igbo with Meta's MMS speech models (OpenAI's voices do not speak these well).
# python mms.py <lang yo|ig> <outdir>
import json, sys, os, unicodedata, re
import torch, scipy.io.wavfile
from transformers import VitsModel, AutoTokenizer

lang, outdir = sys.argv[1], sys.argv[2]
code = {"yo": "yor", "ig": "ibo"}[lang]
os.makedirs(outdir, exist_ok=True)
tok = AutoTokenizer.from_pretrained(f"facebook/mms-tts-{code}")
model = VitsModel.from_pretrained(f"facebook/mms-tts-{code}")
vocab = set(tok.get_vocab().keys())
print("uroman needed:", getattr(tok, "is_uroman", None))

def clean(text, form):
    t = unicodedata.normalize(form, text.lower())
    t = re.sub(r"[“”\"]", "", t)
    kept = "".join(ch for ch in t if ch in vocab or ch == " ")
    dropped = sorted(set(ch for ch in t if ch not in vocab and ch != " "))
    return re.sub(r"\s+", " ", kept).strip(), dropped

scenes = json.load(open(os.path.join(os.path.dirname(__file__), "tour.json")))["scenes"]
torch.manual_seed(7)
for i, s in enumerate(scenes):
    t = s["text"][lang]
    text = t.get("say", t["n"])
    best = min((clean(text, f) for f in ("NFC", "NFD")), key=lambda r: len(r[1]))
    if best[1]:
        print(f"s{i}: characters the model does not know (left out): {''.join(best[1])}")
    # Short pieces sound better than one long passage: speak each sentence and join with a pause.
    parts = [p for p in re.split(r"(?<=[.!?])\s+", text) if p.strip()]
    audio = []
    for p in parts:
        c = min((clean(p, f) for f in ("NFC", "NFD")), key=lambda r: len(r[1]))[0]
        if not c:
            continue
        inputs = tok(c, return_tensors="pt")
        with torch.no_grad():
            wav = model(**inputs).waveform[0]
        audio.append(wav)
        audio.append(torch.zeros(int(model.config.sampling_rate * 0.35)))
    full = torch.cat(audio[:-1]).numpy()
    scipy.io.wavfile.write(os.path.join(outdir, f"s{i}.wav"), model.config.sampling_rate, full)
    print(f"s{i}: {len(full) / model.config.sampling_rate:.1f}s")
