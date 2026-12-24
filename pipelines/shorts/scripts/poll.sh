#!/bin/bash
KNOWN="JNWV59Pac7Y Uzgs2CzwaGA ztxRJW0MaGk FlyUZFwkeyU 5gx40Bdrmto ilWq15G9m2k bpMkP4s79DA q1fQHnjo238 oflHvsSveQM STvlAMAHg_k"
while [ $(date +%H%M) -lt 1115 ]; do
  for t in videos streams; do
    timeout 60 yt-dlp --flat-playlist --playlist-end 3 --print "%(id)s|%(title)s|%(live_status)s|%(duration)s" "https://www.youtube.com/@HowBoutWow/$t" 2>/dev/null | while IFS='|' read id title ls dur; do
      if ! echo " $KNOWN " | grep -q " $id "; then echo "$(date +%H:%M:%S) NEW $t $id|$title|$ls|$dur"; fi
    done
  done
  echo "$(date +%H:%M:%S) polled"
  sleep 90
done
echo TIMEOUT
