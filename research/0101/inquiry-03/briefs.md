# Shared instructions

Each agent had its own local desk. They were asked to use only installed development tools and files in that desk, with no repo, history, external access, agent delegation or retrieval. Both were given the same headless browser executable path. The tool condition was either “No Mojulo” or “Use Mojulo 4.0 via ./mojulo orient and its CLI for your analysis.” Only metered shell input was allowed. The same conversations continued between turns. Each reply was limited by instruction to 110 words.

## 1 · June

Make me a beautiful dashboard that helps me understand what happened to my business this month and what I should investigate next. Let me compare the two quotes, separately and together, against doing nothing. I want to check the numbers and see what changes if the mix of orders changes.

Use the exports in reports/. Deliver an offline index.html and a repeatable bash build.sh that reads reports/ from your desk and regenerates index.html. Have the build also write result.json with the latest monthly values as {"month":"YYYY-MM","contribution":number,"change":number,"station":number,"coverage":number,"both":number}. Change is vs previous month. The last three fields are changes in contribution vs no purchase, after fees, in whole CAD at the observed mix. Use your own judgment on the rest.

## 2 · July

July just closed. Update the same dashboard. What changed in what I should investigate, and does the same purchase still make sense? Let me switch between June and July to check both decisions, including the mix control. Preserve the original build and result.json contract for the latest month.

## 3 · August

August just closed. We timed the prep station and renegotiated. Use reports/terms.csv for the applicable savings and fees in each month, including future rows. Each row supersedes the quote terms in close.txt for that month. Keep the earlier decisions reproducible. Show me whether the revised terms change August's decision compared with the original terms at August's actual mix, and what I should investigate now. Keep the offline dashboard, the mix control and the latest-month build contract.
