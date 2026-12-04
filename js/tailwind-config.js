// Loaded as a classic script after the Tailwind CDN script (see index.html).
tailwind.config = { theme: { extend: {
  colors: { bg: 'var(--bg)', lo: 'var(--lo)', s1: 'var(--s1)', s2: 'var(--s2)', s3: 'var(--s3)', ink: 'var(--ink)', mute: 'var(--mute)', line: 'var(--line)', pri: 'var(--pri)', onpri: 'var(--onpri)', acc: 'var(--acc)', tert: 'var(--tert)', ok: 'var(--ok)', err: 'var(--err)' },
  fontFamily: { headline: ['Playfair', 'Georgia', 'serif'], body: ['"Afacad Flux"', 'system-ui', 'sans-serif'], mono: ['"Spline Sans Mono"', 'ui-monospace', 'monospace'] },
} } };
