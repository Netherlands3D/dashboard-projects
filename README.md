# Netherlands3D dashboard gallery

- [Open de galerij](https://netherlands3d.eu/dashboard-projects/)
- [Dashboardprojecten beheren](https://netherlands3d.eu/dashboard-projects/beheer.html)

## Beheertoegang

Het beheer gebruikt een persoonlijk, **fine-grained** GitHub-token van een Netherlands3D-organisatielid met schrijfrechten voor deze repository. De beheerlink zelf verleent geen schrijfrechten.

1. Maak het token aan onder [GitHub → Settings → Developer settings → Fine-grained tokens](https://github.com/settings/personal-access-tokens/new).
2. Kies **Netherlands3D** als resource owner, **Only select repositories** en uitsluitend **dashboard-projects**. Geef de repositorymachtiging **Contents: Read and write**. Kies een korte geldigheidsduur.
3. Vraag indien nodig de organisatiebeheerder om het token goed te keuren. Open de beheerpagina via HTTPS en verbind het token daar. Het token wordt vanuit de browser alleen aan de GitHub API gestuurd en blijft alleen in het geheugen van de geopende beheerpagina.

Geef alleen vertrouwde redacteuren schrijfrechten op deze bronrepository. Contents-schrijfrechten gelden ook voor de overige bestanden in deze repository. Er is geen afzonderlijke beheerrol voor uitsluitend de catalogus.

## Publiceren

Een naam, korte beschrijving en .nl3d-bestand zijn vereist voor een nieuw project. Bij een update kun je alleen de metadata wijzigen of het bestand vervangen. De bestaande projectlink blijft geldig. Bij verwijderen verdwijnt het project uit de galerij en uit de huidige bronbestanden. Oudere versies blijven in de openbare Git-geschiedenis.

Het bestand en de catalogus worden samen in één commit gepubliceerd. Bij gelijktijdige wijzigingen wordt de branch niet geforceerd overschreven. Vernieuw de beheerpagina en probeer dan opnieuw. GitHub Pages bouwt vanuit de hoofdbranch en heeft tijd nodig om wijzigingen openbaar te maken.

Publiceer alleen bestanden die openbaar beschikbaar mogen worden. Het beheer accepteert gewone en volledig met AES-256 beveiligde NL3D-projecten tot 50 MB, met maximaal 500 MB aan uitgepakte inhoud. Gebruik de beveiligde export om een wachtwoord te vereisen. Het versleutelde bestand, de titel en de beschrijving zijn openbaar. Deel het wachtwoord afzonderlijk. Twin vraagt erom bij het openen in de viewer of de bibliotheek. Het voorbeeldproject is gebaseerd op het openbare Twin-template. Zie LICENSE.txt.

**Open in NL3D** vereist een Twin-build met de ondersteuning voor de queryparameter `dashboardProject`.
