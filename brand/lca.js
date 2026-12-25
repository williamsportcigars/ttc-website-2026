/* Lycoming Cigar Authority — shared 21+ age gate for product pages.
   Include with <script src="/brand/lca.js" data-age-gate></script>.
   Uses the same session key as the home page and shop gate, so a visitor
   who confirmed once this session is not asked again on another page. */
(function () {
  var me = document.currentScript;
  if (!me || !me.hasAttribute('data-age-gate')) return;
  var KEY = 'ttc-age-verified';
  try { if (sessionStorage.getItem(KEY) === 'yes') return; } catch (e) {}

  function show() {
    if (document.getElementById('lca-age-gate')) return;
    var gate = document.createElement('div');
    gate.id = 'lca-age-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'lca-gate-title');
    gate.innerHTML =
      '<div class="lca-gate-box">' +
      '<img src="/brand/lca-logo-sm.webp" alt="Lycoming Cigar Authority">' +
      '<h2 id="lca-gate-title">You must be 21 or older.</h2>' +
      '<p>We sell tobacco products to adults only. By entering, you confirm you are 21 years of age or older.</p>' +
      '<div class="lca-gate-btns">' +
      '<button type="button" class="lca-yes">Yes, I am 21+</button>' +
      '<button type="button" class="lca-no">No, take me back</button>' +
      '</div>' +
      '<small>Lycoming Cigar Authority · 21 W Church St, Williamsport, PA · Tobacco products are for adults 21+ only.</small>' +
      '</div>';
    document.body.appendChild(gate);
    document.documentElement.style.overflow = 'hidden';
    gate.querySelector('.lca-yes').addEventListener('click', function () {
      try { sessionStorage.setItem(KEY, 'yes'); } catch (e) {}
      gate.remove();
      document.documentElement.style.overflow = '';
    });
    gate.querySelector('.lca-no').addEventListener('click', function () {
      window.location.href = 'https://www.google.com';
    });
    gate.querySelector('.lca-yes').focus();
  }
  if (document.body) show();
  else document.addEventListener('DOMContentLoaded', show);
})();
