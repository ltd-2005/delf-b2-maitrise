# Maîtrise DELF B2

**Open the app: https://ltd-2005.github.io/delf-b2-maitrise/**

A study app for the DELF B2 exam, organised chapter by chapter like a textbook, for desktop and phone: a plan that reshapes itself around your exam date, listening and reading practice with explanations in English and French, a writing studio, a speaking studio, spaced-repetition cards and timed mock exams.

It opens on an original course written for this app: four chapters (listening, reading, writing, speaking), two mock exams, flashcards, quick exercises and a random quiz of 10 to 75 questions. The source texts are in `course/`, and [course/README.md](course/README.md) explains their format.

The people, places and articles are invented, and the recordings are read by computer-generated voices (Supertonic 3). The course follows the public format of the DELF B2 and is not connected with France Éducation international.

## Run it

```sh
npm install
npm run dev      # develop
npm test         # plan, cards, scoring and text logic
npm run build    # static site in dist/
```

The build is plain static files with relative paths, so any web server can host it.

## A second course

The app can hold one more course, for example one made from a textbook you own. Put it in these folders, which Git ignores:

| File | What it holds |
| --- | --- |
| `public/content/pack.json` | the whole course, in the shape of `Pack` in `src/lib/types.ts` |
| `public/content/en.json` | sentence translations: `{ "French sentence": "English" }` |
| `public/audio/<track>.mp3` | recordings, named after the keys of `tracks`, padded to two digits (`2` is `02.mp3`) |

Anything in `public/` ends up in `dist/`, so don't deploy that build to a public site if the content isn't yours to share.

On the public site, a reader can add such a course from their own device, under Progress, Settings. It is one plain tar that stays in their browser:

```sh
tar --format=ustar -cf delf-b2.course -C public content audio
```

## The public site

`npm run build:site` makes `dist-site/`: the engine and the original course, never the second one. Push that folder to the `gh-pages` branch to update the site.

## How it fits together

- `src/lib/plan.ts` puts every exercise in one order and spreads what is left over the days that are left. Nothing is ever overdue.
- `src/lib/srs.ts` decides when cards and missed questions come back, never later than the exam.
- `src/lib/store.ts` keeps progress in the browser and, when the app runs as a Claude artifact, with the reader's account. Copies are merged entry by entry.
- `src/lib/claude.ts` lists what the page can ask of Claude (marking a text, saving). Each is optional.
- `src/lib/chapters.ts` holds the shape of a course: four skill chapters, each with four steps (understand, prepare, practise, ready), then the mock exams.
- `src/lib/quiz.ts` deals the random quizzes: new questions first, then the ones you got right longest ago.
- `src/lib/route.ts` gives every screen its own address, so Back, reload and bookmarks work.
- `src/components/Stage.tsx` is the exercise screen: text beside questions on a wide screen, two tabs on a phone. `Results.tsx` shows each answer with the sentence that proves it.
- `src/views` has the pages, `src/components` everything they are made of.
