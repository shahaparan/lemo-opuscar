#!/usr/bin/env python3
"""The storyboard as something you can watch: stills at the shot durations, the scratch voice
placed on them, a temp bed under them, muxed into one short film.

    python3 tools/animatic.py <project> [--out <file>] [--no-render] [--grain 0] [--music-db -9]

Reads <project>/board.json and writes into <project>/board/:

    shot_01_wide_3.0s.jpg …   one still per shot, rendered with the real drawing code
    sheet.jpg                 all of them in one picture, for a glance
    board.txt                 the shot table, with in and out times
    animatic.mp4              the watchable board (or --out elsewhere)

board.json:

    {
      "fps": 24,
      "music": "ref/temp_bed.wav",
      "shots": [
        {"id": "01", "t": 1.2, "dur": 3.0, "framing": "wide",
         "line": "the bell is lifted", "vo": "vo/01.wav"}
      ]
    }

`t` is where the shot lives in the real film, so the still is the real frame. `dur` is how long
the board holds it, which is the shot's intended length. `vo` and `music` are optional, relative
to the project. A shot with no `vo` is silent for its `dur`; that silence is information.

--no-render keeps the stills already in board/ (naming unchanged) and only rebuilds the film,
which is what you want while the timings are moving and the drawing is not.
"""
import json, os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RATE, LAYOUT = 48000, 'stereo'


def die(msg):
    print(f'animatic: {msg}', file=sys.stderr)
    sys.exit(1)


def run(cmd, **kw):
    try:
        return subprocess.run(cmd, check=True, **kw)
    except FileNotFoundError:
        die(f'{cmd[0]} not found')
    except subprocess.CalledProcessError as e:
        die(f'{cmd[0]} failed ({e.returncode}): {" ".join(str(c) for c in cmd[:6])} …')


def take(args, flag, default=None):
    if flag in args:
        i = args.index(flag)
        if i + 1 >= len(args):
            die(f'{flag} needs a value')
        v = args[i + 1]
        del args[i:i + 2]
        return v
    return default


