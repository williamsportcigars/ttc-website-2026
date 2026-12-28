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
  return fetch(API + '?year=' + year).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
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
        fine(c, 'All sizes of a blend together. Boxes and bundles of The 3rd Rule counted as the 20 cigars inside.') + '</div>'});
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
  }
};

window.TTC_DAILY = {load: load, build: build, localDay: localDay, VERIFIED: VERIFIED};
})();
