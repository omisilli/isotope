/*
 * isotope — filter and sort the cards on a page: buttons, checkboxes, a
 * search box and sort keys, all HTML attributes. Which cards show and in
 * what order is this; where they stand and how they move is the grid's —
 * on a @plusguard/masonry grid the cards that go fade out, those that come
 * fade in, the rest glide.
 *
 *   <div data-pg-isotope-for="dishes" data-pg-isotope-group="kind" role="group">
 *       <button data-pg-isotope-filter="*">All</button>
 *       <button data-pg-isotope-filter="manti">Mantı</button>
 *       <button data-pg-isotope-filter="borek">Börek</button>
 *   </div>
 *   <div id="dishes" data-pg-isotope>
 *       <a data-pg-isotope-tags="manti">…</a>
 *       <a data-pg-isotope-tags="borek manti">…</a>
 *   </div>
 *
 * For sets that are all on the page — references, projects, a menu, a
 * journal. A shop's catalogue of hundreds is filtered on the server; the
 * page holds only a page of it.
 *
 *   data-pg-isotope              the grid: each child element is a card
 *   data-pg-isotope-url          the grid: the choice goes into the address
 *                                and comes back from it
 *   aria-busy="true"             the grid: its cards are not here yet — what
 *                                stands in it (grey ones) is left alone; the
 *                                controls answer, and the cards that come are
 *                                filtered by what was chosen
 *   data-pg-isotope-tags         a card: its words, space between
 *   data-pg-isotope-sort-<key>   a card: its value to sort by
 *   data-pg-isotope-text         a card: what the search reads (its text
 *                                without it)
 *
 *   data-pg-isotope-for          a control, or anything round it: the id of
 *                                its grid — the first grid without it
 *   data-pg-isotope-group        the controls in it are one group; the
 *                                value is its name in the address. A
 *                                <select> is a group by itself
 *   data-pg-isotope-multiple     a group of buttons: more than one at once
 *   data-pg-isotope-filter       a button, a checkbox, a radio: a word; "*"
 *                                is all of the group
 *   data-pg-isotope-count        inside a control (or its label): how many
 *                                cards it would show
 *   data-pg-isotope-search       a text box; the value is its name in the
 *                                address ("q" without one)
 *   data-pg-isotope-sort         a button: a key, "-key" the other way, ""
 *                                the cards' own order; a <select> of them
 *   data-pg-isotope-reset        a button: every filter and the search off
 *   data-pg-isotope-result       the script writes how many cards show
 *   data-pg-isotope-empty        shown only when no card does
 *
 * Within a group a card shows if it has any of the words chosen; across
 * groups it has to pass every group, and the search: every word typed,
 * anywhere in its text — capitals, accents and dotless ı aside.
 *
 * The script writes on the grid data-pg-isotope-ready, and
 * data-pg-isotope-active: the words chosen, "all" when none — so CSS can
 * change the cards for "all". Buttons get aria-pressed.
 *
 * A card left out: on a grid of @plusguard/masonry (data-pg-masonry on the
 * same element) it gets data-pg-masonry-out — masonry fades it and closes
 * up the rest; on any other grid it is hidden at once.
 *
 * initIsotope() once — grids and controls rendered later answer too; it
 * returns its cleanup. filterIsotope() chooses from code. Each grid says
 * pg-isotope:filter after every change.
 */

export const VERSION = "1.1.0";

const ROOT = "data-pg-isotope";
const URL_ATTR = "data-pg-isotope-url";
const TAGS = "data-pg-isotope-tags";
const TEXT = "data-pg-isotope-text";
const FOR = "data-pg-isotope-for";
const GROUP = "data-pg-isotope-group";
const MULTIPLE = "data-pg-isotope-multiple";
const FILTER = "data-pg-isotope-filter";
const COUNT = "data-pg-isotope-count";
const SEARCH = "data-pg-isotope-search";
const SORT = "data-pg-isotope-sort";
const RESET = "data-pg-isotope-reset";
const RESULT = "data-pg-isotope-result";
const EMPTY = "data-pg-isotope-empty";
/* Written by the script. */
const READY = "data-pg-isotope-ready";
const ACTIVE = "data-pg-isotope-active";
const BUSY = "aria-busy";
const MASONRY = "data-pg-masonry";
const MASONRY_OUT = "data-pg-masonry-out";

