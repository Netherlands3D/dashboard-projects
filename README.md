# Netherlands3D dashboard gallery

Publish these files at the root of `Netherlands3D/dashboard-projects`. In GitHub Pages settings, choose **Deploy from a branch**, select `main` and `/ (root)`, and save. Leave the project repository's custom domain field empty to use the organization's domain if configured.

The target URL is `https://netherlands3d.eu/dashboard-projects/`. Confirm the URL shown in Pages settings and fetch `/dashboard-projects/projects/amsterdam.nl3d` on that same domain. Twin resolves the project against the viewer's origin.

The **Open in NL3D** button requires a deployed Twin build containing the `dashboardProject` startup parameter from the `feature/db-library` changes. The test file is based on the public Netherlands3D Twin project template, with its camera position set to Amsterdam. It contains no working dashboard export, XLSX data or project models. See LICENSE.txt for the template's licence.

To add a project, publish its `.nl3d` file in `projects/`, add the same ID and paths to the gallery and `catalogue.json`, and set the viewer query value to that ID. Files on public Pages are publicly downloadable.
