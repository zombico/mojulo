"""Rebuild the private candidate from the same inputs as checkpoint 09."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'09'))
import build as previous
previous.VERSION='4.0.0-rc.4.1231.2'
previous.KIT='Mojulo-'+previous.VERSION
previous.build(*map(Path,sys.argv[1:]))
