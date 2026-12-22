# Maîtrise DELF B2

A study app for the DELF B2 exam: a plan that reshapes itself around your exam date, listening and reading practice with explanations in English and French, a writing studio, a speaking studio, spaced-repetition cards and timed mock exams.

This repository holds the engine only. The course itself (texts, recordings, answers and explanations drawn from a textbook) is copyrighted, so it is not here and `.gitignore` keeps it out. Without it, the app opens with a tiny original sample.

## Run it

```sh
npm install
npm run dev      # develop
npm test         # plan, cards, scoring and text logic
npm run build    # static site in dist/
```

The build is plain static files with relative paths, so any web server can host it.

## Add your own content

Put these next to the sample, in folders Git ignores:

| File | What it holds |
| --- | --- |
| `public/content/pack.json` | the whole course, in the shape of `Pack` in `src/lib/types.ts` |
| `public/content/en.json` | sentence translations: `{ "French sentence": "English" }` |
| `public/audio/<track>.mp3` | recordings, named after the keys of `tracks`, padded to two digits (`2` is `02.mp3`) |

`public/sample/pack.json` is a complete small example. Anything in `public/` ends up in `dist/`, so don't deploy a build with copyrighted content to a public site.

## The public site

`npm run build:site` makes `dist-site/`: the engine and the sample, never the course. Push that folder to the `gh-pages` branch to update the site.

There, each reader adds the course from their own device. The app opens one file, a plain tar with `content/pack.json`, `content/en.json` and `audio/*.mp3` inside, and keeps it in that browser. Make it with:

```sh
tar --format=ustar -cf delf-b2.course -C public content audio
```

## How it fits together

- `src/lib/plan.ts` puts every exercise in one order and spreads what is left over the days that are left. Nothing is ever overdue.
- `src/lib/srs.ts` decides when cards and missed questions come back, never later than the exam.
- `src/lib/store.ts` keeps progress in the browser and, when the app runs as a Claude artifact, with the reader's account. Copies are merged entry by entry.
- `src/lib/claude.ts` lists what the page can ask of Claude (marking a text, saving). Each is optional.
- `src/lib/smooth-scroll.ts` and `src/lib/scroll-spy.ts` are the scrolling; `src/lib/motion.ts` holds the one speed dial.
- `src/components` has the exercise screens, `src/views` the sections of the page.
