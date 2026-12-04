"""The browser replay must raise exactly the same alerts as the Corva app."""
import json, pathlib, shutil, subprocess
import pytest
import rules

WEB = pathlib.Path(__file__).resolve().parents[3] / 'web' / 'rules.js'


@pytest.mark.skipif(shutil.which('node') is None, reason='node not installed')
@pytest.mark.parametrize('name,limit', [('S', 1.40), ('I', 1.40), ('S14', 1.25)])
def test_web_rules_match_python(scene, name, limit):
    rows = scene(name)
    js = subprocess.run(['node', '-e', f"const r=require({json.dumps(str(WEB))});"
                         f"let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.stringify(r.runScene(JSON.parse(s),{limit}))))"],
                        input=json.dumps(rows), capture_output=True, text=True, check=True)
    assert json.loads(js.stdout) == rules.run_scene(rows, limit)
