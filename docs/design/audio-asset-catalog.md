# Garden sound assets

All fifteen files are original synthetic sound designs created by OpenAI Codex for Dearbloom for this task. They contain no sampled recordings, third-party musical compositions, voices or personal data. All entries below use the repository [MIT license](../../LICENSE) with project authorization for use and distribution. Preserve the copyright and permission notice when redistributing. No additional attribution or provider credentials are needed. These are illustrations of nature, not field recordings.

Source for each file is an offline, seeded synthesis session (seed 704) using Python, NumPy and SciPy. The table records the per-asset synthesis method. Encoded locally using FFmpeg as mono MP3, 24 kHz, 56 kbps for [v2 ambience](../../public/audio/v2) and 80 kbps for [v1 effects](../../public/audio/v1). Durations use decoded sample lengths before browser resampling.

| Asset       | Purpose and method                                                                   | Seconds |  Bytes |
| ----------- | ------------------------------------------------------------------------------------ | ------: | -----: |
| morning.mp3 | Morning whistles and distant replies                                                 |      36 | 252572 |
| breeze.mp3  | Low descending palm calls and short dry leaf flutters                                |      36 | 252572 |
| mango.mp3   | Paired low coos                                                                      |      36 | 252572 |
| lily.mp3    | Rippling four-part whistles, reed ticks and insects                                  |      36 | 252572 |
| bamboo.mp3  | Wooden taps and rising whistles                                                      |      36 | 252572 |
| sunlit.mp3  | High trills with summer insects                                                      |      36 | 252572 |
| orchid.mp3  | Warbling four-part calls                                                             |      36 | 252572 |
| fern.mp3    | Low descending pairs and intermittent insects                                        |      36 | 252572 |
| petal.mp3   | Three quick downward whistles and answering birds                                    |      36 | 252572 |
| evening.mp3 | Soft pulsed insects and sparse distant low calls                                     |      36 | 252572 |
| chime.mp3   | Wind chime, six irregular hollow bamboo resonances with softened attacks             |    1.85 |  19484 |
| door.mp3    | Authorized porch entry, short wood knocks and gently shifting hinge friction         |    1.14 |  12284 |
| plant.mp3   | Confirmed planting, soft soil scatter, muted impact and two wooden taps              |    1.10 |  11804 |
| bloom.mp3   | Authorized flower opening, airy sweep and three rising soft partials                 |    1.45 |  15404 |
| year.mp3    | First authorized opening, brief overlapping bell-like resonances with a gentle decay |       2 |  20924 |

Total 2,605,620 bytes. No instrumental track is shipped. A Sound instrumental generation could not be saved for review. No part of it is included in these assets.

## Sound direction and maintenance

Keep the listener near a quiet rural Filipino home. Birds should sit well behind the garden. Leave space between calls and avoid strong bass, hard transients, foreground insect tones and constant Keeper sounds. The garden needs no continuous music.

For each change verify rights first. Render a new version directory, update the fixed manifest, record sizes and duration and remove superseded assets after reviewing rollback requirements. For the beds, blend a two-second head into the tail with complementary sine and cosine gains, then cut the head. Apply a 10 ms taper at each edge. Check decoded seams and levels again after compression. The current beds peak below 0.18 and effects below 0.29 in normalized decoded samples. Verify on speakers and headphones before release. Review the [playback design](../architecture/audio-engine.md) and test all fifteen files on an isolated preview. Never commit signing metadata, temporary source exports or local tool environments.
