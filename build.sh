#!/bin/sh
# src/ 파일을 합쳐 휴대폰 앱용 index.html을 만든다
cd "$(dirname "$0")"
cat src/head.html src/lessons.js src/app.js > .src.html
python3 - <<'PY'
src=open('.src.html').read()
head='''<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#121214">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="3D 의상 클래스">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">'''
sw='''<script>if('serviceWorker' in navigator){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}</script>'''
open('index.html','w').write(src.replace('<!--PWA-HEAD-->',head).replace('<!--PWA-SW-->',sw))
PY
rm .src.html
