// The proof of the remote-request ruler (#275): a deck is one file, so anything it
// fetches over the network is a failure that names the slide and the URL.
//
// Two plants, the two ways a deck reaches out: an image on slide 3 and a face on slide 5,
// each fetched over https:. The domain is .invalid, so even a check that forgot to block
// the network would not reach anyone.
const { rulerCase, conclude, plantInSlide } = require('../proof_driver.cjs');

const failures = [
  ...rulerCase({
    ruler: 'remote-request',
    output: 'failures',
    defect: 'slide 3 shows an image fetched over https:',
    plant: (source) => plantInSlide(source, 3, '<img class="planted" src="https://example.invalid/planted.png" alt="" width="40" height="40">'),
    expect: { slide: 3, measure: /^https:\/\/example\.invalid\/planted\.png$/ },
  }),
  ...rulerCase({
    ruler: 'remote-request',
    output: 'failures',
    defect: 'slide 5 sets a line in a face fetched over https:',
    plant: (source) => plantInSlide(source, 5,
      '<style>@font-face { font-family: "Planted Face"; src: url("https://example.invalid/planted.woff2") format("woff2"); }</style>'
      + '<p style="font-family: \'Planted Face\', sans-serif">planted</p>'),
    expect: { slide: 5, measure: /^https:\/\/example\.invalid\/planted\.woff2$/ },
  }),
];
conclude('remote-request', failures);
