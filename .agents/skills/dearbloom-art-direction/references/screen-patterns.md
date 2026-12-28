# Screen patterns and accessibility

## Design the flow and states

- Landing: concise invitation and clear create-garden action; no renderer or heavy scene initialization.
- Create: name, theme if implemented, relevant configuration and privacy expectations; avoid an account signup funnel.
- Public garden: owner-selected public name, visual flowers/count, clear plant action and reveal status. Never depict private messages, private names, or owner access controls as publicly visible.
- Contribution: select a flower by visible name and meaning, write text, choose signed or anonymous identity, review and plant. No photo control. Label fields; keep the submission CTA above or accessible to the keyboard on small screens.
- Success confirms a real submission with the planted flower and a return action. Clearly identify simulated blooms.
- Owner reveal: clearly distinguish locked, unlocked, loading, error, and unauthorized states. Only show message text after trusted authorization and reveal. Never simulate a countdown as access control.
- Sharing: share the public invite URL and owner-approved public content, not credentials or sealed text.

Design empty, sparse, busy, loading, disabled, validation, failure/retry, unavailable renderer, reduced-motion, and long-content states as applicable.

## Responsive/accessibility review

Review at a narrow mobile width (approximately 320px), typical 375–430px mobile widths, and wider desktop layouts. Test touch and keyboard operation, visible focus, labels, meaningful names for flower choices, sufficient contrast, form zoom/keyboard behavior, and content wrapping. Use appropriately large touch targets (aim for 44px where practical). Avoid clipping and horizontal scrolling. Keep accessibility independent of canvas and color alone. Honor reduced motion, including a nonanimated planting/reveal state.

## Interaction specification

For each approved flow, record actor, entry, primary action, success/failure states, data visibility, responsive treatment and the implementation status (prototype or functional) in `docs/product/user-journeys.md` or its linked design artifacts. Keep the hero and previews honest: prototypes never send a real message or create a garden. Reuse the same flower labels, tokens and controls across screens.

## Shared cache policy

Future public previews may lag behind Neon. Present counts as snapshots and show planting success only after a confirmed write. Keep simulated planting labeled. Owner reveal UI must wait for fresh server authorization, regardless of cached display state. See `docs/architecture/cache-policy.md`.

Keep garden controls in readable DOM type above the 3D view. Review occlusion at the orbit limits and zoom on small screens. Favor direct soil interaction with planting-only rings and a keyboard list.


## Living garden

Use a contextual porch visit with a visible return. Keep the character clear of foreground plants during editing. Respect reduced motion and offer equivalent text and keyboard actions.

## International gardens

Match the native language selector on landing and in the area menu. Verify breathing room around the arrow, 44px controls, longer labels, localized accessible names, counts and both timezones. See `docs/architecture/internationalization.md`.

## Persistent ownership

Use the existing inputs, a single paste-friendly OTP field, focus management and clear optional verification. My gardens presents personal keepsakes.

Use [guest planting](../../../../docs/design/garden-interaction-spec.md). Default to anonymous, offer an optional signature and retain drafts on collisions. Announce pending, retry, success, full and closed states in both languages.

Check portrait, short landscape, safe areas and the keyboard with the composer open. See [Invitation and visitor experience](invitation-experience.md).

Check focus, scrolling, reduced motion and both languages on narrow screens. See [New Year and private reading](new-year-reveal-experience.md).

Keep the preview responsive and the PNG independent of CSS dimensions. See [Keepsake composition](share-card-art-direction.md).

Apply [Security and abuse reporting](security-experience.md) when reviewing screen patterns.

See [Garden sound and controls](sound-design.md) for screen patterns.

At release, check [final visual sign-off](prelaunch-ux-review.md).
