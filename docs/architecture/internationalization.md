# Language and formatting

English is the default. Choose Filipino from the landing selector or inside the area menu. Existing paths keep working. The selector updates the current URL in place and the two navigation links carry `?lang=fil`. There is no cookie, storage, IP lookup or inferred language. Intl.Locale resolves supported regional tags to their base language. Invalid and unsupported tags fall back to English.

English routes and matching /fil paths have separate static root layouts and locale contexts. A proxy redirects existing ?lang=fil links before rendering. In-place switching updates history and the document language without dropping form state. The URL drives later navigation. Both frameworks render Filipino HTML on the initial /fil request. Static owner pages localize headings before loading private state by POST. The visitor clock is client-only.

## Adding copy

Use `src/lib/i18n/en.ts` as the key and interpolation contract. Match keys and named placeholders in fil.ts. The server-compatible config overlays the selected dictionary on English. Use message for named values, Intl.NumberFormat for numbers and Intl.PluralRules for category selection. English distinguishes one and many. Filipino count wording stays invariant. Intl.RelativeTimeFormat supports localized relative units for future countdowns. For another language, register its dictionary and native label, extend plural categories where needed, test keys and layouts, and set direction and logical CSS for any RTL support.

Format locale can be supplied separately from translation language. The preview defaults both to the selected language. The garden zone schedules the instant. Intl supplies a visitor zone for display only, falling back to UTC. The [reveal policy](../security/reveal-policy.md) covers the conversion.

Keep name, note, signature and message text verbatim across language changes. Never use translated strings as placement, species or preset identifiers. Use `lengthOf` and `validText` with PostgreSQL char_length. A supplementary emoji counts once, a composed sequence can span multiple code points. Reject invalid surrogates, NUL and over-limit input without slicing it. Allow controls to grow or wrap. Test narrow screens, keyboard, fallback and spoken labels. Filipino copy, especially botanical and wardrobe terms, needs human linguistic review.

## Review evidence

Chrome rendered the built local Worker in English and Filipino with Three.js. The Lavish comparison used Dearbloom's existing palette and pixel type. Review feedback led to extra padding around the native language selector and its arrow. See the updated [landing](../design/review/fil-landing320.png), [calendar](../design/review/fil-calendar320.png), [Keeper](../design/review/fil-keeper320.png) and [desktop garden](../design/review/fil-garden1440.png). Playwright also exercised the Filipino fallback with WebGL disabled. These are desktop browser viewports, not device benchmarks.

Use /g/[invite] and /fil/g/[invite] for localized visitor shells. Resolve safe error keys in the current dictionary. Never translate notes, signatures or greetings.

Choose the invitation path from the selected language. Format the stored instant in the garden zone regardless of that choice. See [public routing](../architecture/public-routing.md).

Translate reader controls and anonymous labels only. Preserve all author text, Unicode and line breaks. See [individual reveal](../architecture/reveal-engine.md).

## Garden cards

Card language controls copy, plural forms and date formatting. Use the stored garden zone. Preserve the display name and the page language of the public QR destination.

Keep rate, challenge and session errors generic in both languages. Localize the support disclosure and unavailable state. Do not include private text in email drafts or diagnostic translations.
