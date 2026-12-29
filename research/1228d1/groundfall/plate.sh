set -eu
ffmpeg -hide_banner -filter_complex_threads 1 -loglevel error -y -i pose0_0.jpg -i pose1_0.jpg -i pose2_0.jpg -i pose3_0.jpg -i pose0_100.jpg -i pose1_100.jpg -i pose2_100.jpg -i pose3_100.jpg -filter_complex "
[0:v]crop=512:678:224:0[a];[1:v]crop=512:678:224:0[b];[2:v]crop=512:678:224:0[c];[3:v]crop=512:678:224:0[d];
[4:v]crop=512:678:224:0[e];[5:v]crop=512:678:224:0[f];[6:v]crop=512:678:224:0[g];[7:v]crop=512:678:224:0[h];
[a][b][c][d]hstack=inputs=4,pad=2048:732:0:54:color=0x233036[top];
[e][f][g][h]hstack=inputs=4,pad=2048:732:0:54:color=0x233036[bot];
[top][bot]vstack=inputs=2,pad=2048:1582:0:118:color=0x101a1d,
drawbox=x=510:y=172:w=4:h=678:color=0x1e2e31:t=fill,
drawbox=x=1022:y=172:w=4:h=678:color=0x1e2e31:t=fill,
drawbox=x=1534:y=172:w=4:h=678:color=0x1e2e31:t=fill,
drawbox=x=510:y=904:w=4:h=678:color=0x1e2e31:t=fill,
drawbox=x=1022:y=904:w=4:h=678:color=0x1e2e31:t=fill,
drawbox=x=1534:y=904:w=4:h=678:color=0x1e2e31:t=fill,
drawtext=font=Sans:fontsize=21:text='1228c     /     REALISTIC 14       +       GROUNDFALL      ×      THE FIRST STEP':x=26:y=19:fontcolor=0xbad2cf,
drawtext=font=Sans:fontsize=21:text='RIGHT LEG':x=1580:y=19:fontcolor=0xffc06c,
drawtext=font=Sans:fontsize=21:text='LEFT LEG':x=1804:y=19:fontcolor=0x64f5ca,
drawtext=font=Sans:fontsize=31:text='01     Toe-off     ·     1.10 s':x=26:y=62:fontcolor=0xf6efe5,
drawtext=font=Sans:fontsize=31:text='02     Pass     ·     1.86 s':x=538:y=62:fontcolor=0xf6efe5,
drawtext=font=Sans:fontsize=31:text='03     Heel strike     ·     2.65 s':x=1050:y=62:fontcolor=0xf6efe5,
drawtext=font=Sans:fontsize=31:text='04     Settle     ·     4.40 s':x=1562:y=62:fontcolor=0xf6efe5,
drawtext=font=Sans:fontsize=22:text='A       /       FRONT     ·     LATERAL TRANSFER':x=26:y=134:fontcolor=0xf0f4ee,
drawtext=font=Sans:fontsize=22:text='B       /       PROFILE     ·     FORWARD TRAVEL':x=26:y=866:fontcolor=0x85efcc" -frames:v 1 -q:v 2 -threads 1 Character-14-Comparison.jpg
