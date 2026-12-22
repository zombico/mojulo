"""Public command interface to the Bellwater research runtime."""
import argparse,json,sys,sqlite3
from pathlib import Path
import runtime as rt

def main():
    parser=argparse.ArgumentParser(description='Bellwater · Mojulo World Engine research runtime')
    parser.add_argument('--db',default='bellwater.db',help='authoritative SQLite file')
    parser.add_argument('--session',type=int,help='expected generation from status')
    parser.add_argument('--host',metavar='KEYFILE',help='explicit local supervisor grant')
    parser.add_argument('command',nargs='?',default='status',choices='status catalog log weather install review publish decline handoff'.split())
    parser.add_argument('args',nargs='*')
    opt=parser.parse_args()
    cmd=opt.command
    sizes={'weather':[3],'install':[5],'review':[0,1,2],'publish':[1],'decline':[1]}
    if len(opt.args) not in sizes.get(cmd,[0]):parser.error('incorrect arguments, run world.py for usage')
    db=rt.connect(opt.db)
    try:
        result=rt.execute(db,cmd,opt.args,Path(opt.host).read_bytes() if opt.host else None,opt.session)
        if cmd=='status':
            result['host_file']=opt.db+'.host'
            result['commands']=['catalog','log','--session N review GOAL [LIMIT]','--session N install NAME RAIN VIEW HEAR PRIVACY',
                '--session N --host KEYFILE weather SLOPE BEARING HEIGHT','--session N --host KEYFILE publish TICKET','--session N --host KEYFILE decline TICKET','--session N --host KEYFILE handoff']
        print(json.dumps(result,indent=2))
    finally:db.close()
if __name__=='__main__':
    try:main()
    except (OSError,RuntimeError,ValueError,sqlite3.Error)as e:
        print(json.dumps(dict(error=str(e))),file=sys.stderr);sys.exit(1)
