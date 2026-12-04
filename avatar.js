// Personagem: cursos, brasões, desenho e tela de criação/edição.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);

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
    const frente = dir !== "cima";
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
      ex.forEach((e, i) => {
        if (p.rosto === "surpreso") { ctx.beginPath(); ctx.arc(e, -43, 2, 0, 7); ctx.fill(); }
        else if (p.rosto === "piscando" && i === 0) { ctx.beginPath(); ctx.moveTo(e - 2, -43); ctx.lineTo(e + 2, -43); ctx.stroke(); }
        else ctx.fillRect(e - 1.2, -44.5, 2.4, 3);
        if (p.rosto === "oculos") ctx.strokeRect(e - 3.5, -46.5, 7, 6);
      });
      if (p.rosto === "oculos" && dir === "baixo") { ctx.beginPath(); ctx.moveTo(-0.5, -44); ctx.lineTo(0.5, -44); ctx.stroke(); }
      if (p.rosto === "neutro") { ctx.beginPath(); ctx.moveTo(mx - 3, -38); ctx.lineTo(mx + 3, -38); ctx.stroke(); }
      else if (p.rosto === "surpreso") { ctx.beginPath(); ctx.ellipse(mx, -38, 2, 2.8, 0, 0, 7); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(mx, -41, 3.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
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

  // ---------- Tela de criação/edição ----------
  const criador = $("criador");
  const prev = $("prev").getContext("2d");
  const miniB = $("mini-brasao").getContext("2d");
  let animPrev = 0, dirPrev = 0, copia = null, aoSalvar = () => {}, emJogo = () => false;
  const DIRS = ["baixo", "dir", "cima", "esq"];

  function swatches(box, cores, atual, aoEscolher) {
    box.innerHTML = "";
    cores.forEach((cor) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sw" + (atual.toLowerCase() === cor.toLowerCase() ? " on" : "");
      b.style.background = cor; b.setAttribute("aria-label", "Cor " + cor);
      b.addEventListener("click", () => { aoEscolher(cor); render(); });
      box.appendChild(b);
    });
  }
  function chips(box, lista, atual, aoEscolher) {
    box.innerHTML = "";
    lista.forEach((v) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip" + (v === atual ? " on" : ""); b.textContent = ROTULO[v] || v;
      b.setAttribute("aria-pressed", v === atual ? "true" : "false");
      b.addEventListener("click", () => { aoEscolher(v); render(); });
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

  function render() {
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
    bt.addEventListener("click", () => { heroi.camiseta.c = curso.cores[0]; heroi.jaqueta.c = curso.cores[1]; heroi.calcado.c = curso.cores[1]; render(); });
    ro.appendChild(bt);
  }

  function abrir() {
    copia = JSON.parse(JSON.stringify(heroi));
    $("nome").value = heroi.nome;
    const sel = $("curso"); sel.innerHTML = "";
    CURSOS.forEach((c) => { const o = document.createElement("option"); o.value = c.codigo; o.textContent = c.nome; sel.appendChild(o); });
    sel.value = heroi.curso;
    $("cancelar").hidden = !emJogo();
    $("salvar").textContent = emJogo() ? "Salvar e voltar ao mapa" : "Entrar no campus";
    render();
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
  function fechar() { criador.hidden = true; cancelAnimationFrame(animPrev); }

  $("curso").addEventListener("change", (e) => { heroi.curso = e.target.value; render(); });
  $("nome").addEventListener("input", (e) => { heroi.nome = e.target.value; });
  $("girar-e").addEventListener("click", () => { dirPrev = (dirPrev + 3) % 4; });
  $("girar-d").addEventListener("click", () => { dirPrev = (dirPrev + 1) % 4; });
  document.querySelectorAll("[data-aba]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-aba]").forEach((x) => x.classList.toggle("on", x === b));
    $("aba-aparencia").hidden = b.dataset.aba !== "aparencia";
    $("aba-roupas").hidden = b.dataset.aba !== "roupas";
  }));
  $("cancelar").addEventListener("click", () => { heroi = sanear(copia); fechar(); });
  $("form-criador").addEventListener("submit", (e) => {
    e.preventDefault();
    heroi.nome = $("nome").value.trim().slice(0, 20) || "Acadêmico";
    try { localStorage.setItem("lasalle-heroi-v2", JSON.stringify(heroi)); } catch (err) { /* armazenamento indisponível */ }
    fechar();
    aoSalvar();
  });

  window.Avatar = {
    carregar: () => carregarCursos().then(() => { heroi = sanear(heroi); }),
    desenhar: (ctx, x, y, dir, passo, escala) => desenharPersonagem(ctx, heroi, x, y, dir, passo, escala),
    nome: () => heroi.nome,
    temSalvo: () => temSalvo,
    abrir,
    aberto: () => !criador.hidden,
    aoSalvar: (fn) => { aoSalvar = fn; },
    emJogo: (fn) => { emJogo = fn; }
  };
})();
