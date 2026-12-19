kill $(cat /tmp/perf/pid) 2>/dev/null; sleep .4; (node /tmp/perf/sunucu.mjs /home/claude/lawris 8892 >/dev/null 2>&1 & echo $! >/tmp/perf/pid); sleep 1
