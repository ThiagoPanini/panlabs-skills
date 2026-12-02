// The proof of check-stage (#277): every step of the drive goes red when the behaviour it
// drives is switched off in the stage. Each plant edits one line of a scratch copy of the
// skill -- kit/stage.js or kit/stage.css, never the real one -- and check-stage drives
// that copy's single file, the step under proof alone (--only), and must say how to put
// the behaviour back. The green half runs once, every step, on the real skill.
//
// The plants, one per behaviour the ticket names:
//   keys        → no longer advances
//   click       a click on the slide no longer advances; one on its left quarter goes back
//   notes       n no longer opens the presenter notes
//   overview    the tiles are sized by the width alone, as before #277, and the last row
//               falls off a 16:9 window; (#320) End, Home, PgDn and PgUp no longer move the
//               focus, ? h and f no longer answer inside it, the notes and the list stay
//               on the grid, and they are not given back when it leaves
//   help        ? and h no longer open the key list; the list leaves PageUp out; it stays
//               in Portuguese in a deck declared in English (--lang en), and the page
//               keeps pt-BR there; (#320) the list leaves out the overview's line, Enter
//   fullscreen  f no longer asks for full screen
//   still       ?still no longer freezes the stage
//   scale       fit() no longer scales: the slide stays 1280 x 720 in any window
//   print       the print rules are gone: the deck prints as the one slide in front
// and, for the mouse (#281), plants in kit/kit.css too:
//   hover       the rule of each piece retired in turn -- card, node, row, chart mark,
//               and the accent block, as the draft of the kit left it, and the decision's
//               diamond, as #281 left it; the card's border
//               lit under the mouse; the rows beside the one under the mouse dimmed
//   tooltip     the tooltip loses its line of context
//   touch       the hover rules no longer ask for a pointer that hovers; the tooltip
//               opens for one that cannot
//   idle        a parked cursor leaves the card raised; the stage no longer parks it
//   reduced     reduced motion no longer stops the highlight transition
// and, for the steps (#283):
//   beats       the counter carries no beat dots; ← leaves the slide instead of taking
//               a beat back; a slide reached from the one after it arrives at beat zero;
//               (#320) leaving the overview on the slide in front zeroes its beat
//   entrances   light waits hidden, like surge; focus no longer dims what was said
//   beatHover   the beat's transition takes the hover's away, as the draft of the kit
//               left it
//   beatReduced reduced motion no longer stops the beat
const fs = require('fs');
const path = require('path');
const { proofCase, conclude, SKILL, SMOKE } = require('./proof_driver.cjs');

const ruler = path.join(__dirname, 'check-stage.cjs');
const JS = 'kit/stage.js';
const CSS = 'kit/stage.css';
const KIT = 'kit/kit.css';

