import gzip,base64,json,pathlib
src=pathlib.Path('src')
assets={'/'+p.name:['application/pdf' if p.suffix=='.pdf' else 'text/html; charset=utf-8',base64.b64encode(gzip.compress(p.read_bytes(),mtime=0)).decode()] for p in sorted(src.iterdir()) if p.suffix in ['.pdf','.html']}
out=pathlib.Path('dist/server/index.js');out.parent.mkdir(parents=True,exist_ok=True);out.write_text('const assets='+json.dumps(assets)+';\n'+(src/'gate.mjs').read_text())
