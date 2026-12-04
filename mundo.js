// Cenas do mapa: área externa (baseada na imagem de satélite do Google Maps) e interior do Bloco 1.
// Coordenadas da área externa estão em "pixels da imagem de satélite" (463x413) multiplicados por S.
(function () {
  "use strict";
  const S = 5;
  const R = (x, y, w, h) => ({ x: x * S, y: y * S, w: w * S, h: h * S });
  const P = (x, y) => [x * S, y * S];
  const info = (id) => LOCAIS.find((l) => l.id === id) || { nome: id, cat: "infra" };
  const corCat = (cat) => (CATEGORIAS[cat] || CATEGORIAS.infra).cor;

  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function distSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }
  function distLinha(px, py, pts) { let m = 1e9; for (let i = 0; i < pts.length - 1; i++) m = Math.min(m, distSeg(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])); return m; }
  const dentro = (px, py, r, m) => px > r.x - (m || 0) && px < r.x + r.w + (m || 0) && py > r.y - (m || 0) && py < r.y + r.h + (m || 0);
  function tracar(g, pts, w, cor, dash) {
    g.strokeStyle = cor; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.setLineDash(dash || []);
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); g.setLineDash([]);
  }
  function deslocar(pts, d) { // desloca uma linha de 2 pontos perpendicularmente
    const [a, b] = pts, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * d, ny = dx / l * d;
    return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]];
  }
  function novoCanvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function texto(g, t, x, y, cor, fonte, alinhar) { g.fillStyle = cor; g.font = fonte; g.textAlign = alinhar || "center"; g.textBaseline = "middle"; g.fillText(t, x, y); }
  function arvore(g, a) {
    g.fillStyle = "rgba(0,0,0,.22)"; g.beginPath(); g.ellipse(a.x + 6, a.y + 4, a.r, a.r * 0.45, 0, 0, 7); g.fill();
    g.fillStyle = "#6b4423"; g.fillRect(a.x - 3, a.y - a.r * 0.5, 6, a.r * 0.5 + 2);
    g.fillStyle = a.tom < 0.5 ? "#2f6f35" : "#3a7d3a"; g.beginPath(); g.arc(a.x, a.y - a.r * 0.8, a.r, 0, 7); g.fill();
    g.fillStyle = a.tom < 0.5 ? "#3f8a45" : "#4f9a46"; g.beginPath(); g.arc(a.x - a.r * 0.3, a.y - a.r, a.r * 0.55, 0, 7); g.fill();
  }

  // =====================================================================
  // ÁREA EXTERNA
  // =====================================================================
  function criarExterno() {
    const W = 463 * S, H = 413 * S;
    const r = rng(2024);

    const ruas = [
      { pts: [P(-10, 150), P(150, -10)], w: 12 * S, nome: "R. dos Periquitos" },
      { pts: [P(-10, 280), P(140, 428)], w: 30 * S, canteiro: true },
      { pts: [P(280, 428), P(475, 225)], w: 18 * S }
    ];
    const vias = [
      [P(96, 400), P(122, 352), P(128, 300), P(150, 282)],
      [P(150, 282), P(160, 274), P(334, 274), P(334, 172), P(200, 172)],
      [P(334, 172), P(440, 172)],
      [P(334, 274), P(366, 333)]
    ];
    const passarela = [P(138, 350), P(196, 266)];
    const predios = [
      { id: "bloco4", r: R(218, 120, 100, 38), teto: "#d5d8dc", fach: 64 },
      { id: "bloco3", r: R(100, 180, 80, 35), teto: "#e2e4e7", fach: 40 },
      { id: "convivencia", r: R(195, 188, 27, 27), teto: "#c7b39c", fach: 30 },
      { id: "bloco2", r: R(230, 183, 70, 32), teto: "#7b7f87", fach: 36 },
      { id: "bloco1", r: R(180, 230, 85, 32), teto: "#e9eaed", fach: 44, entrada: true },
      { id: "bloco5", r: R(380, 144, 48, 20), teto: "#cdd1d6", fach: 30 },
      { id: "infra", r: R(55, 206, 30, 10), teto: "#b7bcc4", fach: 22 }
    ];
    const lotes = { estac1: R(128, 222, 48, 62), estac2: R(222, 282, 105, 45) };
    const jardim = R(158, 108, 54, 58);
    const centroJ = [jardim.x + jardim.w / 2, jardim.y + jardim.h / 2];
    const lago = { x: centroJ[0] - 55, y: centroJ[1] - 40, w: 110, h: 80 };
    const campo = R(290, 5, 150, 60);
    const estufa = R(362, 182, 26, 12);
    const guarita = R(102, 340, 12, 9);
    const praca = R(176, 262, 94, 8);
    const emerg = { emerg1: R(272, 236, 12, 12), emerg2: R(345, 192, 12, 12) };

    // Bairro ao redor (fora das vias que limitam o campus)
    const casas = [];
    const linhaSO = (x) => 280 + (x + 10) * (148 / 150);
    const linhaSE = (x) => 428 - (x - 280) * (203 / 195);
    const coresTelha = ["#b45309", "#9ca3af", "#e5e7eb", "#a16207", "#78716c"];
    for (let gy = 0; gy < 413; gy += 19) for (let gx = 0; gx < 463; gx += 21) {
      const x = gx + 2, y = gy + 2, w = 13, h = 11;
      let ok = false;
      if (x + w + y + h < 126) ok = true;
      else if (y > linhaSO(x + w) + 26) ok = true;
      else if (y > linhaSE(x) + 18) ok = true;
      else if (x >= 440 && y + h < linhaSE(x + w) - 18) ok = true;
      if (ok && r() < 0.85) casas.push(Object.assign(R(x, y, w, h), { cor: coresTelha[Math.floor(r() * coresTelha.length)] }));
    }

    // Carros e árvores dos estacionamentos
    const carros = [], arvores = [];
    const coresCarro = ["#c0392b", "#2c3e50", "#ecf0f1", "#7f8c8d", "#2980b9", "#f1c40f", "#111827"];
    const e1 = lotes.estac1, e2 = lotes.estac2;
    for (let i = 0; i < 6; i++) {
      const y = e1.y + 16 + i * 48;
      [e1.x + 8, e1.x + e1.w - 70].forEach((x) => { if (r() < 0.7) carros.push({ x, y, w: 62, h: 34, cor: coresCarro[Math.floor(r() * 7)], horiz: true }); });
    }
    const ilhas = [];
    for (let i = 0; i < 11; i++) {
      const x = e2.x + 14 + i * 46;
      if (i % 4 === 2) { ilhas.push({ x, y: e2.y + 8, w: 36, h: 62 }); arvores.push({ x: x + 18, y: e2.y + 56, r: 24, tom: r() }); continue; }
      if (r() < 0.7) carros.push({ x, y: e2.y + 8, w: 36, h: 62, cor: coresCarro[Math.floor(r() * 7)] });
      if (r() < 0.7) carros.push({ x, y: e2.y + e2.h - 70, w: 36, h: 62, cor: coresCarro[Math.floor(r() * 7)] });
    }
    // Árvores do jardim
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + 0.3;
      arvores.push({ x: centroJ[0] + Math.cos(a) * 122, y: centroJ[1] + Math.sin(a) * 128, r: 20 + r() * 8, tom: r() });
    }
    // Árvores espalhadas (mais densas perto das vias, como no satélite)
    const bloqueios = predios.map((p) => p.r).concat([e1, e2, campo, estufa, guarita, praca, jardim, emerg.emerg1, emerg.emerg2]);
    for (let i = 0; i < 3000 && arvores.length < 340; i++) {
      const x = r() * W, y = r() * H;
      if (bloqueios.some((b) => dentro(x, y, b, 40))) continue;
      if (casas.some((c) => dentro(x, y, c, 26))) continue;
      if (ruas.some((rr) => distLinha(x, y, rr.pts) < rr.w / 2 + 30)) continue;
      const dv = Math.min(...vias.map((v) => distLinha(x, y, v)), distLinha(x, y, passarela));
      if (dv < 48) continue;
      if (r() > (dv < 170 ? 0.85 : 0.16)) continue;
      arvores.push({ x, y, r: 18 + r() * 14, tom: r() });
    }

    // Sólidos
    const solids = predios.map((p) => p.r).concat([lago, estufa, guarita], casas, carros);

    // ---------- Chão pré-renderizado ----------
    const chao = novoCanvas(W, H), g = chao.getContext("2d");
    g.fillStyle = "#94bd79"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4500; i++) { g.fillStyle = r() < 0.5 ? "rgba(60,110,40,.10)" : "rgba(255,255,210,.08)"; const s = 10 + r() * 46; g.fillRect(r() * W, r() * H, s, s * 0.6); }
    // campo experimental
    const cw = campo.w / 10, chh = campo.h / 4, tons = ["#6f9a4b", "#86ad5c", "#a3925f", "#5f8d43"];
    for (let py = 0; py < 4; py++) for (let px = 0; px < 10; px++) {
      const x = campo.x + px * cw, y = campo.y + py * chh;
      g.fillStyle = tons[(px * 3 + py * 5) % 4]; g.fillRect(x + 4, y + 4, cw - 8, chh - 8);
      g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 2;
      for (let k = y + 14; k < y + chh - 8; k += 10) { g.beginPath(); g.moveTo(x + 8, k); g.lineTo(x + cw - 8, k); g.stroke(); }
    }
    texto(g, "CAMPO EXPERIMENTAL", campo.x + campo.w / 2, campo.y + campo.h + 22, "#2d4a1f", "700 26px system-ui");
    // ruas externas
    ruas.forEach((rr) => { tracar(g, rr.pts, rr.w + 18, "#cfc9bd"); tracar(g, rr.pts, rr.w, "#5c6169"); });
    ruas.forEach((rr) => {
      if (rr.canteiro) { tracar(g, rr.pts, 4 * S, "#7fae62"); [-8 * S, 8 * S].forEach((d) => tracar(g, deslocar(rr.pts, d), 3, "#e5e7eb", [26, 24])); }
      else tracar(g, rr.pts, 3, "#e5e7eb", [26, 24]);
    });
    g.save(); g.translate(P(55, 78)[0], P(55, 78)[1]); g.rotate(-Math.PI / 4);
    texto(g, "R. dos Periquitos", 0, 0, "#f9fafb", "700 22px system-ui"); g.restore();
    // vias internas
    vias.forEach((v) => tracar(g, v, 50, "#bdb6aa"));
    vias.forEach((v) => tracar(g, v, 40, "#646a73"));
    vias.forEach((v) => tracar(g, v, 3, "#e5e7eb", [20, 18]));
    // estacionamentos
    [e1, e2].forEach((l) => { g.fillStyle = "#bdb6aa"; g.fillRect(l.x - 6, l.y - 6, l.w + 12, l.h + 12); g.fillStyle = "#5a616b"; g.fillRect(l.x, l.y, l.w, l.h); });
    g.fillStyle = "#f3f4f6";
    for (let i = 0; i <= 6; i++) { const y = e1.y + 10 + i * 48; g.fillRect(e1.x, y, 76, 2); g.fillRect(e1.x + e1.w - 76, y, 76, 2); }
    for (let i = 0; i <= 11; i++) { const x = e2.x + 9 + i * 46; g.fillRect(x, e2.y, 2, 78); g.fillRect(x, e2.y + e2.h - 78, 2, 78); }
    ilhas.forEach((il) => { g.fillStyle = "#7fae62"; g.fillRect(il.x, il.y, il.w, il.h); });
    [[e1.x + e1.w / 2, e1.y + 40], [e2.x + e2.w / 2, e2.y + e2.h / 2]].forEach(([x, y]) => {
      g.fillStyle = "#1d4ed8"; g.fillRect(x - 18, y - 18, 36, 36); texto(g, "P", x, y + 1, "#fff", "800 26px system-ui");
    });
    // passarela coberta
    tracar(g, passarela, 34, "rgba(0,0,0,.25)");
    tracar(g, passarela, 28, "#9aa1a9");
    tracar(g, passarela, 22, "#eef0f2");
    {
      const [a, b] = passarela, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      g.fillStyle = "#6b7280";
      for (let d = 20; d < l - 10; d += 60) [-12, 12].forEach((o) => g.fillRect(a[0] + ux * d - uy * o - 3, a[1] + uy * d + ux * o - 3, 6, 6));
    }
    // calçadas ao redor dos prédios e praça do Bloco 1
    predios.forEach((p) => { g.fillStyle = "#d5d0c6"; g.fillRect(p.r.x - 16, p.r.y - 16, p.r.w + 32, p.r.h + 32); });
    g.fillStyle = "#ddd5c6"; g.fillRect(praca.x, praca.y, praca.w, praca.h);
    g.strokeStyle = "rgba(0,0,0,.08)"; g.lineWidth = 1;
    for (let x = praca.x; x < praca.x + praca.w; x += 20) { g.beginPath(); g.moveTo(x, praca.y); g.lineTo(x, praca.y + praca.h); g.stroke(); }
    // jardim e lago
    g.fillStyle = "#86b768"; g.fillRect(jardim.x, jardim.y, jardim.w, jardim.h);
    g.strokeStyle = "#e6dcc2"; g.lineWidth = 14;
    g.beginPath(); g.arc(centroJ[0], centroJ[1], 100, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(jardim.x, centroJ[1]); g.lineTo(jardim.x + jardim.w, centroJ[1]); g.moveTo(centroJ[0], jardim.y); g.lineTo(centroJ[0], jardim.y + jardim.h); g.stroke();
    g.fillStyle = "#c9b27c"; g.beginPath(); g.ellipse(centroJ[0], centroJ[1], 64, 49, 0, 0, 7); g.fill();
    g.fillStyle = "#4a9fd8"; g.beginPath(); g.ellipse(centroJ[0], centroJ[1], 56, 41, 0, 0, 7); g.fill();
    // casas
    casas.forEach((c) => {
      g.fillStyle = "#cfc9bd"; g.fillRect(c.x - 8, c.y - 8, c.w + 16, c.h + 16);
      g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(c.x + 6, c.y + 6, c.w, c.h);
      g.fillStyle = c.cor; g.fillRect(c.x, c.y, c.w, c.h);
      g.fillStyle = "rgba(0,0,0,.15)"; g.fillRect(c.x, c.y + c.h / 2 - 2, c.w, 4);
    });
    // carros
    carros.forEach((c) => {
      g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(c.x + 3, c.y + 3, c.w, c.h);
      g.fillStyle = c.cor; g.fillRect(c.x, c.y, c.w, c.h);
      g.fillStyle = "rgba(20,30,45,.55)";
      if (c.horiz) { g.fillRect(c.x + 12, c.y + 4, 14, c.h - 8); g.fillRect(c.x + 40, c.y + 4, 10, c.h - 8); }
      else { g.fillRect(c.x + 4, c.y + 12, c.w - 8, 14); g.fillRect(c.x + 4, c.y + 40, c.w - 8, 10); }
    });
    // estufa
    g.fillStyle = "rgba(190,230,200,.9)"; g.fillRect(estufa.x, estufa.y, estufa.w, estufa.h);
    g.strokeStyle = "#2e7d4a"; g.lineWidth = 3; g.strokeRect(estufa.x, estufa.y, estufa.w, estufa.h);
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(estufa.x + i * estufa.w / 6, estufa.y); g.lineTo(estufa.x + i * estufa.w / 6, estufa.y + estufa.h); g.stroke(); }
    texto(g, "Estufa", estufa.x + estufa.w / 2, estufa.y + estufa.h + 16, "#1b5e35", "700 16px system-ui");
    // guarita
    g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(guarita.x + 5, guarita.y + 5, guarita.w, guarita.h);
    g.fillStyle = "#f3f4f6"; g.fillRect(guarita.x, guarita.y, guarita.w, guarita.h);
    g.fillStyle = "#b91c1c"; g.fillRect(guarita.x - 4, guarita.y - 4, guarita.w + 8, 14);
    texto(g, "GUARITA", guarita.x + guarita.w / 2, guarita.y + guarita.h / 2 + 6, "#b91c1c", "800 13px system-ui");
    texto(g, "ACESSO PRINCIPAL", P(108, 372)[0], P(108, 372)[1], "#fff", "800 16px system-ui");
    // pontos de encontro
    Object.values(emerg).forEach((p) => {
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      g.fillStyle = "rgba(220,38,38,.25)"; g.beginPath(); g.arc(cx, cy, 30, 0, 7); g.fill();
      g.fillStyle = "#dc2626"; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill();
      texto(g, "!", cx, cy + 1, "#fff", "800 20px system-ui");
      texto(g, "PONTO DE ENCONTRO", cx, cy + 44, "#7f1d1d", "800 11px system-ui");
    });

    // ---------- Objetos com profundidade ----------
    function desenharPredio(g2, p, t) {
      const rr = p.r, F = p.fach, cor = corCat(info(p.id).cat), th = rr.h - F, cx = rr.x + rr.w / 2;
      g2.fillStyle = "rgba(0,0,0,.22)"; g2.fillRect(rr.x + 12, rr.y + 12, rr.w, rr.h);
      g2.fillStyle = p.teto; g2.fillRect(rr.x, rr.y, rr.w, th);
      g2.strokeStyle = "rgba(0,0,0,.18)"; g2.lineWidth = 5; g2.strokeRect(rr.x + 3, rr.y + 3, rr.w - 6, th - 6);
      g2.fillStyle = "rgba(0,0,0,.10)";
      for (let i = 0; i < Math.floor((rr.w - 40) / 110); i++) g2.fillRect(rr.x + 30 + i * 110, rr.y + 20, 36, 22);
      g2.fillStyle = "#f4f4f2"; g2.fillRect(rr.x, rr.y + th, rr.w, F);
      g2.fillStyle = cor; g2.fillRect(rr.x, rr.y + th, rr.w, 6);
      const linhas = Math.max(1, Math.min(3, Math.floor((F - 14) / 18)));
      g2.fillStyle = "#9cc3e6";
      for (let l = 0; l < linhas; l++) for (let x = rr.x + 12; x < rr.x + rr.w - 24; x += 30) g2.fillRect(x, rr.y + th + 12 + l * 18, 18, 11);
      if (p.entrada) {
        const pulso = 0.35 + Math.sin(t / 500) * 0.12;
        g2.fillStyle = "rgba(139,92,246," + pulso + ")"; g2.beginPath(); g2.ellipse(cx, rr.y + rr.h + 10, 70, 18, 0, 0, 7); g2.fill();
        g2.fillStyle = "#4c1d95"; g2.fillRect(cx - 56, rr.y + th - 6, 112, F + 6);
        g2.fillStyle = "#f5f3ff"; g2.fillRect(cx - 50, rr.y + th, 8, F); g2.fillRect(cx + 42, rr.y + th, 8, F);
        g2.fillStyle = "#c4b5fd"; g2.fillRect(cx - 30, rr.y + rr.h - 34, 28, 34); g2.fillRect(cx + 2, rr.y + rr.h - 34, 28, 34);
        g2.fillStyle = "#4c1d95"; g2.fillRect(cx - 1, rr.y + rr.h - 34, 2, 34);
        texto(g2, "ENTRADA", cx, rr.y + th + 8, "#fff", "800 11px system-ui");
      } else {
        g2.fillStyle = "#374151"; g2.fillRect(cx - 18, rr.y + rr.h - 26, 36, 26);
        g2.fillStyle = "#93c5fd"; g2.fillRect(cx - 15, rr.y + rr.h - 23, 14, 23); g2.fillRect(cx + 1, rr.y + rr.h - 23, 14, 23);
      }
      if (th > 40) {
        const nome = info(p.id).nome, f = rr.w > 300 ? "800 26px system-ui" : "800 18px system-ui";
        g2.font = f; const w = g2.measureText(nome).width + 24;
        g2.fillStyle = cor; g2.fillRect(cx - w / 2, rr.y + th / 2 - 18, w, 36);
        texto(g2, nome, cx, rr.y + th / 2 + 1, "#fff", f);
      }
    }
    const objetos = predios.map((p) => ({ y: p.r.y + p.r.h, x0: p.r.x - 20, y0: p.r.y - 20, x1: p.r.x + p.r.w + 80, y1: p.r.y + p.r.h + 40, f: (g2, t) => desenharPredio(g2, p, t) }))
      .concat(arvores.map((a) => ({ y: a.y, x0: a.x - 40, y0: a.y - 70, x1: a.x + 40, y1: a.y + 20, f: (g2) => arvore(g2, a) })));

    const b1 = predios.find((p) => p.id === "bloco1").r, b1cx = b1.x + b1.w / 2;
    const portas = [{ x: b1cx - 34, y: b1.y + b1.h, w: 68, h: 18, dir: "c", para: "b1", spawn: { x: 800, y: 930, dir: "cima" }, rotulo: "Entrar no Bloco 1" }];
    const locais = predios.map((p) => Object.assign({ id: p.id }, p.r)).concat(
      [["jardim", jardim], ["campo", campo], ["estufa", estufa], ["estac1", e1], ["estac2", e2], ["guarita", guarita], ["emerg1", emerg.emerg1], ["emerg2", emerg.emerg2]]
        .map(([id, rr]) => Object.assign({ id }, rr)));

    return {
      id: "ext", nome: "Área externa", W, H, fundo: "#7da563", chao, solids, objetos, portas, locais,
      spawn: { x: P(141, 346)[0], y: P(141, 346)[1], dir: "cima" },
      saidaBloco1: { x: b1cx, y: b1.y + b1.h + 52, dir: "baixo" },
      animar(g2, t) {
        g2.strokeStyle = "rgba(255,255,255,.6)"; g2.lineWidth = 2;
        for (let i = 0; i < 4; i++) { g2.beginPath(); g2.arc(lago.x + 25 + i * 22, lago.y + 30 + (i % 2) * 22 + Math.sin(t / 500 + i) * 3, 7, 0, Math.PI); g2.stroke(); }
      },
      proximo(x, y) {
        let melhor = null, md = 1e9;
        locais.forEach((l) => {
          const d = distRect(x, y, l); if (d > 45) return;
          const s = d + (l.id.startsWith("estac") ? 30 : 0);
          if (s < md) { md = s; melhor = l; }
        });
        return melhor && { tipo: "local", id: melhor.id, nome: info(melhor.id).nome, rect: melhor };
      },
      mini(m, k) {
        m.fillStyle = "#94bd79"; m.fillRect(0, 0, W * k, H * k);
        ruas.forEach((rr) => tracar(m, rr.pts.map(([a, b]) => [a * k, b * k]), rr.w * k, "#5c6169"));
        vias.forEach((v) => tracar(m, v.map(([a, b]) => [a * k, b * k]), 3, "#646a73"));
        m.fillStyle = "#5a616b"; [e1, e2].forEach((l) => m.fillRect(l.x * k, l.y * k, l.w * k, l.h * k));
        m.fillStyle = "#6f9a4b"; m.fillRect(campo.x * k, campo.y * k, campo.w * k, campo.h * k);
        predios.forEach((p) => { m.fillStyle = corCat(info(p.id).cat); m.fillRect(p.r.x * k, p.r.y * k, p.r.w * k, p.r.h * k); });
      }
    };
  }

  function distRect(px, py, r) {
    const dx = Math.max(r.x - px, 0, px - (r.x + r.w)), dy = Math.max(r.y - py, 0, py - (r.y + r.h));
    return Math.hypot(dx, dy);
  }

  // =====================================================================
  // INTERIOR DO BLOCO 1 (térreo)
  // =====================================================================
  function criarBloco1(ext) {
    const W = 1600, H = 1000, T = 16, FACE = 36;
    const SALAS = [
      { id: "biblioteca", x: 16, y: 16, w: 624, h: 464, piso: ["#c9a47a", "#b48d62", "tabua"], parede: "#efe3cf", cor: "#8b5e34" },
      { id: "inova", x: 656, y: 16, w: 400, h: 464, piso: ["#ecebf3", "#dcdae8", "grade"], parede: "#ede9fe", cor: "#7c3aed" },
      { id: "sicredi", x: 1072, y: 16, w: 512, h: 464, piso: ["#efe6d6", "#e0d3bc", "tabua"], parede: "#3fa535", cor: "#3fa535" },
      { id: "corredor", x: 16, y: 496, w: 1568, h: 88, piso: ["#ddd6cb", "#d0c8ba", "grade"], cor: "#9ca3af" },
      { id: "naf", x: 16, y: 600, w: 528, h: 384, piso: ["#e7ebf0", "#d6dce5", "grade"], parede: "#dbe4f3", cor: "#1e3a8a" },
      { id: "recepcao", x: 560, y: 584, w: 480, h: 400, piso: ["#ece8e1", "#ddd7cc", "grade"], cor: "#0b3d91" },
      { id: "esg", x: 1056, y: 600, w: 528, h: 384, piso: ["#e4efe0", "#d2e4cb", "grade"], parede: "#e8f5e9", cor: "#16a34a" }
    ];
    const PH = [ // x1, x2, y, vãos (portas), tem face
      [0, 1600, 0, [], true],
      [16, 1584, 480, [[290, 370], [816, 896], [1288, 1368]], true],
      [16, 560, 584, [[240, 320]], true],
      [1040, 1584, 584, [[1280, 1360]], true],
      [0, 1600, 984, [[760, 840]], false]
    ];
    const PV = [[0, 0, 1000], [1584, 0, 1000], [640, 16, 480], [1056, 16, 480], [544, 600, 984], [1040, 600, 984]];
    function pedacos(x1, x2, vaos) { const out = []; let a = x1; vaos.forEach(([g1, g2]) => { if (g1 > a) out.push([a, g1]); a = g2; }); if (x2 > a) out.push([a, x2]); return out; }

    const solids = [], faces = [], topos = [];
    PH.forEach(([x1, x2, y, vaos, face]) => pedacos(x1, x2, vaos).forEach(([a, b]) => {
      solids.push({ x: a, y, w: b - a, h: T + (face ? FACE : 0) });
      topos.push({ x: a, y, w: b - a, h: T });
      if (face) faces.push({ x: a, y: y + T, w: b - a, h: FACE });
    }));
    PV.forEach(([x, y1, y2]) => { const s = { x, y: y1, w: T, h: y2 - y1 }; solids.push(s); topos.push(s); });

    // ---------- Móveis ----------
    const M = [
      // Biblioteca
      { t: "estante", x: 32, y: 56, w: 592, h: 26 },
      { t: "estante", x: 48, y: 130, w: 230, h: 26 }, { t: "estante", x: 48, y: 200, w: 230, h: 26 }, { t: "estante", x: 48, y: 270, w: 230, h: 26 },
      { t: "mesa", x: 380, y: 120, w: 230, h: 44, cad: "ab" },
      { t: "mesa", x: 380, y: 220, w: 230, h: 44, pcs: 4, cad: "b" },
      { t: "mesa", x: 380, y: 320, w: 230, h: 44, cad: "ab" },
      { t: "sofa", x: 60, y: 428, w: 150, h: 36, c: "#8b3a3a", costas: "b" },
      { t: "puff", x: 220, y: 380, w: 30, h: 30, c: "#f59e0b" }, { t: "puff", x: 70, y: 360, w: 30, h: 30, c: "#0ea5e9" },
      { t: "balcao", x: 420, y: 410, w: 180, h: 36, c: "#8b5e34", pcs: 1, txt: "EMPRÉSTIMOS" },
      { t: "planta", x: 20, y: 304, w: 28, h: 28 },
      // INOVA
      { t: "mesa", x: 690, y: 110, w: 160, h: 50, c: "#f3f4f6", laptop: true, cad: "b" },
      { t: "mesa", x: 880, y: 110, w: 150, h: 50, c: "#f3f4f6", imp3d: true, cad: "b" },
      { t: "mesa", x: 690, y: 240, w: 340, h: 40, c: "#9ca3af", ferramentas: true, cad: "ab" },
      { t: "puff", x: 695, y: 350, w: 30, h: 30, c: "#f97316" }, { t: "puff", x: 745, y: 388, w: 30, h: 30, c: "#a855f7" }, { t: "puff", x: 700, y: 428, w: 30, h: 30, c: "#22c55e" },
      { t: "puff", x: 930, y: 350, w: 30, h: 30, c: "#ec4899" }, { t: "puff", x: 985, y: 388, w: 30, h: 30, c: "#06b6d4" }, { t: "puff", x: 935, y: 428, w: 30, h: 30, c: "#facc15" },
      { t: "planta", x: 1020, y: 58, w: 28, h: 28 },
      // Espaço Sicredi
      { t: "tv", x: 1440, y: 54, w: 120, h: 12 },
      { t: "mesa", x: 1100, y: 110, w: 280, h: 50, c: "#e8dcc6", cad: "ab" },
      { t: "mesa", x: 1455, y: 110, w: 80, h: 40, c: "#a16207" },
      { t: "sofa", x: 1420, y: 180, w: 150, h: 40, c: "#2f7d32", costas: "b" },
      { t: "sofa", x: 1530, y: 270, w: 40, h: 150, c: "#2f7d32", costas: "d" },
      { t: "mesa", x: 1440, y: 300, w: 70, h: 70, c: "#e8dcc6" },
      { t: "puff", x: 1115, y: 280, w: 30, h: 30, c: "#3fa535" }, { t: "puff", x: 1180, y: 300, w: 30, h: 30, c: "#f5f5f4" }, { t: "puff", x: 1235, y: 280, w: 30, h: 30, c: "#3fa535" },
      { t: "puff", x: 1130, y: 360, w: 30, h: 30, c: "#f5f5f4" }, { t: "puff", x: 1205, y: 370, w: 30, h: 30, c: "#3fa535" },
      { t: "planta", x: 1090, y: 440, w: 28, h: 28 }, { t: "planta", x: 1400, y: 440, w: 28, h: 28 },
      // NAF
      { t: "banco", x: 40, y: 660, w: 170, h: 26 }, { t: "banco", x: 350, y: 660, w: 170, h: 26 },
      { t: "balcao", x: 40, y: 790, w: 140, h: 40, c: "#1e3a8a", pcs: 1, cad: "ab", txt: "GUICHÊ 1" },
      { t: "balcao", x: 200, y: 790, w: 140, h: 40, c: "#1e3a8a", pcs: 1, cad: "ab", txt: "GUICHÊ 2" },
      { t: "balcao", x: 360, y: 790, w: 140, h: 40, c: "#1e3a8a", pcs: 1, cad: "ab", txt: "GUICHÊ 3" },
      { t: "arquivo", x: 40, y: 930, w: 40, h: 44 }, { t: "arquivo", x: 90, y: 930, w: 40, h: 44 }, { t: "arquivo", x: 140, y: 930, w: 40, h: 44 },
      { t: "planta", x: 500, y: 940, w: 28, h: 28 },
      // Recepção
      { t: "balcao", x: 680, y: 740, w: 240, h: 44, c: "#0b3d91", pcs: 2, cad: "a", txt: "RECEPÇÃO" },
      { t: "sofa", x: 576, y: 820, w: 40, h: 130, c: "#475569", costas: "e" },
      { t: "sofa", x: 984, y: 820, w: 40, h: 130, c: "#475569", costas: "d" },
      { t: "escada", x: 950, y: 604, w: 80, h: 110 },
      { t: "planta", x: 722, y: 946, w: 28, h: 28 }, { t: "planta", x: 850, y: 946, w: 28, h: 28 },
      // Sala ESG
      { t: "mesaRedonda", x: 1250, y: 760, w: 150, h: 110, c: "#c08a52" },
      { t: "lixeira", x: 1530, y: 660, w: 34, h: 34, c: "#2563eb", txt: "Papel" }, { t: "lixeira", x: 1530, y: 700, w: 34, h: 34, c: "#dc2626", txt: "Plást." },
      { t: "lixeira", x: 1530, y: 740, w: 34, h: 34, c: "#16a34a", txt: "Vidro" }, { t: "lixeira", x: 1530, y: 780, w: 34, h: 34, c: "#eab308", txt: "Metal" },
      { t: "jardineira", x: 1080, y: 944, w: 380, h: 34 },
      { t: "planta", x: 1076, y: 650, w: 28, h: 28 }, { t: "planta", x: 1546, y: 940, w: 28, h: 28 }
    ];
    M.forEach((m) => solids.push({ x: m.x, y: m.y, w: m.w, h: m.h }));
    const cadeiras = [[1228, 806], [1404, 806], [1316, 738], [1316, 874]].map(([x, y]) => ({ x, y, c: "#365314" }));
    M.forEach((m) => {
      if (!m.cad) return;
      const n = Math.max(1, Math.floor(m.w / 55));
      for (let i = 0; i < n; i++) {
        const x = m.x + (m.w - n * 55) / 2 + 18 + i * 55;
        if (m.cad.includes("a")) cadeiras.push({ x, y: m.y - 20 });
        if (m.cad.includes("b")) cadeiras.push({ x, y: m.y + m.h + 2 });
      }
    });
    const tapetes = [
      { x: 40, y: 340, w: 220, h: 120, c: "#7c2d12" },
      { x: 680, y: 330, w: 120, h: 130, c: "#c4b5fd" }, { x: 920, y: 330, w: 120, h: 130, c: "#fbcfe8" },
      { x: 1100, y: 260, w: 170, h: 160, c: "#cde8c5" },
      { x: 700, y: 830, w: 200, h: 110, c: "#1e3a8a", txt: "UniLaSalle" }
    ];

    // ---------- Chão pré-renderizado ----------
    const chao = novoCanvas(W, H), g = chao.getContext("2d");
    g.fillStyle = "#1f2937"; g.fillRect(0, 0, W, H);
    SALAS.forEach((s) => {
      const [base, linha, tipo] = s.piso;
      g.fillStyle = base; g.fillRect(s.x, s.y, s.w, s.h);
      g.strokeStyle = linha; g.lineWidth = 2;
      if (tipo === "tabua") {
        for (let y = s.y; y < s.y + s.h; y += 22) {
          g.beginPath(); g.moveTo(s.x, y); g.lineTo(s.x + s.w, y); g.stroke();
          for (let x = s.x + ((y / 22) % 2) * 60; x < s.x + s.w; x += 120) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 22); g.stroke(); }
        }
      } else {
        for (let x = s.x; x < s.x + s.w; x += 40) { g.beginPath(); g.moveTo(x, s.y); g.lineTo(x, s.y + s.h); g.stroke(); }
        for (let y = s.y; y < s.y + s.h; y += 40) { g.beginPath(); g.moveTo(s.x, y); g.lineTo(s.x + s.w, y); g.stroke(); }
      }
    });
    // pisos das portas
    PH.forEach(([, , y, vaos]) => vaos.forEach(([a, b]) => { g.fillStyle = "#cfc7b8"; g.fillRect(a, y, b - a, T); }));
    tapetes.forEach((tp) => {
      g.fillStyle = tp.c; g.fillRect(tp.x, tp.y, tp.w, tp.h);
      g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3; g.strokeRect(tp.x + 8, tp.y + 8, tp.w - 16, tp.h - 16);
      if (tp.txt) { texto(g, "★", tp.x + tp.w / 2, tp.y + tp.h / 2 - 16, "#facc15", "700 26px system-ui"); texto(g, tp.txt, tp.x + tp.w / 2, tp.y + tp.h / 2 + 18, "#fff", "800 22px system-ui"); }
    });
    // tapetes de porta com o nome da sala (no corredor)
    [["biblioteca", 290, 498], ["inova", 816, 498], ["sicredi", 1288, 498], ["naf", 240, 556], ["esg", 1280, 556]].forEach(([id, x, y]) => {
      const s = SALAS.find((q) => q.id === id);
      g.fillStyle = s.cor; g.fillRect(x + 4, y, 72, 26);
      texto(g, id === "biblioteca" ? "BIBLIOTECA" : id === "sicredi" ? "SICREDI" : id.toUpperCase(), x + 40, y + 13, "#fff", "800 11px system-ui");
    });
    cadeiras.forEach((c) => {
      g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(c.x + 2, c.y + 3, 18, 18);
      g.fillStyle = c.c || "#374151"; g.fillRect(c.x, c.y, 18, 18);
      g.fillStyle = "rgba(255,255,255,.15)"; g.fillRect(c.x + 3, c.y + 3, 12, 12);
    });
    // paredes: faces e topos
    faces.forEach((f) => {
      const s = SALAS.find((q) => dentro(f.x + f.w / 2, f.y + f.h / 2, q));
      g.fillStyle = (s && s.parede) || "#f1ede6"; g.fillRect(f.x, f.y, f.w, f.h);
      g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(f.x, f.y + f.h - 5, f.w, 5);
    });
    // decoração das paredes
    texto(g, "BIBLIOTECA", 328, 34, "#5b3a1e", "800 22px system-ui");
    g.fillStyle = "#fff"; g.fillRect(676, 20, 230, 28); g.strokeStyle = "#9ca3af"; g.lineWidth = 2; g.strokeRect(676, 20, 230, 28);
    ["#fde047", "#f9a8d4", "#86efac", "#93c5fd", "#fdba74"].forEach((c, i) => { g.fillStyle = c; g.fillRect(690 + i * 40, 24, 16, 16); });
    ["I", "N", "O", "V", "A"].forEach((l, i) => texto(g, l, 940 + i * 22, 34, ["#f97316", "#a855f7", "#22c55e", "#ec4899", "#06b6d4"][i], "900 24px system-ui"));
    texto(g, "Espaço Sicredi", 1250, 34, "#fff", "800 22px system-ui");
    texto(g, "NAF", 128, 618, "#1e3a8a", "900 22px system-ui");
    texto(g, "Núcleo de Apoio Fiscal e Contábil", 440, 618, "#1e3a8a", "700 12px system-ui");
    [["E", "#16a34a"], ["S", "#2563eb"], ["G", "#7c3aed"]].forEach(([l, c], i) => texto(g, l, 1110 + i * 30, 618, c, "900 26px system-ui"));
    texto(g, "Sala ESG", 1230, 618, "#166534", "700 14px system-ui");
    g.fillStyle = "#b45309"; g.fillRect(1380, 604, 190, 28);
    ["#fef08a", "#bbf7d0", "#bfdbfe", "#fecaca", "#fef08a", "#e9d5ff"].forEach((c, i) => { g.fillStyle = c; g.fillRect(1388 + i * 30, 608 + (i % 2) * 4, 22, 16); });
    // placas no corredor
    [["Biblioteca", 380, "#8b5e34"], ["Sala INOVA", 906, "#7c3aed"], ["Espaço Sicredi", 1378, "#3fa535"]].forEach(([n, x, c]) => {
      g.font = "800 13px system-ui"; const w = g.measureText(n).width + 18;
      g.fillStyle = c; g.fillRect(x, 502, w, 22); texto(g, n, x + w / 2, 513, "#fff", "800 13px system-ui");
    });
    g.fillStyle = "#3b4252"; topos.forEach((s) => g.fillRect(s.x, s.y, s.w, s.h));
    texto(g, "SAÍDA", 800, 992, "#86efac", "800 12px system-ui");

    // ---------- Desenho dos móveis ----------
    function monitor(g2, x, y, w) { w = w || 30; g2.fillStyle = "#111827"; g2.fillRect(x, y, w, w * 0.6); g2.fillStyle = "#60a5fa"; g2.fillRect(x + 2, y + 2, w - 4, w * 0.6 - 4); g2.fillStyle = "#4b5563"; g2.fillRect(x + w / 2 - 3, y + w * 0.6, 6, 4); }
    function movel(g2, m) {
      const { x, y, w, h } = m;
      g2.fillStyle = "rgba(0,0,0,.18)"; g2.fillRect(x + 4, y + 5, w, h);
      switch (m.t) {
        case "estante": {
          g2.fillStyle = "#6b4423"; g2.fillRect(x, y, w, h);
          const rr = rng(x * 7 + y), cores = ["#b91c1c", "#1d4ed8", "#15803d", "#a16207", "#7e22ce", "#0f766e", "#be185d", "#f5f5f4"];
          for (let bx = x + 3; bx < x + w - 8;) { const bw = 5 + Math.floor(rr() * 6); g2.fillStyle = cores[Math.floor(rr() * cores.length)]; g2.fillRect(bx, y + 3, bw - 1, h - 6); bx += bw; }
          g2.fillStyle = "rgba(0,0,0,.3)"; g2.fillRect(x, y + h / 2 - 1, w, 2);
          break;
        }
        case "mesa": {
          g2.fillStyle = m.c || "#b48a5a"; g2.fillRect(x, y, w, h);
          g2.fillStyle = "rgba(0,0,0,.15)"; g2.fillRect(x, y + h - 4, w, 4);
          if (m.pcs) for (let i = 0; i < m.pcs; i++) monitor(g2, x + 14 + i * ((w - 28) / m.pcs) + ((w - 28) / m.pcs - 30) / 2, y + 8);
          if (m.laptop) [x + 20, x + 90].forEach((lx) => { g2.fillStyle = "#374151"; g2.fillRect(lx, y + 10, 40, 26); g2.fillStyle = "#a5b4fc"; g2.fillRect(lx + 3, y + 12, 34, 14); });
          if (m.imp3d) {
            g2.fillStyle = "#111827"; g2.fillRect(x + 18, y + 6, 38, 38); g2.fillStyle = "#f97316"; g2.fillRect(x + 30, y + 22, 14, 12);
            g2.strokeStyle = "#9ca3af"; g2.lineWidth = 2; g2.strokeRect(x + 22, y + 10, 30, 30);
            g2.fillStyle = "#22c55e"; g2.beginPath(); g2.arc(x + 90, y + 25, 12, 0, 7); g2.fill(); g2.fillStyle = "#14532d"; g2.beginPath(); g2.arc(x + 90, y + 25, 4, 0, 7); g2.fill();
          }
          if (m.ferramentas) ["#ef4444", "#facc15", "#3b82f6", "#111827", "#22c55e", "#f97316"].forEach((c, i) => { g2.fillStyle = c; g2.fillRect(x + 20 + i * 52, y + 10 + (i % 2) * 6, 26, 12); });
          break;
        }
        case "balcao": {
          g2.fillStyle = m.c; g2.fillRect(x, y, w, h);
          g2.fillStyle = "#e5e7eb"; g2.fillRect(x, y, w, 14);
          if (m.pcs) for (let i = 0; i < m.pcs; i++) monitor(g2, x + (w / (m.pcs + 1)) * (i + 1) - 11, y - 6, 22);
          if (m.txt) texto(g2, m.txt, x + w / 2, y + h - 10, "#fff", "800 11px system-ui");
          break;
        }
        case "sofa": {
          g2.fillStyle = m.c; g2.fillRect(x, y, w, h);
          g2.fillStyle = "rgba(0,0,0,.25)";
          if (m.costas === "b") g2.fillRect(x, y + h - 10, w, 10); else if (m.costas === "e") g2.fillRect(x, y, 10, h); else if (m.costas === "d") g2.fillRect(x + w - 10, y, 10, h); else g2.fillRect(x, y, w, 10);
          g2.fillStyle = "rgba(255,255,255,.15)";
          if (w > h) for (let i = 1; i < 3; i++) g2.fillRect(x + (w / 3) * i - 1, y, 2, h); else for (let i = 1; i < 3; i++) g2.fillRect(x, y + (h / 3) * i - 1, w, 2);
          break;
        }
        case "puff": {
          g2.fillStyle = m.c; g2.beginPath(); g2.arc(x + w / 2, y + h / 2, w / 2, 0, 7); g2.fill();
          g2.fillStyle = "rgba(255,255,255,.3)"; g2.beginPath(); g2.arc(x + w / 2 - 4, y + h / 2 - 4, w / 5, 0, 7); g2.fill();
          break;
        }
        case "planta": {
          g2.fillStyle = "#92400e"; g2.fillRect(x + 4, y + h - 12, w - 8, 12);
          [["#15803d", 0, 0, 12], ["#22c55e", -7, 4, 8], ["#16a34a", 7, 3, 9]].forEach(([c, dx, dy, rr]) => { g2.fillStyle = c; g2.beginPath(); g2.arc(x + w / 2 + dx, y + h / 2 - 6 + dy, rr, 0, 7); g2.fill(); });
          break;
        }
        case "banco": {
          g2.fillStyle = "#4b5563"; g2.fillRect(x, y, w, h);
          g2.fillStyle = "#9ca3af"; for (let i = 0; i < Math.floor(w / 34); i++) g2.fillRect(x + 4 + i * 34, y + 4, 28, h - 8);
          break;
        }
        case "arquivo": {
          g2.fillStyle = "#9ca3af"; g2.fillRect(x, y, w, h);
          g2.fillStyle = "#6b7280"; for (let i = 1; i < 3; i++) g2.fillRect(x, y + (h / 3) * i, w, 2);
          g2.fillStyle = "#374151"; for (let i = 0; i < 3; i++) g2.fillRect(x + w / 2 - 5, y + (h / 3) * i + 6, 10, 3);
          break;
        }
        case "lixeira": {
          g2.fillStyle = m.c; g2.fillRect(x, y, w, h);
          g2.fillStyle = "rgba(0,0,0,.25)"; g2.fillRect(x, y, w, 7);
          texto(g2, m.txt, x + w / 2, y + h / 2 + 4, "#fff", "700 9px system-ui");
          break;
        }
        case "escada": {
          g2.fillStyle = "#9ca3af"; g2.fillRect(x, y, w, h);
          g2.fillStyle = "#6b7280"; for (let yy = y + 8; yy < y + h; yy += 12) g2.fillRect(x, yy, w, 3);
          g2.fillStyle = "#374151"; g2.fillRect(x, y, 5, h); g2.fillRect(x + w - 5, y, 5, h);
          texto(g2, "▲ 1º piso", x + w / 2, y + h / 2, "#111827", "800 12px system-ui");
          break;
        }
        case "mesaRedonda": {
          g2.fillStyle = m.c; g2.beginPath(); g2.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); g2.fill();
          g2.fillStyle = "#f5f5f4"; g2.fillRect(x + 40, y + 40, 26, 18); g2.fillRect(x + 84, y + 50, 22, 16);
          g2.fillStyle = "#22c55e"; g2.beginPath(); g2.arc(x + w / 2, y + h / 2 - 20, 8, 0, 7); g2.fill();
          break;
        }
        case "jardineira": {
          g2.fillStyle = "#78350f"; g2.fillRect(x, y, w, h);
          for (let px = x + 14; px < x + w - 8; px += 26) { g2.fillStyle = px % 52 < 26 ? "#16a34a" : "#22c55e"; g2.beginPath(); g2.arc(px, y + h / 2 - 4, 12, 0, 7); g2.fill(); }
          break;
        }
        case "tv": {
          g2.fillStyle = "#111827"; g2.fillRect(x, y, w, h);
          g2.fillStyle = "#1e40af"; g2.fillRect(x + 4, y + 2, w - 8, h - 4);
          break;
        }
      }
    }
    const objetos = M.map((m) => ({ y: m.y + m.h, x0: m.x - 10, y0: m.y - 20, x1: m.x + m.w + 10, y1: m.y + m.h + 10, f: (g2) => movel(g2, m) }));
    const escada = M.find((m) => m.t === "escada");
    const salasInfo = SALAS.filter((s) => s.id !== "corredor");

    return {
      id: "b1", nome: "Bloco 1 · Térreo", W, H, fundo: "#111827", chao, solids, objetos,
      portas: [{ x: 760, y: 966, w: 80, h: 34, dir: "b", para: "ext", spawn: ext.saidaBloco1, rotulo: "Sair do Bloco 1" }],
      locais: salasInfo.map((s) => ({ id: s.id, x: s.x, y: s.y, w: s.w, h: s.h })).concat([{ id: "escada", x: escada.x, y: escada.y, w: escada.w, h: escada.h }]),
      sala(x, y) { const s = salasInfo.find((q) => dentro(x, y, q)); return s ? info(s.id).nome : null; },
      proximo(x, y) {
        if (distRect(x, y, escada) < 40) return { tipo: "local", id: "escada", nome: info("escada").nome, rect: escada };
        const s = salasInfo.find((q) => dentro(x, y, q));
        return s ? { tipo: "local", id: s.id, nome: info(s.id).nome, rect: null } : null;
      },
      mini(m, k) {
        m.fillStyle = "#1f2937"; m.fillRect(0, 0, W * k, H * k);
        SALAS.forEach((s) => { m.fillStyle = s.id === "corredor" ? "#d6d3d1" : s.cor; m.fillRect(s.x * k, s.y * k, s.w * k, s.h * k); });
      }
    };
  }

  const ext = criarExterno();
  window.Mundo = { cenas: { ext, b1: criarBloco1(ext) }, distRect };
})();
