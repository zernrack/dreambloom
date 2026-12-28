# Garden audio

The garden mounts one [Soundscape](../../src/features/audio/engine.ts) shared by Three.js and the simple view. The initial render allocates no audio context or media bytes. Only pressing the speaker or the enable button in Garden sounds can create a context. The same control closes it. Starting, failed and interrupted playback never block navigation. Unsupported browsers remain usable in silence. The panel uses keyboard-accessible range inputs. Existing visual feedback remains authoritative with reduced motion or muted audio.

## Profiles

| Clearing      | Sound                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------- |
| 0 Home meadow | morning.mp3 · Morning whistles and distant replies (evening.mp3 at night or at the lit house) |
| 1 Palm bend   | breeze.mp3 · Low descending palm calls and short dry leaf flutters                            |
| 2 Mango grove | mango.mp3 · Paired low coos                                                                   |
| 3 Lily bank   | lily.mp3 · Rippling four-part whistles, reed ticks and insects                                |
| 4 Bamboo walk | bamboo.mp3 · Wooden taps and rising whistles                                                  |
| 5 Sunlit bank | sunlit.mp3 · High trills with summer insects                                                  |
| 6 Orchid bend | orchid.mp3 · Warbling four-part calls                                                         |
| 7 Fern hollow | fern.mp3 · Low descending pairs and intermittent insects                                      |
| 8 Petal grove | petal.mp3 · Three quick downward whistles and answering birds                                 |

Home meadow uses its evening loop during the Night lighting phase or while visiting the lit porch. Other clearings keep their own mixes. Changing lighting never enables sound. Each clearing has a distinct arrangement drawn from shared bird, insect and foliage synthesis. A local numeric variation derived from the public invitation shifts the starting point and playback rate by up to 5% for persistent gardens. This variation can repeat. No identifier is stored or sent to audio. The Keeper never represents online presence. A changed profile loads only that local MP3, fades in over 900 ms and retires the previous source. Moving within one profile keeps phase. A third change retires the oldest loop. Each decoded mono bed costs approximately 6.6 MiB at 48 kHz, depending on device resampling. No per-flower nodes or frame callbacks. Up to three pending or sounding short cues share the effects bus. Effects are cached in memory only for the current activation. A 75% master gain leaves headroom. Default ambience is 40% and effects 55%. Only those two bounded levels persist under dearbloom.mix.v1. No persisted activation.

## Event boundary

- Explicit chime presses play the bamboo sample with a 1.6 second cooldown. The visual swing and status still work in silence.
- The existing locked submission calls planted with the result category only. Only created plays. Rejected, replayed, historical and fictional flowers stay quiet. Short cue throttling and pending-load checks protect against double taps.
- Choosing the house route records a transient boolean. The reader calls opened only after a successful scoped, server-timed individual response. A porch opening gets the door sound, each successful read can bloom and the first gets the New Year cue. No countdown trigger or sound on pending, sealed, revoked or failed reads. An opening in silence never queues a later welcome. Neither audio method can request a letter or authorize access.
- Only fixed same-origin paths are fetched with credentials omitted, no referrer and redirects rejected. No message, signature, garden identifier or credential goes to audio. CSP defaults to self. No mic, recording, tracking, external delivery, KV or new storage. Static MP3s follow standard public asset cache rules. Bump the path version on changes.
- Hiding silences the master, stops effects, invalidates pending results and suspends an active context. Returning can resume that session. Interruptions and blocked playback have an explicit retry path. Page exit, unmount, garden switch and mute release nodes and close the context. No audio on forms, landing, shared images or studio.

See [asset provenance](../design/audio-asset-catalog.md), [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API), [autoplay](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay), [resume](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/resume), [visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API), [codec hints](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/canPlayType) and [Workers assets](https://developers.cloudflare.com/workers/static-assets/). Actual decoding is the compatibility check.
