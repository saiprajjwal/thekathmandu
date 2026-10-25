# Exploration controls release — 25 October 2026

## Completed

- Walking now has a persistent Return to aerial view button and Escape shortcut. Both restore the saved aerial camera and clear held input.
- Opening Comfort or other panels clears keyboard and joystick movement; input stays paused while a panel is open. Returning from a hidden tab or losing focus also clears input.
- Closing Comfort invalidates a pending walking request. A late district load cannot unexpectedly switch the camera into walking mode. A new request is independent of a cancelled one.
- Movement and global search/map shortcuts respect editing controls, modal dialogs, browser modifier shortcuts and input composition. Arrow movement prevents browser page scrolling.
- Search results are an explicitly named group of ordinary keyboard-accessible buttons, with a live result-count announcement, arrow navigation and focus returned to Search on close.
- A keyboard skip link reaches the canvas; visible exploration instructions are available in Comfort.
- The fitted character loads concurrently with the main character pack. If that additional file fails, the other seven detailed character variants remain available.

## Validation

70 automated tests passed, including movement-key filtering for editing, composition and browser shortcuts; release syntax and file-integrity checks passed. Desktop browser checks covered walking entry/exit, Escape, search result count, English search and console errors. No physical-phone or screen-reader-device certification is claimed.

## Remaining work requiring further evidence

Physical phone testing is explicitly deferred by the user. Exact architectural dimensions and remaining statue/building replacements require independent reference and provenance evidence; the current world remains an approximate reconstruction. Full asset rights review remains open. These are not marked complete by this controls release.
