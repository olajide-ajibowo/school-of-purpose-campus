#!/usr/bin/env bash
# Speaks one line in several voices and prints each voice's median pitch, to match the existing lesson videos (~180 Hz).
set -e
T="Every meaningful pursuit of purpose begins and ends in Christ. Salvation comes first."
for v in alloy ash ballad coral echo fable nova onyx sage shimmer verse; do
  url=$(npx convex run review/lessonVideos:speak "{\"text\":\"$T\",\"voice\":\"$v\"}" | tr -d '"')
  curl -sSfL "$url" -o /tmp/$v.mp3 && ffmpeg -v error -y -i /tmp/$v.mp3 -ac 1 -ar 16000 /tmp/$v.wav
  python3 -c "
import wave,numpy as np
w=wave.open('/tmp/$v.wav'); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float); sr=16000; f=[]
for i in range(0,len(x)-1024,800):
  fr=x[i:i+1024]
  if np.abs(fr).mean()<500: continue
  fr=fr-fr.mean(); ac=np.correlate(fr,fr,'full')[1023:]; k=np.argmax(ac[sr//400:sr//70])+sr//400
  if ac[k]>0.3*ac[0]: f.append(sr/k)
print('VOICE $v', round(float(np.median(f))) if f else None)"
done
