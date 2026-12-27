"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { initIsotope } from "@plusguard/isotope";
import { initMasonry } from "@plusguard/masonry";
import { initImage } from "@plusguard/image";
import { initLoadingProgress, startLoading } from "@plusguard/loading-progress";
import { initScrollbar } from "@plusguard/scrollbar";
import "lenis/dist/lenis.css";
import "@plusguard/isotope/index.css";
import "@plusguard/masonry/index.css";
import "@plusguard/image/index.css";
import "@plusguard/skeleton/index.css";
import "@plusguard/loading-progress/index.css";
import "@plusguard/scrollbar/index.css";
import "../example.css";
import * as ANSWER from "./data";
// Demo only: the box at the top left. On a site, leave both out.
import { DemoWait, readWait } from "./DemoWait";
import "../demo.css";

/*
 * isotope, in practice: the same page as examples/static, the way we would build it on
 * a site — with our other packages doing their part.
 *
 *   masonry            places the cards and moves them — as in examples/react
 *   skeleton           grey before the data: the three grids as grids of grey cards,
 *                      each as big as the real one, and a shine over a picture's box
 *                      until its file is there
 *   image              each picture's box is grey until its file is there, and stays
 *                      so if it fails
 *   loading-progress   the line along the top until all of it is there; a choice needs
 *                      none, as every card is on the page
 *   scrollbar, Lenis   Plus Scroll: the page's scroll and its bar — what we
 *                      recommend; the page works the same without them
 *
 * On the skeleton every site of ours has: .pg-body > .pg-bodyUp + .pg-bodyDown. The
 * pictures are examples/static/media's, here in public/media.
 *
 * Next (App Router). Mount once, high in the tree — the root layout:
 *
 *   <body>
 *       <LoadingLine />
 *       <PlusGuard />
 *       <SmoothScroll />
 *       <Bar />
 *       <div className="pg-body">…</div>
 *   </body>
 *
 * On Next, loading-progress wants to hear of a route change as well:
 * doneLoading(), in its README.
 *
 * React draws the cards and the controls; isotope owns what they show: which cards are
 * hidden, their order, aria-pressed, a checkbox's tick, the counts. So the controls are
 * left uncontrolled — no aria-pressed, checked or value from React.
 */
export function PlusGuard() {
    // A layout effect: it runs before the page is drawn, so nothing comes in
    // before the packages are there to see it.
    useLayoutEffect(() => {
        const stops = [initLoadingProgress(), initImage(), initMasonry(), initIsotope(), initScrollbar()];
        return () => stops.reverse().forEach((stop) => stop());
    }, []);
    return null;
}

/* Written "loading": it runs from the first paint, and fills once the page has
   loaded and nothing on it is aria-busy any more. */
export function LoadingLine() {
    return <div data-pg-loading-progress="" data-pg-loading-progress-state="loading" suppressHydrationWarning />;
}

/* Plus Scroll, recommended: Lenis and our own bar. Either works without the
   other, and there is nothing to hand over: the bar reads the real scroll, which
   Lenis moves. */
export function SmoothScroll() {
    return (
        <ReactLenis root options={{ autoRaf: true }}>
            <LenisHands />
        </ReactLenis>
    );
}

/* Our own bar taken hold of, a glide still running stops there. A grid laid out, the
   page is taller or shorter: Lenis knows at once. The event does not bubble; heard on
   its way down (true), one listener has every grid's. */
function LenisHands() {
    const lenis = useLenis();
    useEffect(() => {
        if (!lenis) return;
        const onPress = (e: PointerEvent) => {
            if ((e.target as Element).closest('[data-pg-scrollbar=""]')) lenis.scrollTo(lenis.scroll, { immediate: true });
        };
        const onLayout = () => lenis.resize();
        addEventListener("pointerdown", onPress, true);
        document.addEventListener("pg-masonry:layout", onLayout, true);
        return () => {
            removeEventListener("pointerdown", onPress, true);
            document.removeEventListener("pg-masonry:layout", onLayout, true);
        };
    }, [lenis]);
    return null;
}

