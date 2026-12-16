/* porteiro.js — login do Bispo na frente do app (e-mail e senha do Supabase)
 *
 * O que faz:
 *  1. Sem login, cobre o app com a tela de entrada.
 *  2. Em toda chamada a /api/ask e /api/sync, entrega ao servidor o "crachá"
 *     do login. O servidor confere o crachá; sem ele, recusa (a IA não é cobrada).
 *  3. Versão na tela, aviso de "Atualizar agora" e o botão manual de atualizar.
 *
 * Uso no index.html, dentro do <head>:
 *   <script src="porteiro.js" data-app="Nome do App" data-versao="1.0"></script>
 * Para proteger outro servidor (ex.: um Worker), acrescente
 *   data-protege="https://nome.eneaspr.workers.dev"   (vários: separados por vírgula)
 * O login ("bispo-auth") é o mesmo dos outros apps pessoais.
 * Com data-aprovacao="grafo": tem "Criar conta", e quem se cadastra só entra depois que o Bispo aprova
 * (funções grafo_entrar etc. no Supabase — grafo-v0.6.sql).
 */
(function () {
  "use strict";
  var SUPA_URL = "https://ghjbljypxksubmcsvaig.supabase.co";
  var SUPA_KEY = "sb_publishable_qXCYqg1WdmelY9D1mptZXg_U8NdoKby";
  var eu = document.currentScript;
  var APP = (eu && eu.dataset.app) || "App";
  var VERSAO = (eu && eu.dataset.versao) || "";
  var APROVACAO = (eu && eu.dataset.aprovacao) || "";
  var PROTEGE = ((eu && eu.dataset.protege) || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
  function protegido(url) {
    var caminho = "";
    try { var u = new URL(url, location.href); caminho = u.pathname; url = u.href; } catch (e) {}
    if (/^\/api\/(ask|sync)\b/.test(caminho)) return true;
    return PROTEGE.some(function (p) { return url.indexOf(p) === 0; });
  }

  var sb = null, liberar, prontoLogin = new Promise(function (ok) { liberar = ok; });

  function esc(s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- aparência da tela de entrada ---------- */
  var css = document.createElement("style");
  css.textContent =
    "#porteiro{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;" +
    "background:linear-gradient(180deg,#16233F,#0B1426);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}" +
    "#porteiro form{background:#FFFDF6;color:#1B2438;border-radius:18px;padding:26px 22px;width:100%;max-width:360px;box-shadow:0 12px 40px rgba(0,0,0,.35)}" +
    "#porteiro h1{font-family:Cinzel,Georgia,serif;font-size:20px;text-align:center;color:#16233F;margin:0 0 4px;letter-spacing:.5px}" +
    "#porteiro p{font-size:13px;text-align:center;color:#6B6658;margin:0 0 18px}" +
    "#porteiro label{display:block;font-size:12px;color:#6B6658;margin:10px 0 5px;font-weight:600}" +
    "#porteiro input{width:100%;box-sizing:border-box;border:1px solid #E1DACB;border-radius:10px;padding:12px;font-size:16px;background:#fff;color:#1B2438}" +
    "#porteiro input:focus{outline:2px solid #C9A227;border-color:#C9A227}" +
    "#porteiro button{width:100%;margin-top:18px;padding:13px;border:none;border-radius:11px;background:#16233F;color:#fff;font-size:15px;font-weight:700;cursor:pointer}" +
    "#porteiro button:disabled{opacity:.6}" +
    "#porteiro .erro{color:#B2452F;font-size:13px;text-align:center;min-height:18px;margin-top:10px}" +
    "#porteiro .ver{font-size:11px;text-align:center;color:#9A9384;margin-top:6px}" +
    "#porteiro .abas{display:flex;gap:4px;background:#F1ECDF;border-radius:10px;padding:3px;margin:0 0 6px}" +
    "#porteiro .abas button{margin:0;padding:8px;background:transparent;color:#6B6658;font-size:13.5px;border-radius:8px}" +
    "#porteiro .abas button.ativa{background:#fff;color:#16233F;box-shadow:0 1px 3px rgba(0,0,0,.12)}" +
    "#porteiro .sec{background:transparent;color:#16233F;border:1px solid #D9D1BF;margin-top:10px}" +
    "#porteiro .dica{font-size:12px;color:#8A8476;text-align:center;margin-top:12px;line-height:1.4}" +
    "#porteiro .espera{font-size:14px;color:#1B2438;text-align:center;line-height:1.5;margin:6px 0 4px}" +
    "#porteiro .selo{font-size:40px;text-align:center;margin:4px 0 6px}" +
    "#porteiro-aviso{position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 86px);z-index:2147482000;max-width:460px;margin:0 auto;" +
    "background:#16233F;color:#fff;border:1px solid #C9A227;border-radius:14px;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;" +
    "font:14px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)}" +
    "#porteiro-aviso button{background:#C9A227;color:#16233F;font-weight:700;border:none;border-radius:9px;padding:8px 12px;white-space:nowrap;cursor:pointer}";
  document.head.appendChild(css);

  function mostrarLogin(msg) {
    if (document.getElementById("porteiro")) {
      var e0 = document.getElementById("porteiroErro"); if (e0 && msg) e0.textContent = msg; return;
    }
    var emailSalvo = ""; try { emailSalvo = localStorage.getItem("bispo-email") || ""; } catch (e) {}
    var d = document.createElement("div");
    d.id = "porteiro";
    d.innerHTML =
      '<form autocomplete="on">' +
      "<h1>" + esc(APP) + "</h1><p id=\"porteiroSub\">Entre com o seu e-mail e senha</p>" +
      (APROVACAO ? '<div class="abas"><button type="button" class="ativa" data-modo="entrar">Entrar</button><button type="button" data-modo="criar">Criar conta</button></div>' : "") +
      '<div id="porteiroNomeCx" hidden><label for="porteiroNome">Seu nome</label><input id="porteiroNome" autocomplete="name"></div>' +
      '<label for="porteiroEmail">E-mail</label><input id="porteiroEmail" type="email" inputmode="email" autocomplete="username" value="' + esc(emailSalvo) + '">' +
      '<label for="porteiroSenha">Senha</label><input id="porteiroSenha" type="password" autocomplete="current-password">' +
      '<div id="porteiroSenha2Cx" hidden><label for="porteiroSenha2">Repita a senha</label><input id="porteiroSenha2" type="password" autocomplete="new-password"></div>' +
      '<button type="submit" id="porteiroBtn">Entrar</button>' +
      '<div class="erro" id="porteiroErro">' + esc(msg || "") + "</div>" +
      (APROVACAO ? '<div class="dica" id="porteiroDica">Esqueceu a senha? Fale com o Bispo Enéas.</div><div class="dica" style="font-size:11px;opacity:.85;margin-top:6px">Privacidade: os seus textos ficam guardados na sua conta e só você tem acesso a eles. Quando você usa a IA, o trecho escolhido é enviado ao serviço de IA só para gerar a resposta. Para pedir a exclusão dos seus dados: eneaspr+vidas@gmail.com</div>' : "") +
      (VERSAO ? '<div class="ver">v' + esc(VERSAO) + "</div>" : "") +
      "</form>";
    (document.body || document.documentElement).appendChild(d);
    d.querySelectorAll("[data-modo]").forEach(function (b) { b.onclick = function () { modoForm(b.dataset.modo); }; });
    d.querySelector("form").addEventListener("submit", function (ev) { ev.preventDefault(); if (modoAtual === "criar") criarConta(); else entrar(); });
    setTimeout(function () { var a = document.getElementById(emailSalvo ? "porteiroSenha" : "porteiroEmail"); if (a) a.focus(); }, 60);
  }
  function esconderLogin() { var d = document.getElementById("porteiro"); if (d) d.remove(); }
  var modoAtual = "entrar";
  function modoForm(m) {
    modoAtual = m; var criar = m === "criar";
    document.querySelectorAll("#porteiro [data-modo]").forEach(function (b) { b.classList.toggle("ativa", b.dataset.modo === m); });
    document.getElementById("porteiroNomeCx").hidden = !criar;
    document.getElementById("porteiroSenha2Cx").hidden = !criar;
    document.getElementById("porteiroSenha").autocomplete = criar ? "new-password" : "current-password";
    document.getElementById("porteiroBtn").textContent = criar ? "Criar conta" : "Entrar";
    document.getElementById("porteiroSub").textContent = criar ? "Peça acesso: o Bispo Enéas aprova o seu cadastro" : "Entre com o seu e-mail e senha";
    document.getElementById("porteiroErro").textContent = "";
    setTimeout(function () { var a = document.getElementById(criar ? "porteiroNome" : "porteiroEmail"); if (a) a.focus(); }, 30);
  }
  async function criarConta() {
    var nome = document.getElementById("porteiroNome").value.trim();
    var email = document.getElementById("porteiroEmail").value.trim();
    var senha = document.getElementById("porteiroSenha").value, senha2 = document.getElementById("porteiroSenha2").value;
    var err = document.getElementById("porteiroErro"), btn = document.getElementById("porteiroBtn");
    if (!nome || !email || !senha) { err.textContent = "Preencha nome, e-mail e senha."; return; }
    if (senha.length < 6) { err.textContent = "A senha precisa ter pelo menos 6 caracteres."; return; }
    if (senha !== senha2) { err.textContent = "As duas senhas não são iguais."; return; }
    if (!sb) { err.textContent = "Sem conexão. Tente de novo."; return; }
    btn.disabled = true; btn.textContent = "Criando...";
    var r = await sb.auth.signUp({ email: email, password: senha, options: { data: { nome: nome } } });
    btn.disabled = false; btn.textContent = "Criar conta";
    if (r.error) {
      var m = r.error.message || "";
      err.textContent = /registered|already/i.test(m) ? "Este e-mail já tem conta. Use a aba Entrar." : /password/i.test(m) ? "Senha fraca demais. Use pelo menos 6 caracteres, com letras e números." : "Não foi possível criar a conta. Confira a internet.";
      return;
    }
    try { localStorage.setItem("bispo-email", email); } catch (e) {}
    if (!(r.data && r.data.session)) { // o Supabase pediu confirmação por e-mail
      mostrarAviso("✉️", "Falta confirmar o e-mail", "Enviamos um e-mail para <b>" + esc(email) + "</b>. Abra o link de confirmação e depois volte aqui e toque em Entrar.", [["Já confirmei, entrar", function () { esconderLogin(); mostrarLogin(); }]]);
      return;
    }
    await depoisDoLogin(nome);
  }
  // telas de espera (pedido enviado, conta bloqueada, sem conexão)
  function mostrarAviso(selo, titulo, texto, botoes) {
    esconderLogin();
    var d = document.createElement("div"); d.id = "porteiro";
    d.innerHTML = '<form><div class="selo">' + selo + "</div><h1>" + esc(titulo) + '</h1><div class="espera">' + texto + "</div><div id=\"porteiroBotoes\"></div>" +
      '<div class="erro" id="porteiroErro"></div>' + (VERSAO ? '<div class="ver">' + esc(APP) + " v" + esc(VERSAO) + "</div>" : "") + "</form>";
    (document.body || document.documentElement).appendChild(d);
    d.querySelector("form").addEventListener("submit", function (ev) { ev.preventDefault(); });
    botoes.forEach(function (b, i) { var x = document.createElement("button"); x.type = "button"; x.textContent = b[0]; if (i > 0) x.className = "sec"; x.onclick = b[1]; d.querySelector("#porteiroBotoes").appendChild(x); });
  }
  // confere se a conta está aprovada (Grafo); sem isso, libera direto
  var CHAVE_OK = "porteiro.aprovado." + APROVACAO;
  async function depoisDoLogin(nome) {
    if (!APROVACAO) { esconderLogin(); liberar(); avisarEntrada(); return; }
    var sess = await sb.auth.getSession(); var uid = sess.data && sess.data.session && sess.data.session.user && sess.data.session.user.id;
    var r;
    try { r = await sb.rpc(APROVACAO + "_entrar", { p_nome: nome || null }); } catch (e) { r = { error: e }; }
    if (r && r.error) {
      var m = (r.error.message || "") + " " + (r.error.code || "");
      if (/PGRST202|does not exist|Could not find the function/i.test(m)) { esconderLogin(); liberar(); avisarEntrada({ id: uid, admin: true, semTabela: true }); return; } // SQL ainda não rodado
      var guardado = null; try { guardado = JSON.parse(localStorage.getItem(CHAVE_OK) || "null"); } catch (e) {}
      if (guardado && guardado.id === uid) { esconderLogin(); liberar(); avisarEntrada(guardado); return; } // sem internet, mas já aprovado neste aparelho
      mostrarAviso("📶", "Sem conexão", "Não consegui conferir o seu cadastro agora. Confira a internet e tente de novo.", [["Tentar de novo", function () { depoisDoLogin(nome); }], ["Sair", window.porteiroSair]]);
      return;
    }
    var p = r.data || {};
    if (p.situacao === "aprovado") {
      var perfil = { id: uid, admin: !!p.admin, nome: p.nome || "" };
      try { localStorage.setItem(CHAVE_OK, JSON.stringify(perfil)); } catch (e) {}
      esconderLogin(); liberar(); avisarEntrada(perfil); return;
    }
    try { localStorage.removeItem(CHAVE_OK); } catch (e) {}
    if (p.situacao === "bloqueado") {
      mostrarAviso("🔒", "Acesso suspenso", "O seu acesso ao " + esc(APP) + " está suspenso. Fale com o Bispo Enéas.", [["Sair", window.porteiroSair]]);
      return;
    }
    mostrarAviso("⏳", "Aguardando aprovação", "Olá, <b>" + esc(p.nome || "") + "</b>! O seu pedido de acesso foi enviado ao Bispo Enéas. Assim que ele aprovar, toque em <b>Verificar de novo</b>.",
      [["Verificar de novo", function () { var e = document.getElementById("porteiroErro"); if (e) e.textContent = "Conferindo..."; depoisDoLogin(); }], ["Sair", window.porteiroSair]]);
    var e2 = document.getElementById("porteiroErro"); if (e2 && nome === undefined) e2.textContent = "";
  }
  function avisarEntrada(perfil) {
    window.porteiroPerfil = perfil || null;
    try { window.dispatchEvent(new CustomEvent("porteiro:perfil", { detail: perfil || null })); } catch (e) {}
  }

  async function entrar() {
    var email = document.getElementById("porteiroEmail").value.trim();
    var senha = document.getElementById("porteiroSenha").value;
    var err = document.getElementById("porteiroErro"), btn = document.getElementById("porteiroBtn");
    if (!email || !senha) { err.textContent = "Preencha e-mail e senha."; return; }
    if (!sb) { err.textContent = "Sem conexão. Tente de novo."; return; }
    btn.disabled = true; btn.textContent = "Entrando...";
    var r = await sb.auth.signInWithPassword({ email: email, password: senha });
    btn.disabled = false; btn.textContent = "Entrar";
    if (r.error) { err.textContent = /invalid/i.test(r.error.message || "") ? "E-mail ou senha incorretos." : "Não foi possível entrar. Confira a internet. (" + (r.error.message || r.error.name || "erro") + ")"; return; }
    try { localStorage.setItem("bispo-email", email); } catch (e) {}
    await depoisDoLogin();
    try { window.dispatchEvent(new Event("porteiro:entrou")); } catch (e) {}
  }

  async function token() {
    if (!sb) return null;
    try { var r = await sb.auth.getSession(); return (r.data && r.data.session && r.data.session.access_token) || null; }
    catch (e) { return null; }
  }

  /* ---------- entrega o crachá em toda chamada ao servidor ---------- */
  var fetchOriginal = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    if (!protegido(url)) return fetchOriginal(input, init);
    await prontoLogin;
    var t = await token();
    init = Object.assign({}, init || {});
    var h = new Headers(init.headers || (typeof input !== "string" && input.headers) || {});
    if (t) h.set("Authorization", "Bearer " + t);
    init.headers = h;
    var resp = await fetchOriginal(input, init);
    if (resp.status === 401) {
      try { var j = await resp.clone().json(); if (j && j.login) mostrarLogin(j.error || j.erro || "Entre de novo para continuar."); } catch (e) {}
    }
    return resp;
  };

  /* ---------- sair / atualizar ---------- */
  window.porteiroSair = async function () {
    try { localStorage.removeItem(CHAVE_OK); } catch (e) {}
    try { if (sb) await sb.auth.signOut(); } catch (e) {}
    location.reload();
  };
  window.porteiroAtualizar = async function () {
    try {
      if ("serviceWorker" in navigator) { var regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(function (r) { return r.unregister(); })); }
      if (window.caches) { var ks = await caches.keys(); await Promise.all(ks.map(function (k) { return caches.delete(k); })); }
    } catch (e) {}
    location.replace(location.pathname + "?v=" + Date.now());
  };
  async function verificarVersao() {
    if (!VERSAO) return;
    try {
      var r = await fetchOriginal("index.html?nocache=" + Date.now(), { cache: "no-store" });
      if (!r.ok) return;
      var m = (await r.text()).match(/porteiro\.js[^>]*data-versao="([^"]+)"/);
      if (m && m[1] !== VERSAO && !document.getElementById("porteiro-aviso")) {
        var d = document.createElement("div"); d.id = "porteiro-aviso";
        d.innerHTML = "Nova versão disponível (v" + esc(m[1]) + '). <button type="button">Atualizar agora</button>';
        d.querySelector("button").onclick = window.porteiroAtualizar;
        document.body.appendChild(d);
      }
    } catch (e) {}
  }

  /* ---------- início ---------- */
  function iniciar() {
    if (!window.supabase) { mostrarLogin("Sem conexão. Abra de novo com internet."); return; }
    sb = window.supabase.createClient(SUPA_URL, SUPA_KEY, {
      auth: { storageKey: "bispo-auth", persistSession: true, autoRefreshToken: true }
    });
    sb.auth.getSession().then(function (r) {
      if (r.data && r.data.session) depoisDoLogin(); else mostrarLogin();
    }).catch(function () { mostrarLogin(); });
  }
  var s = document.createElement("script");
  s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
  s.onload = function () { if (document.body) iniciar(); else document.addEventListener("DOMContentLoaded", iniciar); };
  s.onerror = function () { document.addEventListener("DOMContentLoaded", function () { mostrarLogin("Sem conexão. Abra de novo com internet."); }); if (document.body) mostrarLogin("Sem conexão. Abra de novo com internet."); };
  document.head.appendChild(s);

  document.addEventListener("DOMContentLoaded", function () {
    verificarVersao();
    document.addEventListener("visibilitychange", function () { if (!document.hidden) verificarVersao(); });
    setInterval(verificarVersao, 30 * 60 * 1000);
  });
})();
