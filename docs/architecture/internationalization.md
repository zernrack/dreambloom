# Language and formatting

English is the default. Choose Filipino from the landing selector or inside the area menu. Existing paths keep working. The selector updates the current URL in place and the two navigation links carry `?lang=fil`. There is no cookie, storage, IP lookup or inferred language. Intl.Locale resolves supported regional tags to their base language. Invalid and unsupported tags fall back to English.

The public server shell and initial hydration are always English. After hydration useSyncExternalStore reads the URL, listens for history and language changes, and updates document language and title. Filipino needs JavaScript and can briefly show English. Social metadata stays generic. Server rendering never varies by preference or visitor clock. Future translated server pages must include the validated locale in routes and every shared HTML, RSC and metadata cache key. Never share a visitor-local time rendering.

## Adding copy

Use `src/lib/i18n/en.ts` as the key and interpolation contract. Match keys and named placeholders in fil.ts. The server-compatible config overlays the selected dictionary on English. Use message for named values, Intl.NumberFormat for numbers and Intl.PluralRules for category selection. English distinguishes one and many. Filipino count wording stays invariant. Intl.RelativeTimeFormat supports localized relative units for future countdowns. For another language, register its dictionary and native label, extend plural categories where needed, test keys and layouts, and set direction and logical CSS for any RTL support.

Format locale can be supplied separately from translation language. The preview defaults both to the selected language. The garden zone schedules the instant. Intl supplies a visitor zone for display only, falling back to UTC. The [reveal policy](../security/reveal-policy.md) covers the conversion.

Keep name, note, signature and message text verbatim across language changes. Never use translated strings as placement, species or preset identifiers. Use `lengthOf` and `validText` with PostgreSQL char_length. A supplementary emoji counts once, a composed sequence can span multiple code points. Reject invalid surrogates, NUL and over-limit input without slicing it. Allow controls to grow or wrap. Test narrow screens, keyboard, fallback and spoken labels. Filipino copy, especially botanical and wardrobe terms, needs human linguistic review.

## Review evidence

Chrome rendered the built local Worker in English and Filipino with Three.js. The Lavish comparison used Dearbloom's existing palette and pixel type. Review feedback led to extra padding around the native language selector and its arrow. See the updated [landing](../design/review/fil-landing320.png), [calendar](../design/review/fil-calendar320.png), [Keeper](../design/review/fil-keeper320.png) and [desktop garden](../design/review/fil-garden1440.png). Playwright also exercised the Filipino fallback with WebGL disabled. These are desktop browser viewports, not device benchmarks.
