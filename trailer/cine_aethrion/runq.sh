#!/bin/bash
# runq.sh N shot1.json shot2.json ... : corre con N en paralelo, reintenta una vez
cd "$(dirname "$0")"; N=$1; shift
run(){ f=$1; id=$(python3 -c "import json;print(json.load(open('$f'))['id'])"); n=$(python3 -c "import json;d=json.load(open('$f'));print(round(d['dur']*24))")
 for try in 1 2 3; do node cap2.cjs $f >> work/log_$id.txt 2>&1; c=$(ls frames/$id 2>/dev/null | wc -l); [ "$c" -ge "$n" ] && break; done; echo "$id $c/$n" >> work/done.txt; }
for f in "$@"; do run $f & while [ $(jobs -r | wc -l) -ge $N ]; do sleep 1; done; done; wait; echo ALL >> work/done.txt
