// The stage runtime (drawn in the #269 prototype, carried whole by #274): scales the 1280 × 720 slides to the window,
// moves the deck by keyboard, reveals steps, opens the overview and the presenter notes,
// and shows the chart tooltip. No dependency. Rewritten small from the old skill's runtime
// (compiler/stage.html) -- same keys, same rule that a slide behind is shown whole.
// Every command here is driven by script in the maintainer's suite since #277, which also
// made the overview fit the window in both directions. #283 gave a slide built by steps
// its beat dots, the mark the focus entrance dims by, and deck.beat() for the render check.
// Since the review of #271 one table holds the keys and the key list painted from them, in
// the deck's language, and a click only advances. #320 made the overview answer the keys the
// list names, put the panels away while it is open, and keep the beat on the slide it leaves on.
(function () {
  var stage = document.querySelector('.stage');
  var slides = [].slice.call(stage.querySelectorAll(':scope > .slide'));
  var notes = document.querySelector('.stage-notes');
  var help = document.querySelector('.stage-help');
  var tip = document.querySelector('.stage-tip');
  var here = 0, step = 0, overview = false, focus = 0;

  // ?still freezes entrance motion and reveals every step: it is how the render check
  // photographs a slide in its final state.
  if (/[?&]still\b/.test(location.search)) stage.classList.add('is-still');
  function frozen() { return stage.classList.contains('is-still'); }

  var steps = slides.map(function (slide) {
    var top = 0;
    [].forEach.call(slide.querySelectorAll('[data-step]'), function (el) {
      top = Math.max(top, Number(el.getAttribute('data-step')) || 1);
    });
    return top;
  });

  // The beat indicator (#283): beside the counter of a slide built by steps, one dot per
  // advance, lit up to the beat on screen. It holds no text, so the counter reads the same.
  var dots = slides.map(function (slide, i) {
    var counter = slide.querySelector('.head > :last-child');
    if (!steps[i] || !counter) return null;
    var row = document.createElement('span');
    row.className = 'stage-beats';
    row.setAttribute('aria-hidden', 'true');
    for (var k = 0; k < steps[i]; k++) row.appendChild(document.createElement('i'));
    counter.appendChild(row);
    return row;
  });

  function fit() {
    if (overview) return layoutOverview();
    stage.style.setProperty('--scale', String(Math.min(innerWidth / 1280, innerHeight / 720)));
  }

  // A slide behind is whole, the one in front shows up to its beat, one ahead waits at beat
  // zero. On the slide in front a block whose beat has passed is marked .is-said: the focus
  // entrance dims it.
  function paintSteps() {
    slides.forEach(function (slide, i) {
      var upto = i < here ? Infinity : (i === here ? step : 0);
      [].forEach.call(slide.querySelectorAll('[data-step]'), function (el) {
        var beat = Number(el.getAttribute('data-step')) || 1;
        el.classList.toggle('is-on', beat <= upto);
        el.classList.toggle('is-said', i === here && beat < step);
      });
      if (dots[i]) [].forEach.call(dots[i].children, function (dot, k) { dot.classList.toggle('is-on', k < Math.min(upto, steps[i])); });
    });
  }

  function paintNotes() {
    [].forEach.call(notes.querySelectorAll('[data-note-for]'), function (el) {
      el.hidden = Number(el.getAttribute('data-note-for')) !== here + 1;
    });
  }

  // The frozen stage shows every slide at its last beat, whatever beat is asked.
  function show(n, atStep) {
    here = Math.max(0, Math.min(slides.length - 1, n));
    step = frozen() ? steps[here] : Math.max(0, Math.min(steps[here], atStep || 0));
    slides.forEach(function (slide, i) { slide.classList.toggle('is-current', i === here); });
    paintSteps();
    paintNotes();
    tip.hidden = true;
    try { history.replaceState(null, '', location.search + '#' + (here + 1)); } catch (e) { /* file:// in some shells */ }
  }

  // One beat of the slide in front, honoured even on the frozen stage: how the render check
  // photographs a slide built by steps at beat zero (#283).
  function beat(s) {
    step = Math.max(0, Math.min(steps[here], s || 0));
    paintSteps();
  }

  function next() {
    if (step < steps[here]) show(here, step + 1);
    else if (here < slides.length - 1) show(here + 1, 0);
  }

  // A slide reached from the one after it is whole: it arrives at its last beat.
  function prev() {
    if (step > 0 && !frozen()) show(here, step - 1);
    else if (here > 0) show(here - 1, steps[here - 1]);
  }

  // The overview shows every slide whole inside the window (#277): of every column count,
  // the one whose tile is largest while the rows still fit the height, the grid centred.
  function layoutOverview() {
    var gap = 18, best = null;
    for (var c = 1; c <= slides.length; c++) {
      var r = Math.ceil(slides.length / c);
      var w = Math.min((innerWidth - gap * (c + 1)) / c, (innerHeight - gap * (r + 1)) / r * 1280 / 720);
      if (!best || w > best.tile) best = { cols: c, rows: r, tile: w };
    }
    var cols = best.cols, tile = best.tile, scale = tile / 1280, high = 720 * scale;
    var left = (innerWidth - cols * tile - gap * (cols - 1)) / 2;
    var top = (innerHeight - best.rows * high - gap * (best.rows - 1)) / 2;
    slides.forEach(function (slide, i) {
      var x = left + (i % cols) * (tile + gap);
      var y = top + Math.floor(i / cols) * (high + gap);
      slide.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
      slide.classList.toggle('is-focus', i === focus);
    });
    return cols;
  }

  // The panels sit on the screen's edge, not on a tile, so the overview puts them away when
  // it opens (the notes would cover the last rows of the grid) and gives them back as they
  // were when it leaves, the notes saying the slide it leaves on (#320). A list opened inside
  // the overview does not outlive it.
  var aside = { notes: true, help: true };

  // Leaving by a jump to another slide shows that slide at its start; leaving on the slide
  // already in front -- Esc, o, Enter or a click on its own tile -- keeps the beat it was at.
  function setOverview(on, jumpTo) {
    overview = on;
    stage.classList.toggle('is-overview', on);
    if (on) {
      focus = here;
      aside = { notes: notes.hidden, help: help.hidden };
      notes.hidden = true;
      help.hidden = true;
      layoutOverview();
      return;
    }
    notes.hidden = aside.notes;
    help.hidden = aside.help;
    slides.forEach(function (slide) { slide.style.transform = ''; slide.classList.remove('is-focus'); });
    fit();
    var to = typeof jumpTo === 'number' ? jumpTo : here;
    show(to, to === here ? step : 0);
  }

  // Home and End: a jump to the slide already in front leaves its beat alone (#320).
  function jump(n) { show(n, n === here ? step : 0); }

  function toggle(panel) { panel.hidden = !panel.hidden; }

  function toggleHelp() { toggle(help); }
  function fullScreen() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }

  // The keys, and the key list painted from them: one table, so the list can neither name
  // a key the stage ignores nor leave out one it answers. The list is deck text, written in
  // the deck's language -- the lang the assembler puts on the stage: Portuguese for pt,
  // English for any other. Two lines hold no key of the table: the click, and the overview's
  // own (the arrows, Enter and Esc are the handler's, below); both move the deck, so both are listed.
  // A line marked overview still answers while the overview is open.
  // Backspace is spelled out: the embedded Paper Mono has the sideways arrows, not ⌫.
  var KEYS = [
    { keys: { ArrowRight: next, ArrowDown: next, ' ': next, PageDown: next },
      pt: ['→ ↓ espaço PgDn', 'avança'], en: ['→ ↓ space PgDn', 'next'] },
    { keys: { ArrowLeft: prev, ArrowUp: prev, Backspace: prev, PageUp: prev },
      pt: ['← ↑ Backspace PgUp', 'volta'], en: ['← ↑ Backspace PgUp', 'back'] },
    { keys: {}, pt: ['clique', 'avança'], en: ['click', 'next'] },
    { keys: { Home: function () { jump(0); }, End: function () { jump(slides.length - 1); } },
      pt: ['início fim', 'primeiro e último'], en: ['Home End', 'first and last'] },
    { keys: { o: function () { setOverview(true); } }, pt: ['o', 'visão geral'], en: ['o', 'overview'] },
    { keys: {}, pt: ['← → ↑ ↓ enter esc', 'na visão geral: escolhe, vai, sai'], en: ['← → ↑ ↓ Enter Esc', 'in the overview: pick, go, leave'] },
    { keys: { n: function () { toggle(notes); } }, pt: ['n', 'notas de quem apresenta'], en: ['n', 'speaker notes'] },
    { keys: { f: fullScreen }, overview: true, pt: ['f', 'tela cheia'], en: ['f', 'full screen'] },
    { keys: { '?': toggleHelp, h: toggleHelp }, overview: true, pt: ['? h', 'esta lista'], en: ['? h', 'this list'] },
    { keys: { Escape: function () { notes.hidden = true; help.hidden = true; } },
      pt: ['esc', 'fecha notas e lista'], en: ['Esc', 'closes notes and list'] },
  ];
  var language = /^pt(?![a-z0-9])/i.test(stage.getAttribute('lang') || document.documentElement.lang || 'pt') ? 'pt' : 'en';
  var column = Math.max.apply(null, KEYS.map(function (entry) { return entry[language][0].length; })) + 3;
  help.textContent = KEYS.map(function (entry) {
    var line = entry[language];
    return line[0] + new Array(column - line[0].length + 1).join(' ') + line[1];
  }).join('\n');

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (overview) {
      // In the overview the keys move the focus, not the deck; Enter and Esc leave. The only
      // lines of the table that still answer are the ones marked overview: ? h and f.
      var cols = layoutOverview();
      var moves = {
        ArrowRight: focus + 1, ArrowLeft: focus - 1, ArrowDown: focus + cols, ArrowUp: focus - cols,
        PageDown: focus + cols, PageUp: focus - cols, Home: 0, End: slides.length - 1,
      };
      if (Object.prototype.hasOwnProperty.call(moves, k)) {
        focus = Math.max(0, Math.min(slides.length - 1, moves[k]));
        layoutOverview();
        return e.preventDefault();
      }
      if (k === 'Enter' || k === ' ') return setOverview(false, focus), e.preventDefault();
      if (k === 'Escape' || k === 'o') return setOverview(false), e.preventDefault();
    }
    for (var i = 0; i < KEYS.length; i++) {
      if (overview && !KEYS[i].overview) continue;
      if (Object.prototype.hasOwnProperty.call(KEYS[i].keys, k)) { KEYS[i].keys[k](); return e.preventDefault(); }
    }
  });

  // A click moves the deck on, as a clicker's button does, wherever it lands on the slide.
  // It also gives the page keyboard focus when it is shown inside a frame.
  stage.addEventListener('click', function (e) {
    if (overview) {
      var slide = e.target.closest('.slide');
      if (slide) setOverview(false, slides.indexOf(slide));
      return;
    }
    if (String(getSelection())) return;
    next();
  });

  // The tooltip follows the mouse over a chart mark (#281): the label, the value and one
  // line of context the designer wrote on the mark, one line each. A pointer that cannot
  // hover gets none. A parked cursor disappears, and .is-idle lets go of every highlight
  // kit.css raises under the mouse.
  var idle;
  var hovers = window.matchMedia ? matchMedia('(hover: hover)') : { matches: true };
  document.addEventListener('mousemove', function (e) {
    stage.classList.remove('is-idle');
    clearTimeout(idle);
    idle = setTimeout(function () { stage.classList.add('is-idle'); tip.hidden = true; }, 2500);
    var mark = e.target.closest && e.target.closest('[data-tip]');
    if (!mark || overview || !hovers.matches) { tip.hidden = true; return; }
    tip.innerHTML = '';
    [['data-tip-label', 'stage-tip-label'], ['data-tip', 'stage-tip-value'], ['data-tip-context', 'stage-tip-context']].forEach(function (line) {
      var text = mark.getAttribute(line[0]);
      if (!text) return;
      var el = document.createElement('span');
      el.className = line[1];
      el.textContent = text;
      tip.appendChild(el);
    });
    tip.hidden = false;
    var box = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(innerWidth - box.width - 8, e.clientX + 14)) + 'px';
    tip.style.top = Math.max(8, e.clientY - box.height - 14) + 'px';
  });

  addEventListener('resize', fit);
  addEventListener('hashchange', function () { var n = parseInt(location.hash.slice(1), 10); if (n && n - 1 !== here) show(n - 1, 0); });
  window.deck = { show: show, beat: beat, count: slides.length, steps: steps, at: function () { return here; } };
  fit();
  show((parseInt(location.hash.slice(1), 10) || 1) - 1, 0);
})();
