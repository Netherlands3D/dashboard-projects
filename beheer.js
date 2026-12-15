import { readProjectArchive } from "./archive.js?v=2";
import { projectPath, viewerUrl } from "./catalogue.js?v=2";
import { GalleryRepository } from "./github.js";

const find = id => document.getElementById(id);
const status = find("status");
const access = find("access");
const credential = find("credential");
const workspace = find("workspace");
const list = find("editor-list");
const form = find("project-form");
const title = find("project-title");
const description = find("project-description");
const file = find("project-file");
let repository;
let current;
let editing;

function report(message, error = false) {
  status.textContent = message;
  status.classList.toggle("error", error);
}

function edit(project) {
  form.reset();
  editing = project?.id;
  title.value = project?.title ?? "";
  description.value = project?.description ?? "";
  file.required = !editing;
  find("form-title").textContent = editing ? "Project bijwerken" : "Project toevoegen";
  find("save-project").textContent = editing ? "Wijzigingen publiceren" : "Publiceren";
  find("new-project").hidden = !editing;
  find("file-help").textContent = editing
    ? "Kies een .nl3d-bestand (max. 50 MB) om de huidige versie te vervangen. Gebruik de beveiligde export als een wachtwoord vereist is."
    : "Maximaal 50 MB. Het bestand is openbaar. Upload de beveiligde NL3D-export als een wachtwoord vereist is.";
}

function render() {
  list.replaceChildren();
  if (!current.catalogue.projects.length) list.textContent = "Er zijn nog geen projecten gepubliceerd.";
  for (const project of current.catalogue.projects) {
    const row = document.createElement("div");
    row.className = "editor-row";
    const name = document.createElement("strong");
    name.textContent = project.title;
    const actions = document.createElement("div");
    actions.className = "actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "button secondary";
    editButton.textContent = "Bewerken";
    editButton.setAttribute("aria-label", `Bewerken: ${project.title}`);
    editButton.onclick = () => { edit(project); title.focus(); };

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "button secondary danger";
    removeButton.textContent = "Verwijderen";
    removeButton.setAttribute("aria-label", `Verwijderen: ${project.title}`);
    removeButton.onclick = () => remove(project);

    actions.append(editButton, removeButton);
    row.append(name, actions);
    list.append(row);
  }
}

async function run(container, job) {
  const inputs = [...container.querySelectorAll("input, textarea, button")];
  const previous = inputs.map(input => input.disabled);
  for (const input of inputs) input.disabled = true;
  try { await job(); }
  catch (error) { report(error.message || "Er is iets misgegaan.", true); }
  finally { inputs.forEach((input, i) => { input.disabled = previous[i]; }); }
}

function newId(name) {
  const base = name.normalize("NFD").replace(/\p{Mark}+/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 65).replace(/^-|-$/g, "") || "project";
  const used = new Set(current.catalogue.projects.map(project => project.id));
  let id = base;
  for (let i = 2; used.has(id); i++) id = `${base}-${i}`;
  return id;
}

async function remove(project) {
  if (!window.confirm(`“${project.title}” uit de openbare galerij verwijderen? Het bestand blijft beschikbaar in de Git-geschiedenis.`)) return;
  await run(workspace, async () => {
    report("Project verwijderen…");
    const projects = current.catalogue.projects.filter(item => item.id !== project.id);
    current = await repository.publish({ ...current, catalogue: { ...current.catalogue, projects }, id: project.id, remove: true, message: `Verwijder dashboard ${project.id}` });
    if (editing === project.id) edit();
    render();
    report("Project verwijderd. GitHub Pages werkt de galerij bij.");
  });
}

access.addEventListener("submit", async event => {
  event.preventDefault();
  const token = credential.value.trim();
  credential.value = "";
  if (location.protocol !== "https:" || location.hostname !== "netherlands3d.eu") {
    report("Open het beheer via https://netherlands3d.eu/dashboard-projects/beheer.html.", true);
    return;
  }
  if (!/^github_pat_[A-Za-z0-9_]+$/.test(token)) {
    report("Gebruik een fine-grained GitHub-token.", true);
    return;
  }
  await run(access, async () => {
    report("Verbinding maken met GitHub…");
    const candidate = new GalleryRepository(token);
    const login = await candidate.connect();
    current = await candidate.load();
    repository = candidate;
    find("editor-name").textContent = `Verbonden als ${login}`;
    access.hidden = true;
    workspace.hidden = false;
    edit();
    render();
    report("");
  });
});

find("disconnect").onclick = () => {
  repository = undefined;
  current = undefined;
  editing = undefined;
  list.replaceChildren();
  form.reset();
  workspace.hidden = true;
  access.hidden = false;
  report("Verbinding verbroken.");
  credential.focus();
};

find("new-project").onclick = () => { edit(); title.focus(); };

form.addEventListener("submit", async event => {
  event.preventDefault();
  const name = title.value.trim();
  const summary = description.value.trim();
  const selectedFile = file.files[0];
  const replacing = Boolean(editing);
  const id = editing || newId(name);
  if (!name || !summary || (!replacing && !selectedFile)) {
    report("Vul de naam en beschrijving in en kies voor een nieuw project een .nl3d-bestand.", true);
    return;
  }
  await run(workspace, async () => {
    report("Project controleren en publiceren…");
    const bytes = selectedFile ? await readProjectArchive(selectedFile) : null;
    const entry = { id, title: name, description: summary, project: projectPath(id), viewer: viewerUrl(id) };
    const catalogue = { ...current.catalogue, projects: replacing
      ? current.catalogue.projects.map(project => project.id === id ? { ...project, ...entry } : project)
      : [...current.catalogue.projects, entry] };
    current = await repository.publish({ ...current, catalogue, id, bytes, message: `${replacing ? "Werk dashboard bij" : "Voeg dashboard toe"} ${id}` });
    edit();
    render();
    report("Opgeslagen. GitHub Pages werkt de galerij bij.");
  });
});
