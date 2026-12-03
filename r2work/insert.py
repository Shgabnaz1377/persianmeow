# Inserts r2work/json/<unit>.json as reading2 after each unit's reading (content + Italian). Idempotent check: refuses if reading2 exists.
import json, glob, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def q(s, zw):
    if zw: s = s.replace('\u200c', '\u200c')
    s = s.replace('\', '\\') if False else s
    if "'" not in s: return "'" + s + "'"
    if '"' not in s: return '"' + s + '"'
    return "'" + s.replace("'", "\'") + "'"
def qd(s):  # always double quotes (it/b1 style)
    return json.dumps(s, ensure_ascii=False)
def block_content(r, zw, nl):
    L = ["    reading2: {", f"      title: {q(r['title'], zw)},", "      paragraphs: ["]
    for p in r['paragraphs']:
        L += ["        {", f"          fa: {q(p['fa'], zw)},", f"          tr: {q(p['tr'], False)},", f"          en: {q(p['en'], False)},", "        },"]
    L += ["      ],", "      questions: ["]
    for x in r['questions']:
        L.append(f"        {{ q: {q(x['q'], False)}, options: [{', '.join(q(o, False) for o in x['options'])}], answer: {x['answer']} }},")
    L += ["      ],", "    },"]
    return nl.join(L) + nl
def block_it(t, quote, nl):
    L = ["    reading2: {", f"      title: {quote(t['title'])},", "      paragraphs: ["]
    for p in t['paragraphs']: L.append(f"        {{ it: {quote(p['it'])} }},")
    L += ["      ],", "      questions: ["]
    for x in t['questions']:
        L.append(f"        {{ q: {quote(x['q'])}, options: [{', '.join(quote(o) for o in x['options'])}] }},")
    L += ["      ],", "    },"]
    return nl.join(L) + nl
def insert(path, unit_marker, block):
    s = open(path, encoding='utf-8', newline='').read()
    nl = '\r\n' if '\r\n' in s else '\n'
    i = s.index(unit_marker)
    nxt = s.find('\n  },', i)  # end of unit (2-space close)
    j = s.index('    reading: {', i)
    assert j < nxt, (path, unit_marker)
    assert s.find('reading2:', i, nxt) == -1, ('already has reading2', path, unit_marker)
    k = s.index(nl + '    },' + nl, j) + len(nl + '    },' + nl)
    s = s[:k] + block(nl) + s[k:]
    open(path, 'w', encoding='utf-8', newline='').write(s)
files = sys.argv[1:] or sorted(glob.glob(os.path.join(ROOT, 'r2work/json/*.json')))
for f in files:
    d = json.load(open(f, encoding='utf-8'))
    u = d['unit']; lv = u[:2]
    zw = lv == 'b2'
    insert(os.path.join(ROOT, f'src/content/{lv}.ts'), f"id: '{u}'", lambda nl: block_content(d['reading2'], zw, nl))
    quote = qd if lv == 'b1' else (lambda s: q(s, False))
    marker = f'"{u}": {{' if lv == 'b1' else f"'{u}': {{"
    insert(os.path.join(ROOT, f'src/content/i18n/it/{lv}.ts'), marker, lambda nl: block_it(d['it'], quote, nl))
    print('inserted', u)
