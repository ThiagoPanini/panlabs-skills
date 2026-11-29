// The proof of check-stage (#277): every step of the drive goes red when the behaviour it
// drives is switched off in the stage. Each plant edits one line of a scratch copy of the
// skill -- kit/stage.js or kit/stage.css, never the real one -- and check-stage drives
// that copy's single file, the step under proof alone (--only), and must say how to put
// the behaviour back. The green half runs once, every step, on the real skill.
//
// The plants, one per behaviour the ticket names:
//   keys        → no longer advances
//   click       a click on the slide no longer advances
//   notes       n no longer opens the presenter notes
//   overview    the tiles are sized by the width alone, as before #277, and the last row
//               falls off a 16:9 window
//   help        ? and h no longer open the key list
//   fullscreen  f no longer asks for full screen
//   still       ?still no longer freezes the stage
//   scale       fit() no longer scales: the slide stays 1280 x 720 in any window
//   print       the print rules are gone: the deck prints as the one slide in front
const fs = require('fs');
const path = require('path');
const { proofCase, conclude, SKILL, SMOKE } = require('./proof_driver.cjs');

const ruler = path.join(__dirname, 'check-stage.cjs');
const JS = 'kit/stage.js';
const CSS = 'kit/stage.css';

const PLANTS = [
  { step: 'keys', file: JS, defect: '→ no longer advances',
    from: "if (k === 'ArrowRight' || k === 'ArrowDown'", to: "if (k === 'ArrowDown'",
    fix: /make → advance in the keydown handler of kit\/stage\.js/ },
  { step: 'click', file: JS, defect: 'a click on the slide no longer advances',
    from: 'if (e.clientX < innerWidth / 4) prev(); else next();', to: 'if (e.clientX < innerWidth / 4) prev();',
    fix: /make a click on the stage call next\(\)/ },
  { step: 'notes', file: JS, defect: 'n no longer opens the presenter notes',
    from: "else if (k === 'n') toggle(notes);", to: '',
    fix: /make n toggle \.stage-notes/ },
  { step: 'overview', file: JS, defect: 'the overview sizes its tiles by the width alone and its last row falls off a 16:9 window',
    from: 'var w = Math.min((innerWidth - gap * (c + 1)) / c, (innerHeight - gap * (r + 1)) / r * 1280 / 720);',
    to: 'var w = (innerWidth - gap * (c + 1)) / c;',
    fix: /layoutOverview\(\) pick the columns so every tile fits the window/ },
  { step: 'help', file: JS, defect: '? and h no longer open the key list',
    from: "else if (k === '?' || k === 'h') toggle(help);", to: '',
    fix: /make \? and h toggle \.stage-help/ },
  { step: 'fullscreen', file: JS, defect: 'f no longer asks for full screen',
    from: "else if (k === 'f')", to: "else if (k === 'planted-off')",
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
];

const failures = [];
PLANTS.forEach((plant, i) => {
  console.log(`\n   ── ${plant.step}`);
  failures.push(...proofCase({
    ruler,
    real: path.join(SKILL, plant.file),
    defect: plant.defect,
    fix: plant.fix,
    // The target is the planted file; the skill tree it sits in is the one driven.
    args: (target) => [SMOKE, '--skill', path.resolve(path.dirname(target), '..'), ...(target.startsWith(SKILL) ? [] : ['--only', plant.step])],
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
