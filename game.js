(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  // ---------- Mundo (coordenadas em pixels do mundo) ----------
  const W = 1800, H = 1100;
  const GEO = {
    bloco1: { x: 620, y: 320, w: 380, h: 140, solid: true, tipo: "bloco" },
    bloco2: { x: 1060, y: 320, w: 380, h: 140, solid: true, tipo: "bloco" },
    bloco3: { x: 100, y: 100, w: 400, h: 160, solid: true, tipo: "bloco" },
    bloco4: { x: 700, y: 100, w: 600, h: 130, solid: true, tipo: "bloco" },
    bloco5: { x: 1520, y: 200, w: 200, h: 140, solid: true, tipo: "bloco" },
    lago: { x: 520, y: 110, w: 150, h: 150, solid: true, tipo: "lago" },
    estufa: { x: 1540, y: 520, w: 150, h: 90, solid: true, tipo: "estufa" },
    emerg1: { x: 520, y: 340, w: 90, h: 90, solid: false, tipo: "emerg" },
    emerg2: { x: 1460, y: 400, w: 90, h: 90, solid: false, tipo: "emerg" },
    estac: { x: 150, y: 560, w: 900, h: 460, solid: false, tipo: "estac" },
    guarita: { x: 20, y: 880, w: 110, h: 80, solid: true, tipo: "guarita" }
  };
  const LOC = {};
  LOCAIS.forEach((l) => { if (GEO[l.id]) LOC[l.id] = Object.assign({}, l, GEO[l.id]); });
  const solids = [];
  Object.values(LOC).forEach((l) => { if (l.solid) solids.push({ x: l.x, y: l.y, w: l.w, h: l.h }); });

  // Carros do estacionamento (sólidos, posição determinística)
  const cars = [];
  const carCores = ["#c0392b", "#2c3e50", "#ecf0f1", "#7f8c8d", "#2980b9", "#f1c40f"];
  [580, 790].forEach((y, r) => {
    for (let i = 0; i < 15; i++) {
      const h = (i * 7 + r * 13 + 3) % 11;
      if (h < 5) continue;
      const x = 200 + i * 55;
      if (r === 1 && x < 380) continue;
      cars.push({ x, y, w: 36, h: 62, cor: carCores[h % carCores.length] });
    }
  });
  cars.forEach((c) => solids.push({ x: c.x, y: c.y, w: c.w, h: c.h }));

  // Árvores decorativas
  const arvores = [];
  for (let i = 0; i < 70; i++) {
    const x = (i * 263 + 97) % (W - 60) + 30, y = (i * 389 + 41) % (H - 60) + 30;
    const dentro = (r, m) => x > r.x - m && x < r.x + r.w + m && y > r.y - m && y < r.y + r.h + m;
    if (Object.values(GEO).some((g) => dentro(g, 40))) continue;
    if (dentro({ x: 20, y: 470, w: 1500, h: 80 }, 20)) continue;
    arvores.push({ x, y, r: 16 + (i % 4) * 3 });
  }

  // ---------- Personagem ----------
  const PADRAO = { nome: "", pele: "#f1c27d", cabelo: "#3b2a1a", estilo: "curto", camisa: "#0b3d91", calca: "#334155" };
  const OPCOES = {
    pele: ["#ffdbac", "#f1c27d", "#d19a66", "#a8683c", "#7a4a2a", "#4a2c17"],
    cabelo: ["#1a1a1a", "#3b2a1a", "#7b4a1e", "#c9a227", "#d94f30", "#9aa0a6", "#6a1b9a"],
    camisa: ["#0b3d91", "#c0392b", "#2e9e4f", "#e8802a", "#6a1b9a", "#111827", "#f5f5f5"],
    calca: ["#334155", "#111827", "#1e3a8a", "#6b4f2a", "#7f1d1d", "#d1d5db"]
  };
  let heroi = Object.assign({}, PADRAO);
  try { Object.assign(heroi, JSON.parse(localStorage.getItem("lasalle-heroi") || "{}")); } catch (e) { /* ignora */ }

  function desenharPersonagem(ctx, p, x, y, dir, passo, escala) {
    const s = escala || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const mov = passo !== 0 ? Math.sin(passo) * 4 : 0;
    // sombra
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 5, 0, 0, 7); ctx.fill();
    // pernas
    ctx.fillStyle = p.calca;
    ctx.fillRect(-7, -16 + (mov > 0 ? 0 : 0), 6, 16 - Math.max(0, mov));
    ctx.fillRect(1, -16, 6, 16 - Math.max(0, -mov));
    // sapatos
    ctx.fillStyle = "#1f2937";
    ctx.fillRect(-8, -3 - Math.max(0, mov), 8, 3);
    ctx.fillRect(0, -3 - Math.max(0, -mov), 8, 3);
    // corpo
    ctx.fillStyle = p.camisa;
    ctx.fillRect(-10, -34, 20, 20);
    // braços
    ctx.fillStyle = p.pele;
    ctx.fillRect(-13, -33 + mov * 0.4, 4, 14);
    ctx.fillRect(9, -33 - mov * 0.4, 4, 14);
    // cabeça
    ctx.beginPath(); ctx.arc(0, -43, 11, 0, 7); ctx.fill();
    // cabelo
    ctx.fillStyle = p.cabelo;
    if (p.estilo !== "careca") {
      ctx.beginPath();
      ctx.arc(0, -45, 11.5, Math.PI, 0);
      ctx.fill();
      if (dir === "cima") { ctx.beginPath(); ctx.arc(0, -43, 11.5, 0, 7); ctx.fill(); }
      if (p.estilo === "longo") { ctx.fillRect(-12, -46, 4, 22); ctx.fillRect(8, -46, 4, 22); if (dir === "cima") ctx.fillRect(-12, -46, 24, 24); }
      if (p.estilo === "coque") { ctx.beginPath(); ctx.arc(0, -57, 5, 0, 7); ctx.fill(); }
      if (p.estilo === "moicano") { ctx.fillRect(-3, -58, 6, 10); }
    }
    // olhos
    if (dir !== "cima") {
      ctx.fillStyle = "#111";
      const ox = dir === "esq" ? -4 : dir === "dir" ? 4 : 0;
      if (dir === "baixo") { ctx.fillRect(-5, -43, 3, 3); ctx.fillRect(2, -43, 3, 3); }
      else { ctx.fillRect(ox - 1, -43, 3, 3); }
    }
    ctx.restore();
  }

  // ---------- Criador de personagem ----------
  const criador = $("criador");
  const prev = $("prev").getContext("2d");
  let animPrev = 0;
  function swatches(id, chave) {
    const box = $(id); box.innerHTML = "";
    OPCOES[chave].forEach((cor) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sw"; b.style.background = cor; b.setAttribute("aria-label", cor);
      if (heroi[chave] === cor) b.classList.add("on");
      b.addEventListener("click", () => { heroi[chave] = cor; swatches(id, chave); });
      box.appendChild(b);
    });
  }
  function abrirCriador() {
    $("nome").value = heroi.nome; $("estilo").value = heroi.estilo;
    swatches("sw-pele", "pele"); swatches("sw-cabelo", "cabelo"); swatches("sw-camisa", "camisa"); swatches("sw-calca", "calca");
    criador.hidden = false; $("nome").focus();
    cancelAnimationFrame(animPrev);
    const loop = (t) => {
      if (criador.hidden) return;
      prev.clearRect(0, 0, 200, 240);
      prev.fillStyle = "#e8f1e4"; prev.fillRect(0, 0, 200, 240);
      heroi.estilo = $("estilo").value;
      desenharPersonagem(prev, heroi, 100, 200, "baixo", Math.sin(t / 200) > 0.6 ? 1 : 0, 2.6);
      animPrev = requestAnimationFrame(loop);
    };
    animPrev = requestAnimationFrame(loop);
  }
  $("form-criador").addEventListener("submit", (e) => {
    e.preventDefault();
    heroi.nome = $("nome").value.trim().slice(0, 20) || "Acadêmico";
    heroi.estilo = $("estilo").value;
    localStorage.setItem("lasalle-heroi", JSON.stringify(heroi));
    criador.hidden = true;
    if (!jogoIniciado) iniciar();
  });
  $("editar").addEventListener("click", abrirCriador);

  // ---------- Entrada ----------
  const teclas = {};
  const mapaTeclas = { ArrowUp: "c", w: "c", W: "c", ArrowDown: "b", s: "b", S: "b", ArrowLeft: "e", a: "e", A: "e", ArrowRight: "d", d: "d", D: "d" };
  window.addEventListener("keydown", (e) => {
    if (!criador.hidden || e.target.tagName === "INPUT") return;
    const k = mapaTeclas[e.key];
    if (k) { teclas[k] = true; e.preventDefault(); }
    if ((e.key === "e" || e.key === "E" || e.key === "Enter") && proximo && painel.hidden) { abrirPainel(proximo.id); e.preventDefault(); }
    if (e.key === "Escape") fecharPainel();
  });
  window.addEventListener("keyup", (e) => { const k = mapaTeclas[e.key]; if (k) teclas[k] = false; });
  document.querySelectorAll("[data-dir]").forEach((b) => {
    const k = b.dataset.dir;
    const on = (e) => { teclas[k] = true; e.preventDefault(); };
    const off = () => { teclas[k] = false; };
    b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off);
    b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
  });

  // ---------- Estado do jogo ----------
  const canvas = $("tela"), ctx = canvas.getContext("2d");
  const jog = { x: 200, y: 980, dir: "baixo", passo: 0 };
  let jogoIniciado = false, proximo = null, destino = null, zoom = 1, cw = 0, ch = 0, dpr = 1;
  const painel = $("painel"), dica = $("dica-entrar");

  function redimensionar() {
    dpr = window.devicePixelRatio || 1;
    cw = canvas.clientWidth; ch = canvas.clientHeight;
    canvas.width = cw * dpr; canvas.height = ch * dpr;
    zoom = Math.max(0.75, Math.min(1.1, cw / 1100));
  }
  window.addEventListener("resize", redimensionar);

  function bate(x, y) {
    const hw = 9, hh = 5; // pegada dos pés
    if (x - hw < 0 || x + hw > W || y - hh < 0 || y > H) return true;
    for (const s of solids) {
      if (x + hw > s.x && x - hw < s.x + s.w && y + hh > s.y && y - hh < s.y + s.h) return true;
    }
    return false;
  }

  function distRect(px, py, r) {
    const dx = Math.max(r.x - px, 0, px - (r.x + r.w)), dy = Math.max(r.y - py, 0, py - (r.y + r.h));
    return Math.hypot(dx, dy);
  }

  function atualizar(dt) {
    let vx = (teclas.d ? 1 : 0) - (teclas.e ? 1 : 0), vy = (teclas.b ? 1 : 0) - (teclas.c ? 1 : 0);
    if (vx || vy) {
      const n = Math.hypot(vx, vy), v = 210 * dt;
      vx = vx / n * v; vy = vy / n * v;
      if (!bate(jog.x + vx, jog.y)) jog.x += vx;
      if (!bate(jog.x, jog.y + vy)) jog.y += vy;
      jog.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? "dir" : "esq") : (vy > 0 ? "baixo" : "cima");
      jog.passo += dt * 14;
    } else jog.passo = 0;

    // Local mais próximo (a até 45 px)
    let melhor = null, md = 1e9;
    Object.values(LOC).forEach((l) => {
      const d = distRect(jog.x, jog.y, l);
      if (d > 45) return;
      const score = d + (l.tipo === "estac" ? 30 : 0);
      if (score < md) { md = score; melhor = l; }
    });
    if (melhor !== proximo) {
      proximo = melhor;
      dica.hidden = !proximo || !painel.hidden;
      if (proximo) $("dica-nome").textContent = proximo.nome;
    }
    if (destino && distRect(jog.x, jog.y, LOC[destino]) < 45) { destino = null; atualizarLista(); }
  }

  // ---------- Desenho ----------
  function cam() {
    const vw = cw / zoom, vh = ch / zoom;
    return { x: Math.max(0, Math.min(Math.max(0, W - vw), jog.x - vw / 2)) - Math.max(0, (vw - W) / 2),
             y: Math.max(0, Math.min(Math.max(0, H - vh), jog.y - 40 - vh / 2)) - Math.max(0, (vh - H) / 2) };
  }

  function desenharPredio(l, t) {
    const cor = CATEGORIAS[l.cat].cor;
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.fillRect(l.x + 8, l.y + 8, l.w, l.h);
    ctx.fillStyle = "#e5e7eb"; ctx.fillRect(l.x, l.y, l.w, l.h);
    ctx.fillStyle = cor; ctx.fillRect(l.x, l.y, l.w, l.h - 34);
    ctx.fillStyle = "rgba(255,255,255,.12)";
    for (let i = 20; i < l.w - 10; i += 40) ctx.fillRect(l.x + i, l.y + 8, 20, l.h - 50);
    // fachada com janelas
    ctx.fillStyle = "#dbeafe";
    for (let i = 14; i < l.w - 30; i += 34) ctx.fillRect(l.x + i, l.y + l.h - 28, 20, 16);
    // porta
    ctx.fillStyle = "#1f2937"; ctx.fillRect(l.x + l.w / 2 - 16, l.y + l.h - 30, 32, 30);
    ctx.fillStyle = "#93c5fd"; ctx.fillRect(l.x + l.w / 2 - 13, l.y + l.h - 27, 12, 27); ctx.fillRect(l.x + l.w / 2 + 1, l.y + l.h - 27, 12, 27);
    // nome
    ctx.fillStyle = "#fff"; ctx.font = "700 22px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(l.nome, l.x + l.w / 2, l.y + (l.h - 34) / 2 + 8);
  }

  function desenharMundo(t) {
    // grama
    ctx.fillStyle = "#9cc98a"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#8fbf7c";
    for (let y = 0; y < H; y += 80) for (let x = (y / 80 % 2) * 40; x < W; x += 80) ctx.fillRect(x, y, 40, 40);
    // ruas e calçadas
    ctx.fillStyle = "#6b7280"; ctx.fillRect(20, 470, 1500, 80);
    ctx.fillRect(560, 230, 60, 250); ctx.fillRect(1000, 230, 60, 250);
    ctx.fillStyle = "#d6d3d1"; ctx.fillRect(500, 260, 800, 60); ctx.fillRect(1440, 340, 90, 40);
    ctx.fillStyle = "#e5e7eb";
    for (let x = 40; x < 1500; x += 60) ctx.fillRect(x, 508, 30, 4);
    // estacionamento
    const e = LOC.estac;
    ctx.fillStyle = "#4b5563"; ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.fillStyle = "#fff";
    [580, 790].forEach((y) => { for (let i = 0; i <= 15; i++) ctx.fillRect(195 + i * 55, y, 2, 62); });
    ctx.fillStyle = "#e5e7eb"; ctx.font = "700 40px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("ESTACIONAMENTO", e.x + e.w / 2, e.y + e.h - 20);
    // acesso principal
    ctx.fillStyle = "#4b5563"; ctx.fillRect(0, 960, 160, 60);
    ctx.fillStyle = "#fff"; ctx.font = "700 14px system-ui"; ctx.fillText("ACESSO PRINCIPAL", 80, 1000);
    // lago
    const lg = LOC.lago;
    ctx.fillStyle = "#c9b27c"; ctx.fillRect(lg.x - 8, lg.y - 8, lg.w + 16, lg.h + 16);
    ctx.fillStyle = "#4aa3df"; ctx.fillRect(lg.x, lg.y, lg.w, lg.h);
    ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(lg.x + 40 + i * 25, lg.y + 40 + (i % 2) * 40 + Math.sin(t / 500 + i) * 3, 8, 0, Math.PI); ctx.stroke(); }
    // estufa
    const es = LOC.estufa;
    ctx.fillStyle = "rgba(190,230,200,.85)"; ctx.fillRect(es.x, es.y, es.w, es.h);
    ctx.strokeStyle = "#2e7d4a"; ctx.lineWidth = 3; ctx.strokeRect(es.x, es.y, es.w, es.h);
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(es.x + i * es.w / 5, es.y); ctx.lineTo(es.x + i * es.w / 5, es.y + es.h); ctx.stroke(); }
    ctx.fillStyle = "#1b5e35"; ctx.font = "700 16px system-ui"; ctx.fillText("Estufa", es.x + es.w / 2, es.y + es.h / 2 + 5);
    // pontos de emergência
    ["emerg1", "emerg2"].forEach((id) => {
      const p = LOC[id], cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      ctx.fillStyle = "rgba(220,38,38,.25)"; ctx.beginPath(); ctx.arc(cx, cy, 44, 0, 7); ctx.fill();
      ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "700 24px system-ui"; ctx.fillText("!", cx, cy + 8);
      ctx.fillStyle = "#7f1d1d"; ctx.font = "700 12px system-ui"; ctx.fillText("PONTO DE ENCONTRO", cx, cy + 62);
    });
    // guarita
    const g = LOC.guarita;
    ctx.fillStyle = "#f3f4f6"; ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.fillStyle = "#b91c1c"; ctx.fillRect(g.x - 6, g.y - 6, g.w + 12, 18);
    ctx.fillStyle = "#bfdbfe"; ctx.fillRect(g.x + 10, g.y + 20, g.w - 20, 24);
    ctx.fillStyle = "#b91c1c"; ctx.font = "700 14px system-ui"; ctx.fillText("GUARITA", g.x + g.w / 2, g.y + g.h - 10);
    // carros
    cars.forEach((c) => {
      ctx.fillStyle = c.cor; ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(c.x + 4, c.y + 12, c.w - 8, 14); ctx.fillRect(c.x + 4, c.y + 40, c.w - 8, 10);
    });
  }

  function desenharArvore(a) {
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(a.x, a.y + a.r * .6, a.r, a.r * .4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#6b4423"; ctx.fillRect(a.x - 3, a.y - 4, 6, a.r * .7);
    ctx.fillStyle = "#2f7d3a"; ctx.beginPath(); ctx.arc(a.x, a.y - a.r * .6, a.r, 0, 7); ctx.fill();
    ctx.fillStyle = "#3d9a4a"; ctx.beginPath(); ctx.arc(a.x - a.r * .3, a.y - a.r * .8, a.r * .55, 0, 7); ctx.fill();
  }

  function desenhar(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#6fa05f"; ctx.fillRect(0, 0, cw, ch);
    const c = cam();
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -c.x * zoom * dpr, -c.y * zoom * dpr);
    desenharMundo(t);
    // itens ordenados por y (profundidade)
    const itens = [];
    arvores.forEach((a) => itens.push({ y: a.y, f: () => desenharArvore(a) }));
    ["bloco1", "bloco2", "bloco3", "bloco4", "bloco5"].forEach((id) => { const l = LOC[id]; itens.push({ y: l.y + l.h - 1, f: () => desenharPredio(l, t) }); });
    itens.push({ y: jog.y, f: () => {
      desenharPersonagem(ctx, heroi, jog.x, jog.y, jog.dir, jog.passo, 1);
      ctx.font = "700 13px system-ui"; ctx.textAlign = "center";
      const w = ctx.measureText(heroi.nome).width + 12;
      ctx.fillStyle = "rgba(15,23,42,.75)"; ctx.fillRect(jog.x - w / 2, jog.y - 76, w, 18);
      ctx.fillStyle = "#fff"; ctx.fillText(heroi.nome, jog.x, jog.y - 63);
    } });
    itens.sort((a, b) => a.y - b.y).forEach((i) => i.f());

    // realce do local próximo e destino
    [proximo && proximo.id, destino].forEach((id, k) => {
      if (!id) return;
      const l = LOC[id];
      ctx.strokeStyle = k === 0 ? "#facc15" : "#22d3ee"; ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t / 40;
      ctx.strokeRect(l.x - 4, l.y - 4, l.w + 8, l.h + 8); ctx.setLineDash([]);
    });
    if (destino) {
      const l = LOC[destino], bx = l.x + l.w / 2, by = l.y - 30 + Math.sin(t / 250) * 6;
      ctx.fillStyle = "#06b6d4"; ctx.beginPath(); ctx.moveTo(bx, by + 18); ctx.lineTo(bx - 14, by - 6); ctx.lineTo(bx + 14, by - 6); ctx.fill();
      ctx.fillStyle = "#0e7490"; ctx.font = "700 14px system-ui"; ctx.textAlign = "center"; ctx.fillText("Destino", bx, by - 12);
    }

    // seta do destino fora da tela
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (destino) {
      const l = LOC[destino], sx = (l.x + l.w / 2 - c.x) * zoom, sy = (l.y + l.h / 2 - c.y) * zoom;
      if (sx < 0 || sy < 0 || sx > cw || sy > ch) {
        const ang = Math.atan2(sy - ch / 2, sx - cw / 2), r = Math.min(cw, ch) / 2 - 40;
        const ax = cw / 2 + Math.cos(ang) * r, ay = ch / 2 + Math.sin(ang) * r;
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
        ctx.fillStyle = "#06b6d4"; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, -14); ctx.lineTo(-12, 14); ctx.fill();
        ctx.restore();
      }
    }
    minimapa();
  }

  const mm = $("mini").getContext("2d");
  function minimapa() {
    const mw = 160, mh = Math.round(160 * H / W), k = mw / W;
    mm.clearRect(0, 0, 160, 120);
    mm.fillStyle = "#8fbf7c"; mm.fillRect(0, 0, mw, mh);
    Object.entries(LOC).forEach(([id, l]) => {
      mm.fillStyle = id === destino ? "#06b6d4" : CATEGORIAS[l.cat].cor;
      mm.globalAlpha = l.tipo === "estac" ? 0.5 : 1;
      mm.fillRect(l.x * k, l.y * k, l.w * k, l.h * k);
    });
    mm.globalAlpha = 1;
    mm.fillStyle = "#fff"; mm.strokeStyle = "#111"; mm.lineWidth = 1.5;
    mm.beginPath(); mm.arc(jog.x * k, jog.y * k, 4, 0, 7); mm.fill(); mm.stroke();
  }

  // ---------- Painel de detalhes e lista ----------
  function abrirPainel(id) {
    const l = LOC[id] || LOCAIS.find((x) => x.id === id);
    const box = $("painel-corpo"); box.innerHTML = "";
    const h = document.createElement("h2"); h.textContent = l.nome;
    const c = document.createElement("span"); c.className = "tag"; c.textContent = CATEGORIAS[l.cat].nome; c.style.background = CATEGORIAS[l.cat].cor;
    const p = document.createElement("p"); p.textContent = l.desc;
    box.append(h, c, p);
    const q = norm($("busca").value.trim());
    l.andares.forEach((a) => {
      const h3 = document.createElement("h3"); h3.textContent = a.nome;
      const ul = document.createElement("ul");
      a.itens.forEach((i) => {
        const li = document.createElement("li"); li.textContent = i;
        if (q && norm(i).includes(q)) li.className = "achado";
        ul.appendChild(li);
      });
      box.append(h3, ul);
    });
    painel.hidden = false; dica.hidden = true;
    for (const k in teclas) teclas[k] = false;
  }
  function fecharPainel() { painel.hidden = true; dica.hidden = !proximo; }
  $("fechar").addEventListener("click", fecharPainel);
  dica.addEventListener("click", () => proximo && abrirPainel(proximo.id));

  let catAtiva = null;
  const lista = $("lista"), filtros = $("filtros"), busca = $("busca");
  function visivel(l) {
    const q = norm(busca.value.trim());
    const texto = norm([l.nome, l.desc, ...l.andares.flatMap((a) => a.itens)].join(" "));
    return (!catAtiva || l.cat === catAtiva) && (!q || texto.includes(q));
  }
  function atualizarLista() {
    lista.innerHTML = "";
    LOCAIS.forEach((l) => {
      if (!visivel(l)) return;
      const li = document.createElement("li"), b = document.createElement("button");
      b.innerHTML = '<span class="ponto" style="background:' + CATEGORIAS[l.cat].cor + '"></span>';
      b.append(l.nome);
      if (l.id === destino) b.classList.add("ativo");
      b.title = "Definir como destino";
      b.addEventListener("click", () => { destino = destino === l.id ? null : l.id; atualizarLista(); $("lateral").classList.remove("aberta"); });
      li.appendChild(b); lista.appendChild(li);
    });
    if (!lista.children.length) lista.innerHTML = '<li class="vazio">Nenhum local encontrado.</li>';
    [...filtros.children].forEach((b) => b.classList.toggle("ativo", (b.dataset.cat || null) === catAtiva));
  }
  function botaoFiltro(texto, cat) {
    const b = document.createElement("button");
    b.textContent = texto; b.dataset.cat = cat || "";
    b.addEventListener("click", () => { catAtiva = cat; atualizarLista(); });
    filtros.appendChild(b);
  }
  botaoFiltro("Todos", null);
  Object.keys(CATEGORIAS).forEach((c) => botaoFiltro(CATEGORIAS[c].nome, c));
  busca.addEventListener("input", atualizarLista);
  $("menu").addEventListener("click", () => $("lateral").classList.toggle("aberta"));

  // ---------- Laço principal ----------
  function iniciar() {
    jogoIniciado = true;
    redimensionar(); atualizarLista();
    let ant = performance.now();
    const loop = (t) => {
      const dt = Math.min(0.05, (t - ant) / 1000); ant = t;
      if (painel.hidden) atualizar(dt);
      desenhar(t);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  atualizarLista();
  abrirCriador();
})();
