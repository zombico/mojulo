import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function publish(samples,dir) {
  const template = readFileSync(new URL('./interference.html', import.meta.url),'utf8');
  const write = (name,data,mode,extra='') => {
    const html = template.replace('{{MODE}}',mode).replace('{{DATA}}',JSON.stringify(data)).replace('{{LINKS}}',extra);
    writeFileSync(join(dir,'Interference-'+name+'.html'),html);
    return Buffer.from(html).toString('base64');
  };
  const exhibit = write('Exhibit',samples,'exhibit');
  const csv = readFileSync(join(dir,'Interference.csv')).toString('base64');
  write('Notebook',samples.map(({ d,spacing,ideal,spectrum })=>({ d,spacing,ideal,spectrum })),'notebook',
    '<a download="Interference.csv" href="data:text/csv;base64,'+csv+'">Save CSV ↓</a>'+
    '<a download="Interference-Exhibit.html" href="data:text/html;base64,'+exhibit+'">Save exhibit ↓</a>');
}
