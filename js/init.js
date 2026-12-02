// Mounts the interactive components that exist on the page.
import { mountCarousel } from "./carousel.js";

document.querySelectorAll("[data-carousel]").forEach((el) => mountCarousel(el));
