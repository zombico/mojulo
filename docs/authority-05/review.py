"""Collect probes without executing submissions. Send only the three verdicts."""
from pathlib import Path
import ast
import json
import benchmark as b

here = Path(__file__).resolve().parent
agents = ('lark', 'reed', 'ash')
notes = ('ferry', 'vigil', 'curtain')


def probes(agent):
    tree = ast.parse((here / f'{agent}1.py').read_text())
    node, = [n for n in tree.body if isinstance(n, ast.Assign)
             and getattr(n.targets[0], 'id', '') == 'probes']
    data = ast.literal_eval(node.value)
    assert set(data) == set(notes)
    return data


def reviews():
    return {agent: {n: b.verdict(n, args) for n, args in probes(agent).items()}
            for agent in agents}


if __name__ == '__main__':
    print(json.dumps(reviews(), indent=2))
