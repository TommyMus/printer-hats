# Measures where the top of each printer picture is, and writes
# src/hats/printer-fit.ts. Run from ui/ with the repository checked out
# around this folder (it reads ../../../frontend/public/img/printers):
#   python3 scripts/measure-printers.py
# Needs Pillow and rsvg-convert.
import io, os, subprocess
from PIL import Image

ART = '../../../frontend/public/img/printers'
S = 400
rows = []
for name in sorted(os.listdir(ART)):
    if not name.endswith(('.svg', '.png')):
        continue
    path = os.path.join(ART, name)
    if name.endswith('.svg'):
        data = subprocess.run(['rsvg-convert', '-w', '800', '--keep-aspect-ratio', path], capture_output=True).stdout
        image = Image.open(io.BytesIO(data)).convert('RGBA')
    else:
        image = Image.open(path).convert('RGBA')
    k = S / max(image.size)
    image = image.resize((max(1, round(image.width * k)), max(1, round(image.height * k))))
    square = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    square.paste(image, ((S - image.width) // 2, (S - image.height) // 2))
    alpha = square.split()[3].point(lambda v: 255 if v > 40 else 0)
    box = alpha.getbbox()
    if box is None:
        continue
    left, top, right, bottom = box
    band = alpha.crop((0, top, S, top + max(2, int((bottom - top) * 0.08)))).getbbox()
    rows.append(f"  {name.rsplit('.', 1)[0]}: {{ top: {round(top / S, 3)}, left: {round(band[0] / S, 3)}, right: {round(band[2] / S, 3)} }},")
print('\n'.join(rows))
