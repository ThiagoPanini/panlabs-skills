// Ruler: a script error on the stage (#275). Any error on the console is a FAILURE --
// an uncaught exception, a console.error or a failed console.assert, and any error the
// browser logs for the page. The check records each with the slide on screen when it
// happened (none while the deck loads) and the file, line and column it came from.
module.exports = {
  output: 'failure',
  repair: 'fix the script or the markup the error names until the console stays empty -- a stage that errors may stop advancing in front of the audience',
  judge({ errors }) {
    return errors.map((e) => ({ slide: e.slide, place: e.place, measure: e.text }));
  },
};
