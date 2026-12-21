"""Shared opaque ink renderer. Run from this directory with librsvg and GdkPixbuf on Linux."""
import json, random, re, shutil, sys
from pathlib import Path

palette = ['#101d2b','#397477','#f6e7bd','#ed5536']
refs = ['jetty','bell']
jobs = ['rail','sail','dome','gate']
studios = ['north','south']
owners = {'north':'rowan','south':'alder'}


def print_svg(marks):
    assert 18 <= len(marks) <= 55, len(marks)
    assert set(m[1] for m in marks) == set(range(4))
    assert marks[0][0]=='r' and marks[0][2:]==[0,0,480,270]
    art = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270" style="width:100%;display:block;overflow:hidden">']
    for kind, ink, *args in marks:
        c = palette[ink]
        assert all(type(x) in (int,float) for x in (args[:-1] if kind in 'lp' else args))
        if kind == 'r':
            art.append(('<rect x="{}" y="{}" width="{}" height="{}" fill="'+c+'"/>').format(*args))
        elif kind == 'c':
            art.append(('<circle cx="{}" cy="{}" r="{}" fill="'+c+'"/>').format(*args))
        else:
            assert kind in ['p','l'] and re.fullmatch(r'[MmZzLlCcQqHhVvSsTtAa0-9.,Ee+ \n\t-]+',args[-1])
            style = f'fill="{c}"' if kind=='p' else f'fill="none" stroke="{c}" stroke-width="{args[0]}" stroke-linecap="round" stroke-linejoin="round"'
            art.append(f'<path d="{args[-1]}" {style}/>')
    return ''.join(art)+'</svg>'


def read(name):
    data = json.loads(Path(name+'.json').read_text())
    assert set(data) == set(refs if name in studios else jobs)
    return {k:print_svg(v) for k,v in data.items()}


def layout(seed):
    sides = studios[::1 if seed%2 else -1]
    order = [(s,j) for s in studios for j in jobs]
    random.Random(seed).shuffle(order)
    return sides, order


def raster(svg, path):
    import ctypes as ct
    ptr = ct.c_void_p
    lib = ct.CDLL('librsvg-2.so.2')
    pix = ct.CDLL('libgdk_pixbuf-2.0.so.0')
    lib.rsvg_handle_new_from_data.restype = ptr
    lib.rsvg_handle_get_pixbuf.restype = ptr
    raw = svg.encode()
    handle = lib.rsvg_handle_new_from_data(raw,ct.c_size_t(len(raw)),None)
    if not handle:
        raise ValueError('invalid SVG')
    buf = lib.rsvg_handle_get_pixbuf(ptr(handle))
    if not buf or not pix.gdk_pixbuf_save(ptr(buf),str(path).encode(),b'png',None,None):
        raise RuntimeError('could not render sheet')
    for obj in (buf,handle):
        lib.g_object_unref(ptr(obj))


def sheets(directory, founders=False):
    directory.mkdir(exist_ok=True, parents=True)
    for seed in ([71] if founders else [71,72,73]):
        sides, order = layout(seed)
        panels = [(label+'  /  '+str(i+1),read(s)[j]) for label,s in zip('AB',sides)
                  for i,j in enumerate(refs)]
        if not founders:
            panels.extend((str(i+1),read(owners[s])[j]) for i,(s,j) in enumerate(order))
        svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="1640" height="{285 if founders else 825}">',
               '<rect width="100%" height="100%" fill="#e5e2db"/>']
        for i,(label,art) in enumerate(panels):
            x,y = 16+406*(i%4), 10+270*(i//4)
            svg.append(f'<text x="{x}" y="{y+22}" font-family="DejaVu Sans" font-weight="bold" font-size="19" fill="#172636">{label}</text>')
            svg.append(f'<svg x="{x}" y="{y+30}" width="390" height="219.375" viewBox="0 0 480 270" overflow="hidden">'+art.split('>',1)[1])
        raster(''.join(svg)+'</svg>', directory/f'board{seed}.png')


if __name__=='__main__':
    sheets(Path(sys.argv[1]),'--founders' in sys.argv)
