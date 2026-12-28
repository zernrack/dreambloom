# Garden sound assets

All eight files are original synthetic sound designs created by OpenAI Codex for Dearbloom for this task. They contain no sampled recordings, third-party musical compositions, voices or personal data. All entries below use the repository [MIT license](../../LICENSE) with project authorization for use and distribution. Preserve the copyright and permission notice when redistributing. No additional attribution or provider credentials are needed. These are illustrations of nature, not field recordings.

Source for each file is an offline, seeded synthesis session (seed 704) using Python, NumPy and SciPy. The table records the per-asset synthesis method. Encoded locally using FFmpeg as mono MP3, 24 kHz, 80 kbps. Durations are decoded sample lengths before browser resampling. Version directory is [public/audio/v1](../../public/audio/v1).

| Asset       | Purpose and method                                                                      | Seconds |  Bytes |
| ----------- | --------------------------------------------------------------------------------------- | ------: | -----: |
| morning.mp3 | Morning garden, shaped leaf noise and distant curved bird whistles                      |      36 | 360764 |
| breeze.mp3  | Tropical breeze, slowly modulated filtered noise with many irregular short leaf swishes |      36 | 360764 |
| evening.mp3 | Lit porch, four softly pulsed insect bands over air and foliage                         |      36 | 360764 |
| chime.mp3   | Wind chime, six irregular hollow bamboo resonances with softened attacks                |    1.85 |  19484 |
| door.mp3    | Authorized porch entry, short wood knocks and gently shifting hinge friction            |    1.14 |  12284 |
| plant.mp3   | Confirmed planting, soft soil scatter, muted impact and two wooden taps                 |    1.10 |  11804 |
| bloom.mp3   | Authorized flower opening, airy sweep and three rising soft partials                    |    1.45 |  15404 |
| year.mp3    | First authorized opening, brief overlapping bell-like resonances with a gentle decay    |       2 |  20924 |

Total 1,162,192 bytes. No instrumental track is shipped. A Sound instrumental generation could not be saved for review. No part of it is included in these assets.

## Sound direction and maintenance

Keep the listener near a quiet rural Filipino home. Birds should sit well behind the garden. Leave space between calls and avoid strong bass, hard transients, foreground insect tones and constant Keeper sounds. The garden needs no continuous music.

For each change verify rights first. Render a new version directory, update the fixed manifest, record sizes and duration and remove superseded assets after reviewing rollback requirements. For the beds, blend a two-second head into the tail with complementary sine and cosine gains, then cut the head. Check decoded seams and levels again after compression. The current beds peak below 0.18 and effects below 0.29 in normalized decoded samples. Verify on speakers and headphones before release. Review the [playback design](../architecture/audio-engine.md) and test all eight files on an isolated preview. Never commit signing metadata, temporary source exports or local tool environments.
