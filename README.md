# isotope

Filter and sort the cards on a page — references by sector, projects by
kind, a menu by dish, a journal's articles by topic. Buttons,
checkboxes, a search box and the order are HTML attributes. Within a
group any of the words chosen, across groups all of them; counts on the
buttons, the choice in the address. Which cards show and in what order is
this package's; where they stand and how they move is the grid's — on a
`@plusguard/masonry` grid, in rows or cascading, the cards that go fade
out, those that come fade in, the rest glide to their new places. On a
plain CSS grid it works too, without moving. No dependencies.

```sh
npm install @plusguard/isotope
```

```ts
import { initIsotope } from "@plusguard/isotope";
import "@plusguard/isotope/index.css";

initIsotope(); // every grid and control on the page, those rendered later too
```

### Without a build step

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@plusguard/isotope@1.1.1/index.css" />
<script type="module">
    import { initIsotope } from "https://cdn.jsdelivr.net/npm/@plusguard/isotope@1.1.1/dist/index.js";
    initIsotope();
</script>
```

## When to use it — and when not

isotope filters the cards **that are on the page**, in the browser,
at once. That suits a set that is all there: twenty references, fifty
projects, a menu, a journal of articles, a team.

**A shop's catalogue is not such a set.** Colour, brand, size, price and
sort over hundreds or thousands of products are filtered **on the
server**: the page holds only a page of them — 20, 48 — and filtering
those in the browser would miss the rest ("no red ones", when page 3 has
twelve). There the choice goes into the address
(`?colour=red&brand=nike&sort=-price`), an API answers with the products
and the counts, and the list is drawn anew — without reloading the page,
in React or not — and a search engine sees each address as a page of its
own. That is a catalogue filter of its own, not this package; the grid
under it can still be `@plusguard/masonry`, which places whatever cards
it is given.

## The markup

```html
<!-- the controls: anywhere on the page -->
<div role="group" aria-label="Kind" data-pg-isotope-for="dishes" data-pg-isotope-group="kind">
    <button data-pg-isotope-filter="*">All <span data-pg-isotope-count></span></button>
    <button data-pg-isotope-filter="manti">Mantı <span data-pg-isotope-count></span></button>
    <button data-pg-isotope-filter="borek">Börek <span data-pg-isotope-count></span></button>
</div>

<!-- the grid: each child is a card, with its words -->
<div id="dishes" data-pg-isotope>
    <a href="…" data-pg-isotope-tags="manti">…</a>
    <a href="…" data-pg-isotope-tags="borek">…</a>
    <a href="…" data-pg-isotope-tags="borek manti">…</a>
</div>

<p data-pg-isotope-for="dishes" data-pg-isotope-empty>Nothing here yet.</p>
```

A control finds its grid by `data-pg-isotope-for` — the grid's `id`, on
the control or on anything round it — or, without one, it is the first
grid's. The look of the buttons, the cards and the grid is the site's:
the script hides, shows and orders the cards, and says what is chosen.

## What it does

### Filters

- **A group of buttons:** `data-pg-isotope-group` round them; one at a
  time. `data-pg-isotope-filter="*"` is all of the group. With
  `data-pg-isotope-multiple` on the group, a button presses and lets go,
  and more than one can be down.
- **Checkboxes** in a group: more than one at once, by nature. A `*`
  checkbox, if there is one, clears the rest. **Radios** in a group: one.
- **A `<select>`** with `data-pg-isotope-group` is a group by itself;
  `multiple` lets it take more.
- **Words:** a card's `data-pg-isotope-tags`, space between — a dish may
  be `borek manti`.
- **Within a group, any; across groups, all.** An article shows if it is
  on glass *or* wood, *and* a guide *or* a story, *and* has every word
  typed in the search.
- **Search:** `<input type="search" data-pg-isotope-search>` — every word
  typed, anywhere in the card's text (or in its `data-pg-isotope-text`),
  capitals, accents and the dotless ı aside: `izmir` finds İzmir.
- **Counts:** a `data-pg-isotope-count` inside a button — or in a
  checkbox's label — gets how many cards that choice would show, given the
  rest. A choice that would show none still works; the empty note says
  so.
- **None left:** `data-pg-isotope-empty` is shown only when no card is;
  `data-pg-isotope-result` gets how many are; a `data-pg-isotope-reset`
  button lets go of every filter and the search.

### Order

`data-pg-isotope-sort-year="2021"` on the cards, and a button
`data-pg-isotope-sort="year"` — or `"-year"` the other way, `""` the
cards' own order — or a `<select data-pg-isotope-sort>` of the same
values. Numbers as numbers, words in the page's language's order; a card
without the value goes last. The cards are moved in the page, so the eye,
a screen reader and the Tab key take them in the same order.

### In the address

`data-pg-isotope-url` on the grid: each named group, the search (`q`, or
the search box's own value) and the order (`sort`) go into the address —
`?topic=glass,wood&kind=guide&length=short` — and come back from it: a
link opens with the same choice, back and forward step through them. A
click is a step; typing changes the address in place. The address's
other words are kept.

### Moving: with masonry

isotope moves nothing itself. For cards that move, make the grid also
`@plusguard/masonry`'s — `data-pg-masonry` on the same element:

```html
<!-- rows, like a CSS grid -->
<div id="projects" data-pg-isotope data-pg-masonry data-pg-masonry-layout="rows">…</div>

