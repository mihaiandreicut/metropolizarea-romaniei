# Metropolizarea României

Hartă interactivă și raport pentru o propunere de reformă administrativ-teritorială: 8 regiuni de dezvoltare, județe ca limite și circumscripții, zone metropolitane și districte (circumscripțiile judecătoriilor), comune comasate.

**Site: [mihaiandreicut.github.io/metropolizarea-romaniei](https://mihaiandreicut.github.io/metropolizarea-romaniei/)** · [Panoul](https://mihaiandreicut.github.io/metropolizarea-romaniei/) · [Harta](https://mihaiandreicut.github.io/metropolizarea-romaniei/harta.html) · [Simulările](https://mihaiandreicut.github.io/metropolizarea-romaniei/simulari.html) · [Localitatea mea](https://mihaiandreicut.github.io/metropolizarea-romaniei/localitatea.html) · [Raportul](https://mihaiandreicut.github.io/metropolizarea-romaniei/raport.html) · [Sinteza](https://mihaiandreicut.github.io/metropolizarea-romaniei/sinteza.html)

| | |
|---|---|
| **3.181 → 1.441** comune și orașe | **7,2 mld. lei** pe an eliberați din administrație (între 5,0 și 9,5, după ipoteze) |
| **798 → 597 lei** costul primăriei pe locuitor | **57 mld. lei** apă și canalizare pentru toți: 8 ani de economie |
| **44.251 → 20.988** aleși locali și județeni | **2,1 → 4,9 min** drumul mediu până la primărie (290 de sate la peste 30 de minute) |

## Cum arată

[![Panoul de pe prima pagină: bara de simulări, cifra mare și cifrele de bază](img/capturi/panou.jpg)](https://mihaiandreicut.github.io/metropolizarea-romaniei/)

[![De unde vin banii, curba costului pe locuitor și harta costului, azi și după comasare](img/capturi/panou-grafice.jpg)](https://mihaiandreicut.github.io/metropolizarea-romaniei/)

| Simularea pe un județ (Brașov), pas cu pas | Regiunile: cele 15 curți de apel, cu București–Ilfov separat |
|---|---|
| [![Județul Brașov: 58 de UAT-uri devin 34 de unități](img/capturi/harta-judet.jpg)](https://mihaiandreicut.github.io/metropolizarea-romaniei/harta.html#judet=8) | [![Cele 16 regiuni ale variantei curților de apel](img/capturi/regiuni-curti-apel.jpg)](https://mihaiandreicut.github.io/metropolizarea-romaniei/harta.html#regiuni=curte-apel) |

| Localitatea mea: fișa satului Viscri | Pe telefon |
|---|---|
| [![Viscri: cu cine se unește comuna, drumul, costul primăriei, banii eliberați](img/capturi/localitatea.jpg)](https://mihaiandreicut.github.io/metropolizarea-romaniei/localitatea.html#sat=40759) | [![Panoul pe telefon](img/capturi/panou-telefon.jpg)](https://mihaiandreicut.github.io/metropolizarea-romaniei/) |

Cifrele de mai sus vin din `date/panou.json` (`node unelte/panou.js`); capturile sunt din 18 noiembrie 2026.

## Ce e în proiect

Pagini:

- `index.html` — panoul de pe prima pagină, în patru zone: **sinteza datelor** (cifrele de bază, de unde vin banii, curba costului pe locuitor, harta costului, administrația azi și propus, regiunile), **plusvaloarea** (graficul mare cu economia adunată an de an față de costul apei și canalizării pentru toți, golul de canalizare pe regiuni, potrivirea cu fondurile UE 2028–2034, cinci obiective, instituțiile județene care urcă la regiune, GAL-urile azi și în model, cu sursele), **simulările** (fiecare variantă de regiuni și de comasare, cu harta ei mică și cifrele ei, plus tabelul variantelor) și **județele, pe regiuni** (cum aduc GAL-urile tot mai mulți bani, în cinci pași; pe file de regiuni, câte un card pe județ cu harta lui din `img/judete/`, cifrele lui, GAL-urile azi și în model și ce au de făcut; apoi tabelul cu căutare, filtru și sortare); sus, bara cu toate simulările (date din `date/panou.json`, hărțile mici din `img/panou/`); legăturile vechi `index.html#judet=…`, `#tara`, `#regiuni=…` duc la `harta.html`
- `simulari.html` — toate simulările, fiecare cu legătura ei directă pe hartă
- `localitatea.html` — „Localitatea mea”: cauți un sat, o comună sau un oraș (sau lași pagina să te găsească) și vezi pe loc cu cine se unește, drumul până la primărie, costul primăriei, banii eliberați și ce se poate face cu ei; cu imagine de distribuit
- `harta.html` — harta: simularea pas cu pas pe toată țara, pe o regiune sau pe un județ (teritoriul, regulile, raportul înainte și după, cu țara desfăcută pe regiuni și regiunea pe județe; legături directe `harta.html#tara`, `#regiune=N`, `#judet=COD`), plus explorarea liberă (regiuni, districte, comune comasate, indicatori pe UAT)
- `raport.html` — raportul cu cifre pe județe, costuri și economii
- `sinteza.html` — sinteza și regulile de comasare
- `principii.html` — principiile (administrativ vs. funcțional)
- `metodologie.html` — metoda și sursele

Site static, fără build: se deschide prin orice server HTTP (`python -m http.server`) sau direct prin GitHub Pages. Salvarea alegerilor de pe hartă (`date/corectii-districte.json`) cere `python unelte/server.py 8781`.

Scripturile de prelucrare a datelor sunt în `unelte/`. Populația de referință (rezidenții estimați pe UAT la 1 ianuarie, ultimul an publicat de INS: recensământul 2021, cu evoluția după domiciliu — plafonată la ±15% în afara zonelor periurbane, ca înscrierile în masă la domiciliu să nu treacă drept locuitori — adus la populația rezidentă pe județe) se actualizează cu `python unelte/populatie.py`; cifrele citate în sinteză se refac cu `node unelte/cifre.js`, fișele din „Localitatea mea” (`date/fise-localitati.json`) cu `node unelte/fise-localitati.js`, datele panoului (`date/panou.json`) cu `node unelte/panou.js`, harta costului de pe panou (`img/harta-cost.jpg`, cere Playwright) cu `node unelte/harta-cost.js`, hărțile mici ale simulărilor (`img/panou/`, cere Playwright) și ale județelor (`img/judete/`, SVG) cu `node unelte/harti-panou.js`, iar sensibilitatea la ponderile scorului de centralitate cu `node unelte/ponderi-centralitate.js` — de rulat după orice schimbare de reguli sau de date. Datele vin din surse publice: INS TEMPO, data.gov.ro, geo-spatial.org, OpenStreetMap, Wikipedia (CC BY-SA 3.0) și execuția bugetară a UAT-urilor.
