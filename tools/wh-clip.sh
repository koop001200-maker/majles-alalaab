#!/bin/sh
# tools/wh-clip.sh <مصدر> <id> <بداية ث> <مدة ث>  ← يقص المقطع، يصغّره 480p H.264 بلا صوت، ويطلع صورة مصغّرة (بأسماء محايدة)
set -e
ffmpeg -y -loglevel error -ss "$3" -t "$4" -i "$1" -vf "scale=-2:480,fps=25" -an -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -movflags +faststart "vid/wh/$2.mp4"
ffmpeg -y -loglevel error -ss 1 -i "vid/wh/$2.mp4" -frames:v 1 -vf scale=640:-2 -q:v 4 "img/wh/$2.jpg"
