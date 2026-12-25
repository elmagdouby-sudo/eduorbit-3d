(() => {
  const DEFAULTS = [
    { name: "In-State Public University", tuition_per_year: 11800, housing_books_per_year: 13200, grants_scholarships_per_year: 9500, family_work_per_year: 6500, loan_apr_percent: 5.5, expected_starting_salary: 68000 },
    { name: "Private STEM University (Merit Aid)", tuition_per_year: 54000, housing_books_per_year: 16000, grants_scholarships_per_year: 34000, family_work_per_year: 8000, loan_apr_percent: 6.8, expected_starting_salary: 82000 },
    { name: "Community College -> State Transfer", tuition_per_year: 7600, housing_books_per_year: 9800, grants_scholarships_per_year: 7200, family_work_per_year: 6500, loan_apr_percent: 5.0, expected_starting_salary: 66000 },
  ];

  let activeOffer = { ...DEFAULTS[0] };
  let lastAnalysis = null;
  let usePythonApi = false;

  const fmt = (n) => "$" + Math.round(n).toLocaleString("en-US");

  function monthlyAmortization(principal, annualRate, years) {
    if (principal <= 0 || years <= 0) return 0;
    const n = years * 12, r = annualRate / 12;
    if (r === 0) return principal / n;
    const f = Math.pow(1 + r, n);
    return principal * (r * f) / (f - 1);
  }

  function analyzeLocal(o) {
    const years = 4, repayYears = 10, subRatio = 0.45;
    const stickerAnn = o.tuition_per_year + o.housing_books_per_year;
    const netAnn = Math.max(0, stickerAnn - o.grants_scholarships_per_year);
    const borrowAnn = Math.max(0, netAnn - o.family_work_per_year);
    const apr = Math.max(0, o.loan_apr_percent) / 100;
    let principal = 0, inSchoolInt = 0;
    for (let yr = 1; yr <= years; yr++) {
      const sub = borrowAnn * subRatio;
      const unsub = borrowAnn * (1 - subRatio);
      inSchoolInt += unsub * apr * ((years - yr) + 0.5);
      principal += sub + unsub;
    }
    const balGrad = principal + inSchoolInt;
    const monthly = monthlyAmortization(balGrad, apr, repayYears);
    const totalRepaid = monthly * repayYears * 12;
    const totalInt = Math.max(0, totalRepaid - principal);

    let bal = balGrad, r = apr / 12, accelM = 0, accelTot = 0;
    const accelPay = balGrad > 0 ? monthly + 150 : 0;
    while (bal > 0.01 && accelM < 600) {
      const im = bal * r;
      const pay = Math.min(bal + im, accelPay);
      bal = bal + im - pay;
      accelTot += pay;
      accelM++;
    }
    const pti = (monthly / (o.expected_starting_salary / 12)) * 100;
    const dts = balGrad / Math.max(1, o.expected_starting_salary);
    const lift = Math.max(1, o.expected_starting_salary - 36000);
    const breakeven = Number((((o.family_work_per_year * years) + totalRepaid) / lift).toFixed(1));
    let grade = "D — Dangerously Overleveraged";
    if (balGrad === 0 || (dts <= 0.65 && pti <= 8.0)) grade = "A — Strong Financial Value";
    else if (dts <= 1.0 && pti <= 12.0) grade = "B — Manageable With Budget";
    else if (dts <= 1.4) grade = "C — High Debt Burden";

    return {
      name: o.name,
      sticker_total: stickerAnn * years,
      grants_total: o.grants_scholarships_per_year * years,
      family_work_total: o.family_work_per_year * years,
      net_price_total: netAnn * years,
      principal_borrowed: principal,
      in_school_interest: inSchoolInt,
      balance_at_graduation: balGrad,
      monthly_payment: monthly,
      total_repaid: totalRepaid,
      total_interest_paid: totalInt,
      accelerated_months: accelM,
      accelerated_interest_saved: Math.max(0, totalRepaid - accelTot),
      payment_to_income_pct: Number(pti.toFixed(1)),
      debt_to_salary_ratio: Number(dts.toFixed(2)),
      breakeven_years: breakeven,
      affordability_grade: grade,
    };
  }

  // --- Interactive 3D Orbital Funding Galaxy Canvas ---
  const canvas = document.getElementById("orbitCanvas");
  const ctx = canvas.getContext("2d");
  let rotY = 0.4, rotX = 0.42, dragging = false, lx = 0, ly = 0, angle = 0;

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(r.width * dpr));
    canvas.height = Math.max(1, Math.floor(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function project(x, y, z, w, h) {
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    const cx = Math.cos(rotX), sx = Math.sin(rotX);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const y2 = y * cx - z1 * sx;
    const z2 = y * sx + z1 * cx;
    const scale = 4.6 / (4.6 + z2 + 2.2);
    return { sx: w * 0.5 + x1 * scale * Math.min(w, h) * 0.44, sy: h * 0.5 + y2 * scale * Math.min(w, h) * 0.44, scale, z: z2 };
  }

  function drawOrbitRing(radius, tilt, color, w, h) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      const y = Math.sin(a) * Math.sin(tilt) * radius * 0.35;
      const p = project(x, y, z, w, h);
      if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
    }
    ctx.stroke();
  }

  function drawLoop() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = rect.width, h = rect.height;
    ctx.clearRect(0, 0, w, h);
    if (!dragging) rotY += 0.003;
    angle += 0.012;

    const a = lastAnalysis || analyzeLocal(activeOffer);
    const totalScale = Math.max(25000, a.grants_total + a.family_work_total + a.principal_borrowed + a.total_interest_paid);

    const planets = [
      { label: "Grants", val: a.grants_total, color: "#10b981", r: 0.56, speed: 1.0, tilt: 0.2 },
      { label: "Family/Work", val: a.family_work_total, color: "#22d3ee", r: 0.82, speed: 0.78, tilt: -0.35 },
      { label: "Subsidized", val: a.principal_borrowed * 0.45, color: "#f59e0b", r: 1.08, speed: 0.58, tilt: 0.4 },
      { label: "Unsub + Int.", val: a.principal_borrowed * 0.55 + a.total_interest_paid, color: "#f43f5e", r: 1.34, speed: 0.44, tilt: -0.25 },
    ];

    for (const pl of planets) drawOrbitRing(pl.r, pl.tilt, pl.color + "33", w, h);

    const drawables = [{ isCore: true, ...project(0, 0, 0, w, h), color: "#38bdf8", radius: 34, label: "4-Yr Net", val: a.net_price_total }];
    for (let i = 0; i < planets.length; i++) {
      const pl = planets[i];
      const theta = angle * pl.speed + i * 1.65;
      const x = Math.cos(theta) * pl.r;
      const z = Math.sin(theta) * pl.r;
      const y = Math.sin(theta) * Math.sin(pl.tilt) * pl.r * 0.35;
      const pr = project(x, y, z, w, h);
      const rad = Math.max(11, Math.min(30, 11 + (pl.val / totalScale) * 34));
      drawables.push({ isCore: false, ...pr, color: pl.color, radius: rad, label: pl.label, val: pl.val });
    }

    drawables.sort((u, v) => v.z - u.z);
    for (const d of drawables) {
      const r = d.radius * d.scale;
      const glow = ctx.createRadialGradient(d.sx, d.sy, r * 0.2, d.sx, d.sy, r * 2.2);
      glow.addColorStop(0, d.color + "55");
      glow.addColorStop(1, "transparent");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(d.sx, d.sy, r * 2.2, 0, Math.PI * 2); ctx.fill();

      const body = ctx.createRadialGradient(d.sx - r * 0.3, d.sy - r * 0.3, r * 0.1, d.sx, d.sy, r);
      body.addColorStop(0, "#ffffff");
      body.addColorStop(0.3, d.color);
      body.addColorStop(1, "#071020");
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(d.sx, d.sy, r, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = "#eef4ff";
      ctx.font = `700 ${Math.max(10, Math.round(12 * d.scale))}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(d.label, d.sx, d.sy + r + 15);
      ctx.fillStyle = d.color;
      ctx.font = `700 ${Math.max(9, Math.round(11 * d.scale))}px Consolas, monospace`;
      ctx.fillText(fmt(d.val), d.sx, d.sy + r + 29);
    }
    requestAnimationFrame(drawLoop);
  }

  canvas.addEventListener("pointerdown", (e) => { dragging = true; lx = e.clientX; ly = e.clientY; });
  window.addEventListener("pointerup", () => { dragging = false; });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    rotY += (e.clientX - lx) * 0.008;
    rotX = Math.max(-1.0, Math.min(1.0, rotX + (e.clientY - ly) * 0.008));
    lx = e.clientX; ly = e.clientY;
  });

  function renderUI(a) {
    lastAnalysis = a;
    document.getElementById("kNet").textContent = fmt(a.net_price_total);
    document.getElementById("kDebt").textContent = fmt(a.balance_at_graduation);
    document.getElementById("kDebt").style.color = a.balance_at_graduation > activeOffer.expected_starting_salary ? "var(--rose)" : "var(--cyan)";
    document.getElementById("kMonthly").textContent = `${fmt(a.monthly_payment)}/mo`;
    document.getElementById("kSaved").textContent = fmt(a.accelerated_interest_saved);
    document.getElementById("kRoi").textContent = `${a.breakeven_years} yrs`;

    const gb = document.getElementById("gradeBadge");
    gb.textContent = a.affordability_grade;
    gb.className = "grade-badge g-" + a.affordability_grade[0];

    const tips = document.getElementById("adviceList");
    tips.replaceChildren();
    const advice = [
      `Debt-to-starting-salary ratio is ${a.debt_to_salary_ratio}x (recommended target: under 1.0x) with monthly payments equal to ${a.payment_to_income_pct}% of gross monthly income.`,
      a.accelerated_interest_saved > 0
        ? `Paying just $150/month extra finishes loans in ${(a.accelerated_months / 12).toFixed(1)} years instead of 10 years, saving ${fmt(a.accelerated_interest_saved)} in compound interest.`
        : "Zero student loan debt! Every dollar of post-graduation salary builds net worth immediately.",
      `Unsubsidized loans accrue ${fmt(a.in_school_interest)} in interest while you are still in college—paying interest quarterly during school prevents capitalization.`,
      `Appealing for just $2,500/year more in merit grants reduces 10-year lifetime repayment by roughly ${fmt(2500 * 4 * 1.3)}.`,
    ];
    for (const t of advice) {
      const li = document.createElement("li");
      li.textContent = t;
      tips.appendChild(li);
    }
  }

  function renderComparison() {
    const analyzed = DEFAULTS.map((d) => analyzeLocal(d));
    const sorted = [...analyzed].sort((x, y) => (x.total_repaid + x.family_work_total) - (y.total_repaid + y.family_work_total));
    const bestName = sorted[0].name;
    const maxCost = Math.max(...analyzed.map((x) => x.total_repaid + x.family_work_total), 1);
    const savings = (sorted[sorted.length - 1].total_repaid + sorted[sorted.length - 1].family_work_total) - (sorted[0].total_repaid + sorted[0].family_work_total);
    document.getElementById("cmpSummary").textContent =
      `Best Value: ${bestName} — saves up to ${fmt(savings)} in total lifetime cost vs. highest-debt option.`;

    const grid = document.getElementById("compareGrid");
    grid.replaceChildren();
    for (const item of analyzed) {
      const lifetime = item.total_repaid + item.family_work_total;
      const pct = Math.round((lifetime / maxCost) * 100);
      const card = document.createElement("div");
      card.className = "offer-card" + (item.name === bestName ? " best" : "");
      const h = document.createElement("strong");
      h.textContent = item.name;
      const g = document.createElement("div");
      g.className = "hint";
      g.style.marginTop = "4px";
      g.textContent = `4-Yr Sticker: ${fmt(item.sticker_total)} · True Lifetime Paid: ${fmt(lifetime)}`;
      const track = document.createElement("div");
      track.className = "bar-track";
      const fill = document.createElement("div");
      fill.className = "bar-fill";
      fill.style.width = `${pct}%`;
      fill.style.background = item.name === bestName ? "#10b981" : pct > 80 ? "#f43f5e" : "#22d3ee";
      track.appendChild(fill);
      const foot = document.createElement("div");
      foot.className = "hint";
      foot.textContent = `Debt at Grad: ${fmt(item.balance_at_graduation)} · ${fmt(item.monthly_payment)}/mo · ROI: ${item.breakeven_years} yrs`;
      card.append(h, g, track, foot);
      grid.appendChild(card);
    }
  }

  async function syncFromSliders() {
    activeOffer.tuition_per_year = Number(document.getElementById("sTuition").value);
    activeOffer.housing_books_per_year = Number(document.getElementById("sHousing").value);
    activeOffer.grants_scholarships_per_year = Number(document.getElementById("sGrants").value);
    activeOffer.family_work_per_year = Number(document.getElementById("sFamily").value);
    activeOffer.loan_apr_percent = Number(document.getElementById("sApr").value);
    activeOffer.expected_starting_salary = Number(document.getElementById("sSalary").value);

    document.getElementById("vTuition").textContent = fmt(activeOffer.tuition_per_year);
    document.getElementById("vHousing").textContent = fmt(activeOffer.housing_books_per_year);
    document.getElementById("vGrants").textContent = fmt(activeOffer.grants_scholarships_per_year);
    document.getElementById("vFamily").textContent = fmt(activeOffer.family_work_per_year);
    document.getElementById("vApr").textContent = `${activeOffer.loan_apr_percent.toFixed(1)}%`;
    document.getElementById("vSalary").textContent = fmt(activeOffer.expected_starting_salary);

    if (usePythonApi) {
      try {
        const r = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(activeOffer),
        });
        if (r.ok) { renderUI(await r.json()); return; }
      } catch {}
    }
    renderUI(analyzeLocal(activeOffer));
  }

  function applyPreset(idx) {
    activeOffer = { ...DEFAULTS[idx] };
    document.getElementById("sTuition").value = activeOffer.tuition_per_year;
    document.getElementById("sHousing").value = activeOffer.housing_books_per_year;
    document.getElementById("sGrants").value = activeOffer.grants_scholarships_per_year;
    document.getElementById("sFamily").value = activeOffer.family_work_per_year;
    document.getElementById("sApr").value = activeOffer.loan_apr_percent;
    document.getElementById("sSalary").value = activeOffer.expected_starting_salary;
    syncFromSliders();
  }

  document.querySelectorAll("#offerPresets .chip").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#offerPresets .chip").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      applyPreset(Number(b.dataset.idx));
    });
  });
  ["sTuition", "sHousing", "sGrants", "sFamily", "sApr", "sSalary"].forEach((id) => {
    document.getElementById(id).addEventListener("input", syncFromSliders);
  });
  window.addEventListener("resize", resize);

  (async function init() {
    resize();
    drawLoop();
    try {
      const r = await fetch("/api/health", { cache: "no-store" });
      if (r.ok) {
        usePythonApi = true;
        document.getElementById("rtLabel").textContent = "Python 3.12 Engine · Connected";
      } else throw new Error();
    } catch {
      document.getElementById("rtLabel").textContent = "Browser Runtime · Standalone 3D Mode";
      document.getElementById("rtDot").style.background = "var(--cyan)";
    }
    renderComparison();
    applyPreset(0);
  })();
})();
