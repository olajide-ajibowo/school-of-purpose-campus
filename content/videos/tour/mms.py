# Narration for Yoruba and Igbo with Meta's MMS speech models (OpenAI's voices do not speak these well).
# python mms.py <lang yo|ig> <outdir>
import json, sys, os, unicodedata, re
import torch, scipy.io.wavfile
from transformers import VitsModel, AutoTokenizer

lang, outdir = sys.argv[1], sys.argv[2]
# Soro-TTS: MMS voices fine-tuned on recorded Nigerian speech (Google WAXAL). Meta has no Igbo voice of its own.
CANDIDATES = {"yo": ["Shinzmann/soro-tts-yor", "facebook/mms-tts-yor"], "ig": ["Shinzmann/soro-tts-ibo"]}[lang]
os.makedirs(outdir, exist_ok=True)
for name in CANDIDATES:
    try:
        tok = AutoTokenizer.from_pretrained(name)
        model = VitsModel.from_pretrained(name)
        print("voice model:", name)
        break
    except Exception as e:
        print("not available:", name, str(e)[:120])
else:
    raise SystemExit("no voice model")

# Yoruba and Igbo spelling has no c, q or x, so English names are respelt the way they are said.
RESPELL = [
    ("School of Purpose", "Sikuul of Pọ́pọs"), ("school of purpose global dot com", "sikuul of pọpọs globaal dọọti kọọmu"),
    ("slash admissions", "sílaashi admishọn"), ("hello at", "heló àti"), ("Campus Square", "Kampọs Sikuẹẹ"),
    ("Lecture Hall", "Lẹkṣọ Họọlu"), ("Help Centre", "Hẹẹlpu Sẹntà"), ("Prophetic Blueprint", "Pirofẹtiki Bulupirinti"),
    ("Blueprint Studio", "Bulupirinti Situdio"), ("Admissions Gate", "Admishọn Geeti"), ("Begin Your Journey", "Bigin Yọọ Jọni"),
    ("Assessments", "Asẹsmẹnti"), ("My Progress", "Mai Pirogirẹsi"), ("Defence", "Difẹnsi"), ("Google", "Guugu"),
    ("Learn", "Lẹẹn"), ("Join", "Jọinni"), ("January", "Janiwari"), ("April", "Eprilu"), ("email", "imeeli"),
]
def respell(t):
    for a, b in RESPELL:
        t = re.sub(re.escape(a), b, t, flags=re.I)
    return t
vocab = set(tok.get_vocab().keys())
print("uroman needed:", getattr(tok, "is_uroman", None))

def clean(text, form):
    t = unicodedata.normalize(form, text.lower())
    t = re.sub(r"[“”\"]", "", t)
    kept = "".join(ch for ch in t if ch in vocab or ch == " ")
    dropped = sorted(set(ch for ch in t if ch not in vocab and ch != " "))
    return re.sub(r"\s+", " ", kept).strip(), dropped

import numpy as np

# These voices sometimes leave long blank stretches. Any pause longer than 0.4s is cut to 0.3s.
def squeeze(wav, sr, keep=0.3, longest=0.4):
    hop = int(sr * 0.02)
    n = len(wav) // hop
    energy = np.sqrt((wav[: n * hop].reshape(n, hop) ** 2).mean(1))
    loud = energy > max(energy.max() * 0.02, 1e-4)
    out, i = [], 0
    while i < n:
        j = i
        while j < n and loud[j] == loud[i]:
            j += 1
        seg = wav[i * hop : j * hop]
        if not loud[i] and (j - i) * 0.02 > longest:
            seg = seg[: int(sr * keep)]
        out.append(seg)
        i = j
    out.append(wav[n * hop :])
    trimmed = np.concatenate(out)
    # Trim the very start and end too.
    idx = np.where(np.abs(trimmed) > np.abs(trimmed).max() * 0.02)[0]
    return trimmed[max(idx[0] - hop, 0) : idx[-1] + hop] if len(idx) else trimmed

scenes = json.load(open(os.path.join(os.path.dirname(__file__), "tour.json")))["scenes"]
torch.manual_seed(7)
for i, s in enumerate(scenes):
    t = s["text"][lang]
    text = respell(t.get("say", t["n"]))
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
    full = squeeze(torch.cat(audio[:-1]).numpy(), model.config.sampling_rate)
    scipy.io.wavfile.write(os.path.join(outdir, f"s{i}.wav"), model.config.sampling_rate, full)
    print(f"s{i}: {len(full) / model.config.sampling_rate:.1f}s")