def main(argv):
    args = argv[1:]
    no_render = '--no-render' in args
    if no_render:
        args.remove('--no-render')
    out_arg = take(args, '--out')
    grain = take(args, '--grain', '0')
    music_db = take(args, '--music-db', '-9')
    if len(args) != 1:
        die('usage: python3 tools/animatic.py <project> [--out <file>] [--no-render] '
            '[--grain 0] [--music-db -9]')
    proj = os.path.abspath(args[0])
    if not os.path.isdir(proj):
        die(f'no such folder: {proj}')
    for n in ('ffmpeg', 'ffprobe'):
        if shutil.which(n) is None:
            die(f'{n} not found')

    board_json = os.path.join(proj, 'board.json')
    if not os.path.isfile(board_json):
        die(f'no board.json in {proj} (the docstring above shows its shape)')
    try:
        board = json.load(open(board_json, encoding='utf-8'))
    except json.JSONDecodeError as e:
        die(f'board.json is not valid JSON: {e}')

    fps = board.get('fps', 24)
    shots = board.get('shots') or []
    if not isinstance(shots, list) or not shots:
        die('board.json has no shots')
    if not (isinstance(fps, (int, float)) and fps > 0):
        die(f'fps must be a positive number, got {fps!r}')

    out_dir = os.path.join(proj, 'board')
    os.makedirs(out_dir, exist_ok=True)

    # —— the shot table ——
    rows, at = [], 0.0
    for k, s in enumerate(shots, 1):
        sid = str(s.get('id', k)).strip() or str(k)
        for field in ('t', 'dur'):
            if not isinstance(s.get(field), (int, float)):
                die(f'shot {sid}: "{field}" must be a number of seconds')
        if s['dur'] <= 0:
            die(f'shot {sid}: "dur" must be above zero')
        if s['t'] < 0:
            die(f'shot {sid}: "t" cannot be negative')
        framing = (str(s.get('framing', '')).strip() or 'shot').replace(' ', '-').replace('/', '-')
        name = f'shot_{sid}_{framing}_{s["dur"]:g}s.jpg'
        vo = s.get('vo')
        if vo:
            vo = os.path.join(proj, vo)
            if not os.path.isfile(vo):
                die(f'shot {sid}: no voice file at {vo}')
        rows.append({'id': sid, 't': float(s['t']), 'dur': float(s['dur']), 'framing': framing,
                     'line': str(s.get('line', '')).strip(), 'file': os.path.join(out_dir, name),
                     'vo': vo, 'at': at})
        at += float(s['dur'])
    total = at

    # —— the stills, from the real drawing code ——
    if no_render:
        missing = [r['id'] for r in rows if not os.path.isfile(r['file'])]
        if missing:
            die(f'--no-render, but these shots have no still in board/: {", ".join(missing)}')
    else:
        if shutil.which('node') is None:
            die('node not found (use --no-render to rebuild from stills already in board/)')
        times = [f'{r["t"]:g}' for r in rows]
        run(['node', os.path.join(ROOT, 'core', 'render', 'still.mjs'), proj,
             *times, '--out', out_dir, '--prefix', 'board_'], cwd=ROOT)
        for r, ts in zip(rows, times):
            src = os.path.join(out_dir, f'board_{ts}.jpg')
            if not os.path.isfile(src):
                die(f'shot {r["id"]}: still.mjs wrote no still for t = {ts}')
            if os.path.abspath(src) != os.path.abspath(r['file']):
                shutil.move(src, r['file'])

    # —— the table, to paste beside the sheet ——
    with open(os.path.join(out_dir, 'board.txt'), 'w', encoding='utf-8') as f:
        f.write(f'{len(rows)} shots, {total:g} s at {fps:g} fps\n\n')
        f.write(f'{"#":<4}{"in":>8}{"out":>8}{"dur":>7}  {"framing":<10}{"voice":<6}line\n')
        for r in rows:
            f.write(f'{r["id"]:<4}{r["at"]:>8.2f}{r["at"] + r["dur"]:>8.2f}{r["dur"]:>7.2f}  '
                    f'{r["framing"]:<10}{"yes" if r["vo"] else "-":<6}{r["line"]}\n')

    # —— one picture of the whole board ——
    py = os.path.join(ROOT, '.venv', 'Scripts', 'python.exe')
    if not os.path.isfile(py):
        py = os.path.join(ROOT, '.venv', 'bin', 'python')
    if not os.path.isfile(py):
        py = sys.executable
    sheet = os.path.join(out_dir, 'sheet.jpg')
    try:
        subprocess.run([py, os.path.join(ROOT, 'core', 'render', 'sheet.py'), sheet,
                        *[r['file'] for r in rows], '--cols', '3'], check=True, cwd=ROOT)
    except (subprocess.CalledProcessError, FileNotFoundError):
        print('animatic: no contact sheet (sheet.py needs Pillow: setup.sh deps); the film is still made',
              file=sys.stderr)

    # —— picture: each still held for its own duration, to the frame ——
    # One looped input per shot and the concat filter, not the concat demuxer: the demuxer's
    # per-entry `duration` on still images does not hold them for the time it is given.
    probe = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                            'stream=width,height', '-of', 'csv=p=0:s=x', rows[0]['file']],
                           capture_output=True, text=True)
    dims = (probe.stdout or '').strip().split('x')
    if len(dims) != 2 or not all(d.isdigit() for d in dims):
        die(f'cannot read the picture size of {rows[0]["file"]}')
    pw, ph = dims
    ins, chain = [], []
    for k, r in enumerate(rows):
        ins += ['-loop', '1', '-framerate', str(fps), '-t', f'{r["dur"]:g}', '-i', r['file']]
        chain.append(f'[{k}:v]scale={pw}:{ph}:force_original_aspect_ratio=decrease,'
                     f'pad={pw}:{ph}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps={fps}[p{k}]')
    graph_v = ';'.join(chain) + ';' + ''.join(f'[p{k}]' for k in range(len(rows))) + \
        f'concat=n={len(rows)}:v=1:a=0[v]'
    silent = os.path.join(out_dir, '.animatic_video.mp4')
    run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', graph_v,
         '-map', '[v]', '-r', str(fps), '-pix_fmt', 'yuv420p', silent])

    # —— sound: the scratch voice at each shot's in-point, a bed under it ——
    inputs, parts, mixed = [], [], []      # the bed is a filter source, so input 0 is the first file
    for r in rows:
        if not r['vo']:
            continue
        i = len(inputs) // 2               # two argv slots per input: -i and the path
        inputs += ['-i', r['vo']]
        tag = f'a{i}'
        parts.append(f'[{i}:a]aresample={RATE},aformat=channel_layouts={LAYOUT},'
                     f'adelay={int(round(r["at"] * 1000))}:all=1[{tag}]')
        mixed.append(tag)
    music = board.get('music')
    if music:
        music = os.path.join(proj, music)
        if not os.path.isfile(music):
            die(f'no music at {music}')
        i = len(inputs) // 2
        inputs += ['-i', music]
        parts.append(f'[{i}:a]aresample={RATE},aformat=channel_layouts={LAYOUT},'
                     f'volume={music_db}dB[bed_music]')
        mixed.append('bed_music')
    parts.insert(0, f'anullsrc=r={RATE}:cl={LAYOUT},atrim=duration={total:g}[bed]')
    graph = ';'.join(parts) + ';' + ''.join(f'[{t}]' for t in ['bed'] + mixed) + \
        f'amix=inputs={len(mixed) + 1}:normalize=0:duration=first[out]'
    mix = os.path.join(out_dir, 'mix.wav')
    run(['ffmpeg', '-y', '-loglevel', 'error', *inputs,
         '-filter_complex', graph, '-map', '[out]', '-c:a', 'pcm_s16le', '-t', f'{total:g}', mix])

    out = os.path.abspath(out_arg) if out_arg else os.path.join(out_dir, 'animatic.mp4')
    run(['sh', os.path.join(ROOT, 'core', 'render', 'mux.sh'), silent, mix, out, str(fps), grain])
    os.remove(silent)
    print(f'animatic: {len(rows)} shots, {total:g} s -> {out}')
    print(f'animatic: {os.path.join(out_dir, "board.txt")}, {sheet if os.path.isfile(sheet) else "(no sheet)"}')


if __name__ == '__main__':
    main(sys.argv)
