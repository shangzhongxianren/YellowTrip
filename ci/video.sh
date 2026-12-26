#!/usr/bin/env bash
set -euo pipefail
api=https://yellow-trip-api-dev.seasplayoffical.workers.dev/internal/dev/video
cdn=https://media-dev.mewpupu.com
work=$(mktemp -d)
cd "$work"
authorize(){
  token=$(curl --fail --silent --show-error -H "Authorization: bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" "$ACTIONS_ID_TOKEN_REQUEST_URL&audience=yellow-trip-dev-video" | jq -er .value)
  echo "::add-mask::$token"
}
authorize
curl -fsS --retry 2 -H "Authorization: Bearer $token" "$api/sources" -o sources.json
jq -er '.[]' sources.json > list
while read -r key; do
  [[ "$key" =~ ^(sample|trip-media/[a-f0-9-]{36})\.mp4$ ]] || exit 1
  downloaded=false
  for tier in mobile wifi; do
    dest="${key%.mp4}.v1.$tier.mp4"
    status=$(curl --retry 2 -sSI -o /dev/null -w '%{http_code}' "$cdn/$dest")
    if [[ $status == 200 ]]; then continue; fi
    [[ $status == 404 ]] || exit 1
    if [[ $downloaded == false ]]; then
      if ! command -v ffmpeg >/dev/null; then
        sudo apt-get update -qq
        sudo apt-get install -y -qq --no-install-recommends ffmpeg
      fi
      curl -fsS --max-filesize 52428800 --retry 2 "$cdn/$key" -o source.mp4
      downloaded=true
    fi
    short=360; crf=27; rate=460; audio=64
    if [[ $tier == wifi ]]; then short=720; crf=22; rate=1800; audio=128; fi
    # Constrain each rendition to fit the Worker upload budget even at 15 minutes.
    seconds=$(env -i PATH="$PATH" ffprobe -v error -protocol_whitelist file -f mov -show_entries format=duration -of csv=p=0 source.mp4)
    rate=$(awk -v s="$seconds" -v a="$audio" -v r="$rate" 'BEGIN{if(s<=0||s>901)exit 1;b=int(380000/s)-a;print b<r?b:r}')
    env -i PATH="$PATH" ffmpeg -nostdin -loglevel error -y -protocol_whitelist file -f mov -i source.mp4 -t 900 \
      -map 0:v:0 -map '0:a:0?' -map_metadata -1 -map_chapters -1 \
      -vf "scale=w='if(gt(iw,ih),-2,min(iw,$short))':h='if(gt(iw,ih),min(ih,$short),-2)',pad=ceil(iw/2)*2:ceil(ih/2)*2" \
      -c:v libx264 -preset veryfast -crf "$crf" -maxrate "${rate}k" -bufsize "$((rate*2))k" \
      -pix_fmt yuv420p -force_key_frames 'expr:gte(t,n_forced*2)' -c:a aac -b:a "${audio}k" -ac 2 -movflags +faststart output.mp4
    ffprobe -v error -show_entries stream=codec_name,width,height:format=duration,size,bit_rate output.mp4
    authorize
    curl -fsS --retry 2 -H "Authorization: Bearer $token" -H 'Content-Type: video/mp4' -T output.mp4 "$api/variant?source=$key&tier=$tier"
  done
done < list
