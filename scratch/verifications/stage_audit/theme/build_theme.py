"""Writes web/hub/css/stage-theme.css: the crimson-and-silver look of Tower III (decided 01-12-2026).
1. The translation: every rule of the nine rooms' own stylesheets (hub/css/stations/s20…s28) that paints in the desert's
   warm family (gold, amber, brown) or writes in its type (Cinzel, EB Garamond, Georgia, IM Fell) is restated with the colour
   moved to the Stage's palette by its lightness (bright gold → mirror silver, dark brown → velvet) and the type moved to the
   playbill's (Cinzel → Playfair Display SC, the book faces → Cormorant Garamond). Greens, reds, blues stay what they mean.
2. Then the hand-written theme (stage-theme.src.css), which wins where both speak. `S` there stands for the nine rooms.
usage: build_theme.py <src.css> <out.css>"""
import re, sys, glob, colorsys, os
WEB = os.path.join(os.path.dirname(os.path.abspath(sys.argv[2])), "..", "..")
S = ".is-stage-frame:not(#_)"   # the class stage-frame.js gives the nine rooms; :not(#_) lends it an id's weight

def to_rgb(tok):
    tok = tok.strip()
    if tok.startswith('#'):
        h = tok[1:]
        if len(h) in (3, 4): h = ''.join(c * 2 for c in h)
        r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4)); a = int(h[6:8], 16) / 255 if len(h) == 8 else None
        return r, g, b, a
    v = [x.strip() for x in tok[tok.index('(') + 1:-1].split(',')]
    return int(float(v[0])), int(float(v[1])), int(float(v[2])), (float(v[3]) if len(v) > 3 else None)

STOPS = [  # (lightness from, colour): the Stage's ladder, dark velvet up to bright mirror
    (0.00, (20, 4, 7)), (0.10, (36, 8, 14)), (0.18, (59, 13, 22)), (0.26, (90, 22, 38)), (0.36, (122, 31, 51)),
    (0.46, (141, 148, 162)), (0.58, (184, 190, 202)), (0.68, (201, 206, 216)), (0.80, (226, 230, 237)), (0.90, (238, 241, 246))]

def stage_colour(tok):
    r, g, b, a = to_rgb(tok)
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if s < 0.18 or not (18 <= h * 360 <= 62) or max(r, g, b) - min(r, g, b) < 24:
        return None   # not the desert's warm family: a green, a red, a blue or a grey keeps its meaning
    c = STOPS[0][1]
    for lo, col in STOPS:
        if l >= lo: c = col
    return 'rgba(%d, %d, %d, %s)' % (c + (('%g' % a) if a is not None else '1',)) if a is not None else '#%02x%02x%02x' % c

COL = re.compile(r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)')
def recolour(val):
    changed = [False]
    def sub(m):
        n = stage_colour(m.group(0))
        if n is None: return m.group(0)
        changed[0] = True; return n
    out = COL.sub(sub, val)
    return out, changed[0]

FONTS = [(re.compile(r"'Cinzel Decorative'|'Cinzel'|\bCinzel\b"), "'Playfair Display SC'"),
         (re.compile(r"'EB Garamond'|'IM Fell English'|\bGeorgia\b"), "'Cormorant Garamond'")]
def refont(val):
    out = val
    for pat, rep in FONTS: out = pat.sub(rep, out)
    return out, out != val

COLOR_PROPS = re.compile(r'^(color|background(-color|-image)?|border(-top|-bottom|-left|-right)?(-color)?|outline(-color)?|box-shadow|text-shadow|fill|stroke|text-decoration-color|caret-color|accent-color)$')
def restate(selectors, body, prefix=None, keep=None):
    decls = []
    for d in body.split(';'):
        if ':' not in d: continue
        prop, val = d.split(':', 1); prop = prop.strip()
        if prop.startswith('--') or prop in ('font', 'font-family') or COLOR_PROPS.match(prop):
            v2, c1 = recolour(val) if (COLOR_PROPS.match(prop) or prop.startswith('--')) else (val, False)
            v2, c2 = refont(v2) if prop in ('font', 'font-family') else (v2, False)
            if c1 or c2: decls.append('%s:%s' % (prop, v2.rstrip()))
    if not decls: return None
    sels = []
    for sel in selectors.split(','):
        sel = ' '.join(sel.split())
        if keep and not keep.search(sel): continue
        m = re.match(r'^(#modal-[\w-]+)(.*)$', sel)
        if prefix: sels.append(prefix + ' ' + sel)
        else: sels.append(m.group(1) + '.is-stage-frame' + m.group(2) if m else S + ' ' + sel)
    if not sels: return None
    return ', '.join(sels) + ' { ' + '; '.join(d.strip() for d in decls) + '; }'