/* The page's bar: the strip along the edge, the grip you hold, the thumb you
   see. Left out, the browser's own shows. */
export function Bar() {
    return (
        <div data-pg-scrollbar="">
            <div data-pg-scrollbar-grip="">
                <div data-pg-scrollbar-thumb="" />
            </div>
        </div>
    );
}

/* The server, played by a timer: on a site, a fetch — or the server's own HTML, with no
   wait at all. It takes as long as the box at the top left says. */
const server = <T,>(answer: T) => new Promise<T>((done) => setTimeout(done, readWait(), answer));

/* What the page needs of it, asked for as it opens. The line at the top runs meanwhile. */
function useServer<T>(answer: T): T | null {
    const [here, setHere] = useState<T | null>(null);
    useEffect(() => {
        let wanted = true;
        const done = startLoading();
        void server(answer).then((data) => {
            if (wanted) setHere(data);
            done();
        });
        return () => {
            wanted = false;
            done();
        };
    }, [answer]);
    return here;
}

/* What the grid before it said last. The event does not bubble; heard on its way down
   (true), so the grid that comes after the grey one is heard too. */
type Detail = { visible: number; total: number; filter: Record<string, string[]>; search: string; sort: string };

function Said({ live }: { live?: boolean }) {
    const line = useRef<HTMLParagraphElement>(null);
    const [text, setText] = useState("");
    useLayoutEffect(() => {
        const on = (e: Event) => {
            const section = line.current?.closest("section");
            if (!section?.contains(e.target as Node)) return;
            const { visible, total, filter, search, sort } = (e as CustomEvent<Detail>).detail;
            const chosen = Object.entries(filter)
                .filter(([, v]) => v.length)
                .map(([k, v]) => `${k}: ${v.join(", ")}`);
            if (search) chosen.push(`"${search}"`);
            if (sort) chosen.push(`sort ${sort}`);
            setText(`pg-isotope:filter — ${visible} of ${total}${chosen.length ? ` · ${chosen.join(" · ")}` : ""}`);
        };
        document.addEventListener("pg-isotope:filter", on, true);
        return () => document.removeEventListener("pg-isotope:filter", on, true);
    }, []);
    return (
        <p className="said" ref={line} aria-live={live ? "polite" : undefined}>
            {text}
        </p>
    );
}

/* ---------- The cards ---------- */

/* A picture from media/: its JPEG, and AVIFs of it for the browser to choose from — of
   its own width and narrower ones. */
function Picture({ n, width, height, sizes }: { n: number; width: number; height: number; sizes: string }) {
    const name = `media/gallery-${n}-small`;
    const narrower = width === 800 ? [360, 560] : [360];
    const files = [...narrower.map((w) => `${name}-${w}.avif ${w}w`), `${name}.avif ${width}w`];
    return (
        <picture>
            <source type="image/avif" srcSet={files.join(", ")} sizes={sizes} />
            <img data-pg-image="" src={`${name}.jpg`} width={width} height={height} alt="" loading="lazy" />
        </picture>
    );
}

/* 1, 3 · The projects: a picture, a name, where and when. */
export type Project = [name: string, city: string, year: number, tags: string, picture: number, width: number, height: number];

const KINDS: [string, string][] = [
    ["halls", "Halls"],
    ["roofs", "Roofs"],
    ["gardens", "Gardens"],
    ["wood", "Wood"],
];

/* 1 · In rows, the pictures cut to one shape. A picture's box holds the shape, and
   image's and skeleton's marks: grey, and a shine over it, until the file is there. */
