# Finds and downloads the WavTokenizer config and checkpoint YarnGPT2 needs (their location on Hugging Face has moved).
from huggingface_hub import HfApi, hf_hub_download
api = HfApi()
want = {"yaml": ("frame75", ".yaml"), "ckpt": ("large_speech_320_24k", ".ckpt")}
found = {}
for repo in ["saheedniyi/YarnGPT2", "novateur/WavTokenizer-large-speech-75token", "novateur/WavTokenizer-medium-speech-75token",
             "novateur/WavTokenizer", "saheedniyi/YarnGPT", "saheedniyi/YarnGPT-local", "saheedniyi/YarnGPT2b"]:
    try:
        files = api.list_repo_files(repo)
    except Exception as e:
        print("cannot list", repo, str(e)[:80]); continue
    print(repo, [f for f in files if f.endswith((".yaml", ".ckpt"))])
    for k, (part, ext) in want.items():
        if k not in found:
            hit = [f for f in files if part in f and f.endswith(ext)]
            if hit: found[k] = (repo, hit[0])
print("using", found)
for k, (repo, f) in found.items():
    path = hf_hub_download(repo, f, local_dir="/tmp/wt")
    target = "/tmp/wt/" + ("wavtokenizer_mediumdata_frame75_3s_nq1_code4096_dim512_kmeans200_attn.yaml" if k == "yaml" else "wavtokenizer_large_speech_320_24k.ckpt")
    import shutil
    if path != target: shutil.copy(path, target)
assert len(found) == 2, "WavTokenizer files not found"
