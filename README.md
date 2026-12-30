# Stellar Mass Explorer

Discover how mass determines stellar fate, from planets to black holes.

Live at https://stellar-mass.johnhenry.me

```bash
npm install
npm run dev
npm run lint
npm test
npm run build     # output in dist/
./deploy.sh       # publish a committed build
```

The physics lives in `src/apps/stellar-mass/physics.js`. It is a set of teaching
approximations; `SIMPLIFICATIONS` in that file is the list the app shows.

Sources: the piecewise [mass-luminosity relation](https://en.wikipedia.org/wiki/Mass%E2%80%93luminosity_relation),
[Burrows et al. 2001](https://arxiv.org/abs/astro-ph/0103383) (brown dwarf cooling),
Kalirai et al. 2008 (initial-final mass relation), Nauenberg 1972 (white dwarf radius).

Requires Node.js 20.19+ or 22.12+. Split out of [sun-in-sky](https://github.com/johnhenry/sun-in-sky). MIT License.
