# Canonical alignment boundary

Created only after T000135 native five gates and task-plot round2 independent PASS (round1 geometric failure retained). Canonical: ../T000135-motion-aftereffect-task; shared-runtime implementation, not a task-owned animation loop.

| Contract | Native canonical | Web derived |
|---|---|---|
| Identity | T000135 motion-aftereffect-task | H000135 same slug, html variant |
| Conditions/scheduling | left/right; built-in balanced BlockUnit; seed135031 | Same public BlockUnit and TaskSettings seed behavior |
| Human counts | 2 blocks ×4, four/direction | Exactly same |
| Diagnostic counts | native QA4 with explicit synthetic runtime scaling | 1 block×4, two/direction; NO timing scaling |
| Trial | fixation1 → adaptation30 → static≤30 → recovery60 seconds | Exactly same, including final recovery |
| Gratings | four256px Gaussian masks, sigma25.6, period32px, centers±128px | Same pixel specification, procedural shared Canvas2D renderer |
| Drift | carrier phase±4cycles/s, actual software flip evidence | Common RAF submission clock±4cycles/s; not physical presentation evidence |
| Static | actual final drawn phase reused | Read adaptation.drift_final_phases from runtime unit state and reconstruct each static spec; never nominal4×30 |
| Reports | SPACE cessationRT; N duration0/rawRT retained; missing null+censored | Same; no accuracy/reward |
| Quality | exposure error/maxgap/tail≤50ms, no lateclose, phase continuity | Same criteria on submission-clock observations; retain invalid raw responses, exclude from valid means |
| Exports | pertrial CSV + summary | shared raw stage JSONL/reduced CSV+JSON; summary in final completed trial |
| Aborts | native runtime cleanup | shared shell forceQuit; completed rows preserved, active stub has no timing evidence and is excluded |

Browser shell/fullscreen/export/no EEG are shared runtime concerns. No physical angle/gamma/luminance/gaze calibration or human aftereffect validation is claimed. Diagnostic inputs are synthetic software checks. Browser four-trial diagnostic retains human durations and can exercise SPACE/N/missing without altering the method.

Config research copy preserves native fields. Diagnostic changes only count, diagnostic flag, output label and the corresponding Chinese count sentence. Preview instructions otherwise identical. No controller exists in either version.

Notification workflow uses TaskBeacon/psyflow-web repository_dispatch html-task-updated. TASKBEACON_ORG_DISPATCH_TOKEN needs Contents: Read and write on that repo (Actions write alone is insufficient), and organization PAT approval where enforced.

Final browser verification: public production runner diagnostic=1 completed4trials/18stages with unchanged timings and all3report paths.35independent agent data checks passed; parent2163data+64actualPNGfit checks passed. Screenshot compositor scaling is explicitly fitted, not claimed pixel-exact. Four independent public-primitive static phase images are a separate canary, not original task dynamic frames.600×600 measured stage516.667×600 contains allfour256px canvases;599startup and midrun shrink are refused without counting a completed trial. Motion resize/visibility events persist as invalidity flags even if no RAF executes.
