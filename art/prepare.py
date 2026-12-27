"""Pack the original illustration sheets for nearest-neighbor Canvas rendering."""
from pathlib import Path
from PIL import Image, ImageEnhance

out = Path('public/game')
root = Path('art/masters')
out.mkdir(parents=True, exist_ok=True)
atlas = Image.new('RGBA', (1024, 768))


def cut(source, box, pos, width=None, height=None, square=False):
    im = source.crop(box)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 115 else 0).getbbox())
    if square:
        side = max(im.size)
        tile = Image.new('RGBA', (side, side))
        tile.paste(im, ((side - im.width) // 2, side - im.height))
        im = tile
    w = width or round(im.width * height / im.height)
    h = height or round(im.height * width / im.width)
    im = im.resize((w, h), Image.Resampling.LANCZOS)
    im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 115 else 255))
    atlas.paste(im, pos)
    print(pos, im.size)


oak = Image.open(root / 'oak.png')
field = Image.open(root / 'field.png')
cut(oak, (0, 0, 712, 1024), (0, 0), 282)
cut(oak, (712, 0, 1024, 300), (300, 0), height=64)
cut(oak, (712, 300, 1024, 495), (366, 0), 56)
cut(oak, (712, 495, 1024, 760), (430, 0), height=96)
cut(oak, (712, 762, 1024, 1024), (500, 0), height=96)
cut(field, (0, 0, 1024, 462), (300, 108), 336)
cut(field, (0, 462, 530, 750), (300, 253), 124)
cut(field, (530, 462, 1024, 750), (438, 253), 172)
cut(field, (0, 751, 500, 1024), (0, 420), 75)
cut(field, (500, 751, 1024, 1024), (80, 420), 138)
for name, count, size, start in [('icons', 4, 64, 0), ('avatar', 2, 96, 264)]:
    src = Image.open(root / (name + '.png'))
    step = 1024 // count
    for row in range(count):
        for col in range(count):
            cut(src, (col*step, row*step, (col+1)*step, (row+1)*step),
                (680+size*col, start+size*row), size, square=True)
    data = atlas.crop((680, start, 680+count*size, start+count*size))
    data.save(out / (name + '.png'), optimize=True)
atlas.crop((0, 0, 640, 500)).save(out / 'meadow.png', optimize=True)
sky = Image.open(root / 'vista.png')
sky = sky.resize((864, 486), Image.Resampling.BICUBIC)
sky = ImageEnhance.Color(sky).enhance(0.92)
sky.save(out / 'valley.png', optimize=True)
