"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import "lenis/dist/lenis.css";
import { initIsotope } from "@plusguard/isotope";
import { initMasonry } from "@plusguard/masonry";
import "@plusguard/isotope/index.css";
import "@plusguard/masonry/index.css";

/*
 * Mount once, high in the tree: every grid and every control on the page —
 * those rendered later too — answers from then on. React draws the cards
 * and the controls; the script owns what they show: which cards are
 * hidden, their order, aria-pressed, a checkbox's tick, the counts. So the
 * controls here are left uncontrolled — no aria-pressed, checked or value
 * from React.
 */
export function IsotopeInit() {
    useEffect(() => initIsotope(), []);
    return null;
}

/* Section 3's grid is masonry's too. */
export function MasonryInit() {
    useEffect(() => initMasonry(), []);
    return null;
}

/* With Lenis: told the new height at once after each change, not a quarter
   of a second later. */
function LenisResize() {
    const lenis = useLenis();
    useEffect(() => {
        if (!lenis) return;
        const resize = () => lenis.resize();
        const grids = document.querySelectorAll("[data-pg-isotope]");
        grids.forEach((g) => {
            g.addEventListener("pg-isotope:filter", resize);
            g.addEventListener("pg-masonry:layout", resize);
        });
        return () =>
            grids.forEach((g) => {
                g.removeEventListener("pg-isotope:filter", resize);
                g.removeEventListener("pg-masonry:layout", resize);
            });
    }, [lenis]);
    return null;
}

type Detail = { visible: number; total: number; filter: Record<string, string[]>; search: string; sort: string };

/* What a grid said last — pg-isotope:filter. */
function Said({ grid }: { grid: RefObject<HTMLDivElement | null> }) {
    const [text, setText] = useState("");
    useEffect(() => {
        const el = grid.current;
        if (!el) return;
        const on = (e: Event) => {
            const { visible, total, filter, search, sort } = (e as CustomEvent<Detail>).detail;
            const chosen = Object.entries(filter)
                .filter(([, v]) => v.length)
                .map(([k, v]) => `${k}: ${v.join(", ")}`);
            if (search) chosen.push(`"${search}"`);
            if (sort) chosen.push(`sort ${sort}`);
            setText(`pg-isotope:filter — ${visible} of ${total}${chosen.length ? ` · ${chosen.join(" · ")}` : ""}`);
        };
        el.addEventListener("pg-isotope:filter", on);
        return () => el.removeEventListener("pg-isotope:filter", on);
    }, [grid]);
    return <p className="said">{text}</p>;
}

/* 1, 3 · The projects: a picture, a name, where and when. */
const PROJECTS: [string, string, number, string, number, number, number][] = [
    ["Glass hall in the park", "Istanbul", 2021, "halls gardens", 1, 800, 450],
    ["Steel net pavilion", "İzmir", 2019, "roofs gardens", 2, 480, 640],
    ["Atrium, five floors", "Ankara", 2022, "halls", 3, 480, 480],
    ["Tower open at the top", "Istanbul", 2023, "roofs", 4, 800, 600],
    ["Round reading room", "Bursa", 2018, "halls roofs", 5, 480, 720],
    ["Wooden screen", "Antalya", 2020, "wood", 6, 800, 450],
    ["Glass roof over a market", "Konya", 2017, "roofs", 7, 480, 640],
    ["Curved glass hall", "Eskişehir", 2024, "halls", 8, 480, 480],
    ["Low roof over a garden", "Muğla", 2016, "roofs gardens", 9, 480, 600],
    ["Tables between trees", "Istanbul", 2021, "gardens", 10, 800, 600],
    ["Skylight in a wooden ceiling", "Kayseri", 2019, "wood roofs", 11, 480, 720],
    ["Domed halls by the water", "Istanbul", 2025, "halls", 12, 800, 450],
];

const KINDS: [string, string][] = [
    ["halls", "Halls"],
    ["roofs", "Roofs"],
    ["gardens", "Gardens"],
    ["wood", "Wood"],
];

