#!/bin/sh
# Exports the brand film's frames and stills to public/build/tessel/brand/ (needs ffmpeg).
#   scripts/tessel/brand_export.sh [film|stills|all]
#   scripts/tessel/brand_export.sh landing     the landing page's glass stills and the footer's turning mark, to public/build/tessel/landing/
cd "$(dirname "$0")/../.." || exit 1
W=new-work/tessel-brand; OUT=public/build/tessel/brand; mkdir -p "$OUT"; what=${1:-all}
X264="-c:v libx264 -preset slow -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart -an"
RGB="format=rgb24,scale=out_color_matrix=bt709:out_range=tv"
if [ "$what" = landing ]; then
  L=$W/landing; OUT=public/build/tessel/landing; mkdir -p "$OUT"
  webp() { ffmpeg -v error -y -i "$1" -vf "scale='min($2,iw)':-2:flags=lanczos" -c:v libwebp -quality "$3" "$OUT/$4.webp"; }
  # the glass cases, through sharp. The night one is cut out, to stand on the plaster: ffmpeg would keep its transparency
  # lossless (370KB, not 160). The day one stands on plain white, so it's laid on it: squeezing its transparency broke
  # the soft shadow into steps
  cut() { node -e 'const [f, w, o] = process.argv.slice(1); require("sharp")(f).resize(+w).webp({ quality: 80, alphaQuality: 60, effort: 6 }).toFile(o)' "$1" "$2" "$OUT/$3.webp"; }
  white() { node -e 'const [f, w, o] = process.argv.slice(1); require("sharp")(f).resize(+w).flatten({ background: "#FFFFFF" }).webp({ quality: 86, smartSubsample: true, effort: 6 }).toFile(o)' "$1" "$2" "$OUT/$3.webp"; }
  white "$L/glass.png" 1200 glass-day-1200 & white "$L/glass.png" 2400 glass-day-2400 & white "$L/glass_tall.png" 1080 glass-tall-day &
  cut "$L/glass_night.png" 1200 glass-night-1200 & cut "$L/glass_night.png" 2400 glass-night-2400 & cut "$L/glass_tall_night.png" 1080 glass-tall-night &
  wait
  # the footer's mark, by day and by night: a loop of two turns, resting 3s on the mark (frame 66) and a moment on its
  # undersides (133, as 0), and those two poses rendered larger into band_rest and band_tall_rest:
  #   ... brand_stills.py -- band $L/band 1520 32       ... -- band $L/band_rest 1900 96 0 0 (then 66 66)        band_tall: 1080, and 1230;
  # and the same with _night
  # Its colours are marked sRGB, not video's own, so its blue is the page's blue
  for v in "band 1900" "band_tall 1230" "band_night 1900" "band_tall_night 1230"; do set -- $v; n=$(echo "$1" | tr _ -)
    ffmpeg -v error -y -framerate 30 -i "$L/$1/%04d.png" -vf "loop=90:1:66,tpad=stop=10:stop_mode=clone,setpts=N/30/TB,$RGB,setparams=color_trc=iec61966-2-1" $(echo "$X264" | sed 's/-color_trc bt709/-color_trc iec61966-2-1/') -crf 23 "$OUT/$n.mp4"
    webp "$L/${1}_rest/0000.png" $2 88 "$n-start"; webp "$L/${1}_rest/0066.png" $2 88 "$n-end"
  done
  ls -la "$OUT" | awk '{print $5, $9}'; exit
fi
if [ "$what" != stills ]; then
  ffmpeg -v error -y -framerate 30 -i $W/frames/%04d.png -vf "$RGB" $X264 -crf 14 $W/tessel-brand-film.mp4        # the master, to post or present
  ffmpeg -v error -y -framerate 30 -i $W/frames/%04d.png -vf "$RGB" $X264 -crf 23 $OUT/film.mp4
  # the turn alone, day to night, and the same frames backwards
  ffmpeg -v error -y -framerate 30 -start_number 290 -i $W/frames/%04d.png -frames:v 68 -vf "scale=1600:-2:flags=lanczos,$RGB" $X264 -crf 21 $OUT/turn-night.mp4
  ffmpeg -v error -y -framerate 30 -start_number 290 -i $W/frames/%04d.png -vf "trim=end_frame=68,scale=1600:-2:flags=lanczos,reverse,$RGB" $X264 -crf 21 $OUT/turn-day.mp4
  ffmpeg -v error -y -i $W/frames/0000.png -c:v libwebp -quality 82 $OUT/film-poster.webp
fi
if [ "$what" != film ]; then
  for f in $W/final/*.png; do n=$(basename "$f" .png); for w in 800 1200 2400; do
    ffmpeg -v error -y -i "$f" -vf "scale='min($w,iw)':-2:flags=lanczos" -c:v libwebp -quality 82 "$OUT/$n-$w.webp"
  done; done
fi
ls -la "$OUT" | awk '{print $5, $9}'
