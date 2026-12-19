# How to write a problem

One problem is two kinds of files: facts and words.

- `kb/problems/<id>.toml`: the facts, no words. Ids, numbers, calls, the diagram.
- `lang/en/problems/<id>.toml` and `lang/ru/problems/<id>.toml`: every word, in both languages, saying the same.

The complete example is `url-shortener`: copy its shape. `python3 -m sd.check` says what is missing or does not fit; it must say "all good".

## The ten steps a problem goes through

| Step | What the reader learns | Where it lives |
|---|---|---|
| blocks | the building blocks the design uses | `blocks = [...]`, ids from `kb/blocks.toml` |
| terms | the words of an interview | `terms = [...]`, ids from `kb/terms.toml` |
| reqs | what to build, what to leave out | `reqs.core`, `reqs.out`; words in `[reqs]` |
| scale | the numbers, counted on a napkin | `estimates`, `numbers`; questions in `[scale]` |
| pattern | the main pattern and why | `main`; `[pattern] why` |
| api | the calls | `api`: right call and 3 wrong ones; `[api]` |
| data | where data lives and its key | `data`; `[data]` |
| design | the diagram and the ways a request goes | `[design]`; labels and paths in `[design]` |
| deep | 2 or 3 choices of a deep dive | `[deep] knobs`, `levels`; `[deep.<knob>] why` |
| talk | interview questions, and "what if a word changes" | `[talk.*]`, `[swaps]`, `[swap.*]` |

## The statement

Our own words, 4 to 7 sentences, as an interviewer would say the task. Never copy or retell anybody's write-up: Hello Interview, ByteByteGo, the System Design Primer, Grokking. The task itself ("design a chat") belongs to nobody, the write-ups do.

Mark the words that answer a step, `{key:words}`:

- `{req:…}`: a requirement. At least 2.
- `{scale:…}`: a number of the scale. At least 1.
- `{p:…}`: what points to the main pattern. At least 1.
- `{k-<knob>:…}`: the words that set a knob of the deep dive. One for every knob the problem sets.
- `{s-<swap>:…}`: the words that can change. `[swap.<id>] from` repeats them exactly.

A mark is a short phrase, not a sentence: the reader taps the words in the check.

## Rules for the facts

- `estimates`: the answer must be right within the rounding the words show. The wrong options are ×0.1, ×10, ×100 of it, so the reader picks the order. Units: s, ms, us, ns, rps, B, KB, MB, GB, TB. `[scale] why` shows the count step by step with 10⁵ seconds in a day.
- `api`: REST. `wrong` = 3 calls that look close and break one rule each: GET that changes something, the user in the body instead of the token, the wrong status, a verb in the path. `[api] <req>` says why the right one is right.
- `data.stores` = 4 store blocks, the right one among them. `data.key` is a field of an entity.
- `design.nodes` = `[node, block, column, row]`, columns 0 to 4, rows 0 to 2, no two in one place. Start from the frame of the main pattern in `kb/patterns.toml`, keep its node ids, and add the nodes of this problem. At least one node is the problem's own.
- `design.paths`: the order a request visits the nodes. Each node is joined by an edge to one visited before it.
- `deep.knobs`: values from `kb/knobs.toml`. `levels`: mid, senior or staff, from which level an interviewer expects it.
- `swaps`: `holds = true` if the design survives the change with small additions, `false` if a part must be replaced. Say which in `[swap.<id>] why`.
- `talk`: four questions every problem has, `pattern`, `scale-up`, `trade-off`, `failure`. The answers are 2 or 3 sentences: the check shows one problem's answer among the answers of other problems.

Need a block, term, number or knob that is not in `kb/`? Do not add it there: write it with one line of reason into `notes/wanted.md`, and use the closest one that exists.

## Marks inside every text

Every explanation, in a problem and in `lang/*/blocks|terms|numbers|patterns|knobs.toml`, uses the marks of learn-core (`core/web/marks.js`), the same in every section:

- `**words**`: a key word that matters most, a strong underline. The number, the deciding fact, the result the reader must take away.
- `*words*`: a key word that matters less, a light underline. What helps to follow the reasoning.
- `[words](kind-id)`: a link to a card, `block-`, `term-`, `num-`, `p-` or `knob-` and an id from `kb/`. A tap opens the card over the page. Link the first time a block, term or number comes up in a text, not every time.

At most one strong mark for every 20 words and one light for every 10; a text of 20 words or more has a strong one. Never a whole sentence. The same idea gets the same level in en and ru. `sd.check` says what does not fit.

## How to tell: the criterion of every decision

`[reqs]`, `[pattern]`, `[data]`, `[design]` and every `[deep.<knob>]` have `rule`: one or two sentences on what in the task decides it, the way the reader can use it on a task they have never seen. A question with its answers: "Can the item change after it is written? No: cache-aside. Yes, and a stale read hurts: write-through." Not this problem's answer again: the test the answer comes from. `[scale] rule` is welcome too.

## Language

Plain spoken words. Numbers over adjectives. Short sentences. No em dashes: a comma or a full stop. No "robust", "seamless", "leverage". Russian is written as Russian, not translated word for word; terms that are said in English at an interview stay in English (cache-aside, fan-out, WebSocket).
