import json, pathlib, sys
import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
DATA = pathlib.Path(__file__).parent / 'data'


@pytest.fixture
def scene():
    """Minute-level replay of real Volve F-12 data (rig local time)."""
    return lambda name: json.load(open(DATA / f'scene_{name}.json'))
