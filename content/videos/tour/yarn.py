# Yoruba and Igbo narration with YarnGPT2 (saheedniyi/YarnGPT2, Apache-2.0): a speech model trained on Nigerian voices.
# python yarn.py <lang yo|ig> <speaker e.g. yoruba_male2> <outdir>
# Needs the yarngpt repo on PYTHONPATH and the WavTokenizer files in /tmp/wt.
import json, os, re, sys, time
import numpy as np, torch, torchaudio
from transformers import AutoModelForCausalLM
from yarngpt.audiotokenizer import AudioTokenizerV2

lang, speaker, outdir = sys.argv[1], sys.argv[2], sys.argv[3]
language = {"yo": "yoruba", "ig": "igbo"}[lang]
os.makedirs(outdir, exist_ok=True)
torch.set_num_threads(os.cpu_count() or 4)
tok = AudioTokenizerV2("saheedniyi/YarnGPT2", "/tmp/wt/wavtokenizer_large_speech_320_24k.ckpt",
                       "/tmp/wt/wavtokenizer_mediumdata_frame75_3s_nq1_code4096_dim512_kmeans200_attn.yaml")
model = AutoModelForCausalLM.from_pretrained("saheedniyi/YarnGPT2", torch_dtype="auto").to(tok.device)
SR = 24000

def squeeze(wav, keep=0.3, longest=0.45):
    hop = int(SR * 0.02); n = len(wav) // hop
    if n == 0: return wav
    e = np.sqrt((wav[: n * hop].reshape(n, hop) ** 2).mean(1)); loud = e > max(e.max() * 0.03, 1e-4)
    out, i = [], 0
    while i < n:
        j = i
        while j < n and loud[j] == loud[i]: j += 1
        seg = wav[i * hop : j * hop]
        if not loud[i] and (j - i) * 0.02 > longest: seg = seg[: int(SR * keep)]
        out.append(seg); i = j
    w = np.concatenate(out); idx = np.where(np.abs(w) > np.abs(w).max() * 0.03)[0]
    return w[max(idx[0] - hop, 0) : idx[-1] + hop] if len(idx) else w

def speak(text):
    prompt = tok.create_prompt(text, lang=language, speaker_name=speaker)
    ids = tok.tokenize_prompt(prompt)
    out = model.generate(input_ids=ids, temperature=0.1, repetition_penalty=1.1, max_length=4000)
    audio = tok.get_audio(tok.get_codes(out))
    return audio.squeeze().float().cpu().numpy()

scenes = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tour.json")))["scenes"]
only = os.environ.get("ONLY_SCENES")
for i, s in enumerate(scenes):
    if only and str(i) not in only.split(","): continue
    t = s["text"][lang]; text = t.get("say", t["n"])
    # One sentence at a time keeps this model steady; longer sentences are split at commas.
    parts = []
    for sent in re.split(r"(?<=[.!?])\s+", text):
        if len(sent) > 140: parts += [p for p in re.split(r"(?<=,)\s+", sent) if p.strip()]
        elif sent.strip(): parts.append(sent)
    pieces, t0 = [], time.time()
    for p in parts:
        pieces += [squeeze(speak(p)), np.zeros(int(SR * 0.35), dtype=np.float32)]
    wav = np.concatenate(pieces[:-1]).astype(np.float32)
    torchaudio.save(os.path.join(outdir, f"s{i}.wav"), torch.from_numpy(wav).unsqueeze(0), SR)
    print(f"s{i}: {len(wav) / SR:.1f}s of speech in {time.time() - t0:.0f}s", flush=True)
