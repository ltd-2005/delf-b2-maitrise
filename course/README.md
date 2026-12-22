# The original course

Everything here was written for this app. `build.py` checks it and writes `public/course/`; `record.py` makes the recordings.

```sh
python3 build.py                  # after any change to a text
pip install supertonic numpy      # once, for the recordings (ffmpeg too)
python record.py && python3 build.py   # records only what changed
```

## Files

| File | Holds |
| --- | --- |
| `co-*.txt`, `ce-*.txt` | listening and reading: exam exercises (`units`), skill activities (`acts`), mock exams (`mocks`) |
| `pe*.txt`, `po*.txt` | writing and speaking tasks and activities |
| `decks.txt`, `themes.txt` | phrase cards by paper, vocabulary cards by theme: `French \| English` |
| `quick.txt` | quick exercises, also used by the random quiz |
| `verbs.txt` | verb, ending, then present, imperfect, future, subjunctive: three quiz questions each |
| `bits.txt` | short passages with questions, for the reading quiz |
| `guide.txt` | the opening and closing pages of each chapter |
| `timings.json` | when each sentence starts and ends; written by `record.py` |

## Format

A block starts with `## kind id | French title | English title | …`. Inside it:

- `2> French sentence || English translation` is a sentence of the text; the numbers before `>` are the questions it proves. `A 2>` gives it to speaker A, and `/` starts a new paragraph.
- `V: A=F1 B=M2` picks the voices. `# 2` starts the second short recording.
- `Q`, `+`, `-`, `E` are a question, its right answer, a wrong one, and its explanation as `English | French`.
- `G word | definition | English` is a word to learn.
- `?one`, `?many`, `?match`, `?order`, `?cloze`, `?open` start a step of an activity.
- In `quick.txt` and `bits.txt`, one line is one question: `question | right | wrong | wrong | English | French`.

Ids are saved with each reader's progress, so don't change one that has been published.
