// Motor do jogo: movimento, câmera, cenas, portas, destino, lista lateral e painel de detalhes.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const { cenas, distRect } = window.Mundo;
  const dentroR = (x, y, r, m) => x > r.x - m && x < r.x + r.w + m && y > r.y - m && y < r.y + r.h + m;

  const canvas = $("tela"), ctx = canvas.getContext("2d"), mm = $("mini").getContext("2d");
  const painel = $("painel"), dica = $("dica-entrar"), banner = $("local-atual");
  const jog = { x: 0, y: 0, dir: "cima", passo: 0 };
  const teclas = {};
  let cena = cenas.ext, jogoIniciado = false, proximo = null, destino = null, transicao = null;
  let zoom = 1, cw = 0, ch = 0, dpr = 1, textoBanner = "";

  function irPara(id, spawn) {
    cena = cenas[id]; jog.x = spawn.x; jog.y = spawn.y; jog.dir = spawn.dir || "baixo"; jog.passo = 0;
    definirProximo(null);
  }
  function soltarTeclas() { for (const k in teclas) teclas[k] = false; }
  function usarPorta(p) { if (!transicao) { transicao = { t: 0, porta: p, trocou: false }; soltarTeclas(); fecharPainel(); } }

  // ---------- Entrada ----------
  const mapaTeclas = { ArrowUp: "c", w: "c", W: "c", ArrowDown: "b", s: "b", S: "b", ArrowLeft: "e", a: "e", A: "e", ArrowRight: "d", d: "d", D: "d" };
  function interagir() {
    if (!proximo || !painel.hidden) return;
    if (proximo.tipo === "porta") usarPorta(proximo.ref); else abrirPainel(proximo.id);
  }
  window.addEventListener("keydown", (e) => {
    if (Avatar.aberto() || ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) return;
    const k = mapaTeclas[e.key];
    if (k) { teclas[k] = true; e.preventDefault(); }
    if (e.key === "e" || e.key === "E" || e.key === "Enter") { interagir(); e.preventDefault(); }
    if (e.key === "Escape") fecharPainel();
  });
  window.addEventListener("keyup", (e) => { const k = mapaTeclas[e.key]; if (k) teclas[k] = false; });
  window.addEventListener("blur", soltarTeclas);
  document.querySelectorAll("[data-dir]").forEach((b) => {
    const k = b.dataset.dir;
    const on = (e) => { teclas[k] = true; e.preventDefault(); };
    const off = () => { teclas[k] = false; };
    b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off);
    b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
  });
  dica.addEventListener("click", interagir);

  // ---------- Física ----------
  function bate(x, y) {
    const hw = 9, hh = 5;
    if (x - hw < 0 || x + hw > cena.W || y - hh < 0 || y > cena.H) return true;
    for (const s of cena.solids) if (x + hw > s.x && x - hw < s.x + s.w && y + hh > s.y && y - hh < s.y + s.h) return true;
    return false;
  }

  function definirProximo(novo) {
    const chave = (p) => (p ? p.tipo + ":" + (p.id || p.ref.para) : "");
    if (chave(novo) === chave(proximo)) return;
    proximo = novo;
    dica.hidden = !proximo || !painel.hidden;
    if (proximo) {
      $("dica-acao").textContent = proximo.tipo === "porta" ? proximo.ref.rotulo : "Ver detalhes:";
      $("dica-nome").textContent = proximo.tipo === "porta" ? "" : proximo.nome;
    }
  }

  function atualizar(dt) {
    let vx = (teclas.d ? 1 : 0) - (teclas.e ? 1 : 0), vy = (teclas.b ? 1 : 0) - (teclas.c ? 1 : 0);
    if (vx || vy) {
      const n = Math.hypot(vx, vy), v = 230 * dt;
      vx = vx / n * v; vy = vy / n * v;
      if (!bate(jog.x + vx, jog.y)) jog.x += vx;
      if (!bate(jog.x, jog.y + vy)) jog.y += vy;
      jog.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? "dir" : "esq") : (vy > 0 ? "baixo" : "cima");
      jog.passo += dt * 14;
    } else jog.passo = 0;

    for (const p of cena.portas) if (dentroR(jog.x, jog.y, p, 6) && teclas[p.dir]) { usarPorta(p); return; }

    let novo = null;
    for (const p of cena.portas) if (distRect(jog.x, jog.y, p) < 34) novo = { tipo: "porta", ref: p, rect: p };
    definirProximo(novo || cena.proximo(jog.x, jog.y));

    const alvo = alvoDestino();
    if (alvo && alvo.final && (dentroR(jog.x, jog.y, alvo.rect, 0) || distRect(jog.x, jog.y, alvo.rect) < 40)) { destino = null; atualizarLista(); }

    const sala = cena.sala ? cena.sala(jog.x, jog.y) : null;
    const tb = cena.nome + (sala ? " · " + sala : "");
    if (tb !== textoBanner) { textoBanner = tb; banner.textContent = tb; }
  }

  // ---------- Destino ----------
  function localDe(id) {
    for (const k in cenas) { const l = cenas[k].locais.find((q) => q.id === id); if (l) return { cena: k, rect: l }; }
    return null;
  }
  // Retorna o retângulo que a seta deve indicar na cena atual (o local ou a porta que leva até ele).
  function alvoDestino() {
    if (!destino) return null;
    const l = localDe(destino); if (!l) return null;
    if (l.cena === cena.id) return { rect: l.rect, final: true };
    const porta = cena.portas.find((p) => p.para === l.cena) || cena.portas[0];
    return porta ? { rect: porta, final: false } : null;
  }

  // ---------- Desenho ----------
  function redimensionar() {
    dpr = window.devicePixelRatio || 1;
    cw = canvas.clientWidth; ch = canvas.clientHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    zoom = Math.max(0.7, Math.min(1.1, cw / 1100));
  }
  window.addEventListener("resize", () => { if (jogoIniciado) redimensionar(); });

  function cam() {
    const vw = cw / zoom, vh = ch / zoom;
    const eixo = (p, v, tot) => (v >= tot ? -(v - tot) / 2 : Math.max(0, Math.min(tot - v, p - v / 2)));
    return { x: eixo(jog.x, vw, cena.W), y: eixo(jog.y - 40, vh, cena.H), vw, vh };
  }

  function desenhar(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = cena.fundo; ctx.fillRect(0, 0, cw, ch);
    const c = cam();
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -c.x * zoom * dpr, -c.y * zoom * dpr);
    const sx = Math.max(0, c.x), sy = Math.max(0, c.y), sw = Math.min(cena.W - sx, c.vw), sh = Math.min(cena.H - sy, c.vh);
    if (sw > 0 && sh > 0) ctx.drawImage(cena.chao, sx, sy, sw, sh, sx, sy, sw, sh);
    if (cena.animar) cena.animar(ctx, t);

    const itens = [];
    for (const o of cena.objetos) if (o.x1 > c.x && o.x0 < c.x + c.vw && o.y1 > c.y && o.y0 < c.y + c.vh) itens.push(o);
    itens.push({ y: jog.y, f: (g) => {
      Avatar.desenhar(g, jog.x, jog.y, jog.dir, jog.passo, 1.25);
      const nome = Avatar.nome();
      g.font = "700 13px system-ui"; g.textAlign = "center"; g.textBaseline = "alphabetic";
      const w = g.measureText(nome).width + 12;
      g.fillStyle = "rgba(15,23,42,.75)"; g.fillRect(jog.x - w / 2, jog.y - 92, w, 18);
      g.fillStyle = "#fff"; g.fillText(nome, jog.x, jog.y - 79);
    } });
    itens.sort((a, b) => a.y - b.y).forEach((i) => i.f(ctx, t));

    if (proximo && proximo.rect) {
      const r = proximo.rect;
      ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t / 40;
      ctx.strokeRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8); ctx.setLineDash([]);
    }
    const alvo = alvoDestino();
    if (alvo) {
      const r = alvo.rect, bx = r.x + r.w / 2, by = r.y - 26 + Math.sin(t / 250) * 6;
      ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); ctx.lineDashOffset = t / 40;
      ctx.strokeRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12); ctx.setLineDash([]);
      ctx.fillStyle = "#06b6d4"; ctx.beginPath(); ctx.moveTo(bx, by + 18); ctx.lineTo(bx - 14, by - 6); ctx.lineTo(bx + 14, by - 6); ctx.fill();
      ctx.font = "800 14px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#0e7490"; ctx.fillText(alvo.final ? "Destino" : "Siga por aqui", bx, by - 12);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (alvo) {
      const r = alvo.rect, px = (r.x + r.w / 2 - c.x) * zoom, py = (r.y + r.h / 2 - c.y) * zoom;
      if (px < 0 || py < 0 || px > cw || py > ch) {
        const ang = Math.atan2(py - ch / 2, px - cw / 2), raio = Math.min(cw, ch) / 2 - 40;
        ctx.save(); ctx.translate(cw / 2 + Math.cos(ang) * raio, ch / 2 + Math.sin(ang) * raio); ctx.rotate(ang);
        ctx.fillStyle = "#06b6d4"; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-12, -15); ctx.lineTo(-12, 15); ctx.fill();
        ctx.restore();
      }
    }
    if (transicao) {
      const a = transicao.t < 0.25 ? transicao.t / 0.25 : Math.max(0, 1 - (transicao.t - 0.25) / 0.25);
      ctx.fillStyle = "rgba(0,0,0," + a + ")"; ctx.fillRect(0, 0, cw, ch);
    }
    minimapa(alvo);
  }

  function minimapa(alvo) {
    const k = Math.min(160 / cena.W, 120 / cena.H), ox = (160 - cena.W * k) / 2, oy = (120 - cena.H * k) / 2;
    mm.setTransform(1, 0, 0, 1, 0, 0); mm.clearRect(0, 0, 160, 120);
    mm.fillStyle = "#0f172a"; mm.fillRect(0, 0, 160, 120);
    mm.setTransform(1, 0, 0, 1, ox, oy);
    cena.mini(mm, k);
    if (alvo) { mm.strokeStyle = "#22d3ee"; mm.lineWidth = 2; mm.strokeRect(alvo.rect.x * k - 2, alvo.rect.y * k - 2, alvo.rect.w * k + 4, alvo.rect.h * k + 4); }
    mm.fillStyle = "#fff"; mm.strokeStyle = "#111"; mm.lineWidth = 1.5;
    mm.beginPath(); mm.arc(jog.x * k, jog.y * k, 4, 0, 7); mm.fill(); mm.stroke();
  }

  // ---------- Painel de detalhes ----------
  function abrirPainel(id) {
    const l = LOCAIS.find((x) => x.id === id); if (!l) return;
    const box = $("painel-corpo"); box.innerHTML = "";
    const h = document.createElement("h2"); h.textContent = l.nome;
    const c = document.createElement("span"); c.className = "tag"; c.textContent = CATEGORIAS[l.cat].nome; c.style.background = CATEGORIAS[l.cat].cor;
    const p = document.createElement("p"); p.textContent = l.desc;
    box.append(h, c, p);
    const q = norm($("busca").value.trim());
    const grupos = (l.andares || []).slice();
    if (l.itens && l.itens.length) grupos.unshift({ nome: "O que tem aqui", itens: l.itens });
    grupos.forEach((a) => {
      const h3 = document.createElement("h3"); h3.textContent = a.nome;
      const ul = document.createElement("ul");
      a.itens.forEach((i) => { const li = document.createElement("li"); li.textContent = i; if (q && norm(i).includes(q)) li.className = "achado"; ul.appendChild(li); });
      box.append(h3, ul);
    });
    if (l.cena === "ext" && /^bloco[2-5]$/.test(l.id)) {
      const n = document.createElement("p"); n.className = "nota"; n.textContent = "O interior deste prédio ainda não está disponível no mapa."; box.appendChild(n);
    }
    painel.hidden = false; dica.hidden = true; soltarTeclas();
  }
  function fecharPainel() { painel.hidden = true; dica.hidden = !proximo; }
  $("fechar").addEventListener("click", fecharPainel);

  // ---------- Lista lateral ----------
  let catAtiva = null;
  const lista = $("lista"), filtros = $("filtros"), busca = $("busca");
  function visivel(l) {
    const q = norm(busca.value.trim());
    const texto = norm([l.nome, l.desc, ...(l.itens || []), ...(l.andares || []).flatMap((a) => a.itens)].join(" "));
    return (!catAtiva || l.cat === catAtiva) && (!q || texto.includes(q));
  }
  function atualizarLista() {
    lista.innerHTML = "";
    let grupo = null;
    LOCAIS.forEach((l) => {
      if (!visivel(l)) return;
      if (l.cena !== grupo) {
        grupo = l.cena;
        const t = document.createElement("li"); t.className = "titulo-lista"; t.textContent = grupo === "b1" ? "Dentro do Bloco 1" : "Área externa"; lista.appendChild(t);
      }
      const li = document.createElement("li"), b = document.createElement("button");
      const ponto = document.createElement("span"); ponto.className = "ponto"; ponto.style.background = CATEGORIAS[l.cat].cor;
      b.append(ponto, l.nome);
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
  $("editar").addEventListener("click", () => { soltarTeclas(); Avatar.abrir(); });

  // ---------- Laço principal ----------
  function iniciar() {
    if (jogoIniciado) return;
    jogoIniciado = true;
    irPara("ext", cenas.ext.spawn);
    redimensionar(); atualizarLista();
    let ant = performance.now();
    const loop = (t) => {
      const dt = Math.min(0.05, (t - ant) / 1000); ant = t;
      if (transicao) {
        transicao.t += dt;
        if (transicao.t >= 0.25 && !transicao.trocou) { irPara(transicao.porta.para, transicao.porta.spawn); transicao.trocou = true; }
        if (transicao.t >= 0.5) transicao = null;
      } else if (painel.hidden && !Avatar.aberto()) atualizar(dt);
      desenhar(t);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  Avatar.emJogo(() => jogoIniciado);
  Avatar.aoSalvar(iniciar);
  Avatar.carregar().then(() => {
    atualizarLista();
    if (Avatar.temSalvo()) iniciar(); else Avatar.abrir();
  });
})();
