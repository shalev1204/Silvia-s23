"""Stage type = Desert type (Operator, 02-12-2026): take every typographic declaration (family, size, weight, style,
letter-spacing, transform, line-height...) out of a stylesheet, keep colour, light and shape; drop the rules left empty.
usage: strip_type.py <in.css> [<out.css>]   (in place when no out)"""
import re, sys
TYPO = re.compile(r'^(font(-family|-size|-weight|-style|-variant[\w-]*|-feature-settings|-stretch)?|letter-spacing|word-spacing|text-transform|line-height)$')

def strip_body(body):
    """body: the text between { and } of a plain rule. Returns the body without the typographic declarations."""
    out, removed = [], 0
    for line in body.split('\n'):
        parts, keep = [p for p in re.split(r';(?![^(]*\))', line)], []
        for p in parts:
            if ':' in p and TYPO.match(p.split(':', 1)[0].strip()):
                removed += 1; continue
            keep.append(p)
        new = ';'.join(keep)
        if line.strip() and not new.strip():
            continue   # a line that held only type
        if removed and line.rstrip().endswith(';') and not new.rstrip().endswith(';') and new.strip() and new.strip() not in ('',):
            new = new.rstrip() + ';'
        out.append(re.sub(r'\s{2,}(?=\S)', lambda m: m.group(0) if m.start() == 0 else ' ', new))
    return '\n'.join(out), removed

def walk(css):
    """Rebuild the sheet, stripping plain rules; @media/@supports recurse; @keyframes/@font-face stay as they are."""
    res, i, total, dropped = [], 0, 0, 0
    while i < len(css):
        if css.startswith('/*', i):
            j = css.index('*/', i) + 2; res.append(css[i:j]); i = j; continue
        j = css.find('{', i)
        if j < 0: res.append(css[i:]); break
        # the selector/at-rule head runs from i to j, but may begin with whitespace and comments
        k = i
        while True:
            m = re.match(r'\s*', css[k:]); k += m.end()
            if css.startswith('/*', k):
                e = css.index('*/', k) + 2; res.append(css[i:e]); i = e; k = e; continue
            break
        head = css[i:j]
        depth, e = 1, j + 1
        while depth:
            if css.startswith('/*', e): e = css.index('*/', e) + 2; continue
            depth += {'{': 1, '}': -1}.get(css[e], 0); e += 1
        inner = css[j + 1:e - 1]
        h = head.strip()
        if h.startswith('@keyframes') or h.startswith('@font-face') or h.startswith('@-webkit-keyframes'):
            res.append(css[i:e])
        elif h.startswith('@'):
            sub, t, d = walk(inner); total += t; dropped += d
            if re.sub(r'/\*.*?\*/', '', sub, flags=re.S).strip(): res.append(head + '{' + sub + '}')
            else: dropped += 1   # an empty block: its head and body go; the newline after it closes the line before
        else:
            body, n = strip_body(inner); total += n
            if n and not body.strip():
                dropped += 1   # the rule goes whole; the newline after it closes the line before
            else:
                res.append(head + '{' + body + '}')
        i = e
    return ''.join(res), total, dropped

if __name__ == '__main__':
    src = open(sys.argv[1]).read()
    out, n, d = walk(src)
    out = re.sub(r'\n{3,}', '\n\n', out)
    open(sys.argv[2] if len(sys.argv) > 2 else sys.argv[1], 'w').write(out)
    print(f'{sys.argv[1]}: {n} typographic declarations removed, {d} rules left empty and dropped')
