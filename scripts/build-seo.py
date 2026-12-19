#!/usr/bin/env python3
"""Generate crawlable menu, metadata and sitemap from the current menu data.
SITE_URL may override the production root when moving to the restaurant domain.
"""
from pathlib import Path
from urllib.parse import quote
from html import escape as e
import json,os,re,hashlib
ROOT=Path(__file__).resolve().parents[1]
URL=os.environ.get('SITE_URL','https://artemshlyakov.github.io/uzbrest_site/').rstrip('/')+'/'
venue=json.loads((ROOT/'venue.json').read_text())
photos=venue['photos']
pages=venue['pages']
TITLE='Чайхана Базилик — ресторан узбекской кухни во Владимире'
DESC='Узбекская кухня во Владимире. Посмотрите меню и интерьер чайханы «Базилик». Плов, манты, самса, лепёшки и чай за общим столом.'
MENU_TITLE='Меню Чайханы Базилик — узбекская кухня во Владимире'
MENU_DESC='Меню ресторана «Чайхана Базилик» во Владимире. Плов, манты, лагман, самса, шашлык на мангале, узбекские супы, десерты и чай.'
restaurant={'@type':'Restaurant','@id':URL+'#restaurant','name':'Чайхана Базилик','alternateName':'Базилик','url':URL,'logo':URL+'assets/basilik/brand/basilik-round.png','description':DESC,'servesCuisine':['Узбекская','Восточная'],'address':{'@type':'PostalAddress','addressLocality':'Владимир','addressRegion':'Владимирская область','addressCountry':'RU'},'areaServed':{'@type':'City','name':'Владимир'},'hasMenu':{'@id':URL+'menu/#menu'}}
restaurant['address']['streetAddress']=venue['street']
address='г. Владимир, '+venue['street']
hours=e(venue['hours'])
maps='https://yandex.ru/maps/192/vladimir/?text='+quote(address)
restaurant['image']=[URL+photo['src'] for photo in photos]
if venue['phone']:
 restaurant['telephone']=venue['phone']
def menu_schema():
 result={'@type':'Menu','@id':URL+'menu/#menu','name':'Меню Чайханы Базилик','url':URL+'menu/','inLanguage':'ru'}
 if pages:
  result['image']=[URL+page['src'] for page in pages]
 if dishes: result['hasMenuItem']=[{'@type':'MenuItem','name':name} for name in dishes]
 return result
