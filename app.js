(() => {
  const { TYPES, QUESTIONS, score, phone } = QUIZ, C = window.QUIZ_CONFIG || {};
  const app = document.getElementById("app");
  const COLORS = ["#B54E33", "#00696B", "#EDBF5E", "#64703F", "#D98795", "#3F6F7A", "#C98A3C", "#20403E"];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // حافظه‌ی مرورگر ممکن است بسته باشد؛ سایت بدون آن هم کار می‌کند.
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  let answers = store.get("quiz-answers", []);
  if (!Array.isArray(answers) || answers.some(a => !TYPES.some(t => t.id === a))) answers = [];
  let covers = null, busy = false;
  document.getElementById("test").hidden = !!C.SHEET_URL;

  function show(html) {
    app.innerHTML = html; busy = false; scrollTo(0, 0);
    const h = app.querySelector("[tabindex='-1']"); if (h) h.focus({ preventScroll: true });
  }
  const shelf = n => `<div class="shelf" role="img" aria-label="سؤال ${(n + 1).toLocaleString("fa")} از ۸">${QUESTIONS.map((_, i) =>
    `<i class="${i < n ? "on" : ""}" style="height:${[30, 36, 26, 33, 28, 36, 31, 34][i]}px;${i < n ? "background:" + COLORS[i] : ""}"></i>`).join("")}</div>`;

  function start() {
    show(`<section class="start"><h1 tabindex="-1">تو کدام استایل کتاب‌خوانی؟</h1>
      <p>هشت سؤال کوتاه، هفت استایل، و چند کتاب که به تو می‌خورد. جواب درست و غلط ندارد؛ نزدیک‌ترین گزینه را بزن.</p>
      <button class="go">شروع کنیم</button>
      <img class="hero" src="img/hero.jpg" width="941" height="1040" alt="کتاب اردیبهشت"></section>`);
    app.querySelector(".go").onclick = () => { answers = []; covers = null; question(0); };
  }

  function question(n) {
    const Q = QUESTIONS[n];
    if (Q.covers && !covers) { // ترتیب تصادفی، تا اولین کتاب همیشه یکی نباشد
      covers = [...TYPES];
      for (let i = 6; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [covers[i], covers[j]] = [covers[j], covers[i]]; }
    }
    show(`<div class="top">${shelf(n)}<button class="back">${n ? "سؤال قبلی" : "برگشت"}</button></div><h2 tabindex="-1">${Q.q}</h2>` + (Q.covers
      ? `<div class="covers">${covers.map(t => `<button class="cover" data-t="${t.id}" style="background-image:url(img/${t.id}-cover.jpg);--c:${BG[t.id]}"><span>${t.cover}</span></button>`).join("")}</div>`
      : `<div class="spines">${Q.a.map(([x, t]) => `<button class="spine" data-t="${t}">${x}</button>`).join("")}<div class="ground"></div></div>`));
    app.querySelector(".back").onclick = () => n ? question(n - 1) : start();
    app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
      if (busy) return; busy = true;
      b.classList.add("picked");
      answers = answers.slice(0, n).concat(b.dataset.t); store.set("quiz-answers", answers);
      setTimeout(() => n < 7 ? question(n + 1) : form(), 240);
    });
  }
  const BG = { dreamer: "#A8485A", adventurer: "#B54E33", philosopher: "#8A6420", timetraveler: "#00696B", builder: "#64703F", empath: "#9A4A5C", explorer: "#2F5F6A" };

  function form() {
    show(`<div class="top">${shelf(8)}<button class="back">سؤال قبلی</button></div>
      <h2 tabindex="-1">نتیجه‌ات آماده است</h2>
      <p>برای دیدن استایلت${C.DISCOUNT_CODE ? ` و گرفتن کد تخفیف ${esc(C.DISCOUNT_PERCENT)} درصدی` : ""}، اسم و شماره‌ات را بنویس.</p>
      <form novalidate>
        <label>نام و نام خانوادگی<input type="text" name="name" autocomplete="name" maxlength="80" aria-describedby="e1"><span class="err" id="e1" role="alert"></span></label>
        <label>شماره‌ی موبایل<input type="tel" name="phone" autocomplete="tel" inputmode="tel" maxlength="20" placeholder="۰۹۱۲۳۴۵۶۷۸۹" aria-describedby="e2"><span class="err" id="e2" role="alert"></span></label>
        <label class="tick"><input type="checkbox" name="sms"><span>دوست دارم خبر کتاب‌ها و تخفیف‌ها برایم پیامک شود. (اختیاری)</span></label>
        <button class="go wide">استایلم را نشان بده</button>
        <p class="small">اسم، شماره و جواب‌هایت برای ما ثبت می‌شود. این پرسش‌نامه با الهام از مقیاس‌های معتبر روان‌شناسی و برای پیشنهاد کتاب نوشته شده است. تشخیص روان‌شناختی نیست.</p>
      </form>`);
    app.querySelector(".back").onclick = () => question(7);
    const f = app.querySelector("form"), el = f.elements;
    const err = (i, id, m) => { document.getElementById(id).textContent = m; i.setAttribute("aria-invalid", !!m); };
    f.onsubmit = async e => {
      e.preventDefault(); if (busy) return;
      const name = el.name.value.trim(), tel = phone(el.phone.value);
      err(el.name, "e1", name.length < 2 ? "اسمت را بنویس." : "");
      err(el.phone, "e2", tel ? "" : "شماره باید ۱۱ رقم باشد و با ۰۹ شروع شود.");
      if (name.length < 2) return el.name.focus();
      if (!tel) return el.phone.focus();
      busy = true;
      const b = f.querySelector(".go"); b.disabled = true; b.textContent = "یک لحظه…";
      const t = score(answers);
      if (C.SHEET_URL) {
        const q = store.get("quiz-queue", []);
        const lead = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), name, phone: tel, sms: el.sms.checked, type: t.name, answers: answers.map(a => TYPES.find(x => x.id === a).name) };
        q.push(lead); store.set("quiz-queue", q);
        // اگر شبکه کند بود، آدم را پشت در نگه نمی‌داریم؛ ارسال در پس‌زمینه ادامه دارد.
        await Promise.race([deliver(lead), new Promise(r => setTimeout(r, 7000))]);
      }
      store.set("quiz-done", t.id); store.set("quiz-name", name);
      result(t, name);
    };
  }

  // هر ردیف تا وقتی گوگل‌شیت تأییدش نکند در صف می‌ماند. شناسه جلوی ثبت تکراری را می‌گیرد.
  async function deliver(lead, tries = 3) {
    for (let i = 0; i < tries; i++) {
      try {
        const r = await fetch(C.SHEET_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(lead) });
        if ((await r.json()).ok) { store.set("quiz-queue", store.get("quiz-queue", []).filter(x => x.id !== lead.id)); return true; }
      } catch {}
      await new Promise(r => setTimeout(r, 1500 * (i + 1)));
    }
    return false;
  }
  let flushing = false;
  async function flush() {
    if (!C.SHEET_URL || flushing) return; flushing = true;
    for (const x of store.get("quiz-queue", [])) await deliver(x, 1);
    flushing = false;
  }

  // اسم را روی عکس می‌نویسد. همه‌چیز داخل گوشی خود آدم انجام می‌شود.
  async function personal(t, name) {
    const img = new Image();
    await Promise.all([new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = `img/${t.id}-named.jpg?v=5`; }), document.fonts.load("800 50px Estedad", "استایل")]);
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
    const x = c.getContext("2d"); x.drawImage(img, 0, 0, 1080, 1920);
    x.direction = "rtl"; x.textAlign = "right"; x.fillStyle = "#B54E33";
    const chars = [...name];
    let size = 52, line = `استایل کتاب‌خوانی \u2068${name}\u2069 عزیز`;
    const fits = () => { x.font = `800 ${size}px Estedad, Tahoma, sans-serif`; return x.measureText(line).width <= 920; };
    while (!fits() && size > 30) size -= 2;
    while (!fits() && chars.length > 1) { chars.pop(); line = `استایل کتاب‌خوانی \u2068${chars.join("").trim()}…\u2069 عزیز`; }
    x.fillText(line, 1000, 1282);
    return c;
  }

  async function result(t, name) {
    name = typeof name === "string" ? name.replace(/\s+/g, " ").trim() : "";
    let src = `img/${t.id}.jpg?v=5`, link = src;
    if (name && !app.firstChild) show(`<p>یک لحظه…</p>`);
    if (name) try { // اگر مرورگر نتوانست، همان عکس بدون اسم نشان داده می‌شود
      const c = await Promise.race([personal(t, name), new Promise((_, no) => setTimeout(no, 9000))]);
      src = c.toDataURL("image/jpeg", .88);
      link = URL.createObjectURL(await new Promise(ok => c.toBlob(ok, "image/jpeg", .88)));
    } catch { src = link = `img/${t.id}.jpg?v=5`; }
    show(`<section class="result" style="--c:${BG[t.id]}">
      ${name ? `<h2 class="hello" tabindex="-1"><bdi>${esc(name)}</bdi> عزیز، این استایل توست</h2>` : ""}
      <img src="${src}" width="1080" height="1920" ${name ? "" : 'tabindex="-1" '}alt="استایل کتاب‌خوانی ${name ? esc(name) : "تو"}: ${t.name}. ${t.text}">
      <button class="go wide" id="share" hidden>عکس را بفرست یا استوری کن</button>
      <a class="go wide alt" href="${link}" download="${t.id}.jpg">ذخیره‌ی عکس</a>
      <p class="small">اگر ذخیره نشد، انگشتت را روی عکس نگه دار.</p>
      ${C.DISCOUNT_CODE ? `<h2>کد تخفیف ${esc(C.DISCOUNT_PERCENT)} درصدی تو</h2><span class="code">${esc(C.DISCOUNT_CODE)}</span>` : ""}
      <h2>با این‌ها شروع کن</h2><p>قفسه‌ی تو: ${t.shelf}</p>
      <ul>${t.books.map(([b, a]) => `<li><b>${b}</b>${a === "سعدی" ? "" : `<span>${a}</span>`}</li>`).join("")}</ul>
      ${C.INSTAGRAM ? `<h2>ما را دنبال کن</h2><a class="insta" href="https://www.instagram.com/${encodeURIComponent(C.INSTAGRAM)}/" target="_blank" rel="noopener"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5.8"/><circle cx="12" cy="12" r="4.7"/><circle cx="17.6" cy="6.4" r="1.25" fill="currentColor" stroke="none"/></svg>@${esc(C.INSTAGRAM)}</a>` : ""}
      </section><button class="back again">از اول جواب می‌دهم</button>`);
    app.querySelector(".again").onclick = () => { answers = []; store.set("quiz-answers", []); store.set("quiz-done", null); store.set("quiz-name", null); start(); };
    fetch(link).then(r => r.blob()).then(b => {
      const file = new File([b], `${t.id}.jpg`, { type: "image/jpeg" }), s = document.getElementById("share");
      if (!s || !navigator.canShare || !navigator.canShare({ files: [file] })) return;
      s.hidden = false; s.onclick = () => navigator.share({ files: [file] }).catch(() => {});
    }).catch(() => {});
  }

  addEventListener("online", flush); flush();
  const done = TYPES.find(t => t.id === store.get("quiz-done", null));
  done ? result(done, store.get("quiz-name", "")) : answers.length && answers.length < 8 ? question(answers.length) : answers.length === 8 ? form() : start();
})();
