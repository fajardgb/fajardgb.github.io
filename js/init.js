// Mounts the interactive components that exist on the page.
import { mountCarousel } from "./carousel.js";
import { mountSwarm } from "./swarm.js";
import { mountJourney } from "./journey.js";

document.querySelectorAll("[data-carousel]").forEach((el) => mountCarousel(el));
document.querySelectorAll("[data-swarm]").forEach((el) => mountSwarm(el));
document.querySelectorAll("[data-journey]").forEach((el) => mountJourney(el));
