"""Packs the whole game, recordings included, into one file: yarin-in-warsaw.html"""
import base64, re
read = lambda p: open(p, encoding='utf-8').read()
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
html = read('index.html')
html = re.sub(r'<link rel="(?:artifact-thumbnail|manifest)"[^>]*>\n', '', html)
html = re.sub(r'images/([\w-]+)\.(png|jpg)', lambda m: f"data:image/{'png' if m[2] == 'png' else 'jpeg'};base64,{b64(m[0])}", html)
def inline(m):
    code = re.sub(r"'(sounds/[\w]+\.mp3)'", lambda s: f"'data:audio/mpeg;base64,{b64(s[1])}'", read(m[1])).replace('</script', '<\\/script')
    return f'<script>\n{code}\n</script>'
html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
assert 'src="' not in html.split('<body>')[0]
open('yarin-in-warsaw.html', 'w', encoding='utf-8', newline='\n').write(html)
print(len(html) // 1024, 'KB')
