import type { Article, Project } from "./Example";

/*
 * What the page's server sends. Made up: on a site, your own answer — or the HTML
 * itself, with no wait at all. The files are examples/static/media's, here in
 * public/media.
 */
export const PROJECTS: Project[] = [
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

export const ARTICLES: Article[] = [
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
