#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
case "$#:${1:-}" in
  0:)
    output=$(mktemp -d)
    trap 'rm -rf -- "$output"' EXIT
    mode=build ;;
  1:--build) echo "Informe a pasta de destino." >&2; exit 2 ;;
  1:*) output=$1; mode=check ;;
  2:--build) output=$2; mode=build ;;
  *) echo "Uso: $0 [[--build] PASTA]" >&2; exit 2 ;;
esac

python3 - "$root" "$output" "$mode" <<'PY'
import re
import shutil
import sys
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote

root, output = map(Path, sys.argv[1:3])
# Única lista de arquivos estáticos autorizados para o Cloudflare Pages.
files = {
    'index.html', 'css/store.css', 'js/store.js', 'js/b2b.js',
    'js/cart.mjs', 'js/ssd-catalog.mjs', 'assets/images/icon.png',
    'assets/images/logo.png', 'assets/images/coretech-nvme-256.jpg',
    'assets/images/coretech-sata-256.jpg',
}
if not output.is_dir() or output.is_symlink():
    sys.exit('Pasta de publicação inválida.')
if sys.argv[3] == 'build':
    if any(output.iterdir()):
        sys.exit('A montagem do pacote exige uma pasta vazia.')
    for name in sorted(files):
        dest = output / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(root / name, dest)
        dest.chmod(0o644)

errors = []
folders = {str(p) for name in files for p in Path(name).parents}
for path in output.rglob('*'):
    name = path.relative_to(output).as_posix()
    if 'shopee' in name.casefold():
        errors.append(f'Arquivo ou pasta interna da Shopee: {name}')
    elif path.is_symlink() or not (
        (name in files and path.is_file()) or (name in folders and path.is_dir())
    ):
        errors.append(f'Entrada não autorizada: {name}')
for name in sorted(files):
    if not (output / name).is_file():
        errors.append(f'Arquivo ausente: {name}')
if errors:
    sys.exit('\n'.join(errors))

# As funções são publicadas pelo Wrangler separadamente dos arquivos estáticos.
sources = [output / name for name in files if Path(name).suffix in {'.html', '.css', '.js', '.mjs'}]
sources.extend(p for p in (root / 'functions').rglob('*') if p.is_file())
for path in sources:
    content = unquote(unescape(path.read_text(encoding='utf-8'))).casefold()
    if re.search(r'8121[\s.()-]*3180', content) or 'jrbctech' + '@gmail.com' in content:
        errors.append(f'Contato desativado em {path}')

class StoreHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = set()
        self.text = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'template'):
            self.skip += 1
        if not self.skip and tag == 'a':
            self.links.add(dict(attrs).get('href'))

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'template'):
            self.skip = max(0, self.skip - 1)

    def handle_data(self, data):
        if not self.skip:
            self.text.append(data)

page = StoreHTML()
page.feed((output / 'index.html').read_text(encoding='utf-8'))
page.close()
required = {
    'InfinitePay NVMe': 'https://loja.infinitepay.io/jrbc-tech/ndq1053-ssd-coretech-nvme-m2-256-gb-com-instalacao',
    'InfinitePay SATA': 'https://loja.infinitepay.io/jrbc-tech/iek7294-ssd-coretech-sata-iii-256-gb-com-instalaca',
    'Site institucional': 'https://www.jrbctech.com.br/',
    'Shopee': 'https://shopee.com.br/shop/559951636/',
    'Telefone': 'tel:+5563936180837',
    'WhatsApp': 'https://wa.me/5563936180837',
    'E-mail': 'mailto:contato@jrbctech.com.br',
    'Instagram': 'https://www.instagram.com/jrbc.tech/',
    'LinkedIn': 'https://www.linkedin.com/in/jrbc-tech-tecnologia-b16575454/',
    'Facebook': 'https://www.facebook.com/profile.php?id=61597176714572',
}
for label, url in required.items():
    if url not in page.links:
        errors.append(f'{label}: falta o link exato {url}')
visible = ' '.join(' '.join(page.text).split())
for value in (
    'JRBC TECH TECNOLOGIA LTDA', '65.488.003/0001-61',
    'Q ACSV SE 32 AV LO 05 LOTE 22, Nº 22, Plano Diretor Sul, Palmas - TO, CEP 77.021-026',
    '+55 63 93618-0837', 'contato@jrbctech.com.br',
):
    if value not in visible:
        errors.append(f'Texto cadastral ausente: {value}')
if errors:
    sys.exit('\n'.join(errors))
print(f'Loja aprovada: {len(files)} arquivos, cadastro e {len(required)} links obrigatórios conferidos. Sem arquivos internos da Shopee.')
PY
