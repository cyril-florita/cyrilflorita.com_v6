#!/bin/sh
# Exports the brand film's frames and stills to public/build/tessel/brand/ (needs ffmpeg).
#   scripts/tessel/brand_export.sh [film|stills|all]
#   scripts/tessel/brand_export.sh landing     the landing page's glass stills and closing band, to public/build/tessel/landing/
cd "$(dirname "$0")/../.." || exit 1
W=new-work/tessel-brand; OUT=public/build/tessel/brand; mkdir -p "$OUT"; what=${1:-all}
X264="-c:v libx264 -preset slow -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart -an"
RGB="format=rgb24,scale=out_color_matrix=bt709:out_range=tv"
if [ "$what" = landing ]; then
  L=$W/landing; OUT=public/build/tessel/landing; mkdir -p "$OUT"
  webp() { ffmpeg -v error -y -i "$1" -vf "scale='min($2,iw)':-2:flags=lanczos" -c:v libwebp -quality "$3" "$OUT/$4.webp"; }
  for m in day night; do
    s=; [ $m = night ] && s=_night
    webp $L/glass$s.png 1200 82 glass-$m-1200; webp $L/glass$s.png 2400 80 glass-$m-2400; webp $L/glass_tall$s.png 1000 82 glass-tall-$m
    for v in "band 2160 band" "band_tall 800 band-tall"; do set -- $v
      ffmpeg -v error -y -framerate 30 -i $L/$1$s/%04d.png -vf "$RGB" $X264 -crf 22 $OUT/$3-$m.mp4
      webp $L/$1$s/0000.png $2 82 $3-$m-start; webp $L/$1$s/0066.png $2 82 $3-$m-end
    done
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
