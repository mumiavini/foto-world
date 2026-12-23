#!/usr/bin/env python3
"""Encolhe as fotos de uma pasta pro foto-world, sem mexer nos originais.

No Google Colab (as fotos já estão no Drive):
    cole este arquivo inteiro numa célula e aperte play.

No computador:
    pip install pillow pillow-heif               (o pillow-heif lê as fotos HEIC do iPhone)
    python encolher_fotos.py                     (usa as pastas abaixo, ao lado do script)
    python encolher_fotos.py ENTRADA [SAIDA]
"""

ENTRADA = "foto-world-originais"  # pasta com as fotos pesadas (pode ter subpastas)
SAIDA = "foto-world"              # pasta que ele cria com as fotos leves
LADO = 3000                       # tamanho do lado maior, em pixels
QUALIDADE = 88
MAXIMO_MB = 9                     # acima disso o conector do Drive não baixa

import io
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageCms, ImageOps

FOTOS = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp"}
SEM_SUPORTE = {".nef", ".cr2", ".cr3", ".arw", ".dng", ".raf", ".rw2", ".orf"}
HEIC = {".heic", ".heif"}


def liga_heic(instalar):
    """Ensina o Pillow a ler HEIC. No Colab instala o que falta sozinho."""
    try:
        import pillow_heif
    except ImportError:
        if not instalar:
            return False
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "pillow-heif"], check=False)
        try:
            import pillow_heif
        except ImportError:
            return False
    pillow_heif.register_heif_opener()
    return True


def encolhe(origem):
    """Devolve (bytes do jpeg, tamanho). Nenhum metadado vai junto, nem o GPS."""
    with Image.open(origem) as im:
        perfil = im.info.get("icc_profile")
        im = ImageOps.exif_transpose(im)  # deixa a foto em pé antes de jogar o EXIF fora
        if im.mode not in ("RGB", "RGBA", "LA", "PA", "P", "L"):
            im = im.convert("RGB")
        if im.mode in ("RGBA", "LA", "PA", "P"):  # fundo transparente vira branco
            im = im.convert("RGBA")
            fundo = Image.new("RGBA", im.size, "white")
            fundo.alpha_composite(im)
            im = fundo
        im = im.convert("RGB")
        im.thumbnail((LADO, LADO), Image.LANCZOS)  # nunca aumenta
        if perfil:  # Adobe RGB, Display P3 etc. viram sRGB, senão a cor muda no navegador
            try:
                im = ImageCms.profileToProfile(
                    im, ImageCms.ImageCmsProfile(io.BytesIO(perfil)), ImageCms.createProfile("sRGB"), outputMode="RGB")
            except (ImageCms.PyCMSError, OSError):
                pass
        limpa = Image.new("RGB", im.size)
        limpa.paste(im)
    for q in range(QUALIDADE, 39, -6):
        saida = io.BytesIO()
        limpa.save(saida, "JPEG", quality=q, optimize=True, progressive=True)
        if saida.tell() <= MAXIMO_MB * 1e6:
            break
    return saida.getvalue(), limpa.size


def main():
    try:
        from google.colab import drive
        drive.mount("/content/drive")
        colab = True
        entrada, saida = (Path("/content/drive/MyDrive") / p for p in (ENTRADA, SAIDA))
    except ImportError:
        colab = False
        aqui = Path(__file__).resolve().parent
        entrada = Path(sys.argv[1]) if len(sys.argv) > 1 else aqui / ENTRADA
        saida = Path(sys.argv[2]) if len(sys.argv) > 2 else (entrada.parent / SAIDA if len(sys.argv) > 1 else aqui / SAIDA)
    entrada, saida = entrada.resolve(), saida.resolve()
    if not entrada.is_dir():
        print(f"Não achei a pasta:\n  {entrada}\nCrie ela, ponha as fotos dentro e rode de novo.")
        return
    if entrada == saida:
        print("A pasta de saída precisa ser diferente da de entrada, pra não estragar os originais.")
        return
    todos = [p for p in sorted(entrada.rglob("*")) if p.is_file() and not p.name.startswith(".") and saida not in p.parents]
    heic = [p for p in todos if p.suffix.lower() in HEIC]
    le_heic = bool(heic) and liga_heic(instalar=colab)
    fotos = [p for p in todos if p.suffix.lower() in (FOTOS | HEIC if le_heic else FOTOS)]
    print(f"{len(fotos)} fotos em {entrada}\n")
    feitas, puladas, erros, antes, depois, usados = 0, 0, [], 0, 0, set()
    for i, p in enumerate(fotos, 1):
        rel = p.relative_to(entrada)
        destino = saida / rel.with_suffix(".jpg")
        if str(destino).lower() in usados:  # IMG_1.png ao lado de IMG_1.jpg
            destino = destino.with_name(f"{p.stem}-{p.suffix[1:].lower()}.jpg")
        usados.add(str(destino).lower())
        if destino.exists() and destino.stat().st_mtime >= p.stat().st_mtime:
            puladas += 1
            continue
        try:
            dados, tam = encolhe(p)
            destino.parent.mkdir(parents=True, exist_ok=True)
            destino.write_bytes(dados)
        except Exception as e:  # uma foto ruim não pode parar as outras
            erros.append(f"{rel}: {e}")
            print(f"[{i}/{len(fotos)}] {rel}  NÃO DEU")
            continue
        feitas += 1
        antes += p.stat().st_size
        depois += len(dados)
        print(f"[{i}/{len(fotos)}] {rel}  {p.stat().st_size/1e6:.1f} MB -> {len(dados)/1e6:.1f} MB  ({tam[0]}x{tam[1]})")
    print(f"\nProntas: {feitas}" + (f"  ({antes/1e6:.0f} MB viraram {depois/1e6:.0f} MB)" if feitas else ""))
    if puladas:
        print(f"Já estavam prontas: {puladas}")
    if erros:
        print("Com problema:\n  " + "\n  ".join(erros))
    fora = [p.name for p in todos if p.suffix.lower() in SEM_SUPORTE]
    if fora:
        print(f"RAW, que este script não lê: {len(fora)} ({', '.join(fora[:5])}{'...' if len(fora) > 5 else ''}). Use o JPG delas.")
    if heic and not le_heic:
        print(f"HEIC que ficaram de fora: {len(heic)}. Rode  pip install pillow-heif  e tente de novo.")
    print(f"Estão em: {saida}")


if __name__ == "__main__":
    main()
