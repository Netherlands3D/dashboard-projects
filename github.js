import { projectPath, validateCatalogue } from "./catalogue.js";

const endpoint = "https://api.github.com";
const repo = "/repos/Netherlands3D/dashboard-projects";
const ref = `${repo}/git/refs/heads/main`;

export class GalleryRepository {
  #token;
  constructor(token) {
    this.#token = token;
  }

  async #request(path, method = "GET", data) {
    const response = await fetch(endpoint + path, {
      method,
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      headers: {
        "Accept": "application/vnd.github+json",
        "Authorization": `Bearer ${this.#token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(data && { "Content-Type": "application/json" })
      },
      body: data ? JSON.stringify(data) : undefined
    });

    if (response.status === 401) throw new Error("Je GitHub-token is verlopen of ongeldig.");
    if (response.status === 403 || response.status === 404) {
      throw new Error("GitHub geeft geen toegang. Controleer de repositoryrechten en of je token is goedgekeurd.");
    }
    if (!response.ok) throw new Error(`GitHub heeft de wijziging niet verwerkt (HTTP ${response.status}).`);
    return response.json();
  }

  async connect() {
    const [user, repository] = await Promise.all([this.#request("/user"), this.#request(repo)]);
    if (!repository.permissions?.push) throw new Error("Je GitHub-account heeft geen schrijfrechten voor deze galerij.");
    return user.login;
  }

  async load() {
    const branch = await this.#request(ref);
    const head = branch.object.sha;
    const file = await this.#request(`${repo}/contents/catalogue.json?ref=${head}`);
    const bytes = Uint8Array.from(atob(file.content), character => character.charCodeAt(0));
    return { head, catalogue: validateCatalogue(JSON.parse(new TextDecoder().decode(bytes))) };
  }

  async publish({ head, catalogue, id, bytes, remove = false, message }) {
    const branch = await this.#request(ref);
    if (branch.object.sha !== head) throw new Error("De galerij is intussen gewijzigd. Vernieuw het beheer en probeer opnieuw.");

    const commit = await this.#request(`${repo}/git/commits/${head}`);
    const changes = [{ path: "catalogue.json", mode: "100644", type: "blob", content: JSON.stringify(catalogue, null, 2) + "\n" }];

    if (remove || bytes) {
      let sha = null;
      if (bytes) {
        let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 16384) {
          binary += String.fromCharCode(...bytes.subarray(offset, offset + 16384));
        }
        const blob = await this.#request(`${repo}/git/blobs`, "POST", { content: btoa(binary), encoding: "base64" });
        sha = blob.sha;
      }
      changes.push({ path: projectPath(id), mode: "100644", type: "blob", sha });
    }

    const tree = await this.#request(`${repo}/git/trees`, "POST", { base_tree: commit.tree.sha, tree: changes });
    const next = await this.#request(`${repo}/git/commits`, "POST", { message, tree: tree.sha, parents: [head] });
    await this.#request(ref, "PATCH", { sha: next.sha, force: false });
    return { head: next.sha, catalogue };
  }
}