const ALL = "*";
const NOT_CARDS = new Set(["SCRIPT", "STYLE", "TEMPLATE", "LINK"]);

export type IsotopeChoice = {
    /* Group name → the words chosen; [] or "*" is all of it. */
    filter?: Record<string, string | string[]>;
    search?: string;
    /* A key, "-key" the other way, "" the cards' own order. */
    sort?: string;
};

type Grid = {
    root: HTMLElement;
    groups: Map<string, Set<string>>;
    search: string;
    sort: string;
};

const grids = new Map<HTMLElement, Grid>();
/* The cards' own order, kept across inits (React remounts). */
const origin = new WeakMap<HTMLElement, number>();
const sortedByUs = new WeakSet<HTMLElement>();
let live: object | null = null;
let chooseNow: ((root: HTMLElement, choice: IsotopeChoice) => void) | null = null;

const lang = (): string => document.documentElement.lang || "en";

/* For the search: lower case, no accents, ı as i. */
const fold = (s: string): string =>
    s.toLocaleLowerCase(lang()).normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i");

const words = (s: string | null): string[] => (s ?? "").toLowerCase().split(/\s+/).filter(Boolean);

const cardsOf = (root: HTMLElement): HTMLElement[] =>
    [...root.children].filter((el): el is HTMLElement => el instanceof HTMLElement && !NOT_CARDS.has(el.tagName));

/* Its cards are still on their way. */
const waiting = (root: HTMLElement): boolean => root.getAttribute(BUSY) === "true";

/* ---------- which grid, which group ---------- */

function gridOf(el: Element): HTMLElement | null {
    const id = el.closest(`[${FOR}]`)?.getAttribute(FOR);
    if (id) {
        const target = document.getElementById(id);
        return target?.hasAttribute(ROOT) ? target : null;
    }
    return document.querySelector<HTMLElement>(`[${ROOT}]`);
}

/* The group element of a filter control: a <select> is its own. */
const groupElOf = (el: Element): Element | null =>
    el instanceof HTMLSelectElement && el.hasAttribute(GROUP) ? el : el.closest(`[${GROUP}]`);

const groupName = (el: Element): string => groupElOf(el)?.getAttribute(GROUP) ?? "";

const isInput = (el: Element): el is HTMLInputElement =>
    el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio");

/* Every control of a grid, found anew each time: React may have changed them. */
function controls(root: HTMLElement, selector: string): HTMLElement[] {
    return [...document.querySelectorAll<HTMLElement>(selector)].filter((el) => gridOf(el) === root);
}

const filterControls = (root: HTMLElement): HTMLElement[] => controls(root, `[${FILTER}], select[${GROUP}]`);

/* ---------- matching ---------- */

function passes(g: Grid, card: HTMLElement, skip?: string, only?: string): boolean {
    const tags = words(card.getAttribute(TAGS));
    for (const [name, chosen] of g.groups) {
        if (name === skip) continue;
        if (chosen.size && !tags.some((t) => chosen.has(t))) return false;
    }
    if (skip !== undefined && only !== undefined && only !== ALL && !tags.includes(only)) return false;
    if (g.search) {
        const text = fold(card.getAttribute(TEXT) ?? card.textContent ?? "");
        if (
            !fold(g.search)
                .split(/\s+/)
                .filter(Boolean)
                .every((w) => text.includes(w))
        )
            return false;
    }
    return true;
}

function sortKey(card: HTMLElement, key: string): number | string | null {
    const raw = card.getAttribute(`data-pg-isotope-sort-${key}`);
    if (raw === null || raw.trim() === "") return null;
    const n = Number(raw.trim());
    return Number.isFinite(n) ? n : raw.trim();
}

