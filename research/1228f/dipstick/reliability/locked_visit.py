"""Linux replay wrapper. Serialize same-slot calls before the runner counts them."""
import fcntl
from pathlib import Path
import sys

from visit import visit

if __name__ == "__main__":
    root = Path(__file__).resolve().parent
    slot = int(sys.argv[1])
    with (root / (".slot-" + str(slot))).open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        visit(root, slot, sys.argv[2:])
