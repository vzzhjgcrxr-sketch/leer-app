# Leer-app

Een eenvoudige oefen-app voor kinderen: **rekenen** en **klokkijken**.
Werkt in de browser en kan op een iPad als app op het beginscherm worden gezet.

## Bestanden

| Bestand | Waarvoor |
|---|---|
| `index.html` | Het skelet van de pagina |
| `style.css` | Kleuren en opmaak |
| `app.js` | Alle logica: schermen, sommen, klok, profielen |
| `sw.js` | Zorgt dat de app ook offline werkt |
| `manifest.webmanifest` | Naam en icoon voor "Zet op beginscherm" |
| `icons/` | Het app-icoon |

## Privacy

Er worden geen gegevens verstuurd. Namen en voortgang staan alleen
in de lokale opslag van het apparaat zelf.

## Lokaal testen

```bash
python3 -m http.server 8000
```

Open daarna http://localhost:8000 in de browser.