<!-- rows, the cards of a row the same height -->
<div id="journal" data-pg-isotope data-pg-masonry data-pg-masonry-layout="rows" data-pg-masonry-stretch>…</div>

<!-- cascading, pictures at their own shapes -->
<div id="walls" data-pg-isotope data-pg-masonry>…</div>
```

There a card left out gets masonry's `data-pg-masonry-out`: it fades
where it stood while the rest close up, at the same time; one that comes
back loses it and fades in; sorted cards glide to their new places —
taken over halfway if the choice changes again. How long and how is
masonry's (`--pg-masonry-duration`, `--pg-masonry-easing`); nothing moves
the first time, or with reduced motion. The columns and the gaps are
masonry's too (`--pg-masonry-columns`, `--pg-masonry-gap`).

On any other grid — a CSS grid, flex rows — a card left out is `hidden`
at once and the order changes at once.

### "All" its own way

The script writes on the grid `data-pg-isotope-active`: the words
chosen, space between, or `all`. So "All" can have smaller cards — one
column more — with CSS alone:

```css
.projects { --pg-masonry-columns: 3; }
.projects[data-pg-isotope-active="all"] { --pg-masonry-columns: 4; }
```

The attribute is written before the cards change, so masonry lays them
out in the new columns at once. On a CSS grid,
`grid-template-columns` the same way.

### Cards from the server

Cards fetched after the page stand grey first. Say so on the grid with
`aria-busy="true"`, and isotope leaves what is in it alone — grey cards
have no words, so every filter would hide them all:

```html
<div id="journal" data-pg-isotope data-pg-isotope-url aria-busy="true">
    <div class="article">…grey…</div>
</div>
```

- **The controls answer already.** A button pressed, a box ticked, a word
  typed is taken, shown on the control and written in the address. The
  counts and the result stay empty and the empty note hidden: there is
  nothing to count yet.
- **The cards that come are filtered before they are drawn** — by what was
  chosen meanwhile, or by the address. None shows for a moment and goes.

Either put the real grid in the grey one's place — the same `id`, without
`aria-busy` — or change the cards inside it and take `aria-busy` away. On
a masonry grid the first is better: a new grid is laid out at once, while
cards swapped inside one fade in as new.

### Before the script

Every card shows, in the page's order; the buttons are plain buttons.
When the script has a grid it writes `data-pg-isotope-ready` — and, with
`data-pg-isotope-url`, the choice in the address is applied at once,
without moving.

## CSS

`index.css` keeps a hidden card hidden whatever `display` the site gives
cards, and the empty note hidden until it is needed. Nothing else: the
grid, its columns and its movement are the site's or masonry's.

## Attributes

| Attribute | On | |
| --------- | -- | --- |
| `data-pg-isotope` | the grid | Each child element is a card |
| `data-pg-isotope-url` | the grid | The choice in the address |
| `aria-busy="true"` | the grid | Its cards are on their way: the grey ones are left alone, the choice is taken |
| `data-pg-isotope-tags` | a card | Its words, space between |
| `data-pg-isotope-sort-<key>` | a card | Its value to sort by |
| `data-pg-isotope-text` | a card | What the search reads, if not its text |
| `data-pg-isotope-for` | a control, or round it | The grid's `id` |
| `data-pg-isotope-group` | round controls; a `<select>` | One group; its name in the address |
| `data-pg-isotope-multiple` | a group of buttons | More than one at once |
| `data-pg-isotope-filter` | a button, checkbox, radio | A word; `*` all of the group |
| `data-pg-isotope-count` | in a control or its label | How many it would show |
| `data-pg-isotope-search` | a text box | The search; its value is its name in the address |
| `data-pg-isotope-sort` | a button; a `<select>` | `key`, `-key`, `""` |
| `data-pg-isotope-reset` | a button | Every filter and the search off |
| `data-pg-isotope-result` | anything | How many cards show |
| `data-pg-isotope-empty` | anything | Shown only when none does |
| `data-pg-isotope-ready` | the grid | Written by the script |
| `data-pg-isotope-active` | the grid | Written by the script: the words chosen, or `all` |
| `aria-pressed` | a filter or sort button | Written by the script |
| `hidden` | a card | Written by the script: left out (not on a masonry grid) |
| `data-pg-masonry-out` | a card | Written by the script on a masonry grid: left out, fading |

For a screen reader, put `aria-live="polite"` on what holds the result —
`<p aria-live="polite"><span data-pg-isotope-result></span> projects</p>`
— and `role="group"` with an `aria-label` on a group of buttons.

## From code

```ts
import { filterIsotope } from "@plusguard/isotope";

