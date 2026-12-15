#!/usr/bin/env python3
"""Gera fotos/fotos.js a partir de fotos/lista.json e dos .jpg da pasta fotos/.

As fotos vão embutidas (data URI) num .js pra funcionarem tanto abrindo o
index.html direto do disco quanto publicado: imagem de arquivo local
"suja" o canvas e o WebGL recusa, mas data URI não.

Uso: python3 tools/gerar_fotos.py
"""
import base64, json, pathlib

raiz = pathlib.Path(__file__).resolve().parent.parent
pasta = raiz / 'fotos'
lista = json.loads((pasta / 'lista.json').read_text(encoding='utf-8'))
itens = []
for f in lista:
    dados = base64.b64encode((pasta / f['arquivo']).read_bytes()).decode()
    item = {'name': f['titulo'], 'place': f.get('lugar', ''), 'src': 'data:image/jpeg;base64,' + dados}
    if f.get('achado'):
        item['achado'] = f['achado']  # o item que o boneco acha dentro dessa foto
    if f.get('chao'):
        item['chao'] = f['chao']  # 'agua': lá dentro o chão é água
    itens.append(item)
js = '// gerado por tools/gerar_fotos.py — edite fotos/lista.json e rode de novo\nwindow.FOTOS = [\n'
js += ',\n'.join(json.dumps(i, ensure_ascii=False) for i in itens) + '\n];\n'
(pasta / 'fotos.js').write_text(js, encoding='utf-8')
print(f'{len(itens)} fotos -> fotos/fotos.js ({len(js) // 1024} KB)')
