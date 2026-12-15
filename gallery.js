import { projectPath, validateCatalogue, viewerUrl } from "./catalogue.js?v=2";

const status = document.querySelector("#status");
const grid = document.querySelector("#projects");
const template = document.querySelector("#project-template");

try {
  const response = await fetch("./catalogue.json", { cache: "no-cache" });
  if (!response.ok) throw new Error("Catalogue unavailable");
  const { projects } = validateCatalogue(await response.json());
  for (const project of projects) {
    const card = template.content.cloneNode(true);
    card.querySelector("h2").textContent = project.title;
    card.querySelector(".description").textContent = project.description;
    card.querySelector("[data-open]").href = viewerUrl(project.id);
    card.querySelector("[data-download]").href = projectPath(project.id);
    grid.append(card);
  }
  status.textContent = projects.length ? "" : "Er zijn nog geen projecten gepubliceerd.";
} catch {
  status.textContent = "De projecten konden niet worden geladen. Vernieuw de pagina om het opnieuw te proberen.";
}
