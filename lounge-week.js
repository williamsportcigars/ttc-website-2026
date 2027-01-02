/*
  Lounge board: one week of daily slides, Sat Jan 2 to Sat Jan 9, 2027 (closed Sunday).
  Seven slides a day, played by the board (board.lycomingcigarauthority.com) at the start of every rotation,
  in place of the 2026 Wrapped loop on these dates.

  Every number here is fixed: 2026 is a finished year. They were pulled from the Clover register on Jan 2, 2027
  (v_sales_lines, Jan 1 to Dec 31, 2026), with the same counting rules as the Wrapped feed (ttc-lounge-stats):
  all sizes of a blend together, boxes counted by the cigars inside, and The 3rd Rule topped up to Gray's
  Dec 31 count of 1,510 (536 sold outside the register, including 200 wholesale to other shops).
  Cigar facts carry their source on the slide. Event dates come from january-cotm.html.
  Preview any day: /lounge-wrapped?week=1&day=2027-01-05
*/
(function(){

var WEEKDAY = {'2027-01-02': 'Saturday', '2027-01-04': 'Monday', '2027-01-05': 'Tuesday', '2027-01-06': 'Wednesday',
  '2027-01-07': 'Thursday', '2027-01-08': 'Friday', '2027-01-09': 'Saturday'};

function localDay(){
  try { return new Intl.DateTimeFormat('en-CA', {timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date()); }
  catch (e) { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
}
function label(day){ return WEEKDAY[day] + ', January ' + (+day.slice(8, 10)); }

/* ---------- small builders ---------- */
function opener(H, day, theme, title, lead){
  return {cls: 'bg-black', html: '<div class="rays" style="color:var(--gold)"></div>' + H.leaves('a') +
    '<div class="c"><p class="ribbon rise">' + label(day) + (day === '2027-01-09' ? ' · the last set this week' : ' · new slides every day we’re open') + '</p>' +
    '<p class="kicker rise mintc" style="--d:.1s">Today on the board · ' + theme + '</p>' +
    '<h1 class="title rise" style="--d:.2s;font-size:5.2rem">' + title + '</h1>' +
    '<p class="lead rise" style="--d:.45s">' + lead + '</p></div>'};
}
function fine(t){ return '<p class="fine rise" style="--d:1.4s">' + t + '</p>'; }
var REG = 'From our register, Jan 1 – Dec 31, 2026.';
function kick(tone){ return tone === 'bg-gold' || tone === 'bg-mint' ? '' : ' mintc'; }
function ink(tone){ return tone === 'bg-gold' || tone === 'bg-mint' ? 'var(--forest)' : 'var(--gold)'; }
function leafFor(tone){ return {'bg-black': 'd', 'bg-gold': 'c', 'bg-mint': 'b', 'bg-forest': 'b'}[tone] || 'b'; }

// title + tiles (2 or 3), optional lead and fine print
function tiles(H, tone, kicker, title, items, opt){
  opt = opt || {};
  return {cls: tone, dur: opt.dur, html: (opt.rays ? '<div class="rays" style="color:var(--warm-white)"></div>' : '') + H.leaves(leafFor(tone)) +
    '<div class="c"><p class="kicker rise' + kick(tone) + '">' + kicker + '</p><h2 class="title rise" style="--d:.1s">' + title + '</h2>' +
    (opt.lead ? '<p class="lead rise" style="--d:.3s">' + opt.lead + '</p>' : '') +
    '<div class="tiles' + (items.length === 2 || items.length === 4 ? ' two' : '') + '">' + items.map(function(t, k){
      return '<div style="--d:' + (.5 + k * .2).toFixed(2) + 's"><b class="' + (t.big ? '' : 'sm') + (t.gold && tone !== 'bg-gold' ? ' gold' : '') + '">' + t.b + '</b><span>' + t.s + '</span></div>'; }).join('') + '</div>' +
    (opt.after ? '<p class="lead rise" style="--d:1.2s">' + opt.after + '</p>' : '') +
    (opt.fine ? fine(opt.fine) : '') + '</div>'};
}
// horizontal bars
function bars(H, tone, kicker, title, rows, opt){
  opt = opt || {};
  var mx = Math.max.apply(null, rows.map(function(r){ return r.n; }));
  return {cls: tone, html: H.leaves(leafFor(tone)) +
    '<div class="c"><p class="kicker rise' + kick(tone) + '">' + kicker + '</p><h2 class="title rise" style="--d:.1s">' + title + '</h2>' +
    (opt.lead ? '<p class="lead rise" style="--d:.3s">' + opt.lead + '</p>' : '') +
    '<div class="hb" style="color:' + ink(tone) + '">' + rows.map(function(r){
      return '<div class="row" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) 7rem"><span>' + H.esc(r.k) + '</span><i data-w="' + (r.n * 100 / mx) + '"></i><em>' + H.fmt(r.n) + '</em></div>'; }).join('') + '</div>' +
    (opt.fine ? fine(opt.fine) : '') + '</div>'};
}
// vertical columns
function columns(H, tone, kicker, title, lead, cols, opt){
  opt = opt || {};
  var mx = Math.max.apply(null, cols.map(function(c){ return c.n; }));
  return {cls: tone, html: H.leaves(leafFor(tone)) +
    '<div class="c"><div class="split r"><div><p class="kicker rise' + kick(tone) + '">' + kicker + '</p>' +
    '<h2 class="title rise" style="--d:.1s">' + title + '</h2>' +
    '<p class="lead rise" style="--d:.4s">' + lead + '</p>' + (opt.fine ? fine(opt.fine) : '') + '</div>' +
    '<div class="cols rise" style="--d:.3s;color:' + (tone === 'bg-gold' || tone === 'bg-mint' ? 'var(--forest)' : 'var(--mint-pale)') + ';grid-template-columns:repeat(' + cols.length + ',minmax(0,1fr))">' + cols.map(function(c){
      var hot = c.n === mx;
      return '<div class="' + (hot ? 'hot' : '') + '"><small>' + H.fmt(c.n) + '</small><i data-h="' + Math.max(3, c.n * 100 / mx) + '"' + (hot ? ' style="background:var(--gold)"' : '') + '></i>' + c.k + '</div>'; }).join('') +
    '</div></div></div>'};
}
// one big number
function mega(H, tone, kicker, n, lead, fineText){
  return {cls: tone, html: '<div class="rays" style="color:' + (tone === 'bg-gold' ? 'var(--warm-white)' : 'var(--gold)') + '"></div>' + H.leaves(leafFor(tone)) +
    '<div class="c center"><p class="kicker rise' + kick(tone) + '">' + kicker + '</p>' +
    '<div class="mega pop" style="--d:.2s' + (tone === 'bg-gold' || tone === 'bg-mint' ? '' : ';color:var(--gold)') + '">' + H.count(n) + '</div>' +
    '<p class="lead rise" style="--d:.6s;margin-left:auto;margin-right:auto">' + lead + '</p>' + (fineText ? fine(fineText) : '') + '</div>'};
}
// spec card (like the Wrapped spotlight)
function spec(H, tone, rank, name, lead, facts, src){
  return {cls: tone, dur: 1.2, html: H.leaves(leafFor(tone)) +
    '<div class="c"><span class="rank rise">' + rank + '</span>' +
    '<h2 class="title rise" style="--d:.15s">' + name + '</h2>' +
    '<p class="lead rise" style="--d:.35s">' + lead + '</p>' +
    '<div class="facts">' + facts.map(function(p, k){ return '<div style="--d:' + (.6 + k * .15).toFixed(2) + 's"><small>' + p[0] + '</small><b>' + H.esc(p[1]) + '</b></div>'; }).join('') + '</div>' +
    fine(src) + '</div>'};
}
function events(H, tone, title, rows, closing, kicker){
  return {cls: tone, html: H.leaves(leafFor(tone)) +
    '<div class="c"><p class="kicker rise' + kick(tone) + '">' + (kicker || 'Coming up in the lounge') + '</p><h2 class="title rise" style="--d:.1s">' + title + '</h2>' +
    '<div class="facts" style="grid-template-columns:repeat(2,minmax(0,1fr))">' + rows.map(function(r, k){
      return '<div style="--d:' + (.5 + k * .15).toFixed(2) + 's"><small>' + r[0] + '</small><b>' + r[1] + '</b></div>'; }).join('') + '</div>' +
    (closing ? '<p class="lead rise" style="--d:1.4s">' + closing + '</p>' : '') + '</div>'};
}
function closer(H, kicker, title, lead){
  return {cls: 'bg-black', dur: 1.1, html: '<div class="rays" style="color:var(--gold)"></div>' + H.leaves('a') +
    '<div class="c center"><p class="ribbon rise">' + kicker + '</p>' +
    '<h2 class="title rise big" style="--d:.15s">' + title + '</h2>' +
    '<p class="lead rise" style="--d:.45s;margin-left:auto;margin-right:auto">' + lead + '</p></div>'};
}

/* ---------- the week ---------- */
var DAYS = {
  /* Saturday Jan 2: 2026 by the numbers */
  '2027-01-02': function(H, d){
    return [
      opener(H, d, '2026 by the numbers', 'Last year, <em>behind the counter.</em>', 'New year, new name on the door, same humidor. All week, this board shows what 2026 looked like from our register, plus a few things worth knowing about the leaf.'),
      mega(H, 'bg-gold', 'Cigars out the door in 2026', 18199, 'Every single stick, every size, every brand. Boxes counted by the cigars inside.',
        REG + ' Includes 536 of The 3rd Rule sold outside the register, 200 of them to other shops.'),
      tiles(H, 'bg-forest', 'Visits to the shop', '<em>6,860</em> times through the door.', [
        {b: '6,860', s: 'visits in 2026, one for every sale rung up', big: 1},
        {b: '333', s: 'days the doors were open', big: 1},
        {b: 'About 21', s: 'visits on an average open day'}], {fine: REG}),
      columns(H, 'bg-black', 'Visits by day of the week', '<em>Friday</em> is the big one.', 'Fridays brought in <b>1,501 visits</b> last year, more than any other day. Saturday came second with 1,325.',
        [{k: 'Mon', n: 796}, {k: 'Tue', n: 869}, {k: 'Wed', n: 972}, {k: 'Thu', n: 1187}, {k: 'Fri', n: 1501}, {k: 'Sat', n: 1325}],
        {fine: REG + ' Sundays left out: we’re closed Sundays now.'}),
      mega(H, 'bg-mint', 'Busiest day of 2026', 77, '<b>77 visits on Saturday, June 20</b>, the day before Father’s Day. The next busiest day had 56.', REG),
      bars(H, 'bg-forest', 'Williamsport’s top five of 2026', 'The cigars <em>you picked most.</em>', [
        {k: 'The 3rd Rule', n: 1510}, {k: 'Privada Farm Rolled Maduro', n: 952}, {k: 'Privada Farm Rolled Connecticut', n: 691},
        {k: 'Privada Farm Rolled Habano', n: 673}, {k: 'Halftime Maduro', n: 596}],
        {fine: REG + ' All sizes of a blend together. The 3rd Rule includes sales outside the register.'}),
      closer(H, 'Est. 1977 · Tabacarius qui curat', 'Fifty years on<br><em>West Church Street.</em>', 'This shop has been at 21 W Church St since 1977, so it turns 50 this year. Thanks for starting 2027 with us. New slides Monday.')
    ];
  },

  /* Monday Jan 4: sizes, shapes, and when the lounge fills up */
  '2027-01-04': function(H, d){
    return [
      opener(H, d, 'Sizes, shapes and showtimes', 'What the numbers <em>on the box</em> mean.', 'Ring gauge, Churchill, torpedo: a quick guide to reading a cigar’s size. Plus when the lounge is busiest, and Movie Night tonight at 6:30.'),
      tiles(H, 'bg-gold', 'Ring gauge, explained', 'A ring is <em>1/64 of an inch.</em>', [
        {b: '42 ring', s: 'about 2/3 of an inch across'},
        {b: '50 ring', s: 'about 3/4 of an inch across'},
        {b: '64 ring', s: 'exactly one inch across'}],
        {lead: 'The second number on a cigar’s size is its diameter, counted in 64ths of an inch. A 6 x 50 toro is six inches long and 50/64 of an inch thick.',
         fine: 'Sources: Cigar Aficionado glossary, “ring gauge”; Famous Smoke Shop, Cigar Advisor.'}),
      tiles(H, 'bg-forest', 'The Churchill', 'Named for <em>Sir Winston.</em>', [
        {b: 'About 7 x 47', s: 'the classic Cuban factory Churchill'},
        {b: 'Romeo y Julieta', s: 'the factory most often credited with the name'}],
        {lead: 'The long, classic size carries Winston Churchill’s name. Even Cigar Aficionado says the exact origin is unclear: some date it to the late 1940s, others to the 1950s.',
         fine: 'Source: Cigar Aficionado, “When Did Churchills Become Churchills?”'}),
      tiles(H, 'bg-black', 'Straight or shaped', 'Parejo or <em>figurado?</em>', [
        {b: 'Parejo', s: 'straight sides, like a robusto, toro or Churchill'},
        {b: 'Figurado', s: 'a shaped cigar, like a torpedo, pyramid or belicoso'}],
        {lead: 'When a size reads like “6 x 52/54”, the slash gives two rings: the cigar starts at 52 at the head and widens to 54 at the foot.',
         fine: 'Source: Famous Smoke Shop, Cigar Advisor, “Facts and figures about cigar shapes and ring gauges”.'}),
      columns(H, 'bg-mint', 'When you came in last year', 'The doors open, <em>the chairs fill.</em>', 'The 11 AM hour was our busiest of 2026 with <b>767 visits</b>, and 4 PM was right behind it at 753.',
        [{k: '11a', n: 767}, {k: '12p', n: 653}, {k: '1p', n: 674}, {k: '2p', n: 689}, {k: '3p', n: 614}, {k: '4p', n: 753},
         {k: '5p', n: 729}, {k: '6p', n: 623}, {k: '7p', n: 507}, {k: '8p', n: 293}, {k: '9p', n: 127}],
        {fine: REG + ' Visits by the hour they started.'}),
      tiles(H, 'bg-gold', 'Movie Night · tonight at 6:30', 'Mondays are <em>for movies.</em>', [
        {b: '1,588', s: 'visits after 6 PM in 2026, about 1 in 4', big: 1},
        {b: '187', s: 'of them on Monday nights', big: 1}],
        {lead: 'A classic film, a good cigar and good company, every Monday at 6:30 PM in the lounge. Pull up a chair.', rays: 1, fine: REG}),
      events(H, 'bg-forest', 'January in <em>the lounge.</em>', [
        ['Fri, Jan 8', 'Cigar of the Month pickup'], ['Tue, Jan 12 · 7 PM', 'Poker Night'],
        ['Wed, Jan 13 · 6:30 PM', 'Palate Clinic, Session V'], ['Tue, Jan 19 · 6:30 PM', 'Palate Clinic, repeat sitting'],
        ['Thu, Jan 28 · 7 PM', 'Poker Night'], ['Every Monday · 6:30 PM', 'Movie Night']], 'Sign up for the Palate Clinic at the register. New slides tomorrow.')
    ];
  },

  /* Tuesday Jan 5: from the field to the humidor */
  '2027-01-05': function(H, d){
    return [
      opener(H, d, 'From the field to your hand', 'A cigar’s <em>long road.</em>', 'Where on the plant the leaf grew, how it’s fermented, how it should be kept, and where most of the cigars in this room come from.'),
      tiles(H, 'bg-forest', 'Primings: leaf by leaf', 'Top, middle, <em>bottom.</em>', [
        {b: 'Ligero', s: 'top of the plant. It ripens last and is the strongest leaf.'},
        {b: 'Seco & viso', s: 'the leaves from the middle of the plant.'},
        {b: 'Volado', s: 'bottom of the plant. The easy-burning leaf.'}],
        {lead: 'The rows of leaves on a tobacco plant are called primings, and there are about six of them. The higher the leaf, the stronger the tobacco.',
         fine: 'Sources: Cigar Aficionado glossary, “primings”; Wikipedia, “Ligero”.'}),
      tiles(H, 'bg-black', 'Fermentation', 'Piled up and <em>heating up.</em>', [
        {b: 'Pilones', s: 'big piles of moistened leaf, left to ferment'},
        {b: 'Up to 140°F', s: 'how hot the middle of a pile can get'}],
        {lead: 'The piles are taken apart and rebuilt again and again. That releases ammonia and changes the leaf. Cigar Aficionado calls it perhaps the most important step in making cigar tobacco.',
         fine: 'Source: Cigar Aficionado glossary, “fermentation”.'}),
      tiles(H, 'bg-gold', 'Keeping cigars at home', 'The humidor <em>sweet spot.</em>', [
        {b: '68–72%', s: 'relative humidity, the usual target'},
        {b: 'Under 75%', s: 'keeps tobacco beetles from hatching'},
        {b: 'Spanish cedar', s: 'holds moisture, resists warping, adds aroma'}],
        {fine: 'Source: Wikipedia, “Humidor”.'}),
      spec(H, 'bg-mint', 'Our own blend', 'The 3rd Rule', '<b>1,510 sold in 2026</b>, more than any other cigar we carry. That double ligero filler is the top-of-the-plant leaf from the first slide.',
        [['Wrapper', 'AJ Fernandez Cameroon'], ['Binder', 'Nicaraguan Oscuro'], ['Filler', 'Double ligero, Estelí'], ['Blender', 'Karen Berger']],
        'Blend source: our own wholesale page. ' + REG + ' Includes sales outside the register.'),
      tiles(H, 'bg-forest', 'Where premium cigars come from', '6 in 10 are <em>from Nicaragua.</em>', [
        {b: '258 million', s: 'premium cigars the U.S. imported from Nicaragua in 2025, 60% of all'},
        {b: '94 million', s: 'from the Dominican Republic'},
        {b: '75 million', s: 'from Honduras'}],
        {fine: 'Source: Cigar Aficionado, “Premium Cigar Imports Flat for 2025” (Cigar Association of America figures): 429.8 million in all.'}),
      {cls: 'bg-black', html: '<div class="rays" style="color:var(--mint)"></div>' + H.leaves('a') +
        '<div class="c"><p class="kicker rise mintc">Palate Clinic · Session V</p><h2 class="title rise" style="--d:.1s">One cigar, <em>smoked two ways.</em></h2>' +
        '<p class="lead rise" style="--d:.3s">Session V is <b>The Finish</b>: wrapper on, then wrapper off, so you can taste what the wrapper really adds. $25 covers two cigars, the class and a handout.</p>' +
        '<div class="tiles two"><div style="--d:.6s"><b class="sm gold">Wed, Jan 13</b><span>6:30 PM</span></div><div style="--d:.8s"><b class="sm gold">Tue, Jan 19</b><span>6:30 PM, same class. Pick either date.</span></div></div>' +
        '<p class="lead rise" style="--d:1.1s">Sign up at the register. New slides tomorrow.</p></div>'}
    ];
  },

  /* Wednesday Jan 6: cigars with a Pennsylvania accent, and a little history */
  '2027-01-06': function(H, d){
    return [
      opener(H, d, 'History, with a Pennsylvania accent', 'Pennsylvania has <em>cigar roots.</em>', 'Where the word “stogie” came from, the tobacco still grown a few hours south of us, a president’s last-minute order, and this shop’s own story.'),
      tiles(H, 'bg-gold', 'A word from Lancaster County', 'Why we say <em>“stogie”.</em>', [
        {b: 'Conestoga', s: 'a farm region near Lancaster, PA'},
        {b: '1869', s: 'when “stogie” is first recorded for a cigar'}],
        {lead: '“Stogie” comes from shortened forms of Conestoga, the region near Lancaster that also gave its name to the Conestoga wagon.',
         fine: 'Source: Online Etymology Dictionary, “Conestoga”.'}),
      tiles(H, 'bg-forest', 'Grown in Pennsylvania', 'Pennsylvania <em>Broadleaf.</em>', [
        {b: 'Lancaster', s: 'the area where it’s grown, mostly on Amish farms'},
        {b: 'Since the 1970s', s: 'used as a wrapper, not only as filler'}],
        {lead: 'It’s also inside this month’s Cigar of the Month: Principle’s 2024 Holiday Bauble has Pennsylvania Broadleaf in its filler.',
         fine: 'Sources: Famous Smoke Shop, Cigar Advisor, “5 Things About Pennsylvania Broadleaf Tobacco”; Principle, via our January COTM page.'}),
      tiles(H, 'bg-black', 'The factory reader', 'A story read <em>aloud.</em>', [
        {b: '1865', s: 'Cuban factories start hiring lectors to read to the rollers'},
        {b: 'Ybor City', s: 'the custom followed Cuban rollers to Tampa'},
        {b: 'Montecristo', s: 'born 1935, named for The Count of Monte Cristo, said to be a favorite on the rolling floor'}],
        {fine: 'Sources: Wikipedia, “Lector (cigar manufacture)” and “Montecristo (cigar)”.'}),
      mega(H, 'bg-mint', 'The night before the embargo', 1200, 'President Kennedy asked his press secretary, Pierre Salinger, for about 1,000 Petit Upmanns. Salinger came back the next morning with <b>1,200</b>. Then Kennedy signed the Cuban embargo.',
        'Source: Cigar Aficionado, “Great Moments: Kennedy, Cuba and Cigars”.'),
      tiles(H, 'bg-forest', 'Our story', 'Same corner <em>since 1977.</em>', [
        {b: '1977', s: 'the shop opens at 21 W Church St, later known for years as The Tobacco Center', big: 1},
        {b: 'Nov 11, 2025', s: 'reopened with a ribbon cutting on Veterans Day'},
        {b: '2027', s: 'a new name: Lycoming Cigar Authority', big: 1}],
        {after: 'Veteran-Owned and Woman-Owned. Same shop, same address, same people.', fine: 'From our own About page.'}),
      tiles(H, 'bg-gold', 'Not just cigars', 'The pipe <em>corner.</em>', [
        {b: '670+', s: 'ounces of pipe tobacco sold by the ounce in 2026, over 40 pounds', big: 1},
        {b: 'Monthly', s: 'the PA Pipe Club, Billtown Chapter, meets here. $10, open to every pipe smoker.'}],
        {lead: 'Black Cavendish was the favorite. Bring your pipe and try something from the Pipe Cellar.', fine: REG})
    ];
  },

  /* Thursday Jan 7: tomorrow's Cigar of the Month, all Principle */
  '2027-01-07': function(H, d){
    return [
      opener(H, d, 'Cigar of the Month preview', 'Tomorrow’s box: <em>all Principle.</em>', 'Pickup starts Friday, January 8, a week later than usual because the first Friday was New Year’s Day. Here’s what’s inside.'),
      events(H, 'bg-gold', 'Five cigars, <em>four corners.</em>', [
        ['Accomplice', '2024 Holiday Bauble'], ['Accomplice', 'Maduro Nightstick'],
        ['Archive Collection', 'Engagement'], ['Archive Collection', 'Five-Twenty'], ['Aviator Series', 'Brindille']],
        'Our first box as Lycoming Cigar Authority, from Darren Cioffi’s boutique house, Principle Cigars.', 'January Cigar of the Month'),
      spec(H, 'bg-forest', 'Archive Collection', 'Five-Twenty', 'Built around Zimbabwe’s <b>20 billion dollar banknote</b> from its years of hyperinflation. The band borrows the note’s fine linework.',
        [['Wrapper', 'Zimbabwe'], ['Binder', 'Zimbabwe'], ['Filler', 'Zimbabwe, plus half a leaf of Dominican Piloto'], ['Body', 'Light, per Principle']],
        'Source: Principle Cigars, via our January COTM page.'),
      spec(H, 'bg-black', 'Aviator Series', 'Brindille', 'French for “twig”, after the three slender bamboo poles in the frame of Alberto Santos-Dumont’s Demoiselle airplane. Principle only rolls it every few years.',
        [['Size', 'Corona gorda, 6 x 46'], ['Wrapper', 'Ecuadorian Habano 2000'], ['Binder', 'Ecuadorian Corojo'], ['Filler', 'Dominican and USA']],
        'Source: Principle Cigars, via our January COTM page.'),
      spec(H, 'bg-mint', 'Archive Collection', 'Engagement', 'Wears <b>original 1920s bands</b>, printed about a century ago and kept until this release. Balanced and medium-bodied, with a note of cashew.',
        [['Wrapper', 'Nicaraguan'], ['Binder', 'Nicaraguan'], ['Filler', 'Dominican and Nicaraguan'], ['Made at', 'Casa Carrillo, Dominican Republic']],
        'Source: Principle Cigars, via our January COTM page.'),
      mega(H, 'bg-gold', 'Meet the maker', 170, 'Minutes, give or take: Principle founder <b>Darren Cioffi</b> once kept one small Macanudo lit for <b>2 hours, 50 minutes and 9 seconds</b>, a slow-smoking world record.',
        'Source: Cigar Journal, “Meet Darren Cioffi: World Record Holder for Slow Cigar Smoking”.'),
      tiles(H, 'bg-forest', 'Cigar of the Month Club', 'Members pick up <em>tomorrow.</em>', [
        {b: '5 cigars', s: 'handpicked by Gray every month'},
        {b: '10% off', s: 'all in-store purchases for members'},
        {b: 'Waitlist', s: 'membership is capped; ask to get on the list'}],
        {fine: 'Details on our January COTM page and at the register.'})
    ];
  },

  /* Friday Jan 8: pickup day, and what sold */
  '2027-01-08': function(H, d){
    return [
      opener(H, d, 'Pickup day', 'Cigar of the Month <em>pickup starts today.</em>', 'Members: January is five cigars from Principle. Everyone else: a few more numbers from 2026, and a look back at last January.'),
      tiles(H, 'bg-gold', 'The closest race in the humidor', 'Halftime: <em>10 cigars apart.</em>', [
        {b: '596', s: 'Halftime Maduro sold in 2026', big: 1},
        {b: '586', s: 'Halftime Habano sold in 2026', big: 1}],
        {lead: 'Two wrappers on Karen Berger’s Halftime, and after a whole year only ten cigars between them.', fine: REG + ' All sizes together.'}),
      bars(H, 'bg-forest', 'December’s top five', 'Connecticut <em>took December.</em>', [
        {k: 'Privada Farm Rolled Connecticut', n: 193}, {k: 'Privada Farm Rolled Maduro', n: 176}, {k: 'Privada Farm Rolled Habano', n: 129},
        {k: 'The 3rd Rule', n: 114}, {k: 'Privada Club Cookies', n: 83}],
        {lead: 'The Farm Rolled Connecticut passed its Maduro sibling in the last month of the year.', fine: 'From our register, December 2026. All sizes together.'}),
      bars(H, 'bg-black', 'One year ago this month', 'January 2026 <em>belonged to Halftime.</em>', [
        {k: 'Halftime Maduro', n: 65}, {k: 'Halftime Habano', n: 40}, {k: 'Karen Berger 25th Anniversary', n: 40},
        {k: 'K by Karen Berger Cameroon', n: 29}, {k: 'Karen Berger Mini Cigarillos Habano', n: 29}],
        {lead: 'Last January we sold <b>1,085 cigars</b>, and Karen Berger blends took all five top spots.', fine: 'From our register, January 2026. All sizes together.'}),
      tiles(H, 'bg-mint', 'A deep humidor', 'Plenty to <em>choose from.</em>', [
        {b: '460+', s: 'different cigars sold in 2026, all sizes of a blend counted once', big: 1},
        {b: '50+', s: 'brands and makers', big: 1},
        {b: '2,437', s: 'Privada Farm Rolled, across four wrappers', big: 1}],
        {fine: REG}),
      spec(H, 'bg-forest', 'In this month’s box', 'Accomplice Maduro Nightstick', 'Just brought back after several years away. Earth and dark cocoa, then roasted tobacco, baking spice and ripe fruit. Save it for a long night.',
        [['Size', 'Nightstick, 7 x 58'], ['Binder', 'Nicaraguan'], ['Filler', 'Dominican and Nicaraguan'], ['Made at', 'Casa Carrillo, Dominican Republic']],
        'Source: Principle Cigars, via our January COTM page.'),
      tiles(H, 'bg-black', 'Open late this weekend', 'Stay <em>a while.</em>', [
        {b: '11 AM – 10 PM', s: 'Friday and Saturday'},
        {b: '11 AM – 9 PM', s: 'Monday to Thursday'},
        {b: 'Closed', s: 'Sundays'}],
        {after: 'Friday was our busiest day of the week in 2026. Grab a chair early.'})
    ];
  },

  /* Saturday Jan 9: lounge life */
  '2027-01-09': function(H, d){
    return [
      opener(H, d, 'Lounge life', 'More than <em>a cigar shop.</em>', 'Cards, classes, pipes and a podcast: what happened in the lounge last year, what’s next, and a quick quiz from this week’s slides.'),
      tiles(H, 'bg-gold', 'The lounge in 2026', 'Good company, <em>by the numbers.</em>', [
        {b: '68', s: 'Poker Night buy-ins across 9 nights', big: 1},
        {b: '31', s: 'Palate Clinic seats since the class started in May', big: 1},
        {b: '88', s: 'entries at 10 PA Pipe Club meetings', big: 1}],
        {fine: REG}),
      mega(H, 'bg-forest', 'Saturdays in 2026', 1325, 'Saturday visits last year, about <b>25 every Saturday</b>. Only Friday was busier.', REG),
      tiles(H, 'bg-black', 'Quick quiz from this week', 'How much <em>do you remember?</em>', [
        {b: 'How wide is a 64 ring?', s: 'Exactly one inch. A ring is 1/64 of an inch.'},
        {b: 'Which leaf is strongest?', s: 'Ligero, from the top of the plant.'},
        {b: 'Where does “stogie” come from?', s: 'Conestoga, near Lancaster, PA.'}],
        {fine: 'Sources: Cigar Aficionado; Wikipedia; Online Etymology Dictionary.'}),
      tiles(H, 'bg-mint', 'On air', 'Th3rd Rule <em>Podcast.</em>', [
        {b: 'Recorded here', s: 'right in this lounge'},
        {b: 'Reviews & talk', s: 'cigar reviews, industry talk and lounge stories'}],
        {lead: 'Find it on our website under Podcast.'}),
      events(H, 'bg-forest', 'Next week <em>and beyond.</em>', [
        ['Tue, Jan 12 · 7 PM', 'Poker Night'],
        ['Wed, Jan 13 · 6:30 PM', 'Palate Clinic, Session V'], ['Tue, Jan 19 · 6:30 PM', 'Palate Clinic, repeat sitting'],
        ['Thu, Jan 28 · 7 PM', 'Poker Night'], ['Every Monday · 6:30 PM', 'Movie Night']], 'Poker is a $30 store-credit buy-in. Palate Clinic is $25; sign up at the register.'),
      closer(H, 'Lycoming Cigar Authority · est. 1977', 'New name,<br><em>same corner.</em>', 'Thank you for a great first week of 2027. See you in the lounge.')
    ];
  }
};

function has(day){ return !!DAYS[day || localDay()]; }
function build(H, day){
  day = day || localDay();
  var fn = DAYS[day];
  if (!fn) return [];
  try { return fn(H, day).filter(Boolean); } catch (e) { return []; }
}

window.TTC_WEEK = {has: has, build: build, label: label, localDay: localDay, days: Object.keys(DAYS)};
})();
