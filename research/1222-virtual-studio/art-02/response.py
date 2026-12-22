from html import escape
from pathlib import Path
with open('notes.html','a') as out:
 for heading,paths in [('Colour • belfries A C B, crossings C A B',['colour/match.txt']),('Grayscale • belfries C A B, crossings B C A',['mono/match.txt']),('Story • belfries B A C, before and after labels',['story/first.txt','story/match.txt'])]:
  print('<details><summary>'+heading+'</summary>',file=out)
  for p in paths:print('<p>'+escape(Path(p).read_text()).replace('\n','<br>')+'</p>',file=out)
  print('</details>',file=out)
 print('<h2>Limits</h2><p>One new artist per intention, one reader per viewing condition. All were separate model sessions with file access restricted by instruction. The first study used a single painter who saw all three bibles together. Here each artist saw one principle. Both the amount of guidance and the opportunity to compare changed. These stills test recognition on one location. They do not establish how often people will read the intended story.</p>',file=out)
