import sys
colors=(bytes([62,78,89]),bytes([52,187,169]),bytes([250,176,81]))
for s in open("decisions.txt"):
 sys.stdout.buffer.write(b''.join(colors[int(x)] for x in s.strip()))
