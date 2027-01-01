# Keeps the machine busy: waits for the render queue and runs every jobs/*.sh that appears in the Drive folder, once.
# Stops by itself after 25 minutes with nothing to do, so the machine can be given back.
D="/content/drive/MyDrive/Small Parts Colab"; mkdir -p "$D/jobs" /content/jobs; cd /content/sp; idle=0
while [ $idle -lt 50 ]; do
  busy=0; pgrep -f "queue_all.py|anim.py|finish.py" > /dev/null && busy=1
  for n in "$D"/jobs/*.sh; do [ -e "$n" ] || continue; b=$(basename "$n"); [ -e "/content/jobs/$b" ] && continue; cp "$n" "/content/jobs/$b"; busy=1; echo "$(date +%T) job $b"; (bash "/content/jobs/$b" > "/content/jobs/$b.log" 2>&1; cp "/content/jobs/$b.log" "$D/jobs/$b.log"; echo "$(date +%T) done $b") & done
  [ "$(jobs -r | wc -l)" -gt 0 ] && busy=1
  if [ $busy = 1 ]; then idle=0; else idle=$((idle+1)); fi; sleep 30
done
echo "nothing left to do"
