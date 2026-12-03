"""Quick CLI demo:  python main.py"""
from engine.heirs import Case
from engine.inference import distribute
from engine.explain import format_report

case = Case(heirs={"wife": 1, "father": 1, "mother": 1, "daughter": 2},
            estate=2_700_000, funeral=50_000, debts=100_000, will=0)
d = distribute(case)
print(format_report(d))
print("\n--- Forward-chaining trace ---")
print("\n".join(d.trace))