const PLANTS = [
  { step: 'keys', file: JS, defect: '→ no longer advances',
    from: 'keys: { ArrowRight: next, ArrowDown: next', to: 'keys: { ArrowDown: next',
    fix: /make → advance in the keydown handler of kit\/stage\.js/ },
  { step: 'click', file: JS, defect: 'a click on the slide no longer advances',
    from: 'if (String(getSelection())) return;\n    next();', to: 'if (String(getSelection())) return;',
    fix: /make a click on the stage call next\(\)/ },
  { step: 'notes', file: JS, defect: 'n no longer opens the presenter notes',
    from: 'keys: { n: function () { toggle(notes); } }', to: 'keys: {}',
    fix: /make n toggle \.stage-notes/ },
  { step: 'overview', file: JS, defect: 'the overview sizes its tiles by the width alone and its last row falls off a 16:9 window',
    from: 'var w = Math.min((innerWidth - gap * (c + 1)) / c, (innerHeight - gap * (r + 1)) / r * 1280 / 720);',
    to: 'var w = (innerWidth - gap * (c + 1)) / c;',
    fix: /layoutOverview\(\) pick the columns so every tile fits the window/ },
  { step: 'help', file: JS, defect: '? and h no longer open the key list',
    from: "keys: { '?': toggleHelp, h: toggleHelp }", to: 'keys: {}',
    fix: /make \? and h toggle \.stage-help/ },
  { step: 'fullscreen', file: JS, defect: 'f no longer asks for full screen',
    from: 'keys: { f: fullScreen }', to: "keys: { 'planted-off': fullScreen }",
    fix: /make f call document\.documentElement\.requestFullscreen\(\)/ },
  { step: 'still', file: JS, defect: '?still no longer freezes the stage',
    from: "if (/[?&]still\\b/.test(location.search)) stage.classList.add('is-still');", to: '',
    fix: /make \?still in kit\/stage\.js mark the stage \.is-still/ },
  { step: 'scale', file: JS, defect: 'fit() no longer scales the slide to the window',
    from: "stage.style.setProperty('--scale', String(Math.min(innerWidth / 1280, innerHeight / 720)));",
    to: "stage.style.setProperty('--scale', '1');",
    fix: /make fit\(\) in kit\/stage\.js set --scale to min\(innerWidth \/ 1280, innerHeight \/ 720\)/ },
  { step: 'print', file: CSS, defect: 'the print rules are gone',
    from: '@media print {', to: '@media not all {',
    fix: /an @media print that shows every slide unscaled/ },
  { step: 'hover', file: KIT, defect: 'the card no longer reacts to the mouse',
    from: '.card:not(.is-accent):hover {', to: '.retired-card:hover {',
    fix: /the rule \.card:not\(\.is-accent\):hover \{ background: var\(--surface-up\); \}/ },
  { step: 'hover', file: KIT, defect: 'the diagram node no longer reacts to the mouse',
    from: '.node:not(.is-accent):not(.decision):hover {', to: '.retired-node:hover {',
    fix: /the rule \.node:not\(\.is-accent\):not\(\.decision\):hover \{ background: var\(--surface-up\); \}/ },
  { step: 'hover', file: KIT, defect: 'the row no longer reacts to the mouse',
    from: '.rows > :hover {', to: '.retired-rows > :hover {',
    fix: /the rule \.rows > :hover \{ background: var\(--surface-up\); \}/ },
  { step: 'hover', file: KIT, defect: 'the chart mark no longer reacts to the mouse',
    from: '.chart [data-tip]:hover {', to: '.chart .retired-mark:hover {',
    fix: /the rule \.chart \[data-tip\]:hover \{ --bar: var\(--bar-up\); --accent: var\(--accent-up\); \}/ },
  { step: 'hover', file: KIT, defect: 'the accent block no longer reacts to the mouse, as the draft of the kit left it',
    from: ':is(.card, .node).is-accent:hover {', to: ':is(.card, .node).retired-accent:hover {',
    fix: /the rule :is\(\.card, \.node\)\.is-accent:hover \{ background: var\(--accent-up\); \}, with --accent-up: #F98F6C/ },
  { step: 'hover', file: KIT, defect: 'the card under the mouse also lights its border',
    from: '.card:not(.is-accent):hover { background: var(--surface-up); }',
    to: '.card:not(.is-accent):hover { background: var(--surface-up); border-color: #FFFFFF; }',
    fix: /leave the border of the piece under the mouse as it is/ },
  { step: 'hover', file: KIT, defect: 'the rows beside the one under the mouse dim',
    from: '.rows > :hover { background: var(--surface-up); }',
    to: '.rows > :hover { background: var(--surface-up); } .rows:hover > :not(:hover) { opacity: 0.4; }',
    fix: /raise only the piece under the mouse/ },
  { step: 'tooltip', file: JS, defect: 'the tooltip loses its line of context',
    from: ", ['data-tip-context', 'stage-tip-context']]", to: ']',
    fix: /fill \.stage-tip with the mark's data-tip-label, data-tip and data-tip-context/ },
  { step: 'touch', file: KIT, defect: 'the hover rules no longer ask for a pointer that hovers',
    from: '@media (hover: hover) {', to: '@media all {',
    fix: /keep every hover rule in kit\/kit\.css under @media \(hover: hover\)/ },
  { step: 'touch', file: JS, defect: 'the tooltip opens for a pointer that cannot hover',
    from: ' || !hovers.matches', to: '',
    fix: /open the tooltip in kit\/stage\.js only when matchMedia\('\(hover: hover\)'\) matches/ },
  { step: 'idle', file: KIT, defect: 'a parked cursor leaves the card raised',
    from: '.stage:not(.is-idle) .card:not(.is-accent):hover', to: '.stage .card:not(.is-accent):hover',
    fix: /prefix every hover rule in kit\/kit\.css with \.stage:not\(\.is-idle\)/ },
  { step: 'idle', file: JS, defect: 'the stage no longer hides a parked cursor',
    from: "stage.classList.add('is-idle'); ", to: '',
    fix: /mark the stage \.is-idle once the mouse rests/ },
  { step: 'reduced', file: KIT, defect: 'reduced motion no longer stops the highlight transition',
    from: '@media (prefers-reduced-motion: reduce) {', to: '@media not all {',
    fix: /an @media \(prefers-reduced-motion: reduce\) that sets transition: none on \.card, \.node, \.rows > \* and \.chart \[data-tip\]/ },
  { step: 'beats', file: JS, defect: 'the counter carries no beat dots',
    from: 'counter.appendChild(row);', to: '',
    fix: /make kit\/stage\.js put beside the counter of a slide built by steps one dot per advance/ },
  { step: 'beats', file: JS, defect: '← no longer takes a beat back, it leaves the slide',
    from: 'if (step > 0 && !frozen()) show(here, step - 1);', to: 'if (false) show(here, step - 1);',
    fix: /make prev\(\) in kit\/stage\.js take the last beat back before it leaves the slide/ },
  { step: 'beats', file: JS, defect: 'a slide reached from the one after it arrives at beat zero',
    from: 'else if (here > 0) show(here - 1, steps[here - 1]);', to: 'else if (here > 0) show(here - 1, 0);',
    fix: /make prev\(\) in kit\/stage\.js show the slide before at its last beat/ },
  { step: 'entrances', file: CSS, defect: 'light waits hidden, like surge',
    from: '[data-step][data-step-in="light"]:not(.is-on) { opacity: 0.22; filter: grayscale(1); transform: none; }', to: '',
    fix: /give kit\/stage\.css \[data-step\]\[data-step-in="light"\]:not\(\.is-on\) \{ opacity: 0\.22; filter: grayscale\(1\)/ },
  { step: 'entrances', file: CSS, defect: 'focus no longer dims what was said',
    from: '.stage:not(.is-still):not(.is-overview) [data-step][data-step-in="focus"].is-on.is-said { opacity: 0.38; }', to: '',
    fix: /give kit\/stage\.css a rule that dims to 38% a \[data-step-in="focus"\] block whose beat has passed/ },
  { step: 'beatHover', file: CSS, defect: 'the beat\'s transition takes the hover\'s away, as the draft of the kit left it',
    from: ',\n    background 160ms var(--ease), fill 160ms var(--ease), stroke 160ms var(--ease);', to: ';',
    fix: /list the hover's transition, background 160ms var\(--ease\), in the \[data-step\] rule of kit\/stage\.css/ },
  { step: 'beatReduced', file: CSS, defect: 'reduced motion no longer stops the beat',
    from: '[data-step], .stage-beats > i { transition: none; }', to: '',
    fix: /an @media \(prefers-reduced-motion: reduce\) that sets transition: none on \[data-step\] and on the beat dots/ },
  { step: 'click', file: JS, defect: 'a click on the left quarter goes back, as the deck of proof had it',
    from: 'if (String(getSelection())) return;\n    next();', to: 'if (String(getSelection())) return;\n    if (e.clientX < innerWidth / 4) prev(); else next();',
    fix: /make a click anywhere on the slide call next\(\)/ },
  { step: 'help', file: JS, defect: 'the key list leaves PageUp out, as the assembler\'s list did',
    from: "pt: ['← ↑ Backspace PgUp', 'volta']", to: "pt: ['← ↑ Backspace', 'volta']",
    fix: /missing: pgup[\s\S]*write the key list from the KEYS table of kit\/stage\.js/ },
  { step: 'help', file: JS, defect: 'the key list stays in Portuguese in a deck declared in English',
    args: ['--lang', 'en'], from: "? 'pt' : 'en';", to: "? 'pt' : 'pt';",
    fix: /\(en\)[\s\S]*in another language[\s\S]*write the key list from the KEYS table of kit\/stage\.js, in the stage's lang/ },
  { step: 'help', file: 'assemble.py', defect: 'the page is pt-BR whatever language the deck declares',
    args: ['--lang', 'en'], from: "'<html lang=\"%s\">' % html.escape(lang, quote=True)", to: "'<html lang=\"pt-BR\">'",
    fix: /make assemble\.py write the lang the source's <title> declares/ },
  { step: 'hover', file: KIT, defect: 'the decision\'s diamond no longer reacts to the mouse, as #281 left it',
    from: '.stage:not(.is-idle) .node.decision:not(.is-accent):hover { background: rgba(255,255,255,0.14); }', to: '',
    fix: /the rule \.node\.decision:not\(\.is-accent\):hover \{ background: rgba\(255,255,255,0\.14\); \}/ },
  // (#320) the overview: the keys the list names, the panels, the beat of the slide it leaves on.
  { step: 'overview', file: JS, defect: 'End no longer takes the focus to the last tile in the overview',
    from: 'Home: 0, End: slides.length - 1,', to: 'Home: 0,',
    fix: /make End in the overview of kit\/stage\.js move the focus to the last slide/ },
  { step: 'overview', file: JS, defect: 'Home no longer takes the focus to the first tile in the overview',
    from: 'Home: 0, End: slides.length - 1,', to: 'End: slides.length - 1,',
    fix: /make Home in the overview of kit\/stage\.js move the focus to the first slide/ },
  { step: 'overview', file: JS, defect: 'PgDn no longer takes the focus down a row in the overview',
    from: 'PageDown: focus + cols, ', to: '',
    fix: /make PgDn and PgUp in the overview of kit\/stage\.js move the focus a row/ },
  { step: 'overview', file: JS, defect: 'PgUp no longer takes the focus up a row in the overview',
    from: 'PageUp: focus - cols, ', to: '',
    fix: /make PgDn and PgUp in the overview of kit\/stage\.js move the focus a row/ },
  { step: 'overview', file: JS, defect: '? and h are swallowed in the overview, as before #320',
    from: "{ '?': toggleHelp, h: toggleHelp }, overview: true,", to: "{ '?': toggleHelp, h: toggleHelp },",
    fix: /leave \? and h to the KEYS table inside the overview of kit\/stage\.js/ },
  { step: 'overview', file: JS, defect: 'f is swallowed in the overview, as before #320',
    from: '{ f: fullScreen }, overview: true,', to: '{ f: fullScreen },',
    fix: /leave f to the KEYS table inside the overview of kit\/stage\.js/ },
  { step: 'overview', file: JS, defect: 'the notes and the list stay on the grid when the overview opens, as before #320',
    from: 'notes.hidden = true;\n      help.hidden = true;\n      layoutOverview();', to: 'layoutOverview();',
    fix: /make setOverview\(true\) in kit\/stage\.js hide \.stage-notes and \.stage-help and remember them/ },
  { step: 'overview', file: JS, defect: 'the notes are not given back when the overview leaves',
    from: '    notes.hidden = aside.notes;\n    help.hidden = aside.help;\n', to: '',
    fix: /make setOverview\(false\) in kit\/stage\.js open the notes again when they were open before the overview/ },
  { step: 'help', file: JS, defect: 'the key list leaves out the overview\'s line, Enter with it',
    from: "    { keys: {}, pt: ['← → ↑ ↓ enter esc', 'na visão geral: escolhe, vai, sai'], en: ['← → ↑ ↓ Enter Esc', 'in the overview: pick, go, leave'] },\n", to: '',
    fix: /missing: enter[\s\S]*write the key list from the KEYS table of kit\/stage\.js/ },
  { step: 'beats', file: JS, defect: 'leaving the overview on the slide in front zeroes its beat, as before #320',
    from: 'show(to, to === here ? step : 0);', to: 'show(to, 0);',
    fix: /make setOverview\(false, n\) in kit\/stage\.js keep step when n is the slide in front/ },
];

// The skill tree a planted file sits in: kit/ files are one folder down, the rest at its root.
const skillOf = (target) => path.resolve(path.dirname(target), path.basename(path.dirname(target)) === 'kit' ? '..' : '.');

const failures = [];
PLANTS.forEach((plant, i) => {
  console.log(`\n   ── ${plant.step}`);
  failures.push(...proofCase({
    ruler,
    real: path.join(SKILL, plant.file),
    defect: plant.defect,
    fix: plant.fix,
    // The target is the planted file; the skill tree it sits in is the one driven.
    args: (target) => [SMOKE, '--skill', skillOf(target), ...(target.startsWith(SKILL) ? [] : ['--only', plant.step, ...(plant.args || [])])],
    green: i === PLANTS.length - 1,
    plant: (dir) => {
      const copy = path.join(dir, 'skill');
      fs.cpSync(SKILL, copy, { recursive: true });
      const file = path.join(copy, plant.file);
      const text = fs.readFileSync(file, 'utf8');
      // A plant whose line moved plants nothing; assertion 1 then says so.
      if (text.split(plant.from).length === 2) fs.writeFileSync(file, text.replace(plant.from, plant.to));
      return file;
    },
  }));
});

conclude('check-stage', failures);
