# Project notes for Claude Code

## Clover data: always force a fresh sync before trusting it

The Clover MCP mirror (used via `mcp__Clover__*` tools) can serve stale data on
individual fields — stock counts and item-category links have both shown this.
`items.stock_count` in particular lags behind the real number; `item_stocks.quantity`
is the reliable source for stock. Category links ride along with the `items`
resource sync and can also be stale.

**At the start of any new conversation, or when resuming one, call
`mcp__Clover__sync_now` (e.g. `resources: ["items", "item_stocks"]`, or omit
`resources` for everything) before relying on any Clover-derived numbers or
reporting something as missing/zero/wrong.** This has already produced false
"0 in stock" and "no category" findings that turned out to be mirror lag, not
real gaps — don't repeat that mistake.

## Podcast YouTube Shorts/clips: required visual style

When cutting vertical (9:16) clips from Th3rd Rule Podcast episodes for
YouTube, match the look of the reference screenshot at
`podcast-assets/youtube-short-style-reference.png` (saved from the user's
existing published Short, "Why This $10 Cigar Has No Band #shorts",
@TheTobaccocenter). This is the user's explicit, standing preference for how
every future episode clip should look — not a one-off for a single clip.

The frame (top to bottom) should have:
- Dark background matching the show's brand palette (same dark forest
  gradient as the podcast cover art).
- A gold/tan, bold, uppercase, letter-spaced "eyebrow" label near the top
  naming the segment the clip is from (e.g. "BUDGET BANGER", "INDUSTRY
  TALK", "RAPID FIRE REVIEWS", "TWO STICKS, ONE CHUMP", "SLEEPER SMOKES" —
  the real segment names, see `podcast.html`).
- The podcast cover art (cigar + soundwave icon, "The Tobacco Center
  Presents" kicker, "Th3rd Rule" wordmark, "PODCAST" tag, "tabacarius qui
  curat" motto) shown faded/blended into the background below the segment
  label.
- A solid teal/jungle color banner with bold white text giving the clip's
  one-line hook/headline (e.g. "Why this $10 cigar has no band") — static
  for the whole clip, not word-by-word.
- A horizontal audio waveform visualization bar below the banner.
- Burned-in captions below the waveform: accumulating short lines in
  rounded black pill boxes with white text, plus a larger bold white
  "currently spoken" word/phrase with a dark outline/drop-shadow (no pill),
  distinct from the pill-box lines above it.

Build new clips (Episode 5 onward) to this spec once captions are ready,
rather than re-deriving a style from scratch.
