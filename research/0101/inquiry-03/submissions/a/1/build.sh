#!/bin/bash
set -e
sha256sum -c checks
awk -F, 'NR==FNR{if(FNR>1){p=m;m=$7;d=$1;v=$5}next}$2=="Bundle"{b=$3}END{a=b*4.2-5400;printf "{\"month\":\"%s\",\"contribution\":%d,\"change\":%d,\"station\":%.0f,\"coverage\":2880,\"both\":%.0f}",d,m,m-p,a,a+2880}' reports/{accounts,sales}.csv >result.json
sed "s/\"v\": 48300/\"v\": $(tail -1 reports/accounts.csv|cut -d, -f5)/" view >index.html
