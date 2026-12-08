#!/bin/bash
# Makes a small copy (mono, 64k) of every episode that has none yet, saves them on the "bible-audio"
# branch, and rebuilds the website, which serves them as /bible-audio/<book>-<nn>.mp3.
# To replace an episode, delete its small copy from the bible-audio branch first.
# Usage: small.sh <folder with the full-size MP3s>   (needs REPO_URL, GH_TOKEN, GITHUB_REPOSITORY)
set -euo pipefail
src=$(realpath "$1"); out=$(mktemp -d)
git clone -q --depth 1 -b bible-audio "$REPO_URL" "$out"
command -v ffmpeg >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg >/dev/null; }
for f in "$src"/*.mp3; do
  n=$(basename "$f"); [ -f "$out/$n" ] && continue
  ffmpeg -nostdin -v error -y -i "$f" -map 0:a -map_metadata 0 -ac 1 -ar 44100 -b:a 64k "$out/$n"
  echo "small copy: $n"
done
cd "$out"; git add -A
git diff --cached --quiet && { echo "No new audio."; exit 0; }
git -c user.name=chapel-audio -c user.email=actions@github.com commit -qm "Bible Study audio"
git push -q origin HEAD:bible-audio
gh workflow run deploy.yml --ref main -R "$GITHUB_REPOSITORY"