export function Projects({ projects }: { projects: Project[] }) {
    return (
        <div id="projects" className="projects" data-pg-isotope="" data-pg-masonry="" data-pg-masonry-layout="rows" data-pg-isotope-active="all">
            {projects.map(([name, city, year, tags, n, w, h]) => (
                <article key={name} className="project" data-pg-isotope-tags={tags}>
                    <div className="pg-imageGroup" data-pg-image-frame="" data-pg-skeleton="">
                        <Picture n={n} width={w} height={h} sizes="(min-width: 80rem) 25rem, (min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 34vw" />
                    </div>
                    <div className="words">
                        <h3>{name}</h3>
                        <p>
                            {city} · {year}
                        </p>
                    </div>
                </article>
            ))}
        </div>
    );
}

/* 3 · Cascading: the pictures at their own shapes. */
export function Walls({ projects }: { projects: Project[] }) {
    return (
        <div id="walls" className="walls" data-pg-isotope="" data-pg-masonry="">
            {projects.map(([name, , year, tags, n, w, h]) => (
                <article key={name} className="wall" data-pg-isotope-tags={tags} data-pg-isotope-sort-year={year}>
                    <div className="pg-imageGroup" style={{ aspectRatio: `${w} / ${h}` }} data-pg-image-frame="" data-pg-skeleton="">
                        <Picture n={n} width={w} height={h} sizes="auto, (min-width: 80rem) 25rem, (min-width: 64rem) 33vw, 50vw" />
                    </div>
                    <div className="words">
                        {name} <span>· {year}</span>
                    </div>
                </article>
            ))}
        </div>
    );
}

/* 2 · The journal: a title, a line, its topics, its kind and how many
   minutes it takes to read — up to seven is short. */
export type Article = [title: string, line: string, topics: string, kind: string, minutes: number];

const TOPICS: [string, string][] = [
    ["glass", "Glass"],
    ["steel", "Steel"],
    ["wood", "Wood"],
    ["green", "Green"],
];

const ARTICLE_KINDS: [string, string, string][] = [
    ["guide", "Guides", "Guide"],
    ["story", "Stories", "Story"],
    ["interview", "Interviews", "Interview"],
    ["checklist", "Checklists", "Checklist"],
];

export function Journal({ articles }: { articles: Article[] }) {
    return (
        <div
            id="journal"
            className="journal"
            data-pg-isotope=""
            data-pg-isotope-url=""
            data-pg-masonry=""
            data-pg-masonry-layout="rows"
            data-pg-masonry-stretch=""
        >
            {articles.map(([title, line, topics, kind, minutes]) => (
                <article key={title} className="article" data-pg-isotope-tags={`${topics} ${kind} ${minutes <= 7 ? "short" : "long"}`}>
                    <h3>{title}</h3>
                    <p>{line}</p>
                    <p className="meta">
                        {ARTICLE_KINDS.find(([value]) => value === kind)?.[2]} · {minutes} min
                    </p>
                </article>
            ))}
        </div>
    );
}

/* ---------- Before the data ---------- */

/* Grey cards in a grid of their own, by the same rules, aria-busy: isotope leaves them
   alone and takes the choice. The real grid takes its place — another component, so a
   new grid: isotope filters it by what was chosen meanwhile, before it is drawn. */

/* How many lines a text is likely to take, on a narrow card and wider ones — example.css
   reads them. */
const linesOf = (lines: number[]) =>
    Object.fromEntries(["--s", "--m", "--l", "--x"].map((name, i) => [name, lines[i]] as const).filter(([, n]) => n > 1)) as CSSProperties;