function Projects() {
    const grid = useRef<HTMLDivElement>(null);
    return (
        <>
            <div className="row" role="group" aria-label="Kind" data-pg-isotope-for="projects" data-pg-isotope-group="type">
                <button data-pg-isotope-filter="*">
                    All<span data-pg-isotope-count></span>
                </button>
                {KINDS.map(([value, label]) => (
                    <button key={value} data-pg-isotope-filter={value}>
                        {label}
                        <span data-pg-isotope-count></span>
                    </button>
                ))}
            </div>
            <div
                ref={grid}
                id="projects"
                className="projects"
                data-pg-isotope=""
                data-pg-masonry=""
                data-pg-masonry-layout="rows"
            >
                {PROJECTS.map(([name, city, year, tags, n, w, h]) => (
                    <article key={name} className="project" data-pg-isotope-tags={tags}>
                        <div className="pg-imageGroup">
                            <img src={`media/gallery-${n}-small.jpg`} width={w} height={h} alt="" loading="lazy" />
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
            <Said grid={grid} />
        </>
    );
}

/* 2 · The journal: a title, a line, its topics, its kind and how many
   minutes it takes to read — up to seven is short. */
const ARTICLES: [title: string, line: string, topics: string, kind: string, minutes: number][] = [
    ["How a glass roof stays clean", "Rain, slope and a coating that sheds the dust.", "glass", "guide", 6],
    ["The steel net, knot by knot", "Why the pavilion's net is welded only where it crosses.", "steel", "story", 12],
    ["Timber in winter", "What a wooden front does when the frost comes.", "wood", "guide", 5],
    ["Light through five floors", "Bringing daylight down to the bottom of an atrium.", "glass", "story", 10],
    ["Talking to the welders", "Three days on site with the team that built the net.", "steel", "interview", 8],
    ["Before you choose a glass", "Ten questions to ask, from heat to cleaning.", "glass", "checklist", 4],
    ["A garden on the roof", "Soil, water and roots, a floor above the street.", "green", "guide", 9],
    ["The carpenter's notebook", "Joints drawn by hand for the hall's timber frame — the ones that held and the ones that did not.", "wood", "interview", 14],
    ["Planting under glass", "Which trees grow in a covered courtyard.", "green glass", "story", 7],
    ["Steel that rusts on purpose", "Weathering steel: where it works and where it stains.", "steel", "guide", 11],
    ["Opening day", "The park hall, the morning it opened.", "glass", "story", 3],
    ["Checking a wooden deck", "What to look at each spring, board by board.", "wood", "checklist", 4],
    ["Shade without a wall", "Trees, slats and a net as a sunscreen.", "green steel", "story", 9],
    ["Asking the gardener", "A year of the roof garden, season by season.", "green", "interview", 6],
];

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

function Journal() {
    const grid = useRef<HTMLDivElement>(null);
    return (
        <>
            <div className="row">
                <span>Topic</span>
                <div className="checks" role="group" aria-label="Topic" data-pg-isotope-for="journal" data-pg-isotope-group="topic">
                    {TOPICS.map(([value, label]) => (
                        <label key={value}>
                            <input type="checkbox" data-pg-isotope-filter={value} />
                            {label}
                            <span data-pg-isotope-count></span>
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
                        <span data-pg-isotope-count></span>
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
            <p className="result" data-pg-isotope-for="journal" aria-live="polite">
                <span data-pg-isotope-result></span> of {ARTICLES.length} articles
            </p>
            <div
                ref={grid}
                id="journal"
                className="journal"
                data-pg-isotope=""
                data-pg-isotope-url=""
                data-pg-masonry=""
                data-pg-masonry-layout="rows"
                data-pg-masonry-stretch=""
            >
                {ARTICLES.map(([title, line, topics, kind, minutes]) => (
                    <article key={title} className="article" data-pg-isotope-tags={`${topics} ${kind} ${minutes <= 7 ? "short" : "long"}`}>
                        <h3>{title}</h3>
                        <p>{line}</p>
                        <p className="meta">
                            {ARTICLE_KINDS.find(([value]) => value === kind)?.[2]} · {minutes} min
                        </p>
                    </article>
                ))}
            </div>
            <p className="empty" data-pg-isotope-for="journal" data-pg-isotope-empty="">
                No articles with all of these.
                <button data-pg-isotope-for="journal" data-pg-isotope-reset="">
                    Clear
                </button>
            </p>
            <Said grid={grid} />
        </>
    );
}

/* 3 · Cascading: the pictures at their own shapes. */
function Walls() {
    const grid = useRef<HTMLDivElement>(null);
    return (
        <>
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
            <div ref={grid} id="walls" className="walls" data-pg-isotope="" data-pg-masonry="">
                {PROJECTS.map(([name, , year, tags, n, w, h]) => (
                    <article key={name} className="wall" data-pg-isotope-tags={tags} data-pg-isotope-sort-year={year}>
                        <div className="pg-imageGroup" style={{ aspectRatio: `${w} / ${h}` }}>
                            <img src={`media/gallery-${n}-small.jpg`} width={w} height={h} alt="" loading="lazy" />
                        </div>
                        <div className="words">
                            {name} <span>· {year}</span>
                        </div>
                    </article>
                ))}
            </div>
            <Said grid={grid} />
        </>
    );
}

/* The page reads its address once it is drawn: ?lenis. */
function useQuery(): URLSearchParams | null {
    const [query, setQuery] = useState<URLSearchParams | null>(null);
    useEffect(() => setQuery(new URLSearchParams(location.search)), []);
    return query;
}

/* A switch's link: the page's other choices kept — the journal's too, as they
   change — its own set. */
function Switch({ name, value, children }: { name: string; value: string; children: ReactNode }) {
    const [href, setHref] = useState("?");
    const [now, setNow] = useState(false);
    useEffect(() => {
        const update = () => {
            const query = new URLSearchParams(location.search);
            const next = new URLSearchParams(query);
            next.delete(name);
            if (value) next.append(name, "");
            const text = next.toString().replace(/=(&|$)/g, "$1").replace(/%2C/gi, ",");
            setHref(text ? `?${text}` : "?");
            setNow((query.has(name) ? "on" : "") === value);
        };
        update();
        const journal = document.getElementById("journal");
        journal?.addEventListener("pg-isotope:filter", update);
        addEventListener("popstate", update);
        return () => {
            journal?.removeEventListener("pg-isotope:filter", update);
            removeEventListener("popstate", update);
        };
    }, [name, value]);
    return (
        <a href={href} aria-current={now ? "true" : undefined}>
            {children}
        </a>
    );
}

export default function Example() {
    const query = useQuery();
    if (!query) return null;

    return (
        <>
            {query.has("lenis") && (
                <ReactLenis root options={{ autoRaf: true }}>
                    <LenisResize />
                </ReactLenis>
            )}
            <div>
                <header>
                    <h1>isotope</h1>
                    <p>
                        Filter and sort the cards on a page. The buttons, the checkboxes, the search box and the order are
                        HTML attributes. Where the cards stand is the grid&apos;s: on a <code>@plusguard/masonry</code>{" "}
                        grid — all three here — the cards that go fade out, those that come fade in, the rest glide to
                        their places. For sets that are all on the page.
                    </p>
                    <div className="row">
                        <span>Scroll</span>
                        <Switch name="lenis" value="">
                            The browser&apos;s own
                        </Switch>
                        <Switch name="lenis" value="on">
                            With Lenis
                        </Switch>
                    </div>
                </header>

                <section>
                    <h2>1 · Projects, by kind</h2>
                    <p>
                        One group of buttons — one kind at a time; a project may be of two kinds
                        (<code>data-pg-isotope-tags=&quot;halls gardens&quot;</code>). The numbers are how many each would
                        show. A masonry grid in rows (<code>data-pg-masonry-layout=&quot;rows&quot;</code>): under{" "}
                        <code>[data-pg-isotope-active=&quot;all&quot;]</code> the cards are smaller, one column more.
                    </p>
                    <Projects />
                </section>

                <section>
                    <h2>2 · The studio&apos;s journal</h2>
                    <p>
                        Topics are checkboxes, kinds are buttons that take more than one
                        (<code>data-pg-isotope-multiple</code>): an article shows if it is on any of the topics ticked{" "}
                        <em>and</em> of any of the kinds pressed, <em>and</em> of the length chosen — a{" "}
                        <code>&lt;select&gt;</code> is a group by itself — <em>and</em> has every word typed. The
                        choice is in the address (<code>data-pg-isotope-url</code>) — copy it, or go back and forward.
                        Masonry in rows of the same height (<code>data-pg-masonry-stretch</code>).
                    </p>
                    <Journal />
                </section>

                <section>
                    <h2>3 · At their own shapes</h2>
                    <p>
                        Masonry cascading, as it is by itself: the pictures at their own shapes, each to the shortest
                        column. isotope says which cards show and in what order — sorted by buttons, the year either way
                        — and masonry places them.
                    </p>
                    <Walls />
                </section>
            </div>
            {/* Last: their effects run after the pages' listeners are on. */}
            <MasonryInit />
            <IsotopeInit />
        </>
    );
}