function ordered(g: Grid, cards: HTMLElement[]): HTMLElement[] {
    const byOrigin = [...cards].sort((a, b) => (origin.get(a) ?? 0) - (origin.get(b) ?? 0));
    if (!g.sort) return byOrigin;
    const desc = g.sort.startsWith("-");
    const key = desc ? g.sort.slice(1) : g.sort;
    const collator = new Intl.Collator(lang(), { numeric: true, sensitivity: "base" });
    return byOrigin.sort((a, b) => {
        const x = sortKey(a, key);
        const y = sortKey(b, key);
        if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
        const c = typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y));
        return desc ? -c : c;
    });
}

/* ---------- reading and writing the controls ---------- */

/* What the controls say now — at the start, and after a checkbox, a radio
   or a select changed by itself. */
function readGroup(g: Grid, name: string): void {
    const chosen = new Set<string>();
    filterControls(g.root).forEach((el) => {
        if (groupName(el) !== name) return;
        if (el instanceof HTMLSelectElement) {
            [...el.selectedOptions].forEach((o) => o.value && o.value !== ALL && chosen.add(o.value.toLowerCase()));
            return;
        }
        const value = (el.getAttribute(FILTER) ?? "").toLowerCase();
        if (!value || value === ALL) return;
        const on = isInput(el) ? el.checked : el.getAttribute("aria-pressed") === "true";
        if (on) chosen.add(value);
    });
    g.groups.set(name, chosen);
}

function readAll(g: Grid): void {
    g.groups.clear();
    new Set(filterControls(g.root).map(groupName)).forEach((name) => readGroup(g, name));
    const search = controls(g.root, `[${SEARCH}]`)[0] as HTMLInputElement | undefined;
    g.search = search?.value ?? "";
    const sorter = controls(g.root, `[${SORT}]`).find((el) =>
        el instanceof HTMLSelectElement ? true : el.getAttribute("aria-pressed") === "true",
    );
    g.sort = sorter ? (sorter instanceof HTMLSelectElement ? sorter.value : (sorter.getAttribute(SORT) ?? "")) : "";
}

/* The address, when the grid keeps its choice there. */
function readUrl(g: Grid): void {
    const params = new URLSearchParams(location.search);
    new Set(filterControls(g.root).map(groupName)).forEach((name) => {
        if (!name) return;
        const v = params.get(name);
        g.groups.set(
            name,
            new Set(
                v
                    ? v
                          .toLowerCase()
                          .split(",")
                          .filter((x) => x && x !== ALL)
                    : [],
            ),
        );
    });
    const search = controls(g.root, `[${SEARCH}]`)[0];
    if (search) g.search = params.get(search.getAttribute(SEARCH) || "q") ?? "";
    if (controls(g.root, `[${SORT}]`).length) g.sort = params.get("sort") ?? "";
}

function writeUrl(g: Grid, mode: "push" | "replace"): void {
    const url = new URL(location.href);
    g.groups.forEach((chosen, name) => {
        if (!name) return;
        if (chosen.size) url.searchParams.set(name, [...chosen].join(","));
        else url.searchParams.delete(name);
    });
    const search = controls(g.root, `[${SEARCH}]`)[0];
    if (search) {
        const key = search.getAttribute(SEARCH) || "q";
        if (g.search.trim()) url.searchParams.set(key, g.search.trim());
        else url.searchParams.delete(key);
    }
    if (controls(g.root, `[${SORT}]`).length) {
        if (g.sort) url.searchParams.set("sort", g.sort);
        else url.searchParams.delete("sort");
    }
    // Commas as commas — ?topic=glass,wood — and a bare ?flag kept bare.
    const query = url.search.replace(/%2C/gi, ",").replace(/=(?=&|$)/g, "");
    const href = `${url.origin}${url.pathname}${query}${url.hash}`;
    if (href === location.href.replace(/%2C/gi, ",")) return;
    history[mode === "push" ? "pushState" : "replaceState"](history.state, "", href);
}

/* The countable element of a control: inside it, or in its label. */
function countEl(el: HTMLElement): HTMLElement | null {
    const inside = el.querySelector<HTMLElement>(`[${COUNT}]`);
    if (inside) return inside;
    if (isInput(el)) {
        const label =
            el.closest("label") ?? (el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null);
        return label?.querySelector<HTMLElement>(`[${COUNT}]`) ?? null;
    }
    return null;
}

