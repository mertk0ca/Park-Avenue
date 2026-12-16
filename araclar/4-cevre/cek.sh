# kutular: guney,bati,kuzey,dogu
i=0
for s in 37.735 37.755 37.775 37.795 37.815; do for w in 28.965 28.995 29.025 29.055; do
 n=$(python -c "print(round($s+.02,3))"); e=$(python -c "print(round($w+.03,3))"); f=b_$i.json; i=$((i+1))
 for t in 1 2 3 4 5 6; do [ -s $f ] && break
  for m in https://overpass-api.de/api/interpreter https://overpass.private.coffee/api/interpreter; do
   curl -sS -m 90 -A 'terrain-fetch/1.0' --data-urlencode "data=[out:json][timeout:60][bbox:$s,$w,$n,$e];(way[building];way[highway~'^(primary|secondary|tertiary|residential|unclassified|living_street|trunk|motorway)'];way[landuse];way[leisure];way[natural=wood];);out geom;" -o t.json $m; python -c "import json;json.load(open('t.json',encoding='utf8'))['elements']" 2>/dev/null && { mv t.json $f; echo $f $(stat -c %s $f); break; }; sleep 6; done; done; sleep 2
done; done; echo BITTI
