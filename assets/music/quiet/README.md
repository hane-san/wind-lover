# Quiet journey arrangements

The 53 original stereo Vorbis loops use the score catalogue in `music/quiet-score.mjs`
and the Web Audio instruments in `music/journey-music.mjs`. The six island pieces
are written in `music/island-score.mjs`. Six further arrangements for the crossing
and adjoining districts are in `music/coastal-score.mjs`. Each recording shares its score and
track ID with the offline synthesis fallback.
No music or samples from another game are included.

Rebuild with Playwright for Python, Chromium and FFmpeg:

```sh
python tools/render-quiet-music.py --browser /path/to/chromium
python tests/quiet-music-browser.py --browser /path/to/chromium --recordings
```

If a browser cannot decode Vorbis, playback renders the same score once with
OfflineAudioContext. The previous recordings remain in the parent directory as
development archives. See `docs/MUSIC.md` and `docs/QUIET-JOURNEY.md` for details.
