from pathlib import Path
import re, subprocess, markdown
root = Path(__file__).resolve().parent.parent


def to_html(name):
    md = (root / 'docs' / name).read_text(encoding='utf-8')
    md = re.sub(r'^( +)', lambda m: m.group(1) * 2, md, flags=re.M)
    return markdown.markdown(md, extensions=['tables', 'fenced_code', 'sane_lists'])


def embed(page, html):
    s = page.read_text(encoding='utf-8')
    new, n = re.subn(r'<!--EXPLAIN-START-->.*?<!--EXPLAIN-END-->', lambda m: '<!--EXPLAIN-START-->\n' + html + '\n<!--EXPLAIN-END-->', s, flags=re.S)
    assert n == 1, f'{page.name} に埋め込み位置の目印が見つかりません'
    page.write_text(new, encoding='utf-8', newline='\n')


embed(root / 'index.html', to_html('explanation.md'))
print('index.html に解説を埋め込みました')
subprocess.run(['node', str(root / 'tools' / 'make-en.js')], check=True)
embed(root / 'en' / 'index.html', to_html('explanation.en.md'))
print('en/index.html に英語の解説を埋め込みました')
