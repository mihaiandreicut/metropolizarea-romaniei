/* ============================================================================
   adp-panou.js — panoul de pe prima pagină (index.html)

   Citește date/panou.json (scris de unelte/panou.js, cu aceleași module ca
   harta și raportul) și desenează: cifra mare, cifrele de bază, de unde vin
   banii, curba costului pe locuitor, regiunile, variantele de regiuni și
   tabelul județelor, cu filtre și sortare. Graficele sunt SVG desenat aici,
   colorat cu tokenii temei (css/adp-tema.css), deci urmează și modul întunecat.
   ========================================================================== */
(function () {
    "use strict";

    const NF = new Intl.NumberFormat("ro-RO");
    const NF1 = new Intl.NumberFormat("ro-RO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const $ = s => document.querySelector(s);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const mld = v => `${NF1.format(v / 1e9)} mld. lei`;
    const mil = v => `${NF1.format(v / 1e6)} mil. lei`;
    const bani = v => Math.abs(v) >= 1e9 ? mld(v) : mil(v);
    const procent = (a, b) => `${b < a ? "−" : "+"}${NF.format(Math.round(100 * Math.abs(b - a) / a))}%`;
    const cate = (n, sg, pl) => {
        if (n === 1) return `1 ${sg}`;
        const rest = n % 100;
        return `${NF.format(n)} ${n && (rest === 0 || rest >= 20) ? "de " : ""}${pl}`;
    };
    let D = null;

    // ------------------------------------------------------------ tooltip comun
    const tip = $("#pn-tooltip");
    function legaTooltip(cont) {
        cont.addEventListener("mousemove", e => {
            const t = e.target.closest("[data-tip]");
            if (!t) { tip.hidden = true; return; }
            tip.innerHTML = t.getAttribute("data-tip");
            tip.hidden = false;
            const l = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8);
            tip.style.left = `${l}px`;
            tip.style.top = `${e.clientY + 14}px`;
        });
        cont.addEventListener("mouseleave", () => { tip.hidden = true; });
    }

    // ------------------------------------------------------------ cifra mare și cifrele de bază
    function erou() {
        const b = D.bani, ani = D.retele.total / b.total;
        $("#pn-erou-cifra").innerHTML = `
            <span class="pn-erou-eticheta">Se eliberează în fiecare an</span>
            <strong>${NF1.format(b.total / 1e9)}<small> mld. lei</small></strong>
            <span class="pn-erou-nota">între ${NF1.format(b.plaja[0] / 1e9)} și ${NF1.format(b.plaja[1] / 1e9)} mld., după ipoteze ·
                apă și canalizare pentru toți în <b>${NF.format(Math.round(ani))} ani</b></span>`;
    }

    function kpi() {
        const N = D.national, A = D.alesi, R = D.retele;
        const tile = (eticheta, azi, dupa, nota, clasa, sens) => `
            <article class="pn-kpi-tile ${clasa || ""}">
                <span class="pn-kpi-eticheta">${eticheta}</span>
                <span class="pn-kpi-azi">${azi !== null ? `azi ${azi} <span aria-label="devine">→</span>` : "&nbsp;"}</span>
                <div class="pn-kpi-valori"><strong>${dupa}</strong>${sens ? `<span class="pn-kpi-delta ${sens.clasa}">${sens.text}</span>` : ""}</div>
                <p>${nota}</p>
            </article>`;
        $("#pn-kpi").innerHTML = [
            tile("Comune și orașe", NF.format(N.uat[0]), NF.format(N.uat[1]),
                `sub ${NF.format(D.parametri.pMin)} de locuitori: ${NF.format(N.subPrag[0])} → ${NF.format(N.subPrag[1])}`,
                "", { text: procent(N.uat[0], N.uat[1]), clasa: "bun" }),
            tile("Primăria, pe locuitor", NF.format(Math.round(D.bani.aparatAzi / popCuDate())),
                NF.format(Math.round(D.bani.aparatDupa / popCuDate())) + "<small> lei/an</small>",
                `aparatul tuturor primăriilor: ${NF1.format(D.bani.aparatAzi / 1e9)} → ${NF1.format(D.bani.aparatDupa / 1e9)} mld. lei pe an`,
                "", { text: procent(D.bani.aparatAzi, D.bani.aparatDupa), clasa: "bun" }),
            tile("Apă și canalizare pentru toți", null, NF.format(Math.round(R.total / 1e9)) + "<small> mld. lei</small>",
                `${NF1.format(R.apa.locuitori / 1e6)} mil. de oameni fără apă, ${NF1.format(R.canal.locuitori / 1e6)} mil. fără canalizare: ` +
                `${NF.format(Math.round(R.total / D.bani.total))} ani de economie`, "pn-kpi-accent"),
            tile("Aleși locali și județeni", NF.format(A.total[0]), NF.format(A.total[1]),
                `primari: ${NF.format(A.primari[0])} → ${NF.format(A.primari[1])}; fără București`,
                "", { text: procent(A.total[0], A.total[1]), clasa: "neutru" }),
            tile("Oameni în administrație", NF.format(N.oameni[0]), NF.format(N.oameni[1]),
                "primării, consilii județene, serviciile statului; profesorii și medicii nu intră", "",
                { text: procent(N.oameni[0], N.oameni[1]), clasa: "neutru" }),
            tile("Drumul până la primărie", NF1.format(N.timp[0]), NF1.format(N.timp[1]) + "<small> min</small>",
                `sate la peste ${D.parametri.tMax} de minute: ${NF.format(N.pesteTMax[0])} → ${NF.format(N.pesteTMax[1])}, fiecare cu derogare scrisă`,
                "pn-kpi-atentie", { text: "costul", clasa: "atentie" })
        ].join("");
    }
    // populația cu execuție bugetară (fără București), pentru costul pe locuitor
    const popCuDate = () => D.judete.reduce((a, j) => a + j.populatie, 0);

    // ------------------------------------------------------------ de unde vin banii
    function graficBani() {
        const b = D.bani, L = 640, H = 150, x0 = 8, lat = L - 16;
        const max = Math.ceil(b.plaja[1] / 1e9) * 1e9;
        const x = v => x0 + lat * v / max;
        const parti = [
            { n: "Primării", v: b.primarii, cls: "pn-s1", sigur: true,
                nota: `aparatul scade de la ${NF1.format(b.aparatAzi / 1e9)} la ${NF1.format(b.aparatDupa / 1e9)} mld.; biroul din sat păstrează ${Math.round(b.cota * 100)}%` },
            { n: "Consilii județene", v: b.cj, cls: "pn-s2", sigur: true, nota: `jumătate din aparatul de ${NF1.format(b.aparatCJ / 1e9)} mld.` },
            { n: "Serviciile statului din județe", v: b.stat, cls: "pn-s3", sigur: false, nota: `o cincime din personalul de ${NF1.format(b.personalStat / 1e9)} mld.` }
        ];
        let cursor = 0;
        const yBara = 64, hBara = 40;
        const segmente = parti.map(p => {
            const a = x(cursor), w = x(cursor + p.v) - a;
            cursor += p.v;
            return `<rect class="${p.cls}${p.sigur ? "" : " pn-ipoteza"}" x="${a + 1}" y="${yBara}" width="${Math.max(0, w - 2)}" height="${hBara}" rx="4"
                data-tip="<b>${esc(p.n)}</b><br>${mld(p.v)} pe an (${NF.format(Math.round(100 * p.v / b.total))}%)<br>${esc(p.nota)}"/>`;
        }).join("");
        const ticks = [];
        for (let v = 0; v <= max; v += 1e9) ticks.push(`<line class="pn-grila-linie" x1="${x(v)}" x2="${x(v)}" y1="${yBara - 6}" y2="${yBara + hBara + 6}"/>
            <text class="pn-axa-text" x="${x(v)}" y="${H - 4}" text-anchor="middle">${NF.format(v / 1e9)}</text>`);
        const yP = 30;
        const plaja = `<g class="pn-plaja" data-tip="<b>Plaja ipotezelor</b><br>${mld(b.plaja[0])} – ${mld(b.plaja[1])} pe an<br>biroul din sat 15–35%, consiliul județean −30…−70%, statul −10…−30%">
            <line x1="${x(b.plaja[0])}" x2="${x(b.plaja[1])}" y1="${yP}" y2="${yP}"/>
            <line x1="${x(b.plaja[0])}" x2="${x(b.plaja[0])}" y1="${yP - 7}" y2="${yP + 7}"/>
            <line x1="${x(b.plaja[1])}" x2="${x(b.plaja[1])}" y1="${yP - 7}" y2="${yP + 7}"/>
            <circle cx="${x(b.total)}" cy="${yP}" r="6"/>
            <rect x="${x(b.plaja[0])}" y="${yP - 12}" width="${x(b.plaja[1]) - x(b.plaja[0])}" height="24" fill="transparent"/>
        </g>
        <text class="pn-axa-text" x="${x(b.plaja[0]) - 8}" y="${yP + 4}" text-anchor="end">${NF1.format(b.plaja[0] / 1e9)}</text>
        <text class="pn-axa-text" x="${x(b.plaja[1]) + 8}" y="${yP + 4}">${NF1.format(b.plaja[1] / 1e9)}</text>
        <text class="pn-valoare" x="${x(b.total)}" y="${yP - 12}" text-anchor="middle">${NF1.format(b.total / 1e9)}</text>`;
        const legenda = parti.map(p => `<li>
                <span class="pn-mostra ${p.cls}${p.sigur ? "" : " pn-ipoteza"}"></span>
                <span class="pn-leg-nume">${esc(p.n)}</span>
                <b>${mld(p.v)}</b>
                <span class="pn-eticheta ${p.sigur ? "sigur" : "ipoteza"}">${p.sigur ? "din execuția bugetară" : "ipoteză"}</span>
            </li>`).join("");
        $("#pn-bani").innerHTML = `
            <svg viewBox="0 0 ${L} ${H}" role="img" aria-label="Economia pe an: ${mld(b.total)}, din care primării ${mld(b.primarii)}, consilii județene ${mld(b.cj)}, serviciile statului ${mld(b.stat)}; plaja ${mld(b.plaja[0])} – ${mld(b.plaja[1])}">
                <defs><pattern id="pn-hasura" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="7" height="7" class="pn-s3"/><line x1="0" y1="0" x2="0" y2="7" class="pn-hasura-linie"/></pattern></defs>
                ${ticks.join("")}${segmente}${plaja}
            </svg>
            <p class="pn-axa-titlu">miliarde de lei pe an · cercul: calculul de bază; linia: plaja ipotezelor</p>
            <ul class="pn-legenda">${legenda}</ul>
            <p class="pn-nota">Cât lasă în urmă primăria desființată, pentru biroul din sat: ${D.bani.primariiPeCota.map(([c, v]) =>
                `<b>${Math.round(c * 100)}%</b> → ${NF1.format(v / 1e9)} mld.`).join(" · ")} la primării.
                <a href="raport.html#tablou">Reglează în raport →</a></p>`;
        legaTooltip($("#pn-bani"));
    }

    // ------------------------------------------------------------ curba costului
    function graficCurba() {
        const c = D.curba, L = 640, H = 260, st = 44, dr = 8, sus = 24, jos = 46;
        const max = Math.ceil(Math.max(...c.map(x => x.lei)) / 500) * 500;
        const lat = (L - st - dr) / c.length;
        const y = v => sus + (H - sus - jos) * (1 - v / max);
        const eticheta = x => x.pana === null ? `peste ${NF.format(x.de / 1000)} mii` :
            x.de === 0 ? `sub ${NF.format(x.pana)}` : `${NF.format(x.de / 1000)}–${NF.format(x.pana / 1000)} mii`;
        const grila = [];
        for (let v = 0; v <= max; v += 500) grila.push(`<line class="pn-grila-linie" x1="${st}" x2="${L - dr}" y1="${y(v)}" y2="${y(v)}"/>
            <text class="pn-axa-text" x="${st - 8}" y="${y(v) + 4}" text-anchor="end">${NF.format(v)}</text>`);
        const bare = c.map((x, k) => {
            const bx = st + k * lat + lat * 0.18, w = lat * 0.64, sub = x.pana !== null && x.pana <= D.parametri.pMin;
            return `<rect class="${sub ? "pn-s1" : "pn-s1-deschis"}" x="${bx}" y="${y(x.lei)}" width="${w}" height="${y(0) - y(x.lei)}" rx="4"
                    data-tip="<b>${esc(eticheta(x))} de locuitori</b><br>${NF.format(x.lei)} lei pe locuitor, pe an<br>${cate(x.primarii, "primărie", "primării")} · aparatul înghite ${x.dinVenituri}% din veniturile proprii"/>
                <text class="pn-valoare" x="${bx + w / 2}" y="${y(x.lei) - 6}" text-anchor="middle">${NF.format(x.lei)}</text>
                <text class="pn-axa-text" x="${bx + w / 2}" y="${H - jos + 16}" text-anchor="middle">${esc(eticheta(x).replace(" mii", ""))}</text>`;
        }).join("");
        // pragul propus: între clasa care se termină la 3.000 și următoarea
        const kPrag = c.findIndex(x => x.de === D.parametri.pMin);
        const xPrag = st + kPrag * lat;
        const prag = kPrag > 0 ? `<line class="pn-prag" x1="${xPrag}" x2="${xPrag}" y1="${sus - 8}" y2="${y(0)}"/>
            <text class="pn-prag-text" x="${xPrag + 6}" y="${sus + 2}">pragul propus: ${NF.format(D.parametri.pMin)} de locuitori</text>` : "";
        $("#pn-curba").innerHTML = `
            <svg viewBox="0 0 ${L} ${H}" role="img" aria-label="Costul primăriei pe locuitor scade de la ${NF.format(c[0].lei)} de lei în comunele sub 1.500 de locuitori la ${NF.format(c[c.length - 1].lei)} de lei în orașele de peste 50.000">
                ${grila.join("")}${bare}${prag}
                <text class="pn-axa-text" x="${(st + L - dr) / 2}" y="${H - 6}" text-anchor="middle">locuitori (mii, unde scrie)</text>
            </svg>
            <p class="pn-axa-titlu">lei pe locuitor, pe an · culoarea închisă: localitățile sub prag, care se comasează</p>
            <p class="pn-nota">Sub ${NF.format(D.parametri.pMin)} de locuitori, aparatul primăriei înghite ${c[0].dinVenituri}% și ${c[1].dinVenituri}% din
                veniturile proprii; peste 50.000, ${c[c.length - 1].dinVenituri}%. <a href="sinteza.html#curba">Curba, în sinteză →</a></p>`;
        legaTooltip($("#pn-curba"));
    }

    // ------------------------------------------------------------ regiuni și variante
    function regiuni() {
        const max = Math.max(...D.regiuni.map(r => r.economie));
        const legatura = r => /București/.test(r.n) ? "harta.html#judet=23" : `harta.html#regiune=${r.c}`;
        $("#pn-regiuni").innerHTML = `<div class="tabel-derulant"><table class="pn-tabel">
            <thead><tr><th scope="col">Regiunea</th><th scope="col" class="num">Locuitori</th><th scope="col" class="num">UAT → unități</th><th scope="col">Economie pe an</th></tr></thead>
            <tbody>${D.regiuni.slice().sort((a, b) => b.economie - a.economie).map(r => `
                <tr data-href="${legatura(r)}" tabindex="0">
                    <th scope="row"><a href="${legatura(r)}">${esc(r.n)}</a></th>
                    <td class="num">${NF.format(r.populatie)}</td>
                    <td class="num">${NF.format(r.uat)} → <b>${NF.format(r.unitati)}</b></td>
                    <td><span class="pn-bara-rand"><span class="pn-bara" style="width:${(100 * r.economie / max).toFixed(1)}%"></span><span>${bani(r.economie)}</span></span></td>
                </tr>`).join("")}</tbody></table></div>`;
        randuriClicabile($("#pn-regiuni"));
    }

    function variante() {
        const leg = v => v.cod === "calculata" ? "harta.html#regiuni=calculata" : `harta.html#regiuni=${v.cod}`;
        $("#pn-variante").innerHTML = `<div class="tabel-derulant"><table class="pn-tabel">
            <thead><tr><th scope="col">Varianta</th><th scope="col" class="num">Unități</th>
                <th scope="col" class="num">Mare / mică</th><th scope="col" class="num">Drum la capitală</th><th scope="col" class="num">Consilieri</th></tr></thead>
            <tbody>${D.variante.map(v => `
                <tr data-href="${leg(v)}" tabindex="0" class="${v.cod === "judete" ? "pn-azi" : v.cod === "adr" ? "pn-propunere" : ""}">
                    <th scope="row"><a href="${leg(v)}">${esc(v.nume)}</a></th>
                    <td class="num" data-tip="populația medie: ${NF.format(v.populatieMedie)}">${NF.format(v.regiuni)}</td>
                    <td class="num">${NF1.format(v.raportPopulatie)}×</td>
                    <td class="num">${NF.format(v.minute)} min</td>
                    <td class="num">${NF.format(v.consilieri)}</td>
                </tr>`).join("")}</tbody></table></div>
            <p class="pn-nota">Consilieri și președinți: azi, de consiliu județean; în rest, regionali (Codul administrativ, art. 171,
                la dublul populației). Drumul e estimat (linie dreaptă × 1,3, la 70 km/h), fără București și Ilfov.</p>`;
        randuriClicabile($("#pn-variante"));
        legaTooltip($("#pn-variante"));
    }

    function randuriClicabile(cont) {
        cont.querySelectorAll("tr[data-href]").forEach(tr => {
            const mergi = e => { if (!e.target.closest("a")) location.href = tr.dataset.href; };
            tr.addEventListener("click", mergi);
            tr.addEventListener("keydown", e => { if (e.key === "Enter") mergi(e); });
        });
    }

    // ------------------------------------------------------------ administrația, azi și propus
    function structura() {
        const N = D.national, A = D.alesi;
        const rand = (nivel, azi, propus) => `<tr><th scope="row">${nivel}</th><td>${azi}</td><td>${propus}</td></tr>`;
        $("#pn-structura").innerHTML = `<div class="tabel-derulant"><table class="pn-tabel pn-tabel-structura">
            <thead><tr><th scope="col">Nivelul</th><th scope="col">Azi</th><th scope="col">Propus</th></tr></thead>
            <tbody>
                ${rand("Satele", `${NF.format(N.sate)}, cu delegat doar unde n-au consilier`, `<b>${NF.format(N.sate)}</b>, fiecare cu delegat și fond propriu`)}
                ${rand("Comunele și orașele", `${NF.format(N.uat[0])}, fiecare cu primar și consiliu`, `<b>${NF.format(N.uat[1])}</b>, cu un birou în fiecare fostă primărie`)}
                ${rand("Districtele", "—", `<b>${NF.format(N.districte)}</b>, conduse de primari, fără alegeri noi`)}
                ${rand("Județele", "41 și Bucureștiul, cu consiliu ales și prefectură", "<b>41</b>, ca identitate și circumscripție; un oficiu")}
                ${rand("Regiunile", `${NF.format(N.regiuni)} de dezvoltare, fără conducere aleasă`, `<b>${NF.format(N.regiuni)}</b>, cu consiliu ales (${NF.format(A.judeteni[1])} de mandate)`)}
                ${rand("Aleși locali și județeni", NF.format(A.total[0]), `<b>${NF.format(A.total[1])}</b>`)}
            </tbody></table></div>`;
    }

    // ------------------------------------------------------------ simulările, cu hărțile lor
    function card(s) {
        return `<a class="pn-sim-card" href="${s.href}">
            <img src="img/panou/${s.img}.jpg" width="480" height="340" loading="lazy" alt="${esc(s.alt)}">
            <div class="pn-sim-corp">
                ${s.eticheta ? `<span class="pn-eticheta ${s.etichetaClasa || "sigur"}">${esc(s.eticheta)}</span>` : ""}
                <h4>${esc(s.titlu)}</h4>
                <dl class="pn-sim-cifre">${s.cifre.map(([dt, dd]) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`).join("")}</dl>
                <span class="pn-sim-deschide">Deschide pe hartă →</span>
            </div>
        </a>`;
    }

    function simulari() {
        const v = (cod, nume) => D.variante.find(x => x.cod === cod && (!nume || x.nume === nume)) || {};
        const cifreReg = x => [["unități", NF.format(x.regiuni)], ["drum la capitală", `${NF.format(x.minute)} min`],
            ["mare / mică", `${NF1.format(x.raportPopulatie)}×`], ["consilieri", NF.format(x.consilieri)]];
        const regiuni = [
            { x: v("judete"), img: "regiuni-judete", href: "harta.html#regiuni=judete", titlu: "Azi: 41 de județe și București",
                eticheta: "situația de azi", etichetaClasa: "neutru", alt: "Harta celor 41 de județe și a Bucureștiului" },
            { x: v("adr"), img: "regiuni-adr", href: "harta.html#regiuni=adr", titlu: "8 regiuni de dezvoltare",
                eticheta: "propunerea", alt: "Harta celor 8 regiuni de dezvoltare, cu București–Ilfov ca Metropolă" },
            { x: v("curte-apel"), img: "regiuni-curti-apel", href: "harta.html#regiuni=curte-apel", titlu: "Curțile de apel, cu Metropola",
                eticheta: "alternativă", etichetaClasa: "ipoteza", alt: "Harta celor 16 regiuni ale curților de apel, cu București–Ilfov separat" },
            { x: v("calculata", "12 regiuni calculate"), img: "regiuni-calculate", href: "harta.html#regiuni=calculata", titlu: "Regiuni calculate (aici, 12)",
                eticheta: "alternativă", etichetaClasa: "ipoteza", alt: "Harta a 12 regiuni calculate de algoritm" }
        ];
        $("#pn-sim-regiuni").innerHTML = regiuni.map(s => card(Object.assign(s, { cifre: cifreReg(s.x) }))).join("");

        const N = D.national, b = D.bani;
        const brasov = D.judete.find(j => j.c === 8), ilfov = D.judete.find(j => j.c === 23);
        const total = j => j.economie[0] + j.economie[1] + j.economie[2];
        const comasare = [
            { img: "comasare-tara", href: "harta.html#tara", titlu: "Toată țara", eticheta: "propunerea",
                alt: "Harta celor 1.441 de unități propuse, fiecare cu culoarea ei",
                cifre: [["unități", `${NF.format(N.uat[0])} → <b>${NF.format(N.uat[1])}</b>`], ["primării, pe an", `−${NF1.format(b.primarii / 1e9)} mld. lei`],
                    ["drum mediu", `${NF1.format(N.timp[0])} → ${NF1.format(N.timp[1])} min`]] },
            brasov && { img: "comasare-judet", href: "harta.html#judet=8", titlu: "Un județ, pas cu pas: Brașov",
                alt: "Harta județului Brașov, cu unitățile propuse",
                cifre: [["unități", `${NF.format(brasov.uat)} → <b>${NF.format(brasov.unitati)}</b>`], ["economie pe an", mil(total(brasov))],
                    ["drum mediu", `${NF1.format(brasov.timp[0])} → ${NF1.format(brasov.timp[1])} min`]] },
            N.capitala && ilfov && { img: "capitala", href: "harta.html#judet=23", titlu: "Capitala și Ilfovul",
                alt: "Bucureștiul și cele 14 UAT-uri lipite de el, care trec la Capitală",
                cifre: [["UAT-uri preluate", NF.format(N.capitala.preluate)], ["locuitori", `${NF1.format(N.capitala.populatie / 1e6)} mil.`],
                    ["Ilfov", `${NF.format(ilfov.uat)} → <b>${NF.format(ilfov.unitati)}</b> unități`]] }
        ].filter(Boolean);
        $("#pn-sim-comasare").innerHTML = comasare.map(card).join("");
    }

    // ------------------------------------------------------------ simulările, comparate
    const SCURT = { azi: "Azi", p2000: "Prag 2.000", propus: "Propunerea: 3.000", p5000: "Prag 5.000",
        t45: "Limita de 45 min", faraOras: "Fără preluare de oraș", faraCapitala: "Fără regula Capitalei" };
    const SCURT_REG = v => v.cod === "judete" ? "Azi: județele" : v.cod === "adr" ? "Propunerea: 8" :
        v.cod === "curte-apel" ? "Curțile de apel" : v.nume.replace(" regiuni calculate", " calculate");
    const legReg = v => v.cod === "calculata" ? "harta.html#regiuni=calculata" : `harta.html#regiuni=${v.cod}`;

    /**
     * Grafice mici, unul lângă altul: aceleași rânduri (variantele), câte o măsură pe grafic.
     * `randuri`: [{ nume, clasa, href, tip }], `panouri`: [{ titlu, valori, format }]
     */
    function multipli(cont, randuri, panouri) {
        cont.innerHTML = panouri.map(pn => {
            const max = Math.max(...pn.valori.map(v => Math.abs(v))) || 1;
            return `<figure class="pn-multiplu"><figcaption>${pn.titlu}</figcaption><ul>${randuri.map((r, k) => `
                <li class="${r.clasa || ""}" data-tip="<b>${esc(r.nume)}</b><br>${r.tip}">
                    <a class="pn-m-eticheta" href="${r.href}">${esc(r.nume)}</a>
                    <span class="pn-m-bara"><span style="width:${(100 * Math.abs(pn.valori[k]) / max).toFixed(1)}%"></span></span>
                    <span class="pn-m-valoare">${pn.format(pn.valori[k])}</span>
                </li>`).join("")}</ul></figure>`;
        }).join("");
        legaTooltip(cont);
    }

    function comparatieComasare() {
        const S = D.scenarii;
        const tip = s => `${NF.format(s.unitati)} de unități · ${s.economie ? NF1.format(s.economie / 1e9) + " mld. lei pe an" : "fără economie"}` +
            `<br>drum mediu ${NF1.format(s.timp)} min · ${NF.format(s.sate30)} sate la peste 30 min`;
        const clasa = s => s.cod === "propus" ? "pn-m-propus" : s.cod === "azi" ? "pn-m-azi" : "";
        // --- graficul de compromis: ce câștigi (economia) și ce plătești (satele departe de primărie)
        const L = 600, H = 400, st = 58, dr = 24, sus = 22, jos = 52;
        const maxX = Math.ceil(Math.max(...S.map(s => s.sate30)) / 200) * 200, maxY = Math.ceil(Math.max(...S.map(s => s.economie)) / 1e9);
        const x = v => st + (L - st - dr) * v / maxX, y = v => sus + (H - sus - jos) * (1 - v / (maxY * 1e9));
        const grila = [];
        for (let v = 0; v <= maxY; v++) grila.push(`<line class="pn-grila-linie" x1="${st}" x2="${L - dr}" y1="${y(v * 1e9)}" y2="${y(v * 1e9)}"/>
            <text class="pn-axa-text" x="${st - 8}" y="${y(v * 1e9) + 4}" text-anchor="end">${v}</text>`);
        for (let v = 0; v <= maxX; v += 200) grila.push(`<text class="pn-axa-text" x="${x(v)}" y="${H - jos + 18}" text-anchor="middle">${NF.format(v)}</text>`);
        // eticheta fiecărui punct, așezată de mână ca să nu se calce
        const POZ = { azi: [12, 4, "start"], p2000: [-12, 4, "end"], propus: [-12, -14, "end"], p5000: [12, 4, "start"],
            t45: [-12, -12, "end"], faraOras: [-12, 18, "end"], faraCapitala: [12, 20, "start"] };
        const prag = ["p2000", "propus", "p5000"].map(c => S.find(s => s.cod === c)).filter(Boolean);
        const linie = prag.length > 1 ? `<polyline class="pn-traseu" points="${prag.map(s => `${x(s.sate30)},${y(s.economie)}`).join(" ")}"/>
            <text class="pn-traseu-text" x="${x(prag[prag.length - 1].sate30) - 6}" y="${y(prag[prag.length - 1].economie) - 14}" text-anchor="end">pragul de locuitori crește</text>` : "";
        const puncte = S.map(s => {
            const [dx, dy, anc] = POZ[s.cod] || [12, 4, "start"];
            const cx = x(s.sate30), cy = y(s.economie);
            return `<g class="pn-punct ${clasa(s)}" data-tip="<b>${esc(SCURT[s.cod] || s.nume)}</b><br>${tip(s)}">
                <circle cx="${cx}" cy="${cy}" r="${s.cod === "propus" ? 9 : 7}"/>
                <circle cx="${cx}" cy="${cy}" r="16" fill="transparent"/>
                <text x="${cx + dx}" y="${cy + dy}" text-anchor="${anc}">${esc(SCURT[s.cod] || s.nume)}</text></g>`;
        }).join("");
        $("#pn-comp-punct").innerHTML = `
            <svg viewBox="0 0 ${L} ${H}" role="img" aria-label="Variantele de comasare: economia pe an față de numărul de sate la peste 30 de minute de primărie">
                ${grila.join("")}${linie}${puncte}
                <text class="pn-axa-titlu-svg" x="${(st + L - dr) / 2}" y="${H - 8}" text-anchor="middle">sate (peste 50 de locuitori) la peste 30 de minute de primărie →</text>
                <text class="pn-axa-titlu-svg" transform="translate(14 ${(sus + H - jos) / 2}) rotate(-90)" text-anchor="middle">economie la primării, mld. lei pe an →</text>
            </svg>
            <p class="pn-nota">Sus e mai bine (mai mulți bani), la stânga e mai bine (mai puține sate departe). Propunerea stă la cotul curbei:
                pragul de 5.000 mai aduce 0,8 mld. lei, dar trimite încă ${NF.format(S.find(s => s.cod === "p5000").sate30 - S.find(s => s.cod === "propus").sate30)} de sate dincolo de 30 de minute.</p>`;
        legaTooltip($("#pn-comp-punct"));
        // --- graficele mici: toate cifrele fiecărei variante
        multipli($("#pn-comp-multipli"), S.map(s => ({ nume: SCURT[s.cod] || s.nume, clasa: clasa(s),
            href: s.cod === "propus" || s.cod === "azi" ? "harta.html#tara" : "harta.html#tara", tip: tip(s) })), [
            { titlu: "Comune și orașe", valori: S.map(s => s.unitati), format: v => NF.format(v) },
            { titlu: "Economie la primării, mld. lei pe an", valori: S.map(s => s.economie), format: v => v ? NF1.format(v / 1e9) : "0" },
            { titlu: "Drum mediu până la primărie, min", valori: S.map(s => s.timp), format: v => NF1.format(v) },
            { titlu: "Sate la peste 30 de minute", valori: S.map(s => s.sate30), format: v => NF.format(v) }
        ]);
        $("#pn-comp-tabel").innerHTML = `<div class="tabel-derulant"><table class="pn-tabel">
            <thead><tr><th scope="col">Varianta</th><th scope="col" class="num">Comune și orașe</th><th scope="col" class="num">Sub 3.000 loc.</th>
                <th scope="col" class="num">Economie pe an</th><th scope="col" class="num">Drum mediu</th><th scope="col" class="num">Sate &gt; 30 min</th></tr></thead>
            <tbody>${S.map(s => `<tr class="${s.cod === "propus" ? "pn-propunere" : s.cod === "azi" ? "pn-azi" : ""}"><th scope="row">${esc(s.nume)}</th>
                <td class="num">${NF.format(s.unitati)}</td><td class="num">${NF.format(s.sub3000)}</td>
                <td class="num">${s.economie ? mld(s.economie) : "—"}</td><td class="num">${NF1.format(s.timp)} min</td><td class="num">${NF.format(s.sate30)}</td></tr>`).join("")}</tbody>
            </table></div>
            <p class="pn-nota">Economia e cea de la primării, cu ipoteza de bază (biroul din sat păstrează un sfert). Pe hartă poți încerca orice altă
                combinație de praguri, la pasul „Regulile”.</p>`;
    }

    function graficCota() {
        const C = D.cote, L = 900, H = 230, st = 58, dr = 24, sus = 26, jos = 40;
        const maxY = Math.ceil(Math.max(...C.map(c => c[1])) / 1e9);
        const x = c => st + (L - st - dr) * c / 0.5, y = v => sus + (H - sus - jos) * (1 - v / (maxY * 1e9));
        const grila = [];
        for (let v = 0; v <= maxY; v++) grila.push(`<line class="pn-grila-linie" x1="${st}" x2="${L - dr}" y1="${y(v * 1e9)}" y2="${y(v * 1e9)}"/>
            <text class="pn-axa-text" x="${st - 8}" y="${y(v * 1e9) + 4}" text-anchor="end">${v}</text>`);
        C.forEach(([c]) => grila.push(`<text class="pn-axa-text" x="${x(c)}" y="${H - jos + 18}" text-anchor="middle">${Math.round(c * 100)}%</text>`));
        const marcate = C.filter(([c]) => [0.15, 0.25, 0.35].some(m => Math.abs(m - c) < 1e-9));
        $("#pn-cota").innerHTML = `
            <svg viewBox="0 0 ${L} ${H}" role="img" aria-label="Economia la primării scade de la ${NF1.format(C[0][1] / 1e9)} mld. lei, dacă primăriile unite nu lasă nimic în urmă, la ${NF1.format(C[C.length - 1][1] / 1e9)} mld., dacă păstrează jumătate">
                ${grila.join("")}
                <polyline class="pn-linie" points="${C.map(([c, v]) => `${x(c)},${y(v)}`).join(" ")}"/>
                ${C.map(([c, v]) => `<circle class="pn-linie-punct ${Math.abs(c - 0.25) < 1e-9 ? "baza" : ""}" cx="${x(c)}" cy="${y(v)}" r="${Math.abs(c - 0.25) < 1e-9 ? 7 : 4}"
                    data-tip="<b>Biroul din sat păstrează ${Math.round(c * 100)}%</b><br>economie la primării: ${mld(v)} pe an"/><circle cx="${x(c)}" cy="${y(v)}" r="14" fill="transparent"
                    data-tip="<b>Biroul din sat păstrează ${Math.round(c * 100)}%</b><br>economie la primării: ${mld(v)} pe an"/>`).join("")}
                ${marcate.map(([c, v]) => `<text class="pn-valoare" x="${x(c)}" y="${y(v) - 14}" text-anchor="middle">${NF1.format(v / 1e9)}${Math.abs(c - 0.25) < 1e-9 ? " · calculul de bază" : ""}</text>`).join("")}
                <text class="pn-axa-titlu-svg" x="${(st + L - dr) / 2}" y="${H - 6}" text-anchor="middle">cât păstrează unitatea nouă din aparatul fiecărei primării care se unește cu ea, pentru biroul din sat</text>
            </svg>
            <p class="pn-axa-titlu">miliarde de lei pe an, la primării</p>
            <p class="pn-nota">Fiecare zece puncte mută cam 0,5 mld. lei. Ipoteza de bază, un sfert, e de verificat pe două–trei comasări reale.
                <a href="raport.html#tablou">Cursorul, în raport →</a></p>`;
        legaTooltip($("#pn-cota"));
    }

    function multipliRegiuni() {
        const V = D.variante;
        const clasa = v => v.cod === "adr" ? "pn-m-propus" : v.cod === "judete" ? "pn-m-azi" : "";
        const tip = v => `${NF.format(v.regiuni)} unități · drum la capitală ${NF.format(v.minute)} min<br>cea mai mare / cea mai mică: ${NF1.format(v.raportPopulatie)}× · ${NF.format(v.consilieri)} de consilieri și președinți`;
        multipli($("#pn-reg-multipli"), V.map(v => ({ nume: SCURT_REG(v), clasa: clasa(v), href: legReg(v), tip: tip(v) })), [
            { titlu: "Regiuni (azi, județe)", valori: V.map(v => v.regiuni), format: v => NF.format(v) },
            { titlu: "Drum mediu la capitală, min", valori: V.map(v => v.minute), format: v => NF.format(v) },
            { titlu: "Cea mai mare / cea mai mică", valori: V.map(v => v.raportPopulatie), format: v => NF1.format(v) + "×" },
            { titlu: "Consilieri și președinți", valori: V.map(v => v.consilieri), format: v => NF.format(v) }
        ]);
    }

    // ------------------------------------------------------------ plusvaloarea
    // cifrele din afara proiectului, cu sursa lor (aceleași ca în analiza „Plusvaloarea reorganizării”)
    const SURSE = {
        leader: ["Cotidianul Agricol, 28 iunie 2026", "https://www.cotidianulagricol.ro/325-de-milioane-de-euro-fonduri-solicitate-prin-gal-pentru-investitii-in-comunitatile-locale/"],
        coeziune: ["Comisia Europeană, 17 iulie 2025", "https://ec.europa.eu/regional_policy/whats-new/newsroom/17-07-2025-commission-proposes-more-flexible-and-performance-based-cohesion-policy-for-2028-2034_en"],
        rural: ["Rețeaua PAC a UE, 28 mai 2026", "https://eu-cap-network.ec.europa.eu/news/future-leaderclld-what-we-know-so-far_en"],
        romania: ["AGERPRES, 21 noiembrie 2025", "https://agerpres.ro/english/2025/11/21/romania-has-allocation-of-60-bn-euros---decisive-amount-for-our-future-after-2028-investment-ministe--1505148"],
        negocieri: ["Agence Europe, 25 noiembrie 2026", "https://agenceurope.eu/en/bulletin/article/13990/3/mff-2028-2034-eu27-likely-to-remain-far-from-agreement-despite-extremely-tight-timetable"],
        guvern: ["Aktual24, 16 noiembrie 2026", "https://www.aktual24.ro/reformele-lui-neacsu-si-grindeanu-care-deconcentrate-ar-putea-fi-desfiintate-guvernul-vrea-sa-isi-angajeze-raspunderea-pana-la-1-martie-2027/"]
    };
    const sursa = k => `<a href="${SURSE[k][1]}" target="_blank" rel="noopener">${esc(SURSE[k][0])}</a>`;
    const EURO = 5.1;   // lei pentru un euro, ca în standardele de cost (js/adp-infrastructura.js)

    function plusKpi() {
        const P = D.plusvaloare, b = D.bani;
        const tile = (eticheta, valoare, nota, clasa) => `<article class="pn-kpi-tile ${clasa || ""}">
            <span class="pn-kpi-eticheta">${eticheta}</span><div class="pn-kpi-valori"><strong>${valoare}</strong></div><p>${nota}</p></article>`;
        const regionale = P.institutii.destinatii.filter(([d]) => d.startsWith("regiune")).reduce((a, [, n]) => a + n, 0);
        $("#pn-plus-kpi").innerHTML = [
            tile("Instituții care urcă la regiune", `${NF.format(regionale)}<small> din ${NF.format(P.institutii.total)}</small>`,
                `cu ghișeul la district; azi, doar ${NF.format(P.institutii.regionaleAzi)} au și o rețea regională`),
            tile("Grupuri LEADER", `${NF.format(P.gal.azi)} → ${NF.format(P.gal.model)}`,
                `${NF.format(P.gal.uatAzi)} de UAT-uri acoperite azi; în model, toate cele ${NF.format(D.national.uat[0])}`),
            tile("Propuși României, 2028–2034", "60<small> mld. euro</small>",
                `planul național și regional de parteneriat, propunerea Comisiei (${sursa("romania")})`, "pn-kpi-accent"),
            tile("Economia, în euro", `${NF1.format(b.total / EURO / 1e9)}<small> mld. euro pe an</small>`,
                "pentru cofinanțare și pentru întreținerea rețelelor noi")
        ].join("");
    }

    /** Graficul mare: economia adunată an de an, față de costul rețelelor care lipsesc. Se desenează la lățimea reală. */
    function plusCumul() {
        const cont = $("#pn-plus-cumul");
        const b = D.bani, cost = D.retele.total, apa = D.retele.apa.cost;
        const ani = [2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036];
        const sigur = b.primarii + b.cj;
        const L = Math.max(320, Math.min(1200, Math.round(cont.clientWidth || 1200)));
        const ingust = L < 700;
        const H = ingust ? 340 : 440, st = ingust ? 34 : 56, dr = ingust ? 20 : 210, sus = ingust ? 34 : 24, jos = 40;
        const maxY = Math.ceil(b.plaja[1] * ani.length / 1e10) * 1e10;
        const x = k => st + (L - st - dr) * k / (ani.length - 1), y = v => sus + (H - sus - jos) * (1 - v / maxY);
        const grila = [];
        for (let v = 0; v <= maxY; v += (ingust ? 2e10 : 1e10)) grila.push(`<line class="pn-grila-linie" x1="${st}" x2="${L - dr}" y1="${y(v)}" y2="${y(v)}"/>
            <text class="pn-axa-text" x="${st - 8}" y="${y(v) + 4}" text-anchor="end">${NF.format(v / 1e9)}</text>`);
        ani.forEach((a, k) => { if (!ingust || k % 2 === 0) grila.push(`<text class="pn-axa-text" x="${x(k)}" y="${H - jos + 20}" text-anchor="${ingust && k === ani.length - 1 ? "end" : "middle"}">${a}</text>`); });
        // pe ecran îngust, etichetele stau deasupra liniilor, la stânga; pe lat, în dreapta graficului
        const ref = (v, text, clasa) => `<line class="pn-ref ${clasa || ""}" x1="${st}" x2="${L - dr}" y1="${y(v)}" y2="${y(v)}"/>` + (ingust
            ? `<text class="pn-ref-text pn-halou ${clasa || ""}" x="${clasa ? L - dr : st + 4}" y="${y(v) - 7}" text-anchor="${clasa ? "end" : "start"}">${text.replace("|", " ").replace(" lei:", ":")}</text>`
            : `<text class="pn-ref-text ${clasa || ""}" x="${L - dr + 10}" y="${y(v) + 4}">${text.split("|").map((s, k) => `<tspan x="${L - dr + 10}" dy="${k ? 16 : 0}">${s}</tspan>`).join("")}</text>`);
        const puncte = ani.map((a, k) => {
            const n = k + 1;
            return `<g class="pn-an" data-tip="<b>Până la sfârșitul lui ${a}</b> (${n} ${n === 1 ? "an" : "ani"})<br>calculul de bază: ${mld(b.total * n)}<br>plaja ipotezelor: ${NF1.format(b.plaja[0] * n / 1e9)}–${NF1.format(b.plaja[1] * n / 1e9)} mld. lei<br>doar primăriile și consiliile județene: ${mld(sigur * n)}">
                <line class="pn-mustata" x1="${x(k)}" x2="${x(k)}" y1="${y(b.plaja[0] * n)}" y2="${y(b.plaja[1] * n)}"/>
                <line class="pn-mustata" x1="${x(k) - 5}" x2="${x(k) + 5}" y1="${y(b.plaja[0] * n)}" y2="${y(b.plaja[0] * n)}"/>
                <line class="pn-mustata" x1="${x(k) - 5}" x2="${x(k) + 5}" y1="${y(b.plaja[1] * n)}" y2="${y(b.plaja[1] * n)}"/>
                <circle class="pn-cumul-punct" cx="${x(k)}" cy="${y(b.total * n)}" r="${ingust ? 5 : 6}"/>
                <rect x="${x(k) - (L - st - dr) / 16}" y="${sus}" width="${(L - st - dr) / 8}" height="${H - sus - jos}" fill="transparent"/></g>`;
        }).join("");
        // unde ajunge economia la costul rețelelor: anul (fracționar) de la începutul lui 2028
        const kCost = cost / b.total - 1;
        const anCost = Math.floor(2028 + cost / b.total - 1e-9);
        const marcaj = kCost <= ani.length - 1 ? `<line class="pn-marcaj" x1="${x(kCost)}" x2="${x(kCost)}" y1="${y(cost)}" y2="${y(0)}"/>
            <circle class="pn-marcaj-punct" cx="${x(kCost)}" cy="${y(cost)}" r="${ingust ? 7 : 9}"/>
            <text class="pn-marcaj-text" x="${x(kCost) - 12}" y="${y(cost) - (ingust ? 26 : 16)}" text-anchor="end">${ingust ? `în ${anCost}` : `în ${anCost}, rețelele sunt plătite`}</text>` : "";
        const eticheteLinii = ingust ? "" : `
                <text class="pn-linie-sigur-text" x="${x(ani.length - 1) + 10}" y="${y(sigur * ani.length) + 4}">doar primării și CJ</text>
                <text class="pn-linie-text" x="${x(ani.length - 1) + 10}" y="${y(b.total * ani.length) + 4}">calculul de bază</text>`;
        cont.innerHTML = `
            <svg viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" role="img" aria-label="Economia reorganizării adunată an de an ajunge la ${mld(cost)}, costul apei și canalizării pentru toți, în ${anCost}">
                ${grila.join("")}
                ${ref(cost, `${NF.format(Math.round(cost / 1e9))} mld. lei:|apă și canalizare pentru toți`)}
                ${ref(apa, `${NF1.format(apa / 1e9)} mld. lei: doar apa`, "secundar")}
                <polyline class="pn-linie-sigur" points="${ani.map((a, k) => `${x(k)},${y(sigur * (k + 1))}`).join(" ")}"/>
                <polyline class="pn-linie" points="${ani.map((a, k) => `${x(k)},${y(b.total * (k + 1))}`).join(" ")}"/>
                ${eticheteLinii}${puncte}${marcaj}
            </svg>
            <p class="pn-axa-titlu">miliarde de lei, adunați de la 1 ianuarie 2028 · <b class="pn-leg-baza">●</b> calculul de bază, ${mld(b.total)} pe an ·
                <b class="pn-leg-plaja">│</b> plaja ipotezelor · <b class="pn-leg-sigur">┅</b> doar primăriile și consiliile județene</p>
            <p class="pn-nota">În calculul de bază, economia ajunge la costul rețelelor (${mld(cost)}, la standardele „Anghel Saligny”) în ${anCost}. Doar cu partea
                cea mai sigură, primăriile și consiliile județene, ar ajunge în ${Math.floor(2028 + cost / sigur)}. Fondurile europene pot scurta drumul:
                apa singură costă ${NF1.format(apa / 1e9)} miliarde, mai puțin decât economia unui an.</p>`;
        legaTooltip(cont);
        // se redesenează când se schimbă lățimea (telefon întors, fereastră redimensionată)
        if (!cont._observat && window.ResizeObserver) {
            cont._observat = true;
            let latime = L, t = null;
            new ResizeObserver(() => {
                clearTimeout(t);
                t = setTimeout(() => {
                    const l = Math.max(320, Math.min(1200, Math.round(cont.clientWidth)));
                    if (Math.abs(l - latime) > 8) { latime = l; plusCumul(); }
                }, 120);
            }).observe(cont);
        }
    }

    function plusRegiuni() {
        const R = D.retele.peRegiuni.map(r => {
            const eco = (D.regiuni.find(x => x.c === r.c) || {}).economie || 0;
            return Object.assign({ ani: eco ? r.cost / eco : null, eco: eco }, r);
        }).sort((a, b) => b.faraCanal - a.faraCanal);
        const max = Math.max(...R.map(r => r.faraCanal));
        const prioritare = new Set(R.slice(0, 3).map(r => r.c));
        $("#pn-plus-regiuni").innerHTML = `<ul class="pn-bare-mari">${R.map(r => `
            <li class="${prioritare.has(r.c) ? "pn-m-propus" : ""}" data-tip="<b>${esc(r.n)}</b><br>${NF.format(r.faraCanal)} fără canalizare, ${NF.format(r.faraApa)} fără apă<br>lucrările: ${mld(r.cost)} · economia regiunii: ${mld(r.eco)} pe an">
                <span class="pn-bm-nume">${esc(r.n)}</span>
                <span class="pn-m-bara"><span style="width:${(100 * r.faraCanal / max).toFixed(1)}%"></span></span>
                <span class="pn-bm-valoare"><b>${NF.format(Math.round(r.faraCanal / 1000))} mii</b> · ${NF.format(Math.round(100 * r.faraCanal / r.populatie))}%${r.ani ? ` · ${NF.format(Math.round(r.ani))} ani` : ""}</span>
            </li>`).join("")}</ul>
            <p class="pn-nota">Primele trei regiuni au ${NF1.format(R.slice(0, 3).reduce((a, r) => a + r.faraCanal, 0) / 1e6)} milioane de oameni fără canalizare,
                ${NF.format(Math.round(100 * R.slice(0, 3).reduce((a, r) => a + r.faraCanal, 0) / D.retele.canal.locuitori))}% din golul țării. „Ani” = în câți ani
                ar plăti apa și canalizarea economia regiunii, singură; banii pentru regiunile mai puțin dezvoltate o pot face mai repede.</p>`;
        legaTooltip($("#pn-plus-regiuni"));
    }

    function plusUe() {
        const rand = (cere, aduce) => `<tr><th scope="row">${cere}</th><td>${aduce}</td></tr>`;
        $("#pn-plus-ue").innerHTML = `<div class="tabel-derulant"><table class="pn-tabel pn-tabel-structura">
            <thead><tr><th scope="col">Ce cere planul 2028–2034</th><th scope="col">Ce aduce reorganizarea</th></tr></thead>
            <tbody>
                ${rand("Reforme cu ținte, plătite pe rezultate", "Reorganizarea poate fi chiar capitolul de reforme al planului, cu ținte măsurabile")}
                ${rand("Parteneriat cu regiunile", `${NF.format(D.national.regiuni)} regiuni cu consiliu ales, care pot gestiona partea regională`)}
                ${rand("Cel puțin 10% pentru zonele rurale", `${NF.format(D.national.districte)} de districte și ${NF.format(D.plusvaloare.gal.model)} de microregiuni, pe toată țara`)}
                ${rand("Cofinanțare, după nivelul de dezvoltare", `Economia: circa ${NF1.format(D.bani.total / EURO / 1e9)} miliarde de euro pe an`)}
                ${rand("Capacitate de a face proiecte", "Comune de 3.000–10.000 de locuitori, cu specialiști, și un birou de proiecte în fiecare district")}
            </tbody></table></div>
            <p class="pn-nota">Un singur plan pe țară, cu circa 865 de miliarde de euro în total și minimum 218 miliarde pentru regiunile mai puțin dezvoltate (${sursa("coeziune")}).
                LEADER rămâne obligatoriu, dar fără sumă minimă la nivel UE (${sursa("rural")}). Bugetul nu e încă decis: propunerea de compromis din noiembrie
                taie 180 de miliarde de euro (${sursa("negocieri")}).</p>`;
    }

    function plusObiective() {
        const N = D.national, R = D.retele, b = D.bani, P = D.plusvaloare;
        const sud = D.retele.peRegiuni.slice().sort((a, c) => c.faraCanal - a.faraCanal).slice(0, 3);
        const cap = N.capitala || { populatie: 0, preluate: 0 };
        const OB = [
            { nivel: "țară", titlu: "Apă și canalizare în toate localitățile",
                azi: `${NF1.format(R.apa.locuitori / 1e6)} mil. fără apă, ${NF1.format(R.canal.locuitori / 1e6)} mil. fără canalizare`,
                tinta: "nicio comună și niciun oraș fără rețea, în 2034",
                bani: `${NF.format(Math.round(R.total / 1e9))} mld. lei; economia din 2028–2034 (${mld(b.total * 7)}) acoperă ${NF.format(Math.round(100 * b.total * 7 / R.total))}%` },
            { nivel: "țară", titlu: "Un ghișeu al statului la cel mult 30 de minute",
                azi: "documentele, ANAF, pensiile și șomajul, de regulă la reședința de județ",
                tinta: `un ghișeu unic în fiecare dintre cele ${NF.format(N.districte)} de districte, actele curente online`,
                bani: "reorganizarea serviciilor deconcentrate, în sediile care se eliberează" },
            { nivel: "țară", titlu: "LEADER pe toată țara, cu banii cheltuiți la timp",
                azi: `${NF.format(P.gal.azi)} de GAL-uri; 604 contracte din 3.329 de proiecte selectate (iunie 2026)`,
                tinta: `${NF.format(P.gal.model)} de microregiuni, toate UAT-urile, alocația contractată la timp`,
                bani: "ținta rurală de cel puțin 10% din plan, cu dezvoltare locală pe mai multe fonduri" },
            { nivel: "zonal", titlu: `${sud.map(r => r.n).join(", ")}: golul de canalizare`,
                azi: `${NF1.format(sud.reduce((a, r) => a + r.faraCanal, 0) / 1e6)} mil. de oameni fără canalizare, ${NF.format(Math.round(100 * sud.reduce((a, r) => a + r.faraCanal, 0) / R.canal.locuitori))}% din golul țării`,
                tinta: "același nivel de racordare ca restul țării, în 2034",
                bani: `${NF.format(Math.round(sud.reduce((a, r) => a + r.cost, 0) / 1e9))} mld. lei, din banii regiunilor mai puțin dezvoltate și din economie` },
            { nivel: "zonal", titlu: "Metropola București–Ilfov: un singur plan",
                azi: "41 de UAT-uri, fiecare cu planul urbanistic și transportul ei",
                tinta: `Capitala preia cele ${NF.format(cap.preluate)} UAT-uri lipite de ea (${NF1.format(cap.populatie / 1e6)} mil. de locuitori împreună); transport și urbanism comune`,
                bani: "partea urbană a planului și veniturile Capitalei; economia din primăriile preluate rămâne în zonă" }
        ];
        $("#pn-plus-obiective").innerHTML = OB.map((o, k) => `<article class="pn-obiectiv">
                <div class="pn-obiectiv-cap"><span class="pn-obiectiv-numar">${k + 1}</span><span class="pn-eticheta ${o.nivel === "zonal" ? "ipoteza" : "sigur"}">${o.nivel}</span></div>
                <h4>${esc(o.titlu)}</h4>
                <dl>
                    <div><dt>Azi</dt><dd>${o.azi}</dd></div>
                    <div><dt>Ținta</dt><dd>${o.tinta}</dd></div>
                    <div><dt>Banii</dt><dd>${o.bani}</dd></div>
                </dl>
            </article>`).join("");
    }

    function plusInstitutii() {
        const P = D.plusvaloare.institutii;
        const NUME = { "regiune": "La regiune", "regiune și district": "La regiune, cu ghișeu în district", "district": "La district", "rămâne": "Rămân cum sunt" };
        const EX = { "regiune": "prefectura, ITM, Garda de Mediu, protecția consumatorilor, AFIR",
            "regiune și district": "ANAF, casa de pensii, casa de sănătate, AJOFM, ISU, APIA, DSVSA",
            "district": "evidența persoanelor, pașapoartele, permisele",
            "rămâne": "tribunalul, gospodărirea apelor" };
        $("#pn-plus-institutii").innerHTML = `<ul class="pn-bare-mari">${P.destinatii.map(([d, n]) => `
            <li class="${d.startsWith("regiune") ? "pn-m-propus" : ""}">
                <span class="pn-bm-nume">${NUME[d] || d}</span>
                <span class="pn-m-bara"><span style="width:${(100 * n / P.total).toFixed(1)}%"></span></span>
                <span class="pn-bm-valoare"><b>${NF.format(n)}</b></span>
                <small class="pn-bm-exemple">${esc(EX[d] || "")}</small>
            </li>`).join("")}</ul>
            <p class="pn-nota">Guvernul pregătește, până la 1 martie 2027, un centru bugetar județean unic și reunirea la regiune a unor structuri județene
                (${sursa("guvern")}). Modelul merge mai departe: conducerea și munca de birou la regiune, ghișeul la district.
                Economia: o cincime din personalul statului (${mld(D.bani.stat)} pe an) și jumătate din aparatul consiliilor județene (${mld(D.bani.cj)}).</p>`;
    }

    function plusGal() {
        const G = D.plusvaloare.gal;
        const rand = (a, b, c) => `<tr><th scope="row">${a}</th><td class="num">${b}</td><td class="num"><b>${c}</b></td></tr>`;
        $("#pn-plus-gal").innerHTML = `<div class="tabel-derulant"><table class="pn-tabel">
            <thead><tr><th scope="col"></th><th scope="col" class="num">Azi</th><th scope="col" class="num">În model</th></tr></thead>
            <tbody>
                ${rand("Grupuri", NF.format(G.azi), NF.format(G.model))}
                ${rand("UAT-uri acoperite", `${NF.format(G.uatAzi)} din ${NF.format(D.national.uat[0])}`, "toate")}
                ${rand("În pragurile de populație LEADER", "—", `${NF.format(G.inBanda)} din ${NF.format(G.model)}`)}
                ${rand("Legătura cu administrația", "niciuna", "fiecare într-un district")}
                ${rand("Locuitori eligibili, mediana", "—", NF.format(G.medianaLeader))}
            </tbody></table></div>
            <p class="pn-nota">LEADER are în 2023–2027 500 de milioane de euro din fondul de dezvoltare rurală și 160,7 milioane din Fondul Social European Plus,
                circa 2,7 milioane pe GAL; în iunie 2026, din 3.329 de proiecte selectate, 604 aveau contract (${sursa("leader")}). În model, biroul de proiecte
                al districtului face partea tehnică pentru toate grupurile lui, iar selecția rămâne la fiecare GAL.</p>`;
    }

    function plusvaloare() {
        if (!D.plusvaloare || !D.retele.peRegiuni) return;
        plusKpi();
        plusCumul();
        plusRegiuni();
        plusUe();
        plusObiective();
        plusInstitutii();
        plusGal();
        $("#pn-plus-surse").innerHTML = `Cifrele din afara proiectului: ${Object.keys(SURSE).map(sursa).join(" · ")}. Restul vin din calculul proiectului (date publice, regulile v2).`;
    }

    // ------------------------------------------------------------ tabelul județelor
    const COLOANE = [
        { cheie: "n", titlu: "Județul", val: j => j.n },
        { cheie: "adr", titlu: "Regiunea", val: j => numeRegiune(j.adr) },
        { cheie: "populatie", titlu: "Locuitori", num: true, val: j => j.populatie },
        { cheie: "uat", titlu: "UAT → unități", num: true, val: j => j.unitati / j.uat },
        { cheie: "subPrag", titlu: "Sub 3.000 loc.", num: true, val: j => j.subPrag[0] },
        { cheie: "timp", titlu: "Drum mediu, min", num: true, val: j => j.timp[1] },
        { cheie: "pesteTMax", titlu: "Sate > 30 min", num: true, val: j => j.pesteTMax },
        { cheie: "economie", titlu: "Economie pe an", num: true, val: j => economie(j) }
    ];
    const economie = j => j.economie[0] + j.economie[1] + j.economie[2];
    const numeRegiune = c => ((D.regiuni.find(r => r.c === c) || {}).n || "").replace(" (Metropola)", "");
    const stare = { cheie: "economie", sens: -1, text: "", regiune: "" };

    function judete() {
        const lista = D.judete.filter(j => (!stare.regiune || String(j.adr) === stare.regiune) &&
            (!stare.text || j.n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
                .includes(stare.text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""))));
        const col = COLOANE.find(c => c.cheie === stare.cheie);
        lista.sort((a, b) => {
            const x = col.val(a), y = col.val(b);
            return (typeof x === "string" ? x.localeCompare(y, "ro") : x - y) * stare.sens;
        });
        const max = Math.max(...D.judete.map(economie));
        const antet = COLOANE.map(c => `<th scope="col" class="${c.num ? "num" : ""}" aria-sort="${stare.cheie === c.cheie ? (stare.sens > 0 ? "ascending" : "descending") : "none"}">
            <button type="button" class="pn-sortare" data-cheie="${c.cheie}">${c.titlu}<span aria-hidden="true">${stare.cheie === c.cheie ? (stare.sens > 0 ? " ▲" : " ▼") : ""}</span></button></th>`).join("");
        const sageata = (a, b) => `${NF.format(a)} → <b>${NF.format(b)}</b>`;
        const randuri = lista.map(j => `<tr>
                <th scope="row"><a href="harta.html#judet=${j.c}">${esc(j.n)}</a>${j.capitala ? ' <span class="pn-eticheta sigur">cu Capitala</span>' : ""}</th>
                <td>${esc(numeRegiune(j.adr))}</td>
                <td class="num">${NF.format(j.populatie)}</td>
                <td class="num">${sageata(j.uat, j.unitati)}</td>
                <td class="num">${sageata(j.subPrag[0], j.subPrag[1])}</td>
                <td class="num">${NF1.format(j.timp[0])} → <b>${NF1.format(j.timp[1])}</b></td>
                <td class="num">${NF.format(j.pesteTMax)}</td>
                <td><span class="pn-bara-rand" data-tip="<b>${esc(j.n)}</b><br>primării ${mil(j.economie[0])}<br>consiliul județean ${mil(j.economie[1])}<br>serviciile statului ${mil(j.economie[2])}">
                    <span class="pn-bara" style="width:${(100 * economie(j) / max).toFixed(1)}%"></span><span>${mil(economie(j))}</span></span></td>
            </tr>`).join("");
        $("#pn-judete").innerHTML = `<table class="pn-tabel pn-tabel-judete"><thead><tr>${antet}</tr></thead><tbody>${randuri ||
            `<tr><td colspan="${COLOANE.length}">Niciun județ nu se potrivește.</td></tr>`}</tbody></table>`;
        $("#pn-judete").querySelectorAll(".pn-sortare").forEach(b => b.addEventListener("click", () => {
            const cheie = b.dataset.cheie;
            stare.sens = stare.cheie === cheie ? -stare.sens : (COLOANE.find(c => c.cheie === cheie).num ? -1 : 1);
            stare.cheie = cheie;
            judete();
            const nou = $(`#pn-judete .pn-sortare[data-cheie="${cheie}"]`);
            if (nou) nou.focus();
        }));
    }

    function filtre() {
        $("#pn-regiune").innerHTML += D.regiuni.map(r => `<option value="${r.c}">${esc(r.n)}</option>`).join("");
        $("#pn-cauta").addEventListener("input", e => { stare.text = e.target.value.trim(); judete(); });
        $("#pn-regiune").addEventListener("change", e => { stare.regiune = e.target.value; judete(); });
        legaTooltip($("#pn-judete"));
    }

    // ------------------------------------------------------------ județele, pe regiuni
    /** Cum aduc GAL-urile tot mai mulți bani: cinci pași, cu cifrele lor, și banii LEADER față de economia unui an. */
    function galBani() {
        const G = D.plusvaloare.gal, anEuro = D.bani.total / EURO;
        const pasi = [
            { titlu: "Toată țara, în GAL-uri", cifra: NF.format(G.uatAfara), unitate: "comune și orașe mici intră în LEADER",
                text: `Azi, ${NF.format(G.popAfara)} de locuitori nu sunt în niciun GAL. Cu ei, LEADER ar ajunge la circa
                    ${NF.format(Math.round(G.euroModel / 1e6))} de milioane de euro, la aceeași sumă pe locuitor ca azi (${NF.format(G.euroPeLoc)} de euro).` },
            { titlu: "Un GAL, o microregiune, într-un district", cifra: `${NF.format(G.azi)} → ${NF.format(G.model)}`, unitate: "grupuri",
                text: `${NF.format(G.traverseaza)} de GAL-uri trec azi granița unui district. Fiecare microregiune se strânge în jurul unui oraș, iar partea
                    tehnică o face biroul de proiecte al districtului: funcționarea poate lua până la 25% din bani (regula UE), așa că ce nu se cheltuie pe birou merge în proiecte.` },
            { titlu: "Mai multe fonduri, nu doar cel rural", cifra: "160,7", unitate: "mil. € din Fondul Social European, deja în 2023–2027",
                text: "Planul unic 2028–2034 strânge toate fondurile într-un singur program: dezvoltarea locală poate lua bani și pentru școli, servicii sociale și ocupare, nu doar pentru agricultură." },
            { titlu: "Proiecte gata, contracte la timp", cifra: "604 din 3.329", unitate: "proiecte selectate aveau contract în iunie 2026",
                text: "În 2028–2034, banii se plătesc pe ținte atinse: contează proiectele gata de depus. Biroul districtului ține o listă de proiecte pregătite pentru fiecare microregiune." },
            { titlu: "Cofinanțare și avans din economie", cifra: `${NF1.format(anEuro / G.leaderEuro)}×`, unitate: "un an de economie, față de tot LEADER-ul 2023–2027",
                text: `Economia reorganizării, circa ${NF1.format(anEuro / 1e9)} miliarde de euro pe an, poate plăti partea proprie și avansul, ca proiectele mici să nu se oprească pe drum.` }
        ];
        $("#pn-gal-pasi").innerHTML = pasi.map((p, k) => `<li>
                <span class="pn-pas-numar">${k + 1}</span>
                <div><h4>${p.titlu}</h4><p class="pn-pas-cifra"><strong>${p.cifra}</strong> ${p.unitate}</p><p>${p.text}</p></div>
            </li>`).join("");
        const bare = [
            ["LEADER 2023–2027, toată perioada", G.leaderEuro, "pn-m-azi", "500 mil. € din fondul rural și 160,7 mil. € din Fondul Social European, pentru 246 de GAL-uri"],
            ["LEADER, cu toate comunele în GAL (estimat)", G.euroModel, "", `aceeași sumă pe locuitor eligibil (${NF.format(G.euroPeLoc)} €), pentru ${NF.format(G.model)} de microregiuni`],
            ["Economia reorganizării, un singur an", anEuro, "pn-m-propus", `${mld(D.bani.total)} pe an, la ${NF1.format(EURO)} lei pentru un euro`]
        ];
        const max = Math.max(...bare.map(x => x[1]));
        $("#pn-gal-grafic").innerHTML = `<ul class="pn-bare-mari pn-bare-stivuite">${bare.map(([n, v, c, tip]) => `
                <li class="${c}" data-tip="<b>${esc(n)}</b><br>${esc(tip)}">
                    <span class="pn-bm-nume">${esc(n)}</span>
                    <span class="pn-m-bara"><span style="width:${(100 * v / max).toFixed(1)}%"></span></span>
                    <span class="pn-bm-valoare"><b>${NF.format(Math.round(v / 1e6))}</b> mil. €</span>
                </li>`).join("")}</ul>
            <p class="pn-nota">Banii LEADER sunt pe toată perioada 2023–2027; economia, pe un singur an. Un an de economie face cât
                ${NF1.format(anEuro / G.leaderEuro)} perioade LEADER (${sursa("leader")}).</p>`;
        legaTooltip($("#pn-gal-grafic"));
    }

    let regiuneAleasa = "";
    const legaturaRegiune = r => /București/.test(r.n) ? "harta.html#judet=23" : `harta.html#regiune=${r.c}`;

    /** Ce au de făcut GAL-urile unui județ ca să aducă mai mulți bani, din cifrele lui. */
    function deFacut(j) {
        const g = j.gal, tot = j.economie[0] + j.economie[1] + j.economie[2];
        const micro = n => cate(n, "microregiune", "microregiuni");
        const de = [];
        if (g.laCapitala) de.push(`${cate(g.laCapitala, "UAT din GAL-urile de azi trece", "UAT-uri din GAL-urile de azi trec")} la Capitală și ies din LEADER;
            restul se strâng în ${micro(g.model)}`);
        if (g.uatAfara) de.push(`${g.uatAfara === 1 ? "UAT-ul rămas" : `cele ${NF.format(g.uatAfara)} UAT-uri rămase`} pe dinafară
            (${NF.format(g.popAfara)} loc.) intră într-un GAL`);
        if (!g.laCapitala) de.push(g.traverseaza
            ? `${NF.format(g.traverseaza)} din ${cate(g.azi, "GAL", "GAL-uri")} trec granița unui district: se refac în ${micro(g.model)}, fiecare în jurul unui oraș`
            : `GAL-urile se potrivesc deja cu districtele: ${micro(g.model)}`);
        if (g.inBanda < g.model) de.push(`${cate(g.model - g.inBanda, "microregiune e", "microregiuni sunt")} sub pragul LEADER: se unește cu vecina`);
        de.push(`un an de economie face cât ${NF1.format(tot / EURO / g.euroAzi)}× LEADER-ul județului pe 2023–2027: ajunge pentru cofinanțare și avans`);
        return de;
    }

    function cardJudet(j) {
        const g = j.gal, ret = j.retele, tot = j.economie[0] + j.economie[1] + j.economie[2];
        const href = `harta.html#judet=${j.c}`;
        const cifre = [
            ["UAT → unități", `${NF.format(j.uat)} → <b>${NF.format(j.unitati)}</b>`],
            ["locuitori", NF.format(j.populatie)],
            ["economie pe an", mil(tot)],
            ["drum la primărie", `${NF1.format(j.timp[0])} → ${NF1.format(j.timp[1])} min`],
            ["fără canalizare", `${NF.format(ret.faraCanal)} <small>${NF.format(Math.round(100 * ret.faraCanal / j.populatie))}%</small>`],
            ["rețele plătite", ret.cost ? `în ${NF1.format(ret.cost / tot)} ani` : "—"],
            ["GAL-uri", `${NF.format(g.azi)} → <b>${NF.format(g.model)}</b>`],
            ["LEADER 2023–2027", `~${NF1.format(g.euroAzi / 1e6)} mil. €`]
        ];
        return `<article class="pn-sim-card pn-judet-card">
            <a class="pn-judet-harta" href="${href}" tabindex="-1" aria-hidden="true">
                <img src="img/judete/${j.auto.toLowerCase()}.svg" width="480" height="340" loading="lazy" alt="">
            </a>
            <div class="pn-sim-corp">
                <span class="pn-eticheta neutru">${cate(j.districte, "district", "districte")}</span>
                <h4><a href="${href}">${esc(j.n)}${j.capitala ? " și Capitala" : ""}</a></h4>
                <dl class="pn-sim-cifre">${cifre.map(([dt, dd]) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`).join("")}</dl>
                <div class="pn-judet-de">
                    <p>Ca GAL-urile să aducă mai mulți bani:</p>
                    <ul>${deFacut(j).map(x => `<li>${x}</li>`).join("")}</ul>
                </div>
                <a class="pn-sim-deschide" href="${href}">Județul, pas cu pas, pe hartă →</a>
            </div>
        </article>`;
    }

    function judeteRegiuni() {
        const file = [["", "Toate regiunile"]].concat(D.regiuni.map(r => [String(r.c), r.n.replace(" (Metropola)", "")]));
        $("#pn-file-regiuni").innerHTML = file.map(([c, n]) =>
            `<button type="button" class="pn-fila" data-regiune="${c}" aria-pressed="${c === regiuneAleasa}">${esc(n)}</button>`).join("");
        $("#pn-regiuni-judete").innerHTML = D.regiuni.filter(r => !regiuneAleasa || String(r.c) === regiuneAleasa).map(r => {
            const ale = D.judete.filter(j => j.adr === r.c).sort((a, b) => a.n.localeCompare(b.n, "ro"));
            const ret = D.retele.peRegiuni.find(x => x.c === r.c) || { faraCanal: 0 };
            const gr = r.gal || { azi: 0, model: 0 };
            return `<section class="pn-reg-grup" aria-labelledby="pn-reg-${r.c}">
                <header class="pn-reg-cap">
                    <h3 id="pn-reg-${r.c}"><a href="${legaturaRegiune(r)}">${esc(r.n)}</a></h3>
                    <dl class="pn-reg-cifre">
                        <div><dt>locuitori</dt><dd>${NF1.format(r.populatie / 1e6)} mil.</dd></div>
                        <div><dt>UAT → unități</dt><dd>${NF.format(r.uat)} → <b>${NF.format(r.unitati)}</b></dd></div>
                        <div><dt>economie pe an</dt><dd>${mil(r.economie)}</dd></div>
                        <div><dt>fără canalizare</dt><dd>${NF.format(Math.round(ret.faraCanal / 1000))} mii</dd></div>
                        <div><dt>GAL-uri</dt><dd>${NF.format(gr.azi)} → <b>${NF.format(gr.model)}</b></dd></div>
                    </dl>
                </header>
                <div class="pn-judete-grila">${ale.map(cardJudet).join("")}</div>
            </section>`;
        }).join("");
    }

    function fileRegiuni() {
        $("#pn-file-regiuni").addEventListener("click", e => {
            const b = e.target.closest(".pn-fila");
            if (!b) return;
            regiuneAleasa = b.dataset.regiune;
            judeteRegiuni();
            const f = $(`#pn-file-regiuni .pn-fila[data-regiune="${regiuneAleasa}"]`);
            if (f) f.focus();
        });
    }

    // ------------------------------------------------------------ pornire
    fetch("date/panou.json").then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
    }).then(j => {
        D = j;
        erou();
        kpi();
        graficBani();
        graficCurba();
        structura();
        regiuni();
        plusvaloare();
        simulari();
        comparatieComasare();
        graficCota();
        multipliRegiuni();
        variante();
        galBani();
        judeteRegiuni();
        fileRegiuni();
        filtre();
        judete();
        $("#pn-subsol").insertAdjacentHTML("beforeend", ` Date generate la ${esc(D.generat)}.`);
    }).catch(e => {
        $("#pn-kpi").innerHTML = `<p class="nota">Datele panoului nu s-au putut încărca (${esc(e.message)}). Rulează <code>node unelte/panou.js</code>.</p>`;
    });
})();
