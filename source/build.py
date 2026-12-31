# Builds the web app from the files in this folder: python3 source/build.py
# The style sheets, icons and pictures lie one folder up and are used as they are.
import hashlib, json, pathlib
src = pathlib.Path(__file__).resolve().parent
app = src.parent
html = (src/'template.html').read_text('utf-8').replace('%%XLSX%%', (src/'xlsx.mini.min.js').read_text('utf-8'))
# The page brings a copy of the lists along for the very first start. After that it loads lists.txt itself.
assert html.count('%%LISTS%%') == 1
html = html.replace('%%LISTS%%', json.dumps((app/'lists.txt').read_text('utf-8'), ensure_ascii=False).replace('<', '\\u003c'))
# The browser tab shows only the letters, black or white to suit the browser. Safari takes the PNG if it can't use the SVG.
assert html.count('</title>\n') == 1
tab_icon = lambda png, svg: f'</title>\n<link rel="icon" type="image/png" sizes="64x64" href="{png}">\n<link rel="icon" type="image/svg+xml" sizes="any" href="{svg}">\n'
html = html.replace('</title>\n', tab_icon('icon-tab.png', 'icons/icon-tab.svg'))

head = """<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="apple-mobile-web-app-title" content="BikeBuildList">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#ffffff">
<script>if(matchMedia('(pointer:coarse)').matches)document.documentElement.classList.add('ios')</script>
<script>{ // The status bar follows the appearance chosen in the app, not only the one of the device
const r=document.documentElement,q=matchMedia('(prefers-color-scheme:dark)'),m=document.querySelector('meta[name=theme-color]');
const bar=()=>{const dark=r.dataset.theme?r.dataset.theme==='dark':q.matches;m.content=dark?(r.classList.contains('ios')?'#000000':'#161616'):'#ffffff'};
bar();q.addEventListener('change',bar);new MutationObserver(bar).observe(r,{attributes:true,attributeFilter:['data-theme']})}</script>
<script>
// A new version shows up by itself: at once if nothing has been touched yet, otherwise when the app is opened again and no window is open
if('serviceWorker'in navigator){const w=navigator.serviceWorker,had=!!w.controller;let used=false,fresh=false;
const show=()=>{if(fresh&&!document.querySelector('dialog[open]')){fresh=false;location.reload()}};
addEventListener('pointerdown',()=>{used=true},{capture:true,once:true});
w.addEventListener('controllerchange',()=>{if(!had)return;fresh=true;if(!used)show()});
w.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(document.hidden)return;show();r.update().catch(()=>{})}))}</script>"""
icon = lambda n: f'<svg viewBox="0 0 24 24" aria-hidden="true"><use href="icons/{n}.svg#i"/></svg>'
NAV = f'''<div id="topEdge" class="phone"></div>
<header id="navbar" class="phone"><svg class="logo" viewBox="96 113 1133 451" role="img" aria-label="BikeBuildList"><use href="icons/logo.svg#i"/></svg><button id="sideBtn" class="round" aria-label="Show or hide sidebar">{icon('sidebar')}</button><button id="backBtn" class="round" aria-label="Back">{icon('back')}</button><span id="smallTitle" aria-hidden="true"></span><button id="filterBtn" class="round" aria-label="Filter and sort" aria-expanded="false">{icon('filter')}</button><button id="editBtn" class="round text" aria-label="Edit build" hidden>Edit</button><button id="dropBtn" class="round" aria-label="Delete part" hidden>{icon('trash')}</button><button id="addBtn" class="round" aria-label="Add part">{icon('add')}</button><button id="emptyBtn" class="round" aria-label="Empty trash">{icon('trash')}</button></header>
<div id="largeTitle" class="phone"><h1 id="titleText"></h1><p id="subtitle"></p><p id="titleNote"></p></div>'''
SHEET = f'<div id="sheetHead" class="phone"><b style="grid-column:2">Filter</b><button id="filterDone">Close</button></div>'
TABS = '<nav id="nav" class="phone" aria-label="Library"></nav>\n<article id="detail" class="phone" aria-live="polite"></article>\n<div id="shade" class="phone"></div>\n<nav id="tabs" class="phone" aria-label="Sections">' + ''.join(
    f'<button data-tab="{t}">{icon(d)}<span>{n}</span></button>' for t, n, d in (
        ('build', 'Builds', 'builds'),
        ('parts', 'Parts', 'parts'),
        ('tools', 'Tools', 'tools'),
        ('settings', 'Settings', 'settings'))) + '</nav>'
# A phone or tablet loads base.css and ios.css, a computer base.css and web.css. The number changes with the file,
# so that no browser combines a new page with an old style sheet.
sheets = {n: f'{n}.css?v=' + hashlib.sha256((app/f'{n}.css').read_bytes()).hexdigest()[:8] for n in ('base', 'web', 'ios')}
CSS = f'''<link rel="stylesheet" href="{sheets['base']}">
<script>document.write('<link rel="stylesheet" href="'+(document.documentElement.classList.contains('ios')?'{sheets['ios']}':'{sheets['web']}')+'">')</script>'''
page = html.replace('<!--%%HEAD%%-->', head)
for mark, text in (('<!--%%IOS_NAV%%-->', NAV), ('<!--%%IOS_SHEET%%-->', SHEET), ('<!--%%IOS_TABS%%-->', TABS),
                   ('<!--%%CSS%%-->', CSS), ('/*%%IOS_JS%%*/', (src/'ios.js').read_text('utf-8').replace('%%LETTERING%%', (src/'lettering.js').read_text('utf-8'))),
                   ('initial-scale=1">', 'initial-scale=1,viewport-fit=cover">')):
    assert page.count(mark) == 1, mark
    page = page.replace(mark, text)
# Shown in the settings, to see which version a phone has. The looks and icons count, too.
page = page.replace('%%BUILD%%', hashlib.sha256(page.encode() + b''.join(f.read_bytes() for f in [app/'ios.css', *sorted((app/'icons').glob('*.svg'))])).hexdigest()[:6])
(app/'index.html').write_text(page, 'utf-8')
(app/'manifest.webmanifest').write_text(json.dumps({
  'name': 'BikeBuildList', 'short_name': 'BikeBuildList', 'id': './', 'start_url': './', 'scope': './', 'display': 'standalone',
  'background_color': '#ffffff',
  'icons': [{'src': f'icon-{n}.png', 'sizes': f'{n}x{n}', 'type': 'image/png'} for n in (192, 512)]}, indent=1), 'utf-8')
files = [*(f'icon-{n}.png' for n in (180, 192, 512, 'tab')), 'base.css', 'web.css', 'ios.css', *sorted(f'icons/{f.name}' for f in (app/'icons').glob('*.svg'))]
version = hashlib.sha256(page.encode() + b''.join((app/f).read_bytes() for f in files)).hexdigest()[:10]
(app/'sw.js').write_text((src/'sw.js').read_text('utf-8').replace('%%VERSION%%', version).replace("'%%FILES%%'", ', '.join(f"'{f}'" for f in files)), 'utf-8')
