# Leer-app

Een eenvoudige oefen-app voor kinderen: **rekenen**, **klokkijken**, **topografie** en **breinbrekers** (logica).
Werkt in de browser en kan op een iPad als app op het beginscherm worden gezet.

## Bestanden

| Bestand | Waarvoor |
|---|---|
| `index.html` | Het skelet van de pagina |
| `style.css` | Kleuren en opmaak |
| `app.js` | De basis: profielen, menu's, oefenrondes, tafels en klokkijken |
| `rekenen.js` | Sommen, deelsommen, getallenlijn en geld |
| `procenten.js` | Breuken & procenten |
| `topo.js` | Topografie van Nederland |
| `topo-data.js` | De kaart van Nederland (provincies en plaatsen) |
| `logica.js` | Breinbrekers: patronen, getallenreeksen, puzzelvakken, wat hoort er niet bij, analogieën, redeneren |
| `spellen.js` | Breinbrekers: sudoku, robotje programmeren, codekraker |
| `sw.js` | Zorgt dat de app ook offline werkt |
| `manifest.webmanifest` | Naam en icoon voor "Zet op beginscherm" |
| `icons/` | Het app-icoon |

## Privacy

Er worden geen gegevens verstuurd. Namen en voortgang staan alleen
in de lokale opslag van het apparaat zelf.

## Bronnen

De provinciegrenzen komen van CBS / Kadaster (via cartomap.github.io),
licentie [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Lokaal testen

```bash
python3 -m http.server 8000
```

Open daarna http://localhost:8000 in de browser.
