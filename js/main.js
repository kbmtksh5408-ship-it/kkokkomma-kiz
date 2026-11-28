(function () {
  // ---------- 모바일 메뉴 ----------
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });

  // ---------- 맨 위로 버튼 ----------
  const toTop = document.querySelector(".to-top");
  window.addEventListener("scroll", () => {
    toTop.classList.toggle("show", window.scrollY > 600);
  }, { passive: true });

  // ---------- 식단표 ----------
  const M = window.MENU;
  if (!M) return;
  document.getElementById("menu-title").textContent = M.title;

  const CIRCLED_START = 0x2460; // ①
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // "소고기미역국⑤⑥⑯" → { name: "소고기미역국", nums: [5,6,16] }
  function parseItem(raw) {
    const nums = [];
    let name = "";
    for (const ch of raw) {
      const code = ch.codePointAt(0);
      if (code >= CIRCLED_START && code < CIRCLED_START + 20) nums.push(code - CIRCLED_START + 1);
      else name += ch;
    }
    return { name: name.trim(), nums };
  }

  // 쉼표로 나뉜 항목, 그 안의 "*"(곁들임)도 따로 표시
  function renderMeal(text, filter) {
    if (!text || text === "-") return '<span class="none">없음</span>';
    const items = text.split(/,\s*/).flatMap((part) => part.split("*"));
    return "<ul>" + items.map((raw) => {
      const { name, nums } = parseItem(raw);
      const hit = filter && nums.includes(filter);
      const sup = nums.length ? `<sup>${nums.join("·")}</sup>` : "";
      return `<li${hit ? ' class="hit"' : ""}>${esc(name)}${sup}</li>`;
    }).join("") + "</ul>";
  }

  // 주차 나누기: 월요일(또는 첫날)마다 새 주
  const weeks = [];
  M.days.forEach((day) => {
    const isMon = day.d.includes("(월)");
    if (!weeks.length || isMon) weeks.push([]);
    weeks[weeks.length - 1].push(day);
  });

  const tabs = document.querySelector(".week-tabs");
  const grid = document.getElementById("menu-grid");
  const filterSel = document.getElementById("allergen-filter");
  const legend = document.getElementById("allergy-list");

  M.allergens.forEach((a, i) => {
    const mark = String.fromCodePoint(CIRCLED_START + i);
    filterSel.insertAdjacentHTML("beforeend", `<option value="${i + 1}">${mark} ${a}</option>`);
    legend.insertAdjacentHTML("beforeend", `<li>${i + 1}. ${a}</li>`);
  });

  const BIRTHDAY = "birthday";
  const tabDefs = weeks.map((w, i) => ({
    id: i,
    label: `${i + 1}주차`,
    sub: `${w[0].d.split("(")[0]}~${w[w.length - 1].d.split("(")[0]}`,
  }));
  if (M.birthday) tabDefs.push({ id: BIRTHDAY, label: "🎂 생일 식단", sub: "" });

  // 오늘이 포함된 주를 기본 선택 (없으면 1주차)
  function defaultWeek() {
    const now = new Date();
    const md = `${now.getMonth() + 1}/${now.getDate()}`;
    const idx = weeks.findIndex((w) => w.some((d) => d.d.startsWith(md + "(")));
    return idx >= 0 ? idx : 0;
  }
  let current = defaultWeek();

  function cardHTML(day, filter, opts = {}) {
    if (day.holiday) {
      return `<article class="day-card holiday"><header><span class="date">${esc(day.d)}</span></header><p>${esc(day.holiday)}</p></article>`;
    }
    const sat = day.d && day.d.includes("(토)") ? " sat" : "";
    const tag = opts.bday
      ? '<span class="special bday">생일 축하해요</span>'
      : day.tag ? `<span class="special">${esc(day.tag)}</span>` : "";
    return `
      <article class="day-card">
        <header><span class="date${sat}">${esc(opts.title || day.d)}</span>${tag}</header>
        <div class="meal"><b>오전 간식</b>${renderMeal(day.am, filter)}</div>
        <div class="meal"><b>점심</b>${renderMeal(day.lunch, filter)}</div>
        <div class="meal"><b>오후 간식</b>${renderMeal(day.pm, filter)}</div>
        <div class="kcal">${esc(day.kcal || "")} kcal/g</div>
      </article>`;
  }

  function render() {
    const filter = Number(filterSel.value) || 0;
    tabs.innerHTML = tabDefs.map((t) => `
      <button role="tab" aria-selected="${t.id === current}" data-id="${t.id}">
        ${t.label}${t.sub ? ` <small>${t.sub}</small>` : ""}
      </button>`).join("");
    grid.innerHTML = current === BIRTHDAY
      ? cardHTML(M.birthday, filter, { bday: true, title: "생일 식단" })
      : weeks[current].map((d) => cardHTML(d, filter)).join("");
  }

  tabs.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    current = btn.dataset.id === BIRTHDAY ? BIRTHDAY : Number(btn.dataset.id);
    render();
  });
  filterSel.addEventListener("change", render);
  render();

  // ---------- 상담 신청 폼 (서버 연결 전: 화면 확인만) ----------
  const form = document.getElementById("contact-form");
  const msg = document.getElementById("form-msg");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      msg.className = "form-msg err";
      msg.textContent = "필수 항목(성함·연락처·생년월·동의)을 확인해 주세요.";
      return;
    }
    msg.className = "form-msg ok";
    msg.textContent = "신청이 접수되었어요. 곧 연락드릴게요! (현재는 미리보기 — 실제 전송은 아직 연결되지 않았습니다)";
    form.reset();
  });
})();