const PROJECT_LINES: { name: number[]; place: number[] }[] = [
    { name: [3, 1, 1, 1], place: [2, 1, 1, 1] },
    { name: [2, 1, 1, 1], place: [1, 1, 1, 1] },
    { name: [2, 1, 1, 1], place: [2, 1, 1, 1] },
    { name: [3, 2, 1, 1], place: [2, 1, 1, 1] },
    { name: [3, 1, 1, 1], place: [2, 1, 1, 1] },
    { name: [2, 1, 1, 1], place: [2, 1, 1, 1] },
    { name: [3, 2, 1, 1], place: [2, 1, 1, 1] },
    { name: [2, 1, 1, 1], place: [2, 1, 1, 1] },
    { name: [3, 2, 1, 1], place: [2, 1, 1, 1] },
    { name: [3, 1, 1, 1], place: [2, 1, 1, 1] },
    { name: [4, 2, 2, 1], place: [2, 1, 1, 1] },
    { name: [3, 2, 1, 1], place: [2, 1, 1, 1] },
];
const ARTICLE_LINES = [[2, 1, 1, 1], [2, 2, 2, 1], [2, 2, 1, 1], [2, 2, 1, 1], [2, 2, 1, 1], [2, 1, 1, 1], [2, 1, 1, 1], [3, 2, 2, 2], [1, 1, 1, 1], [2, 2, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1]];
const SHAPES = ["800 / 450", "480 / 640", "480 / 480", "800 / 600", "480 / 720", "800 / 450", "480 / 640", "480 / 480", "480 / 600", "800 / 600", "480 / 720", "800 / 450"];

