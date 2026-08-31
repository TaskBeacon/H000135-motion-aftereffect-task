# Browser evidence limitations and sequence

First production full diagnostic uses the public production runner, diagnostic=1 and participant=1, candidate shared074d017 atop public1182217. Four unchanged1/30/30/60second trials. Synthetic participant135; response sequence SPACE,N,omission,SPACE planned. No human perception inference.

The read-only browser DOM scope does not expose performance.now or Canvas.toDataURL: two genuine TypeErrors occurred while attempting first-frame observation. No unsupported/private browser mechanism was used afterward. DOM canvas width/height/phase/rect plus actual viewport screenshots provide digital-rendering evidence; screenshots may include compositor scaling/subpixel positioning and are not pixel-exact physical measurements.

The file adaptation-first-observed.json and adaptation-actual.png were first successful observations only after trial1 had already transitioned to static (phase119.9695999994). Their names are historical; they are NOT an observed adaptation first frame or phase0 evidence. static-trial1.* captures the same stable actual final phase. Full time-series will come from downloaded runtime export, not a guessed wall-clock duration.

One waitFor(adaptation,55000) returned a selector deadline error while recovery remained active; it did not change task execution. Fixed protocol intervals were subsequently allowed to elapse using observer-side timers. No task phase was shortened.