function writeControls(g: Grid, cards: HTMLElement[]): void {
    filterControls(g.root).forEach((el) => {
        const name = groupName(el);
        const chosen = g.groups.get(name) ?? new Set<string>();
        if (el instanceof HTMLSelectElement) {
            [...el.options].forEach((o) => {
                const v = o.value.toLowerCase();
                o.selected = !v || v === ALL ? chosen.size === 0 : chosen.has(v);
            });
            return;
        }
        const value = (el.getAttribute(FILTER) ?? "").toLowerCase();
        const on = !value || value === ALL ? chosen.size === 0 : chosen.has(value);
        if (isInput(el)) el.checked = on;
        else {
            el.setAttribute("aria-pressed", String(on));
            if (el instanceof HTMLButtonElement && !el.hasAttribute("type")) el.type = "button";
        }
        const count = countEl(el);
        if (count) {
            const n = waiting(g.root) ? "" : String(cards.filter((c) => passes(g, c, name, value || ALL)).length);
            if (count.textContent !== n) count.textContent = n;
        }
    });
    controls(g.root, `[${SORT}]`).forEach((el) => {
        if (el instanceof HTMLSelectElement) el.value = g.sort;
        else {
            el.setAttribute("aria-pressed", String((el.getAttribute(SORT) ?? "") === g.sort));
            if (el instanceof HTMLButtonElement && !el.hasAttribute("type")) el.type = "button";
        }
    });
    controls(g.root, `[${SEARCH}]`).forEach((el) => {
        if (el instanceof HTMLInputElement && el.value !== g.search && document.activeElement !== el)
            el.value = g.search;
    });
}

/* A card in or out: on a masonry grid masonry's own attribute — it fades the
   card and closes up the rest — and the hidden that follows is masonry's;
   on any other grid, hidden. */
function place(root: HTMLElement, card: HTMLElement, shown: boolean): void {
    if (root.hasAttribute(MASONRY)) {
        if (shown) card.removeAttribute(MASONRY_OUT);
        else if (!card.hasAttribute(MASONRY_OUT)) card.setAttribute(MASONRY_OUT, "");
    } else if (card.hidden === shown) card.hidden = !shown;
}

/* Before the cards: CSS may change the grid for "all". */
function writeActive(g: Grid): void {
    const chosen = [...g.groups.values()].flatMap((s) => [...s]);
    const active = chosen.length ? chosen.join(" ") : "all";
    if (g.root.getAttribute(ACTIVE) !== active) g.root.setAttribute(ACTIVE, active);
}

function apply(g: Grid, how: { history?: "push" | "replace" } = {}): void {
    const { root } = g;
    const cards = cardsOf(root);

    // Not here yet: the choice is taken — the controls and the address say it —
    // and nothing is counted, hidden or moved.
    if (waiting(root)) {
        writeActive(g);
        writeControls(g, cards);
        controls(root, `[${RESULT}]`).forEach((el) => (el.textContent = ""));
        controls(root, `[${EMPTY}]`).forEach((el) => (el.hidden = true));
        if (how.history && root.hasAttribute(URL_ATTR)) writeUrl(g, how.history);
        return;
    }

    // The cards' own order: the page's, while they are not sorted.
    if (!sortedByUs.has(root)) cards.forEach((c, i) => origin.set(c, i));
    else {
        let top = Math.max(-1, ...cards.map((c) => origin.get(c) ?? -1));
        cards.forEach((c) => !origin.has(c) && origin.set(c, ++top));
    }

    // The order.
    const order = ordered(g, cards);
    if (order.some((c, i) => c !== cards[i])) order.forEach((c) => root.appendChild(c));
    if (g.sort) sortedByUs.add(root);
    else sortedByUs.delete(root);

    writeActive(g);

    const show = new Set(order.filter((c) => passes(g, c)));
    order.forEach((c) => place(root, c, show.has(c)));

    // What the page says about it.
    writeControls(g, cards);
    controls(root, `[${RESULT}]`).forEach((el) => {
        if (el.textContent !== String(show.size)) el.textContent = String(show.size);
    });
    controls(root, `[${EMPTY}]`).forEach((el) => (el.hidden = show.size > 0));
    if (how.history && root.hasAttribute(URL_ATTR)) writeUrl(g, how.history);

    root.dispatchEvent(
        new CustomEvent("pg-isotope:filter", {
            detail: {
                visible: show.size,
                total: cards.length,
                filter: Object.fromEntries([...g.groups].map(([k, v]) => [k, [...v]])),
                search: g.search,
                sort: g.sort,
            },
        }),
    );
}

