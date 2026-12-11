// Mi Jubilación — funciones compartidas entre la página de mamá y el panel de carga.
(function (g) {
  "use strict";

  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
    "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

  const fmt = n => "$ " + Math.round(n || 0).toLocaleString("es-AR");
  const dice = n => Math.round(n || 0).toLocaleString("es-AR") + " pesos";
  const fecha = iso => new Date(iso + "T12:00:00");
  const fechaLarga = iso => { const d = fecha(iso); return `${d.getDate()} de ${MESES[d.getMonth()]}`; };
  const diaVto = iso => { const d = fecha(iso); return `${DIAS[d.getDay()]} ${d.getDate()}`; };
  const esc = s => String(s ?? "").replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nombreMes = clave => {
    const [a, m] = clave.split("-").map(Number);
    const t = MESES[m - 1];
    return t[0].toUpperCase() + t.slice(1) + " " + a;
  };

  function calcular(d) {
    const nx = d.naranjax;
    const falta = nx.pagada ? 0 : Math.max(0, nx.tarjeta - nx.cuenta);
    const queda = nx.pagada ? nx.cuenta : (falta > 0 ? 0 : nx.cuenta - nx.tarjeta);
    return { falta, queda, noAlcanza: falta > d.bpn.disponible };
  }

  const ICONO_VOZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';

  // Pantalla de mamá. nav = { pasado, anterior, siguiente }
  function htmlMama(d, nav) {
    nav = nav || {};
    const nx = d.naranjax;
    const { falta, queda, noAlcanza } = calcular(d);

    let estNx;
    if (nx.pagada) estNx = `<div class="estado ok">✓ La tarjeta de este mes ya está pagada</div>`;
    else if (falta > 0) estNx = `<div class="estado falta">Tenés que depositar en Naranja X<span class="grande">${fmt(falta)}</span>antes del ${diaVto(nx.vence)}${noAlcanza ? "<br>Con lo del banco no te alcanza. Avisale a Mauro." : ""}</div>`;
    else estNx = `<div class="estado ok">✓ Ya tenés la plata para pagar la tarjeta</div>`;

    const quedaHtml = queda > 0
      ? `<div class="dato"><p class="t">${nx.pagada ? "Te queda disponible en Naranja X" : "Después de pagar la tarjeta te queda"}</p><p class="n naranja">${fmt(queda)}</p></div>`
      : "";

    const detalle = (nx.detalle || []).filter(g => g.importe > 0);
    const det = detalle.length
      ? `<details class="detalle"><summary>Qué se paga con la tarjeta</summary>${detalle.map(g => `<div class="fila"><span>${esc(g.concepto) || "(sin nombre)"}</span><span class="v">${fmt(g.importe)}</span></div>`).join("")}</details>`
      : "";

    return `
    <div class="m-top"><p class="app">Mi Jubilación</p><p class="mes">${nombreMes(d.mes)}</p></div>
    ${nav.pasado ? `<div class="aviso"><strong>Estás mirando un mes que ya pasó.</strong><button type="button" data-ir="hoy">Volver al mes de hoy</button></div>` : ""}
    <button type="button" class="btn-voz" data-voz>${ICONO_VOZ}<span>Escuchar</span></button>

    <section class="tarjeta bpn"><div class="cab">Banco BPN</div><div class="cuerpo">
      <div class="dato chico"><p class="t">Te depositaron de jubilación</p><p class="n">${fmt(d.bpn.jubilacion)}</p></div>
      ${d.bpn.aguinaldo > 0 ? `<div class="dato chico"><p class="t">Te depositaron de aguinaldo</p><p class="n">${fmt(d.bpn.aguinaldo)}</p></div>` : ""}
      <div class="dato"><p class="t">Podés sacar del cajero</p><p class="n azul">${fmt(d.bpn.disponible)}</p></div>
    </div></section>

    <section class="tarjeta nx"><div class="cab">Naranja X</div><div class="cuerpo">
      <div class="dato chico"><p class="t">Tarjeta de este mes${nx.pagada ? "" : " · se paga el " + diaVto(nx.vence)}</p><p class="n">${fmt(nx.tarjeta)}</p></div>
      ${nx.pagada ? "" : `<div class="dato chico"><p class="t">Tenés en Naranja X</p><p class="n">${fmt(nx.cuenta)}</p></div>`}
      ${nx.otro_ingreso > 0 ? `<div class="dato chico"><p class="t">Te entró del alquiler</p><p class="n">${fmt(nx.otro_ingreso)}</p></div>` : ""}
      ${estNx}${quedaHtml}${det}
    </div></section>

    <p class="pie">Números del ${fechaLarga(d.tomado)}, cargados por Mauro</p>
    <div class="nav-mes">
      <button type="button" data-ir="anterior" ${nav.anterior ? "" : "disabled"}>◀ Mes anterior</button>
      <button type="button" data-ir="siguiente" ${nav.siguiente ? "" : "disabled"}>Mes siguiente ▶</button>
    </div>`;
  }

  function textoVoz(d) {
    const nx = d.naranjax;
    const { falta, queda, noAlcanza } = calcular(d);
    const [, m] = d.mes.split("-").map(Number);
    let t = `Hola mamá. Esto es ${MESES[m - 1]}. `;
    t += `En el banco te depositaron ${dice(d.bpn.jubilacion)} de jubilación`;
    t += d.bpn.aguinaldo > 0 ? `, y ${dice(d.bpn.aguinaldo)} de aguinaldo. ` : `. `;
    t += `Para sacar del cajero tenés ${dice(d.bpn.disponible)}. `;
    if (nx.pagada) {
      t += `La tarjeta Naranja de este mes fue de ${dice(nx.tarjeta)}, y ya está pagada. `;
      if (queda > 0) t += `En Naranja te quedan ${dice(queda)} disponibles. `;
    } else {
      t += `La tarjeta Naranja es de ${dice(nx.tarjeta)} y se paga el ${diaVto(nx.vence)}. `;
      if (falta > 0) {
        t += `En Naranja tenés ${dice(nx.cuenta)}. Tenés que depositar ${dice(falta)} antes del ${diaVto(nx.vence)}. `;
        if (noAlcanza) t += `Con lo del banco no te alcanza. Avisale a Mauro. `;
      } else {
        t += `En Naranja tenés ${dice(nx.cuenta)}, así que ya tenés la plata para pagarla. `;
        if (queda > 0) t += `Después de pagar te quedan ${dice(queda)} disponibles en Naranja. `;
      }
    }
    if (nx.otro_ingreso > 0) t += `En Naranja también te entraron ${dice(nx.otro_ingreso)} del alquiler. `;
    return t + `Estos números son del ${fechaLarga(d.tomado)}.`;
  }

  // Voz: un toque habla, otro toque mientras habla la corta.
  function hablar(texto) {
    if (!("speechSynthesis" in g)) return false;
    const s = g.speechSynthesis;
    if (s.speaking) { s.cancel(); return true; }
    const u = new g.SpeechSynthesisUtterance(texto);
    u.lang = "es-AR";
    u.rate = 0.85;
    const vs = s.getVoices();
    const v = vs.find(v => v.lang === "es-AR") || vs.find(v => /^es[-_](US|419|MX)/.test(v.lang)) || vs.find(v => v.lang.startsWith("es"));
    if (v) u.voice = v;
    s.speak(u);
    return true;
  }
  if ("speechSynthesis" in g) g.speechSynthesis.getVoices();

  // ---------- Cifrado (AES-GCM 256). La clave viaja sólo en el # del link. ----------
  const b64 = {
    a: u8 => { let s = ""; for (const b of u8) s += String.fromCharCode(b); return g.btoa(s); },
    de: s => Uint8Array.from(g.atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)),
  };
  const aUrl = u8 => b64.a(u8).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  function nuevaClave() { return aUrl(g.crypto.getRandomValues(new Uint8Array(32))); }

  async function importar(k) {
    const raw = b64.de(k);
    if (raw.length !== 32) throw new Error("clave inválida");
    return g.crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  }

  async function cifrar(obj, k) {
    const iv = g.crypto.getRandomValues(new Uint8Array(12));
    const ct = await g.crypto.subtle.encrypt({ name: "AES-GCM", iv }, await importar(k),
      new TextEncoder().encode(JSON.stringify(obj)));
    return JSON.stringify({ v: 1, iv: b64.a(iv), datos: b64.a(new Uint8Array(ct)) });
  }

  async function descifrar(txt, k) {
    const e = JSON.parse(txt);
    const pt = await g.crypto.subtle.decrypt({ name: "AES-GCM", iv: b64.de(e.iv) }, await importar(k), b64.de(e.datos));
    return JSON.parse(new TextDecoder().decode(pt));
  }

  function claveDelLink() {
    if (!g.location || !g.location.hash) return null;
    return new URLSearchParams(g.location.hash.slice(1)).get("k");
  }

  g.MJ = { MESES, fmt, esc, nombreMes, fechaLarga, diaVto, calcular, htmlMama, textoVoz, hablar,
    nuevaClave, cifrar, descifrar, claveDelLink };
})(globalThis);
