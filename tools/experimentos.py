#!/usr/bin/env python3
"""Cuida das versões de teste do Foto World (pasta experimentos/).

Cada experimento é uma cópia do jogo em experimentos/<pasta>/index.html que
usa as mesmas lib/, fotos/ e icons/ da raiz. O GitHub Pages publica todos
junto com a versão principal, cada um no seu link, e o menu "versões"
dentro do jogo leva de um pro outro.

Uso:
  python3 tools/experimentos.py novo <pasta> ["descrição"] [--de <outra-pasta>]
      copia a versão principal (ou outro experimento, com --de) pra
      experimentos/<pasta>/ e põe no menu
  python3 tools/experimentos.py lista
  python3 tools/experimentos.py promover <pasta>
      o experimento vira a versão principal (a anterior fica no histórico do git)
  python3 tools/experimentos.py remover <pasta>
"""
import json, pathlib, re, shutil, sys

raiz = pathlib.Path(__file__).resolve().parent.parent
pasta_exp = raiz / 'experimentos'
arq_lista = pasta_exp / 'experimentos.js'
CABECALHO = ('// lista das versões de teste, usada pelo menu "versões" do jogo.\n'
             '// mantida por tools/experimentos.py; se editar à mão, mantenha o JSON válido.\n'
             'window.EXPERIMENTOS = ')

# o que a página principal carrega da raiz e que, numa cópia dois níveis
# abaixo, precisa de ../../ na frente
COMPARTILHADO = ('lib/', 'fotos/', 'icons/', 'experimentos/experimentos.js')
MANIFEST = '<link rel="manifest" href="manifest.webmanifest">'
MANIFEST_OFF = '<!-- o manifest (abrir como app) é só da versão principal -->'


def ler_lista():
    if not arq_lista.exists():
        return []
    txt = arq_lista.read_text(encoding='utf-8')
    return json.loads(txt[txt.index('['):txt.rindex(']') + 1])


def salvar_lista(itens):
    pasta_exp.mkdir(exist_ok=True)
    corpo = '[\n' + ',\n'.join('  ' + json.dumps(i, ensure_ascii=False) for i in itens) + ('\n' if itens else '') + '];\n'
    arq_lista.write_text(CABECALHO + corpo, encoding='utf-8')


def pra_experimento(html, nome):
    """Página da raiz -> página em experimentos/<pasta>/."""
    for p in COMPARTILHADO:
        html = re.sub(rf'((?:src|href)=")({re.escape(p)})', r'\1../../\2', html)
    html = html.replace(MANIFEST, MANIFEST_OFF)
    html = re.sub(r'<title>[^<]*</title>', f'<title>Foto World · {nome}</title>', html, count=1)
    return html


def pra_principal(html):
    """Página de experimentos/<pasta>/ -> página da raiz."""
    for p in COMPARTILHADO:
        html = html.replace(f'"../../{p}', f'"{p}')
    html = html.replace(MANIFEST_OFF, MANIFEST)
    html = re.sub(r'<title>[^<]*</title>', '<title>Foto World</title>', html, count=1)
    return html


def checar_nome(p):
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', p):
        sys.exit(f'nome de pasta inválido: {p!r} (use letras minúsculas, números e hífen, ex.: salas-tematicas)')


def novo(args):
    de = None
    if '--de' in args:
        i = args.index('--de'); de = args[i + 1]; del args[i:i + 2]
    if not args:
        sys.exit('uso: novo <pasta> ["descrição"] [--de <outra-pasta>]')
    p, sobre = args[0], (args[1] if len(args) > 1 else '')
    checar_nome(p)
    itens = ler_lista()
    destino = pasta_exp / p
    if destino.exists() or any(i['pasta'] == p for i in itens):
        sys.exit(f'já existe um experimento "{p}"')
    nome = p.replace('-', ' ')
    if de:
        origem = pasta_exp / de / 'index.html'
        if not origem.exists():
            sys.exit(f'não achei o experimento "{de}"')
        html = re.sub(r'<title>[^<]*</title>', f'<title>Foto World · {nome}</title>', origem.read_text(encoding='utf-8'), count=1)
    else:
        html = pra_experimento((raiz / 'index.html').read_text(encoding='utf-8'), nome)
    destino.mkdir(parents=True)
    (destino / 'index.html').write_text(html, encoding='utf-8')
    itens.append({'pasta': p, 'nome': nome, 'sobre': sobre})
    salvar_lista(itens)
    print(f'criado experimentos/{p}/index.html (cópia {"de experimentos/" + de if de else "da versão principal"})')
    print(f'no Pages: https://mumiavini.github.io/foto-world/experimentos/{p}/')


def lista(_):
    itens = ler_lista()
    if not itens:
        print('nenhum experimento ainda. crie um com: python3 tools/experimentos.py novo <pasta> "descrição"')
    for i in itens:
        print(f"{i['pasta']:24} {i.get('sobre', '')}")


def promover(args):
    if not args:
        sys.exit('uso: promover <pasta>')
    p = args[0]
    origem = pasta_exp / p / 'index.html'
    if not origem.exists():
        sys.exit(f'não achei o experimento "{p}"')
    (raiz / 'index.html').write_text(pra_principal(origem.read_text(encoding='utf-8')), encoding='utf-8')
    print(f'experimentos/{p} agora é a versão principal (index.html da raiz).')
    print(f'se não precisar mais dele como experimento: python3 tools/experimentos.py remover {p}')


def remover(args):
    if not args:
        sys.exit('uso: remover <pasta>')
    p = args[0]
    checar_nome(p)
    itens = ler_lista()
    if not any(i['pasta'] == p for i in itens) and not (pasta_exp / p).exists():
        sys.exit(f'não achei o experimento "{p}"')
    shutil.rmtree(pasta_exp / p, ignore_errors=True)
    salvar_lista([i for i in itens if i['pasta'] != p])
    print(f'experimento "{p}" removido (continua no histórico do git, se já tinha sido salvo)')


COMANDOS = {'novo': novo, 'lista': lista, 'promover': promover, 'remover': remover}
if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in COMANDOS:
        sys.exit(__doc__)
    COMANDOS[sys.argv[1]](sys.argv[2:])
