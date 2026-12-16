"""src/ klasöründeki parçaları tek bir HTML dosyasında birleştirir:  python derle.py
Gömülü dokular ve açılış kareleri araclar/ altındaki betiklerle üretilir."""
import json
from pathlib import Path

kok = Path(__file__).parent; src = kok / "src"
oku = lambda ad: (src / ad).read_text(encoding="utf8")
kod = "\n".join(p.read_text(encoding="utf8") for p in sorted(src.glob("[0-9]-*.js")))
veri = "const DOKU = " + oku("doku.json") + ";\nconst CEVRE = " + oku("cevre.json") + ";"
html = oku("sablon.html").replace("/*__VERI__*/", veri).replace("/*__KOD__*/", kod)
if (src / "kapak.json").exists():
    for k, v in json.loads(oku("kapak.json")).items(): html = html.replace("/*__" + k + "__*/", v)
(kok / "park-avenue-tur.html").write_text(html, encoding="utf8")
print("park-avenue-tur.html", len(html) // 1024, "KB")
