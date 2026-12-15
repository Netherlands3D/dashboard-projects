export const projectId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const projectPath = id => `projects/${id}.nl3d`;
// Use the Dashboarding preview until the main Twin viewer supports dashboardProject.
export const viewerUrl = id => `https://protofunk.github.io/twin-dashboarding/?dashboardProject=${encodeURIComponent(id)}`;

export function validateCatalogue(value) {
  const ids = new Set();
  if (!Array.isArray(value?.projects)) throw new Error("De catalogus heeft een ongeldig formaat.");
  for (const project of value.projects) {
    if (typeof project?.id !== "string" || !projectId.test(project.id) || ids.has(project.id) ||
        typeof project.title !== "string" || typeof project.description !== "string") {
      throw new Error("De catalogus bevat een ongeldig project.");
    }
    ids.add(project.id);
  }
  return value;
}