def metadata(menu=False):
 cover=photos[0]['preview']
 url=URL+('menu/' if menu else '');title=MENU_TITLE if menu else TITLE;desc=MENU_DESC if menu else DESC
 graph=[restaurant,{'@type':'WebSite','@id':URL+'#website','url':URL,'name':'Чайхана Базилик','inLanguage':'ru'}, {'@type':'WebPage','@id':url+'#webpage','url':url,'name':title,'description':desc,'inLanguage':'ru','isPartOf':{'@id':URL+'#website'},'about':{'@id':URL+'#restaurant'}}]
 if not menu:
  graph.append({'@type':'ImageGallery','@id':URL+'#gallery','url':URL+'#gallery','name':'Интерьер чайханы Базилик','about':{'@id':URL+'#restaurant'},'isPartOf':{'@id':URL+'#webpage'},'image':[
   {'@type':'ImageObject','contentUrl':URL+p['src'],'thumbnailUrl':URL+p['preview'],'caption':p['title']} for p in photos]})
 if menu:graph.extend([menu_schema(),{'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'Чайхана Базилик','item':URL},{'@type':'ListItem','position':2,'name':'Меню','item':URL+'menu/'}]}])
 tags=[f'<link rel="canonical" href="{url}"/>',f'<meta property="og:type" content="website"/>',f'<meta property="og:locale" content="ru_RU"/>',f'<meta property="og:site_name" content="Чайхана Базилик"/>',f'<meta property="og:title" content="{e(title)}"/>',f'<meta property="og:description" content="{e(desc)}"/>',f'<meta property="og:url" content="{url}"/>',f'<meta property="og:image" content="{URL}{cover}"/>','<meta property="og:image:alt" content="Интерьер чайханы «Базилик» во Владимире"/>','<meta name="twitter:card" content="summary_large_image"/>',f'<meta name="twitter:title" content="{e(title)}"/>',f'<meta name="twitter:description" content="{e(desc)}"/>',f'<meta name="twitter:image" content="{URL}{cover}"/>','<script type="application/ld+json">'+json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+'</script>']
 return '<!-- SEO:begin -->\n'+'\n'.join(tags)+'\n<!-- SEO:end -->'
styles=['styles.css','redesign.css','polish.css','basilik.css','interior.css','interior-chandelier.css','brand.css','venue.css','reader.css']
bundle='\n'.join('/* '+name+' */\n'+(ROOT/name).read_text() for name in styles)
(ROOT/'site.css').write_text(bundle)
version=hashlib.sha256(bundle.encode()).hexdigest()[:10]
source=(ROOT/'index.html').read_text()
source=re.sub(r'<script type="application/json" id="menu-pages">.*?</script>\n?', '', source, flags=re.S)
for name in styles+['site.css']:
 source=re.sub(r'<link href="'+re.escape(name)+r'(?:\?[^"]*)?" rel="stylesheet"/>','',source)
source=source.replace('</head>',f'<link href="site.css?v={version}" rel="stylesheet"/>\n</head>');source=re.sub(r'<!-- SEO:begin -->.*?<!-- SEO:end -->\n?','',source,flags=re.S)
source=re.sub(r'<title>.*?</title>',f'<title>{TITLE}</title>',source)
source=re.sub(r'<meta content="[^"]*" name="description"/>',f'<meta content="{DESC}" name="description"/>',source)
source=source.replace('href="#menu/all"','href="menu/"')
source=re.sub(r'\n{2,}', '\n', source)
def section(name, html):
 global source
 start,end=f'<!-- {name}:start -->',f'<!-- {name}:end -->'
 source=source[:source.index(start)]+start+'\n'+html+'\n'+source[source.index(end):]

def payload(name, values):
 return '<script type="application/json" id="'+name+'">'+json.dumps(values,ensure_ascii=False).replace('</','<\\/')+'</script>'

section('opening',f'''<p class="hero-description"><span>Мы открылись <time datetime="12-21">21 декабря</time></span>
<span>Владимир, {e(venue['street'])} <i aria-hidden="true">·</i> {hours}</span></p>''')
section('city',f'''<p><a target="_blank" rel="noopener noreferrer" href="{maps}">{e(address)}</a></p><p>Часы работы · {hours}</p>''')
phone_icon='<svg aria-hidden="true" class="ui-icon" viewBox="0 0 24 24"><path d="M4 3l4-1 3 6-3 2c1 3 3 5 6 6l2-3 6 3-1 4c-2 5-11-1-14-4S-1 5 4 3Z"/></svg>'
pin_icon='<svg aria-hidden="true" class="ui-icon" viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
visit_phone=''
contacts=[]
if venue['phone']:
 number=re.sub(r'[^+0-9]','',venue['phone'])
 contacts.append(f'<a class="ink-button red-button" href="tel:{number}" title="{e(venue["phone"])}">{phone_icon}Позвонить</a>')
 visit_phone=f'''<div class="visit-phone">
 <p>Телефон для заказов<a href="tel:{number}">{e(venue['phone'])}</a></p>
 <a class="ink-button red-button" href="tel:{number}">{phone_icon}Позвонить</a>
</div>'''
section('location',f'''<address>
 <p>Чайхана «Базилик»</p>
 <a class="visit-address" href="{maps}" target="_blank" rel="noopener noreferrer">{pin_icon}{e(address)}</a>
 <span>Часы работы · {hours}</span>
</address>
{visit_phone}''')
if venue['message']:
 assert venue['message'].startswith('https://')
 contacts.append(f'<a class="pill" href="{e(venue["message"])}" target="_blank" rel="noopener noreferrer">Написать</a>')
section('contacts',f'''<p class="booking-details">{e(address)}<br/>Часы работы · {hours}</p>
<div class="booking-actions">
 {''.join(contacts)}
 <a class="ink-button red-button" data-open-menu href="menu/"><svg aria-hidden="true" class="ui-icon" viewBox="0 0 24 24"><use href="#ui-notebook-text"/></svg>Посмотреть меню</a>
 <a class="ink-button red-button" href="{maps}" target="_blank" rel="noopener noreferrer">{pin_icon}Мы на карте</a>
</div>''')

# Keep the reader and the accessible list tied to the same printed pages.
order = ''
if venue.get('menuPhone') or venue['phone']:
 phone = venue.get('menuPhone') or venue['phone']
 dial = re.sub(r'[^+0-9]', '', phone)
 order = f'''<a href="tel:{dial}" title="{e(phone)}" class="ink-button red-button book-call">{phone_icon}Позвонить и заказать</a>'''
options = ''.join(f'<option value="{i}">{i}. {e(item["title"])}</option>' for i,item in enumerate(pages,1))
section('book',f'''<dialog id="reader" aria-label="Книга меню чайханы Базилик">
 <div class="book-tools">
  <button type="button" class="home-book ink-button">Обложка</button>
  <div class="book-index">
   <span aria-hidden="true" class="book-label">Оглавление</span>
   <select aria-label="Перейти к разделу меню"><option value="0">Оглавление</option>{options}</select>
  </div>
  <button type="button" class="ink-button book-close" data-close aria-label="Закрыть меню">×</button>
 </div>
 <div class="desk">
  <div class="binding"></div>
  <div class="magnified" hidden></div>
 </div>
 <div class="reader-controls">
  <button type="button" class="ink-button" data-turn="-1" aria-label="Предыдущая страница">‹</button>
  <output aria-live="polite">Обложка</output>
  <button type="button" class="ink-button" data-turn="1" aria-label="Следующая страница">›</button>
  <button type="button" class="ink-button enlarge" aria-label="Увеличить страницу">Увеличить</button>
 </div>
 <div class="book-actions">{order}<a class="list-link ink-button" href="menu/"><svg aria-hidden="true" class="ui-icon" viewBox="0 0 24 24"><use href="#ui-notebook-text"/></svg>Меню списком</a></div>
</dialog>''' if pages else '')

photo_links=''.join(
 f'<a class="album-cover" href="{e(item["src"])}"><img width="{item.get("width",900)}" height="{item.get("height",675)}" src="{e(item["preview"])}" alt="{e(item["title"])}" loading="lazy" decoding="async"/></a>'
 for item in photos)
section('photos',f'''<div class="album" id="gallery" role="region" aria-label="Галерея ресторана">
<div class="album-track snap-track">{photo_links}</div>
<div class="album-bar"><span>Галерея ресторана</span><button data-move="-1" aria-label="Предыдущий снимок">‹</button><output>1 / {len(photos)}</output><button data-move="1" aria-label="Следующий снимок">›</button></div>
</div>'''+payload('photos',photos))

callouts=['Главный на нашем столе','Ещё один? Конечно!','С пылу, с жару','Хлебом встречаем']
specials=[('Плов','Пряный рис, мясо и аромат большого казана.'),('Манты','Нежное тесто, сочная начинка. Всё как любим.'),('Самса','Румяная корочка. Самое вкусное внутри.'),('Лепёшка','Горячая, душистая — разломите на всех.')]
dishes=[name for name,_ in specials] if not pages else list(dict.fromkeys(d for page in pages for d in page.get('dishes',[])))
def card(index):
 if pages:
  page=pages[index]
  responsive = (f' srcset="{e(page["thumb"])} 400w, {e(page["preview"])} 720w" '
                'sizes="(max-width:900px) 44vw, 265px"') if page.get('thumb') else ''
  return f'''<a href="{e(page['src'])}" data-sheet="{index}" class="sheet"><img loading="lazy" decoding="async" width="{page['width']}" height="{page['height']}" src="{e(page['preview'])}"{responsive} alt="Страница меню — {e(page['title'])}"/><span>{e(page['title'])} <svg aria-hidden="true" class="ui-icon" viewBox="0 0 24 24"><use href="#ui-zoom-in"/></svg></span></a>'''
 name,copy=specials[index]
 return f'<div class="special"><span aria-hidden="true">✻</span><h3>{name}</h3><p>{copy}</p></div>'
featured=[n for n,p in enumerate(pages) if p.get('featured')] or list(range(min(4,len(pages) or 4)))
section('cards','<div class="sheets highlights">'+''.join(f'<figure><span class="food-callout">{e(note)}</span>{card(index)}</figure>' for note,index in zip(callouts,featured))+'</div>')
shared=source[source.index('<!-- shared dialogs -->'):]
shared=shared.replace('<!-- shared dialogs -->','<!-- shared dialogs -->\n'+payload('menu-pages',pages))
home=source[:source.index('<!-- shared dialogs -->')]+shared
# The two routes have independent static markup and metadata.
home=re.sub(r'(<script defer[^>]*src="[^"]+?\.js)\?[^"]+',lambda m:m[1]+'?v='+hashlib.sha256((ROOT/m[1].split('"')[-1]).read_bytes()).hexdigest()[:10],home)
head=home[:home.index('<div id="landing-site">')]
(ROOT/'index.html').write_text(home.replace('</head>',metadata()+'\n</head>'))
menu=head.replace('<base href="./"/>','<base href="../"/>').replace(TITLE,MENU_TITLE).replace(DESC,MENU_DESC)
menu=menu.replace('</head>',metadata(True)+'\n</head>').replace('href="#main"','href="menu/#main"')
menu+='<main class="full-menu-page paper-section" id="full-menu-page"><div class="wrap catalog-heading" id="main"><div><a class="hand-note" href="./">‹ На главную</a><h1>Меню <em>чайханы</em></h1></div><p class="hand-note">Щедро. С теплом. На всех.</p></div>'
if pages:
 menu+='''<div class="wrap catalog-book"><button type="button" hidden class="ink-button red-button" data-open-menu><svg aria-hidden="true" class="ui-icon" viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>Открыть книгу меню</button>'''+order+'</div>'
if not pages:
 menu+='<p class="wrap early">Обновляем меню. А пока — четыре любимых блюда.</p>'
menu+='<div class="wrap sheets" id="menu">'+''.join(card(i).replace('<h3>', '<h2>').replace('</h3>', '</h2>') for i in range(len(pages) or 4))+'</div>'
if pages and dishes:
 menu+='<details class="wrap transcript"><summary>Блюда в меню</summary>'+''.join(f'<p>{e(page["title"])} — {e(", ".join(page["dishes"]))}</p>' for page in pages if page.get('dishes'))+'</details>'
menu+='''<div class="wrap catalog-bottom"><a class="hand-link bottom-back" href="./">‹ На главную</a><div class="legal-links"><button type="button" class="settings-link" data-settings>Настройки cookie</button><a class="settings-link" href="privacy/">Конфиденциальность</a></div><button class="ink-button red-button" data-booking>Оставить нам столик</button></div>
<nav aria-label="Действия в меню" class="catalog-mobile-bar floating-nav"><a href="./" data-menu-back>‹ На главную</a><button data-booking>Забронировать <svg aria-hidden="true" class="ui-icon nav-seat" viewBox="0 0 32 32"><use href="#ui-seat"/></svg></button></nav></main>'''+shared
menu=menu.replace('<use href="#','<use href="menu/#')
(ROOT/'menu').mkdir(exist_ok=True)
(ROOT/'menu/index.html').write_text(menu)
(ROOT/'robots.txt').write_text('User-agent: *\nAllow: /\n\nSitemap: '+URL+'sitemap.xml\n')
def sitemap_entry(path,images):
 links=''.join(f'<image:image><image:loc>{e(URL+i["src"])}</image:loc></image:image>' for i in images)
 return f'<url><loc>{e(URL+path)}</loc>{links}</url>'
(ROOT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'+sitemap_entry('',photos)+'\n'+sitemap_entry('menu/',pages)+'\n</urlset>\n')
