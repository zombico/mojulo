set -eu
python3 mix.py
ffmpeg -loglevel error -y -f concat -safe 0 -i reels/all.txt -i mix.m4a -c copy -movflags +faststart -metadata title="Warlords of Mars • The Survey" The-Survey.mp4
ffprobe -v error -show_entries stream=codec_name,nb_frames,width,height,duration,avg_frame_rate -of json The-Survey.mp4
ffmpeg -v error -threads 2 -i The-Survey.mp4 -map 0 -f null -
