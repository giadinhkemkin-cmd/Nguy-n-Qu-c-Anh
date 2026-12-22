/* ============================================================================
 * Default copy shipped by EARLIER versions of the site (content version < 3),
 * stored as fingerprints (src/lib/fingerprint.ts), not as text. Used only by
 * the one-time migration in src/lib/content.ts: a stored field is replaced by
 * today's default only when its fingerprint matches one of these, i.e. the
 * organiser never edited it.
 * ========================================================================== */

export const LEGACY_TITLE = "d2osx79sri";

export const LEGACY_EVENT: { welcome: string[]; tagline: string[] } = {
  "welcome": [
    "1jgr2ya2nfl"
  ],
  // the v4-era default tagline (replaced by a plain football line); checked
  // at every load, not only for content older than v3
  "tagline": [
    "9n68e1ljgp"
  ]
};

export const LEGACY_ABOUT: Record<'concept' | 'history', string[]> = {
  "concept": [
    "qmr8hpq3a0",
    "89x6f0itoy"
  ],
  "history": [
    "2bzz7awkdet"
  ]
};

export const LEGACY_CLOSING_MESSAGE: string[] = [
  "1oo46yac8l9"
];

/** By award id (only the fields whose default changed). */
export const LEGACY_AWARDS: Record<string, { subtitle?: string[]; description?: string[] }> = {
  "ballon-dor": {
    "subtitle": [
      "wwvj95a4sf"
    ],
    "description": [
      "ja5x5o2twp",
      "1neem9kz0xz"
    ]
  },
  "golden-boot": {
    "description": [
      "qorp7m82be"
    ]
  },
  "cruyff": {
    "description": [
      "nimtpljzou"
    ]
  },
  "socrates": {
    "description": [
      "28ihb9t5zwt"
    ]
  },
  "longest-injury": {
    "subtitle": [
      "168e08x0mx6"
    ],
    "description": [
      "kumvvsife1"
    ]
  },
  "puskas": {
    "description": [
      "1upkydq6nw9"
    ]
  },
  "longest-contract": {
    "description": [
      "nid2v9lg0a"
    ]
  },
  "blockbuster-transfer": {
    "description": [
      "q3hqo3pcus"
    ]
  },
  "assist-king": {
    "subtitle": [
      "wpz1uxyvtu"
    ]
  },
  "most-mysterious": {
    "description": [
      "bj87gk6c8y"
    ]
  },
  "loyal-fan": {
    "subtitle": [
      "1hn91xx7r91"
    ],
    "description": [
      "or7205hoc6"
    ]
  },
  "comeback": {
    "description": [
      "1ozh1e5euji"
    ]
  },
  "contract-violation": {
    "description": [
      "2g5w6ykk7ik"
    ]
  },
  "down-bad": {
    "subtitle": [
      "1abo69t2uj7"
    ],
    "description": [
      "27pw4ckxy3x"
    ]
  }
};

/** By stat id (built-in stats only). */
export const LEGACY_STATS: Record<string, { label?: string[]; short?: string[] }> = {
  "official": {
    "label": [
      "22eg168s7ve"
    ],
    "short": [
      "1zkw6lotxcf"
    ]
  },
  "loanSpells": {
    "label": [
      "o7th0tv9p6"
    ],
    "short": [
      "1o9ah9bwx7b"
    ]
  },
  "longestInjury": {
    "label": [
      "yspecuh352"
    ]
  }
};
