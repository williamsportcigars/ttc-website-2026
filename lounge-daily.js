/*
  Lounge Wrapped: daily deep-dive slides, Dec 28 to Dec 31.
  Counts come live from ttc-lounge-stats /lounge-daily (Clover, whole days through yesterday).
  Cigar details come only from VERIFIED below: each entry was checked against the maker's
  own page or a published review, and the source is listed. Anything not here is never stated.
*/
(function(){
var API = 'https://ttc-lounge-stats.williamsportcigars.workers.dev/lounge-daily';

var VERIFIED = {
  'The 3rd Rule': {
    facts: [['Wrapper', 'AJ Fernandez Cameroon'], ['Binder', 'Nicaraguan Oscuro'], ['Filler', 'Double ligero, Estelí'], ['Blender', 'Karen Berger']],
    image: '/third-rule-band.jpg', photo: true,
    src: 'thetobaccocenter.com/third-rule-wholesale'
  },
  'Halftime Maduro': {
    facts: [['Wrapper', 'Ecuadorian Habano Maduro'], ['Binder', 'Indonesian Sumatra'], ['Filler', 'Nicaraguan'], ['Made in', 'Nicaragua']],
    src: 'cigarsdaily.com and bestcigarprices.com product pages'
  },
  'Karen Berger 25th Anniversary by AJ Fernandez': {
    facts: [['Wrapper', 'Connecticut Habano Broadleaf'], ['Binder', 'Mexican San Andrés'], ['Filler', 'Nicaraguan'], ['Rolled at', 'AJ Fernandez’s factory, Nicaragua']],
    src: 'halfwheel.com'
  },
  'Esteban Carreras Cashmere': {
    facts: [['Wrapper', 'Ecuadorian Connecticut Shade'], ['Binder', 'Nicaraguan'], ['Filler', 'Nicaraguan'], ['Rolled at', 'Tabacaleras Carreras, Estelí']],
    src: 'cigars.com review; Klaro Cigars review'
  },
  'Foundation The Tabernacle': {
    facts: [['Wrapper', 'Connecticut Broadleaf'], ['Binder', 'Mexican San Andrés'], ['Filler', 'Honduran & Nicaraguan'], ['Rolled at', 'AJ Fernandez’s factory, Nicaragua']],
    src: 'cigar-coop.com review of The Tabernacle'
  }
};

function localDay(){
  try { return new Intl.DateTimeFormat('en-CA', {timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date()); }
  catch (e) { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
}
var MONL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
var MONS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
// register names as people say them: no sizes, no shouting
function nice(n){
  n = String(n || '').replace(/\s*\(?\b\d{1,2}(\.\d+|\s*\d\s*[\/\\]\s*\d)?\s*[x\u00d7]\s*\d{2}\b\)?/gi, '').replace(/\s{2,}/g, ' ').trim();
  if (n.length > 3 && n === n.toUpperCase()) n = n.toLowerCase().replace(/\b[a-z]/g, function(c){ return c.toUpperCase(); });
  return n;
}
function dLabel(s){ var p = String(s).split('-'); return MONS[+p[1] - 1] + ' ' + (+p[2]); }

function load(year){
  return fetch(API + '?year=' + year + '&v=3').then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(d){ if (!d || !d.lines) throw new Error('bad'); try { localStorage.setItem('ttc_lounge_daily_' + year, JSON.stringify(d)); } catch (e) {} return d; })
    .catch(function(){ var s = null; try { s = localStorage.getItem('ttc_lounge_daily_' + year); } catch (e) {} return s ? JSON.parse(s) : null; });
}

/* ---------- the day's slides ---------- */
function build(D, H, day){
  day = day || localDay();
  var fn = DAYS[day];
  if (!D || !fn) return [];
  var line = {}; D.lines.forEach(function(l){ line[l.line] = l; });
  var ctx = {D: D, H: H, line: line, span: dLabel(D.from) + ' – ' + dLabel(D.through), left: Math.max(1, 32 - +day.slice(8, 10))};
  try { return fn(ctx).filter(Boolean); } catch (e) { return []; }
}

function opener(c, theme, title, lead){
  var H = c.H;
  return {cls: 'bg-black', html: '<div class="rays" style="color:var(--gold)"></div>' + H.leaves('a') +
    '<div class="c"><p class="ribbon rise">' + c.left + ' day' + (c.left === 1 ? '' : 's') + ' left in 2026 · new slides every day</p>' +
    '<p class="kicker rise mintc" style="--d:.1s">Today’s deep dive · ' + theme + '</p>' +
    '<h1 class="title rise" style="--d:.2s;font-size:5.2rem">' + title + '</h1>' +
    '<p class="lead rise" style="--d:.45s">' + lead + '</p></div>'};
}
// The 3rd Rule sold outside the register (ttc-lounge-stats adjustments, e.g. 200 wholesale to other shops in 2026)
function thirdNote(c){
  var t = 'All sizes of a blend together. Boxes and bundles of The 3rd Rule counted as the 20 cigars inside; 1 YR aged boxes as the full box.';
  var a = (c.D.adjustments || []).filter(function(x){ return x.line === 'The 3rd Rule'; })[0];
  return a ? t + ' The 3rd Rule also counts ' + c.H.fmt(a.added) + ' sold outside the register, including 200 to other shops.' : t;
}
function fine(c, extra){ return '<p class="fine rise" style="--d:1.4s">' + c.span + ', from our register.' + (extra ? ' ' + extra : '') + '</p>'; }
function spotlight(c, cls, name, rank, lead){
  var H = c.H, v = VERIFIED[name], l = c.line[name];
  if (!v || !l) return null;
  var img = v.image ? H.pic({image: v.image, photo: v.photo}, 'hero-img') : '';
  return {cls: cls, dur: 1.2, html: H.leaves('b') +
    '<div class="c"><div class="' + (img ? 'split' : '') + '">' + (img ? '<div class="pop" style="--d:.15s">' + img + '</div>' : '') + '<div>' +
    '<span class="rank rise">' + rank + '</span>' +
    '<h2 class="title rise" style="--d:.15s">' + H.esc(name) + '</h2>' +
    '<p class="lead rise" style="--d:.35s">' + lead + '</p>' +
    '<div class="facts">' + v.facts.map(function(p, k){ return '<div style="--d:' + (.6 + k * .15) + 's"><small>' + p[0] + '</small><b>' + H.esc(p[1]) + '</b></div>'; }).join('') + '</div>' +
    '<p class="fine rise" style="--d:1.4s">Blend source: ' + v.src + '. Sales: ' + c.span + '.</p>' +
    '</div></div></div>'};
}

function race(c, tone, kicker, after){
  var H = c.H, a = c.line['The 3rd Rule'], b = c.line['Privada Farm Rolled Maduro'];
  if (!a || !b) return null;
  var lead = a.q >= b.q ? a : b, trail = lead === a ? b : a, gap = lead.q - trail.q;
  return {cls: tone, html: '<div class="rays" style="color:var(--warm-white)"></div>' + H.leaves('c') +
    '<div class="c"><p class="kicker rise">' + kicker + '</p>' +
    '<h2 class="title rise" style="--d:.1s">' + (gap === 0 ? 'Dead <em>even.</em>' : H.esc(lead.line) + ' <em>by ' + H.fmt(gap) + '.</em>') + '</h2>' +
    '<div class="tiles two">' +
      '<div style="--d:.5s"><b>' + H.count(lead.q) + '</b><span>' + H.esc(lead.line) + '</span></div>' +
      '<div style="--d:.8s"><b>' + H.count(trail.q) + '</b><span>' + H.esc(trail.line) + '</span></div></div>' +
    '<p class="lead rise" style="--d:1.1s">' + after + '</p>' +
    fine(c, thirdNote(c)) + '</div>'};
}
function weekSlide(c, tone, closing){
  var H = c.H, D = c.D, wk = D.week.lines.slice(0, 5);
  if (wk.length < 3) return null;
  return {cls: tone, html: H.leaves('b') +
    '<div class="c"><p class="kicker rise">' + dLabel(D.week.from) + ' – ' + dLabel(D.week.to) + '</p><h2 class="title rise" style="--d:.1s">The last <em>seven days.</em></h2>' +
    '<div class="hb" style="color:var(--forest)">' + wk.map(function(w){
      return '<div class="row" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 5rem"><span>' + H.esc(nice(w.k)) + '</span><i data-w="' + (w.n * 100 / wk[0].n) + '"></i><em>' + H.fmt(w.n) + '</em></div>'; }).join('') + '</div>' +
    '<p class="lead rise" style="--d:1.2s">' + closing + '</p></div>'};
}
function listSlide(c, tone, kicker, title, rows, note){
  var H = c.H; if (!rows.length) return null;
  var mx = Math.max.apply(null, rows.map(function(r){ return r.n; }));
  return {cls: tone, html: H.leaves(tone === 'bg-black' ? 'd' : 'b') +
    '<div class="c"><p class="kicker rise' + (tone === 'bg-gold' || tone === 'bg-mint' ? '' : ' mintc') + '">' + kicker + '</p><h2 class="title rise" style="--d:.1s">' + title + '</h2>' +
    '<div class="hb" style="color:' + (tone === 'bg-gold' || tone === 'bg-mint' ? 'var(--forest)' : 'var(--gold)') + '">' + rows.map(function(r){
      return '<div class="row" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) ' + (r.label ? '9rem' : '5rem') + '"><span>' + H.esc(r.k) + '</span><i data-w="' + (r.n * 100 / mx) + '"></i><em>' + (r.label || H.fmt(r.n)) + '</em></div>'; }).join('') + '</div>' +
    fine(c, note) + '</div>'};
}

var DAYS = {
  /* ---- Monday Dec 28: the race for No. 1 ---- */
  '2026-12-28': function(c){
    var H = c.H, S = [], fmt = H.fmt, D = c.D;
    var a = c.line['The 3rd Rule'], b = c.line['Privada Farm Rolled Maduro'];
    S.push(opener(c, 'The race for No. 1', 'Two cigars, <em>one crown.</em>', 'Every day until New Year’s you’ll find a new set of numbers from our register right here. Tonight: who sold the most, and what’s really in the leaf.'));

    if (a && b) {
      var lead = a.q >= b.q ? a : b, trail = lead === a ? b : a, gap = lead.q - trail.q;
      S.push({cls: 'bg-gold', html: '<div class="rays" style="color:var(--warm-white)"></div>' + H.leaves('c') +
        '<div class="c"><p class="kicker rise">The closest race of the year</p>' +
        '<h2 class="title rise" style="--d:.1s">' + (gap === 0 ? 'Dead <em>even.</em>' : '<em>' + fmt(gap) + ' cigar' + (gap === 1 ? '' : 's') + '</em> apart.') + '</h2>' +
        '<div class="tiles two">' +
          '<div style="--d:.5s"><b>' + H.count(lead.q) + '</b><span>' + H.esc(lead.line) + (gap ? ', in the lead' : '') + '</span></div>' +
          '<div style="--d:.8s"><b>' + H.count(trail.q) + '</b><span>' + H.esc(trail.line) + '</span></div></div>' +
        '<p class="lead rise" style="--d:1.1s">Every stick sold before midnight on Dec 31 still counts. Your next one could decide it.</p>' +
        fine(c, thirdNote(c)) + '</div>'});
    }

    var mk = [], mv = [];
    for (var mi = 1; mi <= 12; mi++) { var key = D.year + '-' + ('0' + mi).slice(-2); if (key <= D.through.slice(0, 7)) { mk.push(mi - 1); mv.push(D.months[key] || 0); } }
    var mMax = Math.max.apply(null, mv), mTop = mk[mv.indexOf(mMax)];
    if (mv.length >= 6 && mMax > 0) {
      S.push({cls: 'bg-forest', html: H.leaves('b') +
        '<div class="c"><div class="split r"><div><p class="kicker rise mintc">Cigars sold, month by month</p>' +
        '<h2 class="title rise" style="--d:.1s"><em>' + MONL[mTop] + '</em> was the big one.</h2>' +
        '<p class="lead rise" style="--d:.4s"><b>' + fmt(mMax) + ' cigars</b> left the humidor in ' + MONL[mTop] + ', our biggest month of the year.</p>' +
        fine(c, 'All cigars, boxes counted by the cigars inside.') + '</div>' +
        '<div class="cols m12 rise" style="--d:.3s;color:var(--mint-pale)">' + mv.map(function(n, i){ var hot = mk[i] === mTop;
          return '<div class="' + (hot ? 'hot' : '') + '"><small>' + fmt(n) + '</small><i data-h="' + Math.max(3, n * 100 / mMax) + '"' + (hot ? ' style="background:var(--gold)"' : '') + '></i>' + MONS[mk[i]].charAt(0) + '</div>'; }).join('') +
        '</div></div></div>'});
    }

    if (a) {
      var mostReach = D.lines.slice().sort(function(x, y){ return y.buyers - x.buyers; })[0];
      var reach = mostReach && mostReach.line === 'The 3rd Rule';
      S.push(spotlight(c, 'bg-mint', 'The 3rd Rule', 'Our own blend',
        '<b>' + fmt(a.buyers) + ' customers on our books</b> took one home this year' + (reach ? ', more than any other cigar in the shop.' : '.')));
    }

    var fr = ['Maduro', 'Habano', 'Connecticut', 'Sumatra'].map(function(w){ var l = c.line['Privada Farm Rolled ' + w]; return {k: w, n: l ? l.q : 0}; }).filter(function(x){ return x.n > 0; });
    if (fr.length >= 2) {
      var frT = fr.reduce(function(s, x){ return s + x.n; }, 0), frM = Math.max.apply(null, fr.map(function(x){ return x.n; }));
      S.push({cls: 'bg-black', html: H.leaves('d') +
        '<div class="c"><p class="kicker rise mintc">Privada Farm Rolled</p><h2 class="title rise" style="--d:.1s">No band. <em>' + fmt(frT) + ' sold.</em></h2>' +
        '<p class="lead rise" style="--d:.3s">Privada Cigar Club ships these unbanded, rolled fresh by factory rollers. Here’s how they went, by the wrapper on our register:</p>' +
        '<div class="hb" style="color:var(--gold)">' + fr.map(function(x){
          return '<div class="row"><span>' + x.k + '</span><i data-w="' + (x.n * 100 / frM) + '"></i><em>' + fmt(x.n) + '</em></div>'; }).join('') + '</div>' +
        fine(c, 'Privada does not name the factory. Source: privadacigarclub.com.') + '</div>'});
    }

    var kb = (D.houses.filter(function(h){ return h.k === 'Karen Berger'; })[0] || {}).n;
    if (kb && D.houses[0] && D.houses[0].k === 'Karen Berger') {
      var kbLines = D.lines.filter(function(l){ return l.house === 'Karen Berger'; });
      S.push({cls: 'bg-gold', html: H.leaves('c') +
        '<div class="c"><p class="kicker rise">House of the year</p><h2 class="title rise big" style="--d:.1s"><em>Karen Berger.</em></h2>' +
        '<div class="tiles">' +
          '<div style="--d:.4s"><b>' + H.count(kb) + '</b><span>of her cigars sold this year, more than any other house</span></div>' +
          '<div style="--d:.7s"><b class="sm">' + H.esc(kbLines[0].line) + '</b><span>her best seller here, ' + fmt(kbLines[0].q) + ' sold</span></div>' +
          '<div style="--d:1s"><b class="sm">Don Kiki</b><span>the line she created with her husband, Don Kiki</span></div></div>' +
        '<p class="lead rise" style="--d:1s">She runs her own factory, Tabacalera Estelí, in Nicaragua, and she blended our own 3rd Rule.</p>' +
        fine(c, 'Halftime, K, Kfire, Overtime, Ixtelli, Don Kiki and more; The 3rd Rule counted on its own. Sources: Tobacco Business magazine; Neptune Cigar.') + '</div>'});
    }

    S.push({cls: 'bg-black', html: '<div class="rays" style="color:var(--mint)"></div>' + H.leaves('a') +
      '<div class="c"><p class="kicker rise mintc">Read the wrapper twice</p><h2 class="title rise" style="--d:.1s">Connecticut doesn’t <em>always mean mild.</em></h2>' +
      '<div class="tiles two">' +
        '<div style="--d:.5s"><b class="sm gold">Connecticut Shade</b><span>Grown under cloth tents in the Connecticut River Valley. Usually a light, mellow wrapper.</span></div>' +
        '<div style="--d:.8s"><b class="sm gold">Connecticut Broadleaf</b><span>Grown in full sun. A dark, oily leaf with bold flavor, often used for maduro wrappers.</span></div></div>' +
      '<p class="fine rise" style="--d:1.3s">Sources: Wikipedia, “Connecticut shade tobacco”; Famous Smoke Shop, “Connecticut Shade vs. Broadleaf”.</p></div>'});

    var tab = c.line['Foundation The Tabernacle'];
    if (tab) S.push(spotlight(c, 'bg-forest', 'Foundation The Tabernacle', 'Broadleaf done right',
      '<b>' + fmt(tab.q) + ' sold</b> this year. Its wrapper is Connecticut Broadleaf, so expect dark and bold, not mild.'));

    var wk = D.week.lines.slice(0, 5);
    if (wk.length >= 3) {
      S.push({cls: 'bg-mint', html: H.leaves('b') +
        '<div class="c"><p class="kicker rise">' + dLabel(D.week.from) + ' – ' + dLabel(D.week.to) + '</p><h2 class="title rise" style="--d:.1s">What went out <em>this week.</em></h2>' +
        '<div class="hb" style="color:var(--forest)">' + wk.map(function(w){
          return '<div class="row" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 5rem"><span>' + H.esc(nice(w.k)) + '</span><i data-w="' + (w.n * 100 / wk[0].n) + '"></i><em>' + fmt(w.n) + '</em></div>'; }).join('') + '</div>' +
        '<p class="lead rise" style="--d:1.2s">Back tomorrow with a new set.</p></div>'});
    }
    return S;
  },

  /* ---- Tuesday Dec 29: what the wrapper name really means ---- */
  '2026-12-29': function(c){
    var H = c.H, S = [], fmt = H.fmt;
    S.push(opener(c, 'Wrappers, decoded', 'What the label <em>really means.</em>', 'Maduro, Habano, Connecticut, San Andrés: the words on the band tell you more than color. Tonight, what they mean, and what’s really inside some of your favorites.'));
    S.push(race(c, 'bg-gold', 'The race for No. 1, day two', 'Three nights left to settle it.'));
    S.push({cls: 'bg-black', html: '<div class="rays" style="color:var(--mint)"></div>' + H.leaves('a') +
      '<div class="c"><p class="kicker rise mintc">Wrapper words, decoded</p><h2 class="title rise" style="--d:.1s">Four words, <em>four stories.</em></h2>' +
      '<div class="tiles two">' +
        '<div style="--d:.5s"><b class="sm gold">Maduro</b><span>A fermentation process, not a seed or a country. Maduro leaf comes from many places.</span></div>' +
        '<div style="--d:.7s"><b class="sm gold">Habano</b><span>Cuban-seed tobacco, now also grown outside Cuba, in places like Ecuador.</span></div>' +
        '<div style="--d:.9s"><b class="sm gold">Cameroon</b><span>Grown in Cameroon and the Central African Republic. A light to medium brown leaf.</span></div>' +
        '<div style="--d:1.1s"><b class="sm gold">Sumatra</b><span>Named for the Indonesian island, but the best-known Sumatra wrappers grow in Ecuador.</span></div></div>' +
      '<p class="fine rise" style="--d:1.5s">Source: Holt’s Clubhouse, “Guide to Cigar Wrappers & Colors”.</p></div>'});
    var hm = c.line['Halftime Maduro'];
    if (hm) S.push(spotlight(c, 'bg-forest', 'Halftime Maduro', 'Three countries, one cigar',
      '<b>' + fmt(hm.q) + ' sold</b> this year. Leaf from Ecuador, Indonesia and Nicaragua in one short, fat smoke.'));
    var kb = c.line['Karen Berger 25th Anniversary by AJ Fernandez'];
    if (kb) S.push(spotlight(c, 'bg-mint', 'Karen Berger 25th Anniversary by AJ Fernandez', 'Two legends, one blend',
      '<b>' + fmt(kb.q) + ' sold</b> this year. Karen Berger’s blend made with AJ Fernandez, rolled at his factory in a Connecticut Habano Broadleaf wrapper.'));
    var cm = c.line['Esteban Carreras Cashmere'];
    if (cm) S.push(spotlight(c, 'bg-black', 'Esteban Carreras Cashmere', 'A true Connecticut Shade',
      '<b>' + fmt(cm.q) + ' sold</b> this year. This one really does wear shade-grown Connecticut leaf, grown in Ecuador.'));
    S.push({cls: 'bg-gold', html: H.leaves('c') +
      '<div class="c"><p class="kicker rise">Mexico’s secret ingredient</p><h2 class="title rise" style="--d:.1s">San Andrés, <em>under the wrapper.</em></h2>' +
      '<p class="lead rise" style="--d:.3s">San Andrés leaf grows in the volcanic soil of Veracruz, Mexico, and is known for big, rich flavor. You don’t always see it: it’s the <b>binder</b> inside two of this year’s favorites.</p>' +
      '<div class="tiles two">' +
        '<div style="--d:.6s"><b class="sm">The Tabernacle</b><span>' + (c.line['Foundation The Tabernacle'] ? fmt(c.line['Foundation The Tabernacle'].q) + ' sold this year' : 'Foundation Cigar Co.') + '</span></div>' +
        '<div style="--d:.8s"><b class="sm">Karen Berger 25th Anniversary</b><span>' + (kb ? fmt(kb.q) + ' sold this year' : 'by AJ Fernandez') + '</span></div></div>' +
      '<p class="fine rise" style="--d:1.3s">Sources: Holt’s Clubhouse; cigar-coop.com; halfwheel.com. Sales from our register.</p></div>'});
    S.push(weekSlide(c, 'bg-mint', 'Back tomorrow: the cigar of every month.'));
    return S;
  },

  /* ---- Wednesday Dec 30: the cigar of every month ---- */
  '2026-12-30': function(c){
    var H = c.H, S = [], fmt = H.fmt, D = c.D, last = D.through.slice(0, 7);
    S.push(opener(c, 'Month by month', 'The cigar <em>of every month.</em>', 'Tonight: the cigar that topped our register in each month of 2026, from January to now.'));
    S.push(race(c, 'bg-gold', 'The race for No. 1, day three', 'Two nights left. Every stick counts.'));
    var Q = [['bg-forest', 'Winter', [1, 2, 3]], ['bg-black', 'Spring', [4, 5, 6]], ['bg-mint', 'Summer', [7, 8, 9]], ['bg-forest', 'Fall', [10, 11, 12]]];
    Q.forEach(function(q){
      var rows = q[2].map(function(m){ var key = D.year + '-' + ('0' + m).slice(-2), t = (D.monthTop[key] || [])[0];
        return t && key <= last ? {k: MONL[m - 1] + (key === last ? ' (so far)' : '') + ': ' + nice(t.k), n: t.n} : null; }).filter(Boolean);
      if (!rows.length) return;
      S.push(listSlide(c, q[0], 'Cigar of the month · ' + q[1], MONL[q[2][0] - 1] + ' to <em>' + MONL[q[2][2] - 1] + '.</em>', rows, 'Number sold that month, all sizes together.'));
    });
    var every = D.lines.filter(function(l){ var n = 0; for (var m = 1; m <= 12; m++) { var key = D.year + '-' + ('0' + m).slice(-2); if (key <= last && l.months[key]) n++; } return n === +last.slice(5, 7); });
    var e25 = every.filter(function(l){ return l.line === 'Karen Berger 25th Anniversary by AJ Fernandez'; })[0];
    if (e25) S.push(spotlight(c, 'bg-gold', 'Karen Berger 25th Anniversary by AJ Fernandez', 'Sold every single month',
      'Never a month off: <b>' + fmt(e25.q) + ' sold</b>, in every month from January to December.'));
    S.push(weekSlide(c, 'bg-mint', 'Back tomorrow for the last word on 2026.'));
    return S;
  },

  /* ---- Thursday Dec 31: last call ---- */
  '2026-12-31': function(c){
    var H = c.H, S = [], fmt = H.fmt, D = c.D;
    S.push(opener(c, 'Last call', 'The last word <em>on 2026.</em>', 'Final numbers before midnight: the cigars that brought the most of you back, the race for No. 1, and one last thank-you.'));
    S.push(race(c, 'bg-gold', 'The race for No. 1, final night', 'Tonight’s sales settle it.'));
    var reach = D.lines.slice().sort(function(a, b){ return b.buyers - a.buyers; }).slice(0, 5).map(function(l){ return {k: l.line, n: l.buyers}; });
    S.push(listSlide(c, 'bg-forest', 'Most customers', 'The cigars <em>the most of you</em> bought.', reach, 'Customers on our books who bought each one at least once.'));
    var loyal = D.lines.slice().sort(function(a, b){ return b.repeat - a.repeat; }).slice(0, 5).map(function(l){ return {k: l.line, n: l.repeat}; });
    S.push(listSlide(c, 'bg-black', 'Most loyal following', 'The ones you <em>kept coming back</em> for.', loyal, 'Customers on our books who bought each one on 3 or more visits.'));
    var best = null;
    Object.keys(D.monthTop || {}).forEach(function(m){ var t = D.monthTop[m][0]; if (t && (!best || t.n > best.n)) best = {k: t.k, n: t.n, m: m}; });
    if (best) S.push({cls: 'bg-forest', html: '<div class="rays" style="color:var(--gold)"></div>' + H.leaves('b') +
      '<div class="c center"><p class="kicker rise mintc">Biggest month for one cigar</p>' +
      '<div class="mega pop" style="--d:.2s;color:var(--gold)">' + H.count(best.n) + '</div>' +
      '<p class="lead rise" style="--d:.6s;margin-left:auto;margin-right:auto"><b>' + H.esc(nice(best.k)) + '</b> in ' + MONL[+best.m.slice(5, 7) - 1] + ': more of one cigar in one month than anything else all year.</p>' +
      fine(c, 'All sizes together; boxes counted by the cigars inside.') + '</div>'});
    var mk = Object.keys(D.months).sort(function(a, b){ return D.months[b] - D.months[a]; })[0];
    var kbH = (D.houses.filter(function(h){ return h.k === 'Karen Berger'; })[0] || {}).n;
    S.push({cls: 'bg-mint', html: H.leaves('b') +
      '<div class="c"><p class="kicker rise">2026 in three numbers</p><h2 class="title rise" style="--d:.1s">One <em>big year.</em></h2>' +
      '<div class="tiles">' +
        '<div style="--d:.4s"><b>' + H.count(D.total) + '</b><span>cigars out the door</span></div>' +
        '<div style="--d:.6s"><b class="sm">' + MONL[+mk.slice(5, 7) - 1] + '</b><span>our biggest month, ' + fmt(D.months[mk]) + ' cigars</span></div>' +
        (kbH && D.houses[0].k === 'Karen Berger' ? '<div style="--d:.8s"><b>' + H.count(kbH) + '</b><span>Karen Berger cigars, our top house</span></div>' : '') + '</div>' +
      fine(c, 'Boxes counted by the cigars inside.') + '</div>'});
    S.push(weekSlide(c, 'bg-gold', 'Thank you for every one of them.'));
    S.push({cls: 'bg-black', dur: 1.2, html: '<div class="rays" style="color:var(--gold)"></div>' + H.leaves('a') +
      '<div class="c center"><p class="ribbon rise">Est. 1977 · Tabacarius qui curat</p>' +
      '<h2 class="title rise big" style="--d:.15s">Happy New Year,<br><em>Williamsport.</em></h2>' +
      '<p class="lead rise" style="--d:.45s;margin-left:auto;margin-right:auto">Thank you for a great 2026 in the lounge. See you next year.</p></div>'});
    return S;
  }
};

window.TTC_DAILY = {load: load, build: build, localDay: localDay, VERIFIED: VERIFIED};
})();
