/* Interactive tetrahedron / octahedron lab for Bell correlations. */
const styles = `
:host{display:block;margin:1.5rem 0;color:inherit;font:inherit}
section{border:1px solid #8886;border-radius:12px;padding:1rem}
h3{margin:0 0 .7rem;font-size:1.1rem}
label{display:block;margin:.7rem 0 .25rem}
select,input{width:100%;box-sizing:border-box;font:inherit;color:inherit;background:transparent}
select{padding:.45rem .55rem;border:1px solid #888;border-radius:6px}
input[type=range]{accent-color:#d97706}
svg{width:100%;max-height:340px;display:block;margin:.6rem 0;background:#142f46;border-radius:10px}
.caption,.note{font-size:.9rem;opacity:.9}
output{display:block;margin-top:.8rem;font-variant-numeric:tabular-nums}
`;

const bells = [
  [1, -1, 1],
  [-1, 1, 1],
  [1, 1, -1],
  [-1, -1, -1],
];
const octa = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
const names = ["Φ⁺", "Φ⁻", "Ψ⁺", "Ψ⁻", "|00⟩", "00/11 mix", "phase state"];
const octaNames = ["+x", "−x", "+y", "−y", "+z", "−z"];

class BellCorrelationLab extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${styles}</style>
<section>
  <h3>Move a point through the two solids</h3>
  <label for="state">Preparation</label>
  <select id="state">
    <option>Φ⁺</option>
    <option>Φ⁻</option>
    <option>Ψ⁺</option>
    <option>Ψ⁻</option>
    <option>Product |00⟩</option>
    <option>Equal mixture of 00 and 11</option>
    <option>Phase state (|00⟩ + i|11⟩)/√2</option>
  </select>
  <svg id="plot" viewBox="-175 -165 350 330" role="img" aria-label="Projected tetrahedron and octahedron with selected correlation point"></svg>
  <p class="caption">Grey edges show the physical tetrahedron. Mint edges show the separable octahedron. The orange dot marks the selected point.</p>
  <label for="mix">Fraction retained <span id="pct"></span></label>
  <input type="range" id="mix" min="0" max="100" value="100">
  <label for="angle">Rotate view</label>
  <input type="range" id="angle" min="0" max="360" value="24">
  <output id="info" aria-live="polite"></output>
  <p class="note">White noise is the completely mixed two-qubit state. It contributes zero to all three correlations, so the point slides toward the origin as the retained fraction falls.</p>
</section>`;
    for (const id of ["mix", "angle", "state"]) {
      root.getElementById(id).addEventListener("input", () => this.draw());
    }
    this.draw();
  }

  draw() {
    const root = this.shadowRoot;
    const t = Number(root.getElementById("angle").value) * Math.PI / 180;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const k = root.getElementById("state").selectedIndex;
    const p = Number(root.getElementById("mix").value) / 100;
    const base = k < 4 ? bells[k] : k === 4 || k === 5 || k === 6 ? [0, 0, 1] : [0, 0, 1];
    const q = base.map((x) => x * p);
    const project = ([x, y, z]) => [74 * (x * c - y * s), 74 * (0.42 * (x * s + y * c) - 0.9075 * z)];
    let h = "";
    const edges = (pts, color, width) => {
      pts.forEach((u, i) => {
        pts.slice(i + 1).forEach((w) => {
          if (pts === octa && u.every((x, j) => x === -w[j])) return;
          const [x, y] = project(u);
          const [b, d] = project(w);
          h += `<line x1="${x}" y1="${y}" x2="${b}" y2="${d}" stroke="${color}" stroke-width="${width}"/>`;
        });
      });
    };
    edges(bells, "#99adc0", 1.1);
    edges(octa, "#68ddc7", 1.8);
    const label = (u, n, color) => {
      const [x, y] = project(u);
      h += `<text x="${x}" y="${y + (y < 0 ? -10 : 18)}" text-anchor="middle" fill="${color}" font-size="13">${n}</text>`;
    };
    bells.forEach((u, i) => label(u, names[i], "white"));
    octa.forEach((u, i) => label(u, octaNames[i], "#8ee8d5"));
    const [x, y] = project(q);
    root.getElementById("plot").innerHTML = h + `<circle cx="${x}" cy="${y}" r="6" stroke="white" fill="#ff853e"/>`;
    const f = (n) => Number(n.toFixed(3));
    const L = Math.abs(q[0]) + Math.abs(q[1]) + Math.abs(q[2]);
    root.getElementById("pct").textContent = p.toFixed(2);
    let verdict;
    if (L > 1 + 1e-9) verdict = "Entanglement certified.";
    else if (Math.abs(L - 1) < 1e-9) verdict = "On the boundary. ";
    else verdict = "Inside. ";
    if (L <= 1 + 1e-9) {
      if (k < 4) verdict += "This Bell-diagonal mixture is separable when the score is at most 1.";
      else if (k === 6) verdict += "The three measurements are inconclusive. The specified phase state with noise is entangled when the retained fraction exceeds 1/3.";
      else verdict += "This preparation is separable by construction.";
    }
    root.getElementById("info").textContent =
      `(x, y, z) = (${q.map(f).join(", ")})   •   |x| + |y| + |z| = ${f(L)}   •   ${verdict}`;
  }
}

if (!customElements.get("bell-correlation-lab")) {
  customElements.define("bell-correlation-lab", BellCorrelationLab);
}