def translate(css, prefix=None, keep=None):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out, i = [], 0
    while i < len(css):
        j = css.find('{', i)
        if j < 0: break
        head = css[i:j].strip()
        if head.startswith('@keyframes') or head.startswith('@font-face'):
            depth, k = 1, j + 1
            while depth and k < len(css):
                depth += {'{': 1, '}': -1}.get(css[k], 0); k += 1
            i = k; continue
        if head.startswith('@media') or head.startswith('@supports'):
            depth, k = 1, j + 1
            while depth and k < len(css):
                depth += {'{': 1, '}': -1}.get(css[k], 0); k += 1
            inner = translate(css[j + 1:k - 1], prefix, keep)
            if inner.strip(): out.append(head + ' {\n' + inner + '\n}')
            i = k; continue
        k = css.find('}', j)
        r = restate(head, css[j + 1:k], prefix, keep)
        if r: out.append(r)
        i = k + 1
    return '\n'.join(out)

rooms = sorted(glob.glob(os.path.join(WEB, 'hub/css/stations/s2[0-8]*.css')))
auto = '\n'.join('/* · ' + os.path.basename(f) + ' */\n' + translate(open(f).read()) for f in rooms)
# the end of a room (the reward card is drawn inside the room) ...
REWARD = re.compile(r'reward|\.rw-|\.drw-|medal|-rw-')
auto += '\n/* · the reward (s10-chasm-walk.css, desert-reward.css) */\n' + translate(open(os.path.join(WEB, 'hub/css/stations/s10-chasm-walk.css')).read(), keep=REWARD)
auto += '\n' + translate(open(os.path.join(WEB, 'hub/css/stations/desert-reward.css')).read(), keep=REWARD)
# ... and the screens a room shares with the Hub, while a room of Tower III is open (html.in-stage-room, stage-frame.js)
# ... and also on the Velvet Stage map, where the card of a new relic and the glyph notice land once the room has closed
SH = ':is(html.in-stage-room, html[data-map-path="stage"])'
SHARED = re.compile(r'relic-tray|\.rt-|item-acquired|\.iac-|satchel-inventory|\.si-')
auto += '\n/* · the satchel\'s tray, the card of a new relic, the satchel (relic-use.css, camp-messenger.css) */\n'
auto += translate(open(os.path.join(WEB, 'hub/css/relic-use.css')).read(), prefix=SH, keep=SHARED)
auto += '\n' + translate(open(os.path.join(WEB, 'hub/css/camp-messenger.css')).read(), prefix=SH, keep=SHARED)
src = open(sys.argv[1]).read()
src = re.sub(r'html\.in-stage-room(?=[ {])', SH, src)
# W: the Field Wire while Hermes is inside Tower III (steps 34-68; hub-core.js applyWireMood sets .is-stage-wire)
src = re.sub(r'(?m)(^|[ ,(])W(?=[ .:#\[{,)])', lambda m: m.group(1) + '#view-field-wire .messenger-app-window.is-stage-wire', src)
# M: the Velvet Stage map and the chrome around it (path-themes.css sets the variables; here, the pieces)
src = re.sub(r'(?m)(^|[ ,(])M(?=[ .:#\[{,)])', lambda m: m.group(1) + ':is(html[data-map-path="stage"] body[data-active-view="view-trail"], body[data-active-view="view-field-wire"]:has(.is-stage-wire))', src)
hand = re.sub(r'(?m)(^|[ ,(])S(?=[ .:#\[{,)])', lambda m: m.group(1) + S, src)
head, _, rest = hand.partition('/* ================================================================== 1')
out = (head + '/* ================================================================== 0 · the translation of the nine rooms\' own stylesheets (generated) */\n'
       + auto + '\n\n/* ================================================================== 1' + rest)
open(sys.argv[2], 'w').write(out)
print('wrote', sys.argv[2], len(out), 'bytes;', auto.count('{'), 'translated rules from', len(rooms), 'files')
