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

  const arvores = [];
  for (let i = 0; i < 70; i++) {
    const x = (i * 263 + 97) % (W - 60) + 30, y = (i * 389 + 41) % (H - 60) + 30;
    const dentro = (r, m) => x > r.x - m && x < r.x + r.w + m && y > r.y - m && y < r.y + r.h + m;
    if (Object.values(GEO).some((g) => dentro(g, 40))) continue;
    if (dentro({ x: 20, y: 470, w: 1500, h: 80 }, 20)) continue;
    arvores.push({ x, y, r: 16 + (i % 4) * 3 });
  }

  // ---------- Cursos e brasões ----------
  // Usado apenas se cursos.json não puder ser carregado (ex.: abrir o arquivo direto, sem servidor).
  const CURSOS_RESERVA = [
    { codigo: "eng-software", nome: "Engenharia de Software", brasao: "assets/brasoes/eng-software.png", cores: ["#1e3a8a", "#facc15"] },
    { codigo: "administracao", nome: "Administração", brasao: "assets/brasoes/administracao.png", cores: ["#7f1d1d", "#f5f5f4"] }
  ];
  let CURSOS = CURSOS_RESERVA;
  const COR_OK = /^#[0-9a-f]{6}$/i;

  function limparCurso(c) {
    if (!c || typeof c.codigo !== "string" || typeof c.nome !== "string") return null;
    const cores = Array.isArray(c.cores) ? c.cores.filter((x) => COR_OK.test(x)) : [];
    while (cores.length < 2) cores.push(cores.length ? "#f5f5f4" : "#1e3a8a");
    const codigo = c.codigo.replace(/[^a-z0-9-]/gi, "");
    if (!codigo) return null;
    return { codigo, nome: c.nome, cores, brasao: typeof c.brasao === "string" ? c.brasao : "assets/brasoes/" + codigo + ".png" };
  }
  function carregarCursos() {
    return fetch("cursos.json", { cache: "no-cache" })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((lista) => { const ok = (Array.isArray(lista) ? lista : []).map(limparCurso).filter(Boolean); if (ok.length) CURSOS = ok; })
      .catch(() => { /* mantém a lista reserva */ });
  }
  const cursoPorCodigo = (cod) => CURSOS.find((c) => c.codigo === cod) || CURSOS[0];

  // Escudo padrão (16x16, pixel art) usado quando o PNG do curso não existe ou ainda não carregou.
  const escudoPadrao = (function () {
    const cv = document.createElement("canvas"); cv.width = 16; cv.height = 16;
    const g = cv.getContext("2d");
    const linhas = { 1: [2, 13], 2: [1, 14], 3: [1, 14], 4: [1, 14], 5: [1, 14], 6: [1, 14], 7: [1, 14], 8: [1, 14], 9: [2, 13], 10: [3, 12], 11: [4, 11], 12: [5, 10], 13: [6, 9], 14: [7, 8] };
    const dentro = (x, y) => linhas[y] && x >= linhas[y][0] && x <= linhas[y][1];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (dentro(x, y)) {
        const borda = !(dentro(x - 1, y) && dentro(x + 1, y) && dentro(x, y - 1) && dentro(x, y + 1));
        g.fillStyle = borda ? "#e5e7eb" : "#64748b"; g.fillRect(x, y, 1, 1);
      } else if (dentro(x - 1, y) || dentro(x + 1, y) || dentro(x, y - 1) || dentro(x, y + 1)) {
        g.fillStyle = "#111827"; g.fillRect(x, y, 1, 1);
      }
    }
    g.fillStyle = "#e5e7eb"; g.fillRect(7, 5, 2, 6); g.fillRect(5, 7, 6, 2);
    return cv;
  })();

  const cacheBrasao = {};
  function obterBrasao(curso) {
    if (!curso) return escudoPadrao;
    let e = cacheBrasao[curso.codigo];
    if (!e) {
      e = cacheBrasao[curso.codigo] = { img: new Image(), ok: false };
      e.img.onload = () => { e.ok = e.img.naturalWidth > 0; };
      e.img.onerror = () => { e.ok = false; };
      e.img.src = new URL(curso.brasao.replace(/^\//, ""), document.baseURI).href;
    }
    return e.ok ? e.img : escudoPadrao;
  }

  // ---------- Personagem ----------
  const ESTILOS = {
    cabelo: ["curto", "longo", "coque", "moicano", "careca"],
    rosto: ["feliz", "neutro", "oculos", "surpreso", "piscando"],
    chapeu: ["nenhum", "bone", "gorro", "formatura", "palha"],
    camiseta: ["basica", "polo", "regata"],
    jaqueta: ["nenhuma", "moletom", "jeans", "social"],
    calca: ["nenhuma", "comprida", "bermuda"],
    saia: ["nenhuma", "curta", "longa"],
    calcado: ["tenis", "bota", "sandalia"]
  };
  const ROTULO = {
    curto: "Curto", longo: "Longo", coque: "Coque", moicano: "Moicano", careca: "Sem cabelo",
    feliz: "Feliz", neutro: "Neutro", oculos: "Óculos", surpreso: "Surpreso", piscando: "Piscando",
    nenhum: "Nenhum", nenhuma: "Nenhuma", bone: "Boné", gorro: "Gorro", formatura: "Formatura", palha: "Palha",
    basica: "Básica", polo: "Polo", regata: "Regata", moletom: "Moletom", jeans: "Jeans", social: "Social",
    comprida: "Comprida", bermuda: "Bermuda", curta: "Curta", longa: "Longa",
    tenis: "Tênis", bota: "Bota", sandalia: "Sandália"
  };
  const PELES = ["#ffdbac", "#f1c27d", "#d19a66", "#a8683c", "#7a4a2a", "#4a2c17"];
  const CABELOS = ["#1a1a1a", "#3b2a1a", "#7b4a1e", "#c9a227", "#d94f30", "#9aa0a6", "#6a1b9a"];
  const ROUPAS = ["#f5f5f5", "#111827", "#0b3d91", "#c0392b", "#2e9e4f", "#e8802a", "#6a1b9a", "#facc15", "#6b4f2a", "#d1d5db"];
  const GRUPOS_ROUPA = [["camiseta", "Camiseta"], ["jaqueta", "Jaqueta"], ["calca", "Calça"], ["saia", "Saia"], ["calcado", "Calçado"]];

  function padrao() {
    return {
      nome: "", curso: "eng-software", pele: "#f1c27d", cabelo: "curto", corCabelo: "#3b2a1a", rosto: "feliz", chapeu: "nenhum",
      camiseta: { m: "basica", c: "#1e3a8a" }, jaqueta: { m: "nenhuma", c: "#111827" },
      calca: { m: "comprida", c: "#334155" }, saia: { m: "nenhuma", c: "#7f1d1d" }, calcado: { m: "tenis", c: "#f5f5f5" }
    };
  }
  // Valida o que veio do localStorage (dado não confiável) antes de usar.
  function sanear(o) {
    const d = padrao();
    if (!o || typeof o !== "object") return d;
    const cor = (v, f) => (typeof v === "string" && COR_OK.test(v) ? v : f);
    const est = (lista, v, f) => (lista.includes(v) ? v : f);
    d.nome = typeof o.nome === "string" ? o.nome.slice(0, 20) : "";
    d.curso = cursoPorCodigo(o.curso).codigo;
    d.pele = cor(o.pele, d.pele); d.corCabelo = cor(o.corCabelo, d.corCabelo);
    d.cabelo = est(ESTILOS.cabelo, o.cabelo, d.cabelo); d.rosto = est(ESTILOS.rosto, o.rosto, d.rosto); d.chapeu = est(ESTILOS.chapeu, o.chapeu, d.chapeu);
    GRUPOS_ROUPA.forEach(([k]) => {
      const v = o[k] && typeof o[k] === "object" ? o[k] : {};
      d[k] = { m: est(ESTILOS[k], v.m, d[k].m), c: cor(v.c, d[k].c) };
    });
    if (d.saia.m !== "nenhuma") d.calca.m = "nenhuma";
    if (d.saia.m === "nenhuma" && d.calca.m === "nenhuma") d.calca.m = "comprida";
    return d;
  }
  let heroi = padrao();
  let temSalvo = false;
  try {
    const bruto = localStorage.getItem("lasalle-heroi-v2");
    if (bruto) { heroi = sanear(JSON.parse(bruto)); temSalvo = !!heroi.nome; }
  } catch (e) { /* ignora */ }

  function desenharPersonagem(ctx, p, x, y, dir, passo, escala) {
    const curso = cursoPorCodigo(p.curso), cores = curso.cores, img = obterBrasao(curso);
    const R = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(a, b, w, h); };
    const patch = (a, b, t) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(img, a, b, t, t); };
    const frente = dir !== "cima", lado = dir === "esq" || dir === "dir";
    const mov = passo !== 0 ? Math.sin(passo) * 4 : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(escala || 1, escala || 1);

    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 5, 0, 0, 7); ctx.fill();

    // pernas
    const lenL = 16 - Math.max(0, mov), lenR = 16 - Math.max(0, -mov);
    R(p.pele, -7, -16, 6, lenL); R(p.pele, 1, -16, 6, lenR);
    const saia = p.saia.m !== "nenhuma";
    if (!saia && p.calca.m !== "nenhuma") {
      const alt = p.calca.m === "bermuda" ? 9 : 16;
      R(p.calca.c, -7, -16, 6, Math.min(alt, lenL)); R(p.calca.c, 1, -16, 6, Math.min(alt, lenR));
      if (frente) patch(-6.5, -12, 5);
    }
    if (saia) {
      const bar = p.saia.m === "curta" ? -8 : -2;
      ctx.fillStyle = p.saia.c;
      ctx.beginPath(); ctx.moveTo(-10, -19); ctx.lineTo(10, -19); ctx.lineTo(13, bar); ctx.lineTo(-13, bar); ctx.fill();
      if (frente) patch(-2.5, -13, 5);
    }
    // calçado
    [[-8, -Math.max(0, mov)], [0, -Math.max(0, -mov)]].forEach(([sx, off], i) => {
      const c = p.calcado.c, m = p.calcado.m;
      if (m === "tenis") { R(c, sx, -4 + off, 8, 4); R("rgba(255,255,255,.8)", sx, -1 + off, 8, 1); if (i === 1 && frente) patch(sx + 2, -4 + off, 4); }
      else if (m === "bota") { R(c, sx, -9 + off, 8, 9); R("rgba(0,0,0,.25)", sx, -1 + off, 8, 1); if (i === 1 && frente) patch(sx + 1.5, -8 + off, 5); }
      else { R(c, sx, -2 + off, 8, 2); R(c, sx + 3, -5 + off, 2, 3); if (i === 1 && frente) patch(sx + 2, -5 + off, 4); }
    });

    // braços e tronco
    const am = mov * 0.4, cam = p.camiseta, jaq = p.jaqueta;
    R(p.pele, -13, -33 + am, 4, 14); R(p.pele, 9, -33 - am, 4, 14);
    R(p.pele, -10, -34, 20, 20);
    R(cam.c, cam.m === "regata" ? -8 : -10, -34, cam.m === "regata" ? 16 : 20, 20);
    if (cam.m !== "regata") { R(cam.c, -13, -33 + am, 4, 6); R(cam.c, 9, -33 - am, 4, 6); }
    if (cam.m === "polo") {
      ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.beginPath(); ctx.moveTo(-5, -34); ctx.lineTo(0, -27); ctx.lineTo(5, -34); ctx.fill();
      R("rgba(0,0,0,.3)", -0.5, -27, 1, 6);
    }
    const aberta = jaq.m === "jeans" || jaq.m === "social";
    if (jaq.m !== "nenhuma") {
      R(jaq.c, -14, -34 + am, 5, 17); R(jaq.c, 9, -34 - am, 5, 17);
      if (aberta) {
        R(jaq.c, -10, -34, 6, 20); R(jaq.c, 4, -34, 6, 20);
        if (jaq.m === "social") { ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.moveTo(-4, -34); ctx.lineTo(0, -26); ctx.lineTo(-4, -26); ctx.fill(); ctx.beginPath(); ctx.moveTo(4, -34); ctx.lineTo(0, -26); ctx.lineTo(4, -26); ctx.fill(); }
        else { R("rgba(0,0,0,.2)", -9, -22, 4, 1); R("rgba(0,0,0,.2)", 5, -22, 4, 1); }
      } else {
        R(jaq.c, -10, -34, 20, 21);
        R("rgba(0,0,0,.15)", -4, -34, 8, 3); R("rgba(0,0,0,.15)", -6, -20, 12, 4);
      }
      // brasão na manga
      if (dir === "baixo" || dir === "esq") patch(-13.5, -31 + am, 5);
      else if (dir === "dir") patch(8.5, -31 - am, 5);
    }
    if (frente && (jaq.m === "nenhuma" || aberta)) patch(-4, -31, 8);

    // cabeça
    ctx.fillStyle = p.pele; ctx.beginPath(); ctx.arc(0, -43, 11, 0, 7); ctx.fill();
    ctx.fillStyle = p.corCabelo;
    if (p.cabelo !== "careca") {
      ctx.beginPath(); ctx.arc(0, -45, 11.5, Math.PI, 0); ctx.fill();
      if (dir === "cima") { ctx.beginPath(); ctx.arc(0, -43, 11.5, 0, 7); ctx.fill(); }
      if (p.cabelo === "longo") { ctx.fillRect(-12, -46, 4, 22); ctx.fillRect(8, -46, 4, 22); if (dir === "cima") ctx.fillRect(-12, -46, 24, 24); }
      if (p.cabelo === "coque") { ctx.beginPath(); ctx.arc(0, -57, 5, 0, 7); ctx.fill(); }
      if (p.cabelo === "moicano") ctx.fillRect(-3, -58, 6, 10);
    }
    // rosto
    if (frente) {
      const ox = dir === "esq" ? -4 : dir === "dir" ? 4 : 0;
      const ex = dir === "baixo" ? [-3.5, 3.5] : [ox * 0.9 + (dir === "esq" ? -1 : 1)];
      const mx = dir === "baixo" ? 0 : ox * 0.9;
      ctx.fillStyle = "#111"; ctx.strokeStyle = "#111"; ctx.lineWidth = 1.3; ctx.lineCap = "round";
      const sorriso = () => { ctx.beginPath(); ctx.arc(mx, -41, 3.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); };
      ex.forEach((e, i) => {
        if (p.rosto === "surpreso") { ctx.beginPath(); ctx.arc(e, -43, 2, 0, 7); ctx.fill(); }
        else if (p.rosto === "piscando" && i === 0) { ctx.beginPath(); ctx.moveTo(e - 2, -43); ctx.lineTo(e + 2, -43); ctx.stroke(); }
        else ctx.fillRect(e - 1.2, -44.5, 2.4, 3);
        if (p.rosto === "oculos") ctx.strokeRect(e - 3.5, -46.5, 7, 6);
      });
      if (p.rosto === "oculos" && dir === "baixo") { ctx.beginPath(); ctx.moveTo(-0.5, -44); ctx.lineTo(0.5, -44); ctx.stroke(); }
      if (p.rosto === "neutro") { ctx.beginPath(); ctx.moveTo(mx - 3, -38); ctx.lineTo(mx + 3, -38); ctx.stroke(); }
      else if (p.rosto === "surpreso") { ctx.beginPath(); ctx.ellipse(mx, -38, 2, 2.8, 0, 0, 7); ctx.fill(); }
      else sorriso();
    }
    // chapéu (usa as cores do curso)
    if (p.chapeu === "bone") {
      R(cores[0], -11.5, -57, 23, 11); ctx.fillStyle = cores[0]; ctx.beginPath(); ctx.arc(0, -46, 11.5, Math.PI, 0); ctx.fill();
      R(cores[1], -1, -58, 2, 2);
      if (dir === "baixo") R(cores[1], -11, -47, 22, 3); else if (dir === "esq") R(cores[1], -18, -47, 10, 3); else if (dir === "dir") R(cores[1], 8, -47, 10, 3);
    } else if (p.chapeu === "gorro") {
      ctx.fillStyle = cores[0]; ctx.beginPath(); ctx.arc(0, -46, 12, Math.PI, 0); ctx.fill();
      R(cores[1], -12, -49, 24, 4); ctx.fillStyle = cores[1]; ctx.beginPath(); ctx.arc(0, -59, 3.5, 0, 7); ctx.fill();
    } else if (p.chapeu === "formatura") {
      R("#111827", -8, -53, 16, 6); R("#111827", -15, -57, 30, 3); R(cores[1], 11, -55, 2, 10); R(cores[1], 10.5, -46, 3, 3);
    } else if (p.chapeu === "palha") {
      ctx.fillStyle = "#d9b66b"; ctx.beginPath(); ctx.ellipse(0, -48, 19, 5, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -48, 10, Math.PI, 0); ctx.fill(); R(cores[0], -10, -52, 20, 3);
    }
    ctx.restore();
  }

  // ---------- Criador de personagem ----------
  const criador = $("criador");
  const prev = $("prev").getContext("2d");
  const miniB = $("mini-brasao").getContext("2d");
  let animPrev = 0, dirPrev = 0, copia = null;
  const DIRS = ["baixo", "dir", "cima", "esq"];

  function swatches(box, cores, atual, aoEscolher) {
    box.innerHTML = "";
    cores.forEach((cor) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sw" + (atual.toLowerCase() === cor.toLowerCase() ? " on" : "");
      b.style.background = cor; b.setAttribute("aria-label", "Cor " + cor);
      b.addEventListener("click", () => { aoEscolher(cor); renderCriador(); });
      box.appendChild(b);
    });
  }
  function chips(box, lista, atual, aoEscolher) {
    box.innerHTML = "";
    lista.forEach((v) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip" + (v === atual ? " on" : ""); b.textContent = ROTULO[v] || v;
      b.setAttribute("aria-pressed", v === atual ? "true" : "false");
      b.addEventListener("click", () => { aoEscolher(v); renderCriador(); });
      box.appendChild(b);
    });
  }
  function bloco(pai, titulo) {
    const d = document.createElement("div"); d.className = "grupo";
    const s = document.createElement("span"); s.textContent = titulo; d.appendChild(s);
    const c = document.createElement("div"); c.className = "linha"; d.appendChild(c); pai.appendChild(d);
    return c;
  }
  const paleta = (extra) => Array.from(new Set(extra.concat(ROUPAS)));

  function renderCriador() {
    const curso = cursoPorCodigo(heroi.curso);
    const ap = $("aba-aparencia"), ro = $("aba-roupas");
    ap.innerHTML = ""; ro.innerHTML = "";
    swatches(bloco(ap, "Tom de pele"), PELES, heroi.pele, (v) => { heroi.pele = v; });
    chips(bloco(ap, "Cabelo"), ESTILOS.cabelo, heroi.cabelo, (v) => { heroi.cabelo = v; });
    swatches(bloco(ap, "Cor do cabelo"), CABELOS, heroi.corCabelo, (v) => { heroi.corCabelo = v; });
    chips(bloco(ap, "Rosto"), ESTILOS.rosto, heroi.rosto, (v) => { heroi.rosto = v; });
    chips(bloco(ap, "Chapéu (usa as cores do curso)"), ESTILOS.chapeu, heroi.chapeu, (v) => { heroi.chapeu = v; });

    GRUPOS_ROUPA.forEach(([k, titulo]) => {
      chips(bloco(ro, titulo), ESTILOS[k], heroi[k].m, (v) => {
        heroi[k].m = v;
        if (k === "calca" && v !== "nenhuma") heroi.saia.m = "nenhuma";
        if (k === "saia" && v !== "nenhuma") heroi.calca.m = "nenhuma";
        if (heroi.calca.m === "nenhuma" && heroi.saia.m === "nenhuma") { if (k === "calca") heroi.saia.m = "curta"; else heroi.calca.m = "comprida"; }
      });
      if (heroi[k].m !== "nenhuma") swatches(bloco(ro, "Cor: " + titulo.toLowerCase()), paleta(curso.cores), heroi[k].c, (v) => { heroi[k].c = v; });
    });
    const bt = document.createElement("button");
    bt.type = "button"; bt.className = "chip"; bt.textContent = "Aplicar cores do curso";
    bt.addEventListener("click", () => { heroi.camiseta.c = curso.cores[0]; heroi.jaqueta.c = curso.cores[1]; heroi.calcado.c = curso.cores[1]; renderCriador(); });
    ro.appendChild(bt);
  }

  function abrirCriador() {
    copia = JSON.parse(JSON.stringify(heroi));
    $("nome").value = heroi.nome;
    const sel = $("curso"); sel.innerHTML = "";
    CURSOS.forEach((c) => { const o = document.createElement("option"); o.value = c.codigo; o.textContent = c.nome; sel.appendChild(o); });
    sel.value = heroi.curso;
    $("cancelar").hidden = !jogoIniciado;
    $("salvar").textContent = jogoIniciado ? "Salvar e voltar ao mapa" : "Entrar no campus";
    renderCriador();
    criador.hidden = false; $("nome").focus();
    cancelAnimationFrame(animPrev);
    const loop = (t) => {
      if (criador.hidden) return;
      prev.clearRect(0, 0, 220, 260);
      prev.fillStyle = "#e8f1e4"; prev.fillRect(0, 0, 220, 260);
      prev.fillStyle = "#cfe3c8"; prev.fillRect(0, 225, 220, 35);
      desenharPersonagem(prev, heroi, 110, 232, DIRS[dirPrev], Math.sin(t / 220) > 0.7 ? 1 : 0, 3);
      miniB.clearRect(0, 0, 48, 48); miniB.imageSmoothingEnabled = false;
      miniB.drawImage(obterBrasao(cursoPorCodigo(heroi.curso)), 0, 0, 48, 48);
      animPrev = requestAnimationFrame(loop);
    };
    animPrev = requestAnimationFrame(loop);
  }
  function fecharCriador() { criador.hidden = true; cancelAnimationFrame(animPrev); }

  $("curso").addEventListener("change", (e) => { heroi.curso = e.target.value; renderCriador(); });
  $("nome").addEventListener("input", (e) => { heroi.nome = e.target.value; });
  $("girar-e").addEventListener("click", () => { dirPrev = (dirPrev + 3) % 4; });
  $("girar-d").addEventListener("click", () => { dirPrev = (dirPrev + 1) % 4; });
  document.querySelectorAll("[data-aba]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-aba]").forEach((x) => x.classList.toggle("on", x === b));
    $("aba-aparencia").hidden = b.dataset.aba !== "aparencia";
    $("aba-roupas").hidden = b.dataset.aba !== "roupas";
  }));
  $("cancelar").addEventListener("click", () => { heroi = sanear(copia); fecharCriador(); });
  $("form-criador").addEventListener("submit", (e) => {
    e.preventDefault();
    heroi.nome = $("nome").value.trim().slice(0, 20) || "Acadêmico";
    try { localStorage.setItem("lasalle-heroi-v2", JSON.stringify(heroi)); } catch (err) { /* armazenamento indisponível */ }
    fecharCriador();
    if (!jogoIniciado) iniciar();
  });
  $("editar").addEventListener("click", abrirCriador);

  // ---------- Entrada ----------
  const teclas = {};
  const mapaTeclas = { ArrowUp: "c", w: "c", W: "c", ArrowDown: "b", s: "b", S: "b", ArrowLeft: "e", a: "e", A: "e", ArrowRight: "d", d: "d", D: "d" };
  window.addEventListener("keydown", (e) => {
    if (!criador.hidden || ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;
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
  window.addEventListener("resize", () => { if (jogoIniciado) redimensionar(); });

  function bate(x, y) {
    const hw = 9, hh = 5;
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
    if (!criador.hidden) return;
    let vx = (teclas.d ? 1 : 0) - (teclas.e ? 1 : 0), vy = (teclas.b ? 1 : 0) - (teclas.c ? 1 : 0);
    if (vx || vy) {
      const n = Math.hypot(vx, vy), v = 210 * dt;
      vx = vx / n * v; vy = vy / n * v;
      if (!bate(jog.x + vx, jog.y)) jog.x += vx;
      if (!bate(jog.x, jog.y + vy)) jog.y += vy;
      jog.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? "dir" : "esq") : (vy > 0 ? "baixo" : "cima");
      jog.passo += dt * 14;
    } else jog.passo = 0;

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

  function desenharPredio(l) {
    const cor = CATEGORIAS[l.cat].cor;
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.fillRect(l.x + 8, l.y + 8, l.w, l.h);
    ctx.fillStyle = "#e5e7eb"; ctx.fillRect(l.x, l.y, l.w, l.h);
    ctx.fillStyle = cor; ctx.fillRect(l.x, l.y, l.w, l.h - 34);
    ctx.fillStyle = "rgba(255,255,255,.12)";
    for (let i = 20; i < l.w - 10; i += 40) ctx.fillRect(l.x + i, l.y + 8, 20, l.h - 50);
    ctx.fillStyle = "#dbeafe";
    for (let i = 14; i < l.w - 30; i += 34) ctx.fillRect(l.x + i, l.y + l.h - 28, 20, 16);
    ctx.fillStyle = "#1f2937"; ctx.fillRect(l.x + l.w / 2 - 16, l.y + l.h - 30, 32, 30);
    ctx.fillStyle = "#93c5fd"; ctx.fillRect(l.x + l.w / 2 - 13, l.y + l.h - 27, 12, 27); ctx.fillRect(l.x + l.w / 2 + 1, l.y + l.h - 27, 12, 27);
    ctx.fillStyle = "#fff"; ctx.font = "700 22px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(l.nome, l.x + l.w / 2, l.y + (l.h - 34) / 2 + 8);
  }

  function desenharMundo(t) {
    ctx.fillStyle = "#9cc98a"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#8fbf7c";
    for (let y = 0; y < H; y += 80) for (let x = (y / 80 % 2) * 40; x < W; x += 80) ctx.fillRect(x, y, 40, 40);
    ctx.fillStyle = "#6b7280"; ctx.fillRect(20, 470, 1500, 80);
    ctx.fillRect(560, 230, 60, 250); ctx.fillRect(1000, 230, 60, 250);
    ctx.fillStyle = "#d6d3d1"; ctx.fillRect(500, 260, 800, 60); ctx.fillRect(1440, 340, 90, 40);
    ctx.fillStyle = "#e5e7eb";
    for (let x = 40; x < 1500; x += 60) ctx.fillRect(x, 508, 30, 4);
    const e = LOC.estac;
    ctx.fillStyle = "#4b5563"; ctx.fillRect(e.x, e.y, e.w, e.h);
    ctx.fillStyle = "#fff";
    [580, 790].forEach((y) => { for (let i = 0; i <= 15; i++) ctx.fillRect(195 + i * 55, y, 2, 62); });
    ctx.fillStyle = "#e5e7eb"; ctx.font = "700 40px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("ESTACIONAMENTO", e.x + e.w / 2, e.y + e.h - 20);
    ctx.fillStyle = "#4b5563"; ctx.fillRect(0, 960, 160, 60);
    ctx.fillStyle = "#fff"; ctx.font = "700 14px system-ui"; ctx.fillText("ACESSO PRINCIPAL", 80, 1000);
    const lg = LOC.lago;
    ctx.fillStyle = "#c9b27c"; ctx.fillRect(lg.x - 8, lg.y - 8, lg.w + 16, lg.h + 16);
    ctx.fillStyle = "#4aa3df"; ctx.fillRect(lg.x, lg.y, lg.w, lg.h);
    ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(lg.x + 40 + i * 25, lg.y + 40 + (i % 2) * 40 + Math.sin(t / 500 + i) * 3, 8, 0, Math.PI); ctx.stroke(); }
    const es = LOC.estufa;
    ctx.fillStyle = "rgba(190,230,200,.85)"; ctx.fillRect(es.x, es.y, es.w, es.h);
    ctx.strokeStyle = "#2e7d4a"; ctx.lineWidth = 3; ctx.strokeRect(es.x, es.y, es.w, es.h);
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(es.x + i * es.w / 5, es.y); ctx.lineTo(es.x + i * es.w / 5, es.y + es.h); ctx.stroke(); }
    ctx.fillStyle = "#1b5e35"; ctx.font = "700 16px system-ui"; ctx.fillText("Estufa", es.x + es.w / 2, es.y + es.h / 2 + 5);
    ["emerg1", "emerg2"].forEach((id) => {
      const p = LOC[id], cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      ctx.fillStyle = "rgba(220,38,38,.25)"; ctx.beginPath(); ctx.arc(cx, cy, 44, 0, 7); ctx.fill();
      ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "700 24px system-ui"; ctx.fillText("!", cx, cy + 8);
      ctx.fillStyle = "#7f1d1d"; ctx.font = "700 12px system-ui"; ctx.fillText("PONTO DE ENCONTRO", cx, cy + 62);
    });
    const g = LOC.guarita;
    ctx.fillStyle = "#f3f4f6"; ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.fillStyle = "#b91c1c"; ctx.fillRect(g.x - 6, g.y - 6, g.w + 12, 18);
    ctx.fillStyle = "#bfdbfe"; ctx.fillRect(g.x + 10, g.y + 20, g.w - 20, 24);
    ctx.fillStyle = "#b91c1c"; ctx.font = "700 14px system-ui"; ctx.fillText("GUARITA", g.x + g.w / 2, g.y + g.h - 10);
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
    const itens = [];
    arvores.forEach((a) => itens.push({ y: a.y, f: () => desenharArvore(a) }));
    ["bloco1", "bloco2", "bloco3", "bloco4", "bloco5"].forEach((id) => { const l = LOC[id]; itens.push({ y: l.y + l.h - 1, f: () => desenharPredio(l) }); });
    itens.push({ y: jog.y, f: () => {
      desenharPersonagem(ctx, heroi, jog.x, jog.y, jog.dir, jog.passo, 1.25);
      ctx.font = "700 13px system-ui"; ctx.textAlign = "center";
      const w = ctx.measureText(heroi.nome).width + 12;
      ctx.fillStyle = "rgba(15,23,42,.75)"; ctx.fillRect(jog.x - w / 2, jog.y - 90, w, 18);
      ctx.fillStyle = "#fff"; ctx.fillText(heroi.nome, jog.x, jog.y - 77);
    } });
    itens.sort((a, b) => a.y - b.y).forEach((i) => i.f());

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

  carregarCursos().then(() => {
    heroi = sanear(heroi);
    atualizarLista();
    if (temSalvo) iniciar(); else abrirCriador();
  });
})();