filterIsotope("#journal", { filter: { topic: ["glass", "wood"] } });
filterIsotope("#walls", { search: "roof", sort: "-year" });
filterIsotope("#journal", { filter: { topic: [] } }); // the group's "all"
```

The groups named change, the rest stay; the controls follow. After every
change a grid says so:

```ts
grid.addEventListener("pg-isotope:filter", (e) => {
    e.detail.visible; // 5
    e.detail.total;   // 14
    e.detail.filter;  // { topic: ["glass", "wood"], kind: [], length: [] }
    e.detail.search;  // ""
    e.detail.sort;    // ""
});
```

## With Lenis

Nothing to connect for the filtering itself. As with any content that
grows or shrinks, Lenis learns the page's new height a quarter of a
second late; tell it at once:

```js
document.addEventListener("pg-isotope:filter", () => lenis.resize(), true);
```

On a masonry grid listen to `pg-masonry:layout` instead: it comes once the
cards have their places. The events are the grid's own and do not bubble;
heard on their way down — the `true` — one listener has every grid's,
those that come later too.

## React (Next)

```tsx
"use client";

import { useEffect } from "react";
import { initIsotope } from "@plusguard/isotope";

export function IsotopeInit() {
    useEffect(() => initIsotope(), []);
    return null;
}
```

Mount it once, high in the tree; the grids and the controls are plain
markup anywhere in it. React draws them; the script owns what they show —
which cards are left out and in what order, `aria-pressed`, a checkbox's
tick, the counts — so leave those out of the JSX: no `aria-pressed`,
`checked` or `value` from React (`defaultValue` is fine). Cards React adds
or takes away are filtered and sorted with the rest. JSX writes
`data-pg-isotope=""` for a bare attribute. If `initIsotope` is called
again before the first cleanup runs (React remounting in development),
only the newest call answers. See
[`examples/react/Example.tsx`](examples/react/Example.tsx): the same page
as the static example.

## Example

[`examples/static/index.html`](examples/static/index.html) — three
`@plusguard/masonry` grids: projects by kind in rows, with counts, the
cards smaller under "All"; a studio's journal in rows of the same
height, with topic checkboxes, kind buttons that take more than one, a
length to choose, a search, the count, an empty note and the choice in
the address; and the projects again at their own shapes, cascading,
filtered and sorted by year — with the
browser's own scroll or Lenis (`?lenis`), light or dark. The photos are
from [Unsplash](https://unsplash.com/license); the projects, the articles
and the words are made up.

## In practice, with our other packages

The same page as we would build it on a site:
[`examples/in-practice/static`](examples/in-practice/static/index.html),
[`examples/in-practice/react`](examples/in-practice/react/Example.tsx), and
the look they share, [`example.css`](examples/in-practice/example.css).

| Package            | Does there                                                         |
| ------------------ | ------------------------------------------------------------------ |
| masonry            | Places the cards and moves them                                    |
| skeleton           | Grey before the data: the three grids, each picture's box          |
| image              | Each picture's box grey until its file is there                    |
| loading-progress   | The line at the top until all of it is there                       |
| scrollbar, Lenis   | The page's scroll and its bar; either can be left out              |

A choice needs neither grey nor the line: every card is on the page. The
pictures are AVIF with a JPEG beside, each in several widths, so a phone's
column does not fetch a computer's file. The box at the top left is the
demo's: how long the made-up server takes.

## The name

Isotope is what a filtering grid like this has long been called, and the
name our team knows it by. This package has no relation to Metafizzy's
Isotope library and holds none of its code: it is written from scratch.

## License

MIT