function forget(g: Grid): void {
    cardsOf(g.root).forEach((c) => place(g.root, c, true));
    g.root.removeAttribute(READY);
    g.root.removeAttribute(ACTIVE);
    controls(g.root, `[${EMPTY}]`).forEach((el) => (el.hidden = true));
}

/* ---------- start ---------- */

/* Start answering every grid and control on the page, those rendered later
   too; returns the cleanup for a React effect. Only the newest call answers. */
export function initIsotope(): () => void {
    if (typeof document === "undefined") return () => {};
    const self = {};
    live = self;
    grids.forEach(forget);
    grids.clear();

    let dirty = true;
    const changed = new Set<HTMLElement>();

    const add = (root: HTMLElement): void => {
        const g: Grid = { root, groups: new Map(), search: "", sort: "" };
        grids.set(root, g);
        readAll(g);
        if (root.hasAttribute(URL_ATTR)) readUrl(g);
        root.setAttribute(READY, "");
        apply(g);
        cards.observe(root, { childList: true, attributes: true, attributeFilter: [BUSY] });
    };

    // Run from the observers themselves, not a frame later: cards that come,
    // alone or in a grid of their own, are left out before they are drawn —
    // and before masonry gives them a place.
    const update = (): void => {
        if (live !== self) return;
        if (dirty) {
            dirty = false;
            const roots = new Set(document.querySelectorAll<HTMLElement>(`[${ROOT}]`));
            grids.forEach((g, root) => {
                if (roots.has(root)) return;
                forget(g);
                grids.delete(root);
            });
            roots.forEach((root) => !grids.has(root) && add(root));
        }
        changed.forEach((root) => {
            const g = grids.get(root);
            if (g) apply(g);
        });
        changed.clear();
        // The script's own moves.
        cards.takeRecords();
    };

    // Cards the page adds or takes away: they are filtered and sorted too; and
    // a grid whose cards are here now — aria-busy taken away.
    const cards = new MutationObserver((records) => {
        records.forEach((r) => {
            if (r.type === "attributes") {
                changed.add(r.target as HTMLElement);
                return;
            }
            const added = [...r.addedNodes].some((n) => n instanceof HTMLElement && !NOT_CARDS.has(n.tagName));
            const removed = [...r.removedNodes].some(
                (n) => n instanceof HTMLElement && !(n as HTMLElement).isConnected,
            );
            if (added || removed) changed.add(r.target as HTMLElement);
        });
        update();
    });

    // A grid added or taken away anywhere.
    const tree = new MutationObserver((records) => {
        for (const r of records) {
            if (r.type === "attributes") {
                dirty = true;
                continue;
            }
            const nodes = [...r.addedNodes, ...r.removedNodes];
            if (nodes.some((n) => n instanceof Element && (n.hasAttribute(ROOT) || !!n.querySelector(`[${ROOT}]`))))
                dirty = true;
        }
        if (dirty) update();
    });
    tree.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: [ROOT] });

    const run = (g: Grid, history: "push" | "replace"): void => {
        apply(g, { history });
        cards.takeRecords();
    };

    const onClick = (e: MouseEvent): void => {
        const t = e.target instanceof Element ? e.target : null;
        if (!t) return;

        const reset = t.closest<HTMLElement>(`[${RESET}]`);
        if (reset) {
            const g = grids.get(gridOf(reset) as HTMLElement);
            if (!g) return;
            g.groups.forEach((s) => s.clear());
            g.search = "";
            controls(g.root, `[${SEARCH}]`).forEach((el) => el instanceof HTMLInputElement && (el.value = ""));
            run(g, "push");
            return;
        }

        const sorter = t.closest<HTMLElement>(`[${SORT}]`);
        if (sorter && !(sorter instanceof HTMLSelectElement)) {
            const g = grids.get(gridOf(sorter) as HTMLElement);
            if (!g) return;
            g.sort = sorter.getAttribute(SORT) ?? "";
            run(g, "push");
            return;
        }

        const button = t.closest<HTMLElement>(`[${FILTER}]`);
        if (!button || isInput(button) || button instanceof HTMLOptionElement) return;
        const g = grids.get(gridOf(button) as HTMLElement);
        if (!g) return;
        if (button instanceof HTMLAnchorElement) e.preventDefault();
        const name = groupName(button);
        const value = (button.getAttribute(FILTER) ?? "").toLowerCase();
        const chosen = g.groups.get(name) ?? new Set<string>();
        const many = !!groupElOf(button)?.hasAttribute(MULTIPLE);
        if (!value || value === ALL) chosen.clear();
        else if (many) chosen.has(value) ? chosen.delete(value) : chosen.add(value);
        else {
            chosen.clear();
            chosen.add(value);
        }
        g.groups.set(name, chosen);
        run(g, "push");
    };

    const onChange = (e: Event): void => {
        const t = e.target instanceof HTMLElement ? e.target : null;
        if (!t) return;
        if (t instanceof HTMLSelectElement && t.hasAttribute(SORT)) {
            const g = grids.get(gridOf(t) as HTMLElement);
            if (!g) return;
            g.sort = t.value;
            run(g, "push");
            return;
        }
        const isFilter =
            (isInput(t) && t.hasAttribute(FILTER)) || (t instanceof HTMLSelectElement && t.hasAttribute(GROUP));
        if (!isFilter) return;
        const g = grids.get(gridOf(t) as HTMLElement);
        if (!g) return;
        const name = groupName(t);
        // A checkbox for "*" clears the rest; any other clears "*".
        if (isInput(t) && t.type === "checkbox" && t.checked) {
            const all = (t.getAttribute(FILTER) ?? "") === ALL;
            filterControls(g.root).forEach((el) => {
                if (el === t || !isInput(el) || groupName(el) !== name) return;
                if (all || el.getAttribute(FILTER) === ALL) el.checked = false;
            });
        }
        readGroup(g, name);
        run(g, "push");
    };

    const onInput = (e: Event): void => {
        const t = e.target instanceof HTMLInputElement ? e.target : null;
        if (!t || !t.hasAttribute(SEARCH)) return;
        const g = grids.get(gridOf(t) as HTMLElement);
        if (!g) return;
        g.search = t.value;
        run(g, "replace");
    };

    const onPop = (): void => {
        grids.forEach((g) => {
            if (!g.root.hasAttribute(URL_ATTR)) return;
            readUrl(g);
            apply(g);
            cards.takeRecords();
        });
    };

    document.addEventListener("click", onClick);
    document.addEventListener("change", onChange);
    document.addEventListener("input", onInput);
    addEventListener("popstate", onPop);

    chooseNow = (root, choice) => {
        const g = grids.get(root);
        if (!g) return;
        Object.entries(choice.filter ?? {}).forEach(([name, v]) => {
            const list = (Array.isArray(v) ? v : [v]).map((x) => x.toLowerCase()).filter((x) => x && x !== ALL);
            g.groups.set(name, new Set(list));
        });
        if (choice.search !== undefined) g.search = choice.search;
        if (choice.sort !== undefined) g.sort = choice.sort;
        run(g, "push");
    };

    update();

    return () => {
        if (live !== self) return;
        live = null;
        chooseNow = null;
        tree.disconnect();
        cards.disconnect();
        document.removeEventListener("click", onClick);
        document.removeEventListener("change", onChange);
        document.removeEventListener("input", onInput);
        removeEventListener("popstate", onPop);
        grids.forEach(forget);
        grids.clear();
    };
}

/* Choose from code: a grid (or its selector), and what to change — the
   groups named, the search, the order. The controls follow. */
export function filterIsotope(target: Element | string, choice: IsotopeChoice): void {
    if (typeof document === "undefined" || !chooseNow) return;
    const root = typeof target === "string" ? document.querySelector(target) : target;
    if (root instanceof HTMLElement) chooseNow(root, choice);
}