export function ProjectsWaiting() {
    return (
        <div id="projects" className="projects" data-pg-isotope="" data-pg-masonry="" data-pg-masonry-layout="rows" data-pg-isotope-active="all" aria-busy="true">
            {PROJECT_LINES.map(({ name, place }, i) => (
                <div className="project" key={i}>
                    <div className="pg-imageGroup" data-pg-skeleton="" />
                    <div className="words">
                        <div className="name" data-pg-skeleton="text" style={linesOf(name)} />
                        <div className="place" data-pg-skeleton="text" style={linesOf(place)} />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function JournalWaiting() {
    return (
        <div
            id="journal"
            className="journal"
            data-pg-isotope=""
            data-pg-isotope-url=""
            data-pg-masonry=""
            data-pg-masonry-layout="rows"
            data-pg-masonry-stretch=""
            aria-busy="true"
        >
            {ARTICLE_LINES.map((line, i) => (
                <div className="article" key={i}>
                    <div className="title" data-pg-skeleton="text" />
                    <div className="line" data-pg-skeleton="text" style={linesOf(line)} />
                    <div className="meta">
                        <div data-pg-skeleton="text" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function WallsWaiting() {
    return (
        <div id="walls" className="walls" data-pg-isotope="" data-pg-masonry="" aria-busy="true">
            {SHAPES.map((shape, i) => (
                <div className="wall" key={i}>
                    <div className="pg-imageGroup" style={{ aspectRatio: shape }} data-pg-skeleton="" />
                    <div className="words">
                        <div data-pg-skeleton="text" style={linesOf([2, 2])} />
                    </div>
                </div>
            ))}
        </div>
    );
}

/* ---------------------------------------------------------------------
 * The page. The switches are links to it, each keeping the others; it is
 * drawn as nothing is changed, and they are read once it is on screen.
 * ------------------------------------------------------------------- */

function useQuery(): URLSearchParams {
    const [query, setQuery] = useState(() => new URLSearchParams());
    useEffect(() => setQuery(new URLSearchParams(location.search)), []);
    return query;
}

/* value "": the setting left out — its default. The journal's choice is in the address
   too, and changes: the link is made again as it is pressed. */
function Switch({ query, name, value, children }: { query: URLSearchParams; name: string; value: string; children: ReactNode }) {
    const link = (from: URLSearchParams) => {
        const next = new URLSearchParams([...from].filter(([key]) => key !== name));
        if (value) next.append(name, value);
        const text = next.toString().replace(/%2C/gi, ",");
        return text ? `?${text}` : "?";
    };
    return (
        <a
            href={link(query)}
            aria-current={(query.get(name) ?? "") === value ? "true" : undefined}
            onClick={(e) => (e.currentTarget.href = link(new URLSearchParams(location.search)))}
        >
            {children}
        </a>
    );
}

export default function InPractice() {
    const query = useQuery();
    const data = useServer(ANSWER);

    return (
        <>
            {/* Demo only: how long the made-up server takes. */}
            <DemoWait />
            <LoadingLine />
            <PlusGuard />
            {query.get("lenis") !== "0" && <SmoothScroll />}
            {query.get("bar") !== "0" && <Bar />}

            {/* The skeleton: the page in .pg-bodyUp, the footer in .pg-bodyDown. What
                is fixed over the page stands outside it. */}
            <div className="pg-body">
                <main className="pg-bodyUp">
                    <header>
                        <h1>isotope</h1>
                        <p>Filter and sort the cards on a page. The buttons, the checkboxes, the search box and the order are HTML attributes. Where the cards stand is the grid's: on a <code>@plusguard/masonry</code> grid — all three here — the cards that go fade out, those that come fade in, the rest glide to their places. For sets that are all on the page.</p>
                        <p>The cards are fetched after the page: grey ones of the same shapes first. After that nothing is fetched — every card is on the page, so a choice shows at once, with nothing to wait for.</p>
                        <div className="row">
                            <span>Smooth scroll</span>
                            <Switch query={query} name="lenis" value="">With Lenis</Switch>
                            <Switch query={query} name="lenis" value="0">Without Lenis</Switch>
                        </div>
                        <div className="row">
                            <span>Scrollbar</span>
                            <Switch query={query} name="bar" value="">Our scrollbar</Switch>
                            <Switch query={query} name="bar" value="0">The browser&apos;s</Switch>
                        </div>
                        <SchemeSwitch />
                    </header>

                    <section>
                        <h2>1 · Projects, by kind</h2>
                        <p>One group of buttons — one kind at a time; a project may be of two kinds (<code>data-pg-isotope-tags="halls gardens"</code>). The numbers are how many each would show. A masonry grid in rows (<code>data-pg-masonry-layout="rows"</code>): under <code>[data-pg-isotope-active="all"]</code> the cards are smaller, one column more.</p>
                        <div className="row" role="group" aria-label="Kind" data-pg-isotope-for="projects" data-pg-isotope-group="type">
                            <button data-pg-isotope-filter="*">
                                All<span data-pg-isotope-count=""></span>
                            </button>
                            {KINDS.map(([value, label]) => (
                                <button key={value} data-pg-isotope-filter={value}>
                                    {label}
                                    <span data-pg-isotope-count=""></span>
                                </button>
                            ))}
                        </div>
                        {data ? <Projects projects={data.PROJECTS} /> : <ProjectsWaiting />}
                        <Said live />
                    </section>

                    <section>
                        <h2>2 · The studio's journal</h2>
                        <p>Topics are checkboxes, kinds are buttons that take more than one (<code>data-pg-isotope-multiple</code>): an article shows if it is on any of the topics ticked <em>and</em> of any of the kinds pressed, <em>and</em> of the length chosen — a <code>&lt;select&gt;</code> is a group by itself — <em>and</em> has every word typed. The choice is in the address (<code>data-pg-isotope-url</code>) — copy it, or go back and forward. Masonry in rows of the same height (<code>data-pg-masonry-stretch</code>).</p>
                        <p>The buttons, the ticks and the search work before the articles are here: the grid says <code>aria-busy="true"</code>, so isotope leaves the grey cards alone, takes the choice and writes it in the address — and the articles that come are filtered before they are drawn. Set the box at the top left to 5s and try.</p>
                        <div className="row">
                            <span>Topic</span>
                            <div className="checks" role="group" aria-label="Topic" data-pg-isotope-for="journal" data-pg-isotope-group="topic">
                                {TOPICS.map(([value, label]) => (
                                    <label key={value}>
                                        <input type="checkbox" data-pg-isotope-filter={value} />
                                        {label}
                                        <span data-pg-isotope-count=""></span>
                                    </label>
                                ))}
                            </div>
                        </div>
                        <div
                            className="row"
                            role="group"
                            aria-label="Kind"
                            data-pg-isotope-for="journal"
                            data-pg-isotope-group="kind"
                            data-pg-isotope-multiple=""
                        >
                            <span>Kind</span>
                            <button data-pg-isotope-filter="*">All</button>
                            {ARTICLE_KINDS.map(([value, label]) => (
                                <button key={value} data-pg-isotope-filter={value}>
                                    {label}
                                    <span data-pg-isotope-count=""></span>
                                </button>
                            ))}
                        </div>
                        <div className="row" data-pg-isotope-for="journal">
                            <span>Find</span>
                            <select data-pg-isotope-group="length" aria-label="Length" defaultValue="">
                                <option value="">Any length</option>
                                <option value="short">Short reads</option>
                                <option value="long">Long reads</option>
                            </select>
                            <input type="search" data-pg-isotope-search="" placeholder="roof, winter…" aria-label="Search the journal" />
                            <button data-pg-isotope-reset="">Clear</button>
                        </div>
                        <p className="result" data-pg-isotope-for="journal" aria-live="polite" data-pg-skeleton={data ? undefined : "text"}>
                            <span data-pg-isotope-result=""></span> of 14 articles
                        </p>
                        {data ? <Journal articles={data.ARTICLES} /> : <JournalWaiting />}
                        <p className="empty" data-pg-isotope-for="journal" data-pg-isotope-empty="" hidden>
                            No articles with all of these.
                            <button data-pg-isotope-for="journal" data-pg-isotope-reset="">
                                Clear
                            </button>
                        </p>
                        <Said />
                    </section>

                    <section>
                        <h2>3 · At their own shapes</h2>
                        <p>Masonry cascading, as it is by itself: the pictures at their own shapes, each to the shortest column. isotope says which cards show and in what order — sorted by buttons, the year either way — and masonry places them.</p>
                        <div className="row" role="group" aria-label="Kind" data-pg-isotope-for="walls" data-pg-isotope-group="type">
                            <button data-pg-isotope-filter="*">All</button>
                            {KINDS.map(([value, label]) => (
                                <button key={value} data-pg-isotope-filter={value}>
                                    {label}
                                </button>
                            ))}
                        </div>
                        <div className="row" role="group" aria-label="Order" data-pg-isotope-for="walls">
                            <span>Order</span>
                            <button data-pg-isotope-sort="">As written</button>
                            <button data-pg-isotope-sort="-year">Newest</button>
                            <button data-pg-isotope-sort="year">Oldest</button>
                        </div>
                        {data ? <Walls projects={data.PROJECTS} /> : <WallsWaiting />}
                        <Said />
                    </section>
                </main>
                <div className="pg-bodyDown">
                    <footer className="foot">@plusguard/isotope</footer>
                </div>
            </div>
        </>
    );
}

/* ---------- The example's own: the colour scheme, one for every example ---- */

function SchemeSwitch() {
    const [choice, setChoice] = useScheme();
    // Before the paint, not after it: no flash of the other one.
    useLayoutEffect(() => {
        const system = matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const dark = choice === "dark" || (choice === "system" && system.matches);
            document.documentElement.dataset.scheme = dark ? "dark" : "light";
        };
        apply();
        system.addEventListener("change", apply);
        return () => system.removeEventListener("change", apply);
    }, [choice]);
    return (
        <div className="scheme" role="group" aria-label="Colour scheme">
            {["system", "light", "dark"].map((c) => (
                <button key={c} type="button" aria-pressed={c === choice} onClick={() => setChoice(c)}>
                    {c[0].toUpperCase() + c.slice(1)}
                </button>
            ))}
        </div>
    );
}

function useScheme() {
    const value = useSyncExternalStore(
        listen,
        () => localStorage.getItem("pg-example-scheme") || "system",
        () => "system",
    );
    const set = (next: string) => {
        localStorage.setItem("pg-example-scheme", next);
        dispatchEvent(new Event("pg-example:kept"));
    };
    return [value, set] as const;
}
function listen(changed: () => void) {
    addEventListener("storage", changed);
    addEventListener("pg-example:kept", changed);
    return () => {
        removeEventListener("storage", changed);
        removeEventListener("pg-example:kept", changed);
    };
}
