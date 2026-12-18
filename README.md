# System Design

A system design interview is 45 minutes, and the same ten moves win it every time: what to build, how big, which pattern, the calls, the data, the diagram, the deep dive, the questions. This section walks twelve problems through those ten steps, and what you know comes back as a question before you forget it.

**[Open the page](https://learn.routinerun.com/system-design/)** · part of [learn.routinerun.com](https://learn.routinerun.com)

## What is on the page

- **Learn.** Twelve problems from a unique ID generator to ride sharing, from simple to hard, with the patterns taking turns. Every problem goes through the same steps: blocks, terms, requirements, scale, pattern, API, data, design, deep dive, interview. Mark what you know: it folds away here and in the next problems.
- **The task with its words marked.** On every step the words of the task that answer it light up: "opened 100 times more often than it is made" for the pattern, "as short as possible" for how to make the code.
- **The diagram.** Boxes and arrows drawn from data. Pick a request and it walks the boxes in order. The blocks every problem of the pattern has turn grey once you know them.
- **Deep dive.** Two or three choices per problem, each with its answers, the one that fits, the words of the task that decide it, and from which level (mid, senior, staff) an interviewer expects it.
- **Check.** What you know comes back the next day, then in 3, 7, 16, 35 and 90 days. The page checks the answer itself: tap the words of the task, pick the answer, put a block into the gap of the diagram, put the way of a request in order, pick the closest number. 65% hits is enough, the time sets the next gap. Nobody grades free text.
- **Blocks, terms, numbers, patterns.** 33 building blocks with when to take them and what they cost, 33 terms of an interview with an example, the numbers to count on a napkin, and nine patterns with their frames.
- **Your progress** stays in your browser. Save a copy as text, or turn on sync: one code serves every section of learn.routinerun.com.

The page speaks English and Russian.

## Build it yourself

You need Python 3.11 or newer and nothing else.

```bash
git clone --recurse-submodules https://github.com/routinerun/system-design
python3 -m sd.check
python3 -m sd.build
```

Then open `dist/index.html`.

## What is where

| Path | What is inside |
|---|---|
| `kb/problems/<id>.toml` | the facts of a problem: blocks, estimates, calls, data, the diagram, the choices of the deep dive |
| `kb/*.toml` | blocks, terms, numbers, knobs, patterns, the order of the problems, the steps |
| `lang/<language>/` | every word of the page; `problems/<id>.toml` = the task and the explanations of one problem |
| `sd/check.py` | checks that the data holds together |
| `sd/build.py` | glues the page into one file |
| `web/` | the page, its diagram and its questions |
| `core/` | [learn-core](https://github.com/routinerun/learn-core): what is known, the check, the copy, sync. Shared with [Algorithms](https://github.com/routinerun/algorithms) |

Want to write a problem? See [CONTRIBUTING.md](CONTRIBUTING.md).

## Where it comes from

The tasks and every explanation are our own. Which problems interviews ask, and how they are graded, we took from public sources: Hello Interview, the System Design Primer, ByteByteGo's tables of contents, interviewing.io. Each problem links to where else it is taken apart. We are not affiliated with any of them. The pictures of the blocks were made with ChatGPT; the sheets are in `art/blocks/`, `python3 -m sd.crop` cuts them.

## Licences

- Code: `sd/`, `web/`: [MIT](LICENSE).
- Texts: the words in `lang/`, the READMEs: [CC BY 4.0](LICENSE-CONTENT).
- Data: the facts in `kb/`: [CC0](LICENSE-DATA).
