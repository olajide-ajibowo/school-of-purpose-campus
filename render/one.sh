#!/bin/bash
# Voices, mixes and encodes one episode: render/one.sh ep19  -> out/<book>-<nn>.mp3
set -e
cd "$(dirname "$0")"
ep=$1; name=$(python3 names.py file $ep)
IFS='|' read title fname < ../scripts/$ep.meta
python3 render.py ../scripts/$ep.txt $ep
python3 mix.py /tmp/${ep}_mix.wav $ep
mkdir -p ../out
ffmpeg -v error -y -i /tmp/${ep}_mix.wav -af loudnorm=I=-16:TP=-1.5:LRA=11 -ar 44100 -b:a 160k -metadata title="$title" -metadata artist="Bowo Bible Project" "../out/$name"
ls -la ../out/$name
