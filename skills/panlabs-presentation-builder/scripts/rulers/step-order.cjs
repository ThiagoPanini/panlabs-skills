// Ruler: a connection that shows before the node it reaches (#330). On a slide built by
// steps the render check photographs two states, beat zero and the whole slide, so an
// arrow that comes in at step 1 toward a node that comes in at step 2 points at nothing in
// the step between, and no photograph is there to show it. KIT.md § Passos gives the arrow
// that arrives at a node the node's own data-step; this ruler HINTS when a connection comes
// in earlier than the node it reaches, in the two ways the kit draws one:
// - an `<i class="arrow">` of a flow reaches the node that follows it;
// - a wire `<path class="arrowhead">` of a diagram reaches the node its end touches.
// A node that enters by light is on the slide as a ghost from the start, so a connection
// before it points at something. It is a hint, never a failure: an arrow that comes in a
// step early is a slip of the order, not a slide that cannot be read.
module.exports = {
  output: 'hint',
  repair: 'give the connection the step of the node it reaches -- the node, the arrow that arrives at it and its label share one data-step -- or give the node an earlier one',

  // In the page: each connection and the node it reaches, with the step each comes in at.
  inSlide: function (slide) {
    // Nothing outside this function reaches the page: only its own text is sent there.
    const NEAR = 16; // px between the tip of a wire and the edge of the node it reaches
    // The step a block comes in at: the highest data-step along its ancestors, read as the
    // stage reads it (a value that is no number counts 1). A block that enters by light is
    // on the slide from the start.
    const enters = (el) => {
      let step = 0;
      let holder = null;
      for (let up = el; up && up !== slide.parentNode; up = up.parentElement) {
        if (!up.hasAttribute('data-step')) continue;
        const here = Number(up.getAttribute('data-step')) || 1;
        if (here >= step) { step = here; holder = up; }
      }
      return holder && holder.getAttribute('data-step-in') === 'light' ? 0 : step;
    };
    const say = (node) => node.textContent.replace(/\s+/g, ' ').trim().slice(0, 40);
    const found = [];
    for (const arrow of slide.querySelectorAll('i.arrow')) {
      const node = arrow.nextElementSibling;
      if (node && node.classList.contains('node')) found.push({ kind: 'arrow', from: enters(arrow), to: enters(node), node: say(node) });
    }
    const nodes = [...slide.querySelectorAll('.node')];
    for (const wire of slide.querySelectorAll('svg.wires path.arrowhead')) {
      const to = wire.getScreenCTM();
      if (!to) continue; // a wire the page does not lay out is no wire to judge
      const tip = wire.getPointAtLength(wire.getTotalLength());
      const point = wire.ownerSVGElement.createSVGPoint();
      point.x = tip.x;
      point.y = tip.y;
      const at = point.matrixTransform(to);
      let reached = null;
      let nearest = NEAR;
      for (const node of nodes) {
        const box = node.getBoundingClientRect();
        const away = Math.hypot(Math.max(box.left - at.x, 0, at.x - box.right), Math.max(box.top - at.y, 0, at.y - box.bottom));
        if (away <= nearest) { nearest = away; reached = node; }
      }
      if (reached) found.push({ kind: 'wire', from: enters(wire), to: enters(reached), node: say(reached) });
    }
    return found;
  },

  judge({ slides }) {
    const found = [];
    for (const s of slides.filter((slide) => slide.steps > 0 && slide.measured)) {
      for (const c of s.measured.filter((one) => one.from < one.to)) {
        found.push({
          slide: s.n,
          place: `the ${c.kind} into «${c.node}»`,
          measure: `the ${c.kind} comes in at ${c.from ? `step ${c.from}` : 'beat zero'}, before «${c.node}», the node it reaches, at step ${c.to}`,
        });
      }
    }
    return found;
  },
};
