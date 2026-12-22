// Dessin de la page d'accueil : les trois lieux d'une décision fédérale, avec
// un point par siège (6 au kern, 15 au Conseil des ministres, 150 à la Chambre).
const p = (n) => n.toFixed(1);

function hemicycle(cx, cy) {
  const rangs = [
    [125, 16],
    [153, 20],
    [181, 23],
    [209, 27],
    [237, 30],
    [265, 34],
  ];
  return rangs
    .flatMap(([rayon, sieges]) =>
      Array.from({ length: sieges }, (_, i) => {
        const angle = Math.PI + (Math.PI * (i + 0.5)) / sieges;
        return `<circle cx="${p(cx + rayon * Math.cos(angle))}" cy="${p(cy + rayon * Math.sin(angle))}" r="8.5"/>`;
      }),
    )
    .join("");
}

function table(cx, cy, rx, ry, sieges) {
  const chaises = Array.from({ length: sieges }, (_, i) => {
    const angle = (2 * Math.PI * i) / sieges - Math.PI / 2;
    return `<circle cx="${p(cx + (rx + 21) * Math.cos(angle))}" cy="${p(cy + (ry + 19) * Math.sin(angle))}" r="10"/>`;
  }).join("");
  return `<ellipse class="table" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>${chaises}`;
}

export default function plan() {
  const lames = Array.from(
    { length: 11 },
    (_, i) => `<rect x="22" y="${28 + i * 15.6}" width="176" height="11"/>`,
  ).join("");
  return `<svg class="plan" viewBox="0 0 560 700" role="img" aria-labelledby="plan-titre">
<title id="plan-titre">Trois lieux de décision. Le kern : 6 personnes, aucun procès-verbal archivé. Le Conseil des ministres : 15 ministres au plus, des notifications. La Chambre : 150 députés, séance publique.</title>
<g class="kern"><rect class="fenetre" x="14" y="18" width="192" height="188"/><g class="occupants">${table(110, 118, 38, 38, 6)}</g><g class="lames">${lames}</g><rect class="cadre" x="14" y="18" width="192" height="188"/><path class="cordon" d="M190 206v34"/><circle class="gland" cx="190" cy="244" r="5"/></g>
<g class="conseil">${table(418, 300, 84, 30, 15)}</g>
<g class="chambre">${hemicycle(280, 690)}</g>
<g class="mots"><text x="232" y="98"><tspan class="grand">6</tspan><tspan x="232" dy="32">au kern,</tspan><tspan x="232" dy="27">aucun procès-verbal</tspan></text>
<text x="14" y="296"><tspan class="grand">15</tspan><tspan x="14" dy="32">au Conseil des ministres,</tspan><tspan x="14" dy="27">des notifications</tspan></text>
<text x="280" y="622" text-anchor="middle"><tspan class="grand">150</tspan><tspan x="280" dy="32">à la Chambre,</tspan><tspan x="280" dy="27">séance publique</tspan></text></g>
</svg>`;
}
