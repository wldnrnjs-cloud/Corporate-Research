(function () {
  "use strict";

  const ROWS = [
    { key: "revenue", label: "매출액", section: "손익계산서" },
    { key: "opIncome", label: "영업이익", section: "손익계산서" },
    { key: "netIncome", label: "당기순이익", section: "손익계산서" },
    { key: "totalAssets", label: "자산총계", section: "대차대조표" },
    { key: "totalLiabilities", label: "부채총계", section: "대차대조표" },
    { key: "totalEquity", label: "자본총계", section: "대차대조표" },
    { key: "currentAssets", label: "유동자산", section: "대차대조표" },
    { key: "currentLiab", label: "유동부채", section: "대차대조표" },
    { key: "cfo", label: "영업활동 현금흐름", section: "현금흐름표" },
    { key: "cfi", label: "투자활동 현금흐름", section: "현금흐름표" },
    { key: "cff", label: "재무활동 현금흐름", section: "현금흐름표" },
  ];

  const els = {
    wrap: document.getElementById("inputTableWrap"),
    yearCount: document.getElementById("yearCount"),
    unitScale: document.getElementById("unitScale"),
    companyName: document.getElementById("companyName"),
    stockCode: document.getElementById("stockCode"),
    stockPrice: document.getElementById("stockPrice"),
    sharesOutstanding: document.getElementById("sharesOutstanding"),
    interestBearingDebt: document.getElementById("interestBearingDebt"),
    cashAndEquiv: document.getElementById("cashAndEquiv"),
    depreciation: document.getElementById("depreciation"),
    incomeMetrics: document.getElementById("incomeMetrics"),
    balanceMetrics: document.getElementById("balanceMetrics"),
    cashflowPattern: document.getElementById("cashflowPattern"),
    valuationMetrics: document.getElementById("valuationMetrics"),
    investmentThesis: document.getElementById("investmentThesis"),
  };

  let yearLabels = [];

  function num(v) {
    if (v === "" || v === null || v === undefined) return null;
    const n = typeof v === "number" ? v : parseFloat(String(v).replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }

  function fmtPct(x, digits = 1) {
    if (x === null || !Number.isFinite(x)) return "—";
    return `${x.toFixed(digits)}%`;
  }

  function fmtNum(x, digits = 1) {
    if (x === null || !Number.isFinite(x)) return "—";
    if (Math.abs(x) >= 1e6) return x.toLocaleString("ko-KR", { maximumFractionDigits: 0 });
    return x.toLocaleString("ko-KR", { maximumFractionDigits: digits });
  }

  function fmtRatio(x, digits = 2) {
    if (x === null || !Number.isFinite(x)) return "—";
    return x.toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  function defaultYears(count) {
    const y = new Date().getFullYear();
    return Array.from({ length: count }, (_, i) => String(y - (count - 1 - i)));
  }

  function buildTable() {
    const count = parseInt(els.yearCount.value, 10) || 4;
    const prev = readTableValues();
    yearLabels = prev.years.length === count ? prev.years : defaultYears(count);

    const sections = [...new Set(ROWS.map((r) => r.section))];
    let html = "<table class='data-table'><thead><tr><th scope='col'>항목</th>";
    for (let c = 0; c < count; c++) {
      html += `<th scope='col'><input type='text' class='year-head' data-col='${c}' value='${escapeAttr(yearLabels[c] || "")}' aria-label='연도 ${c + 1}' /></th>`;
    }
    html += "</tr></thead><tbody>";

    for (const sec of sections) {
      html += `<tr class='section-row'><th colspan='${count + 1}' scope='colgroup'>${sec}</th></tr>`;
      for (const row of ROWS.filter((r) => r.section === sec)) {
        html += `<tr><td>${row.label}</td>`;
        for (let c = 0; c < count; c++) {
          const v = prev.cells[row.key] && prev.cells[row.key][c] !== undefined ? prev.cells[row.key][c] : "";
          html += `<td><input type='text' inputmode='decimal' data-key='${row.key}' data-col='${c}' value='${escapeAttr(v === 0 ? "0" : v === "" || v == null ? "" : String(v))}' /></td>`;
        }
        html += "</tr>";
      }
    }
    html += "</tbody></table>";
    els.wrap.innerHTML = html;

    els.wrap.querySelectorAll("input").forEach((inp) => {
      inp.addEventListener("input", () => scheduleRecalc());
      inp.addEventListener("change", () => scheduleRecalc());
    });
  }

  function escapeAttr(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;");
  }

  function readTableValues() {
    const heads = els.wrap.querySelectorAll(".year-head");
    const years = Array.from(heads).map((h) => h.value.trim());
    const count = years.length || parseInt(els.yearCount.value, 10) || 4;
    const cells = {};
    for (const row of ROWS) {
      cells[row.key] = [];
      for (let c = 0; c < count; c++) {
        const inp = els.wrap.querySelector(`input[data-key='${row.key}'][data-col='${c}']`);
        cells[row.key][c] = inp ? inp.value.trim() : "";
      }
    }
    return { years, cells, count };
  }

  function getColumnData() {
    const scale = num(els.unitScale.value) || 1;
    const { years, cells, count } = readTableValues();
    const cols = [];
    for (let c = 0; c < count; c++) {
      const raw = {};
      for (const row of ROWS) {
        const n = num(cells[row.key][c]);
        raw[row.key] = n === null ? null : n * scale;
      }
      cols.push({ year: years[c] || `Y${c + 1}`, ...raw });
    }
    return cols;
  }

  let recalcTimer;
  function scheduleRecalc() {
    clearTimeout(recalcTimer);
    recalcTimer = setTimeout(recalc, 50);
  }

  function recalc() {
    const cols = getColumnData();
    const last = cols.length ? cols[cols.length - 1] : null;
    const prev = cols.length > 1 ? cols[cols.length - 2] : null;

    renderIncomeMetrics(cols);
    renderBalanceMetrics(cols);
    renderCashflowPattern(last, prev);
    renderValuationMetrics(last);
    renderInvestmentThesis(cols, last, prev);
  }

  function growth(cur, prior) {
    if (cur === null || prior === null || prior === 0) return null;
    return ((cur - prior) / Math.abs(prior)) * 100;
  }

  function renderIncomeMetrics(cols) {
    if (!cols.length) {
      els.incomeMetrics.innerHTML = "";
      return;
    }
    const parts = [];
    const last = cols[cols.length - 1];
    const opMargin = last.revenue && last.revenue !== 0 && last.opIncome !== null ? (last.opIncome / last.revenue) * 100 : null;
    const netMargin = last.revenue && last.revenue !== 0 && last.netIncome !== null ? (last.netIncome / last.revenue) * 100 : null;

    let growthStr = "";
    for (let i = 1; i < cols.length; i++) {
      const g = growth(cols[i].revenue, cols[i - 1].revenue);
      const tag =
        g === null ? "neutral" : g >= 0 ? "up" : "down";
      const gText = g === null ? "—" : `${g >= 0 ? "+" : ""}${g.toFixed(1)}%`;
      growthStr += `<li><span class="tag tag-${tag}">${cols[i].year}</span> 매출 성장률(YoY): <strong>${gText}</strong></li>`;
    }

    parts.push({
      title: "최근 연도 마진",
      value: `영업이익률 ${fmtPct(opMargin)} · 순이익률 ${fmtPct(netMargin)}`,
      detail: `${last.year} 기준. 영업이익÷매출, 당기순이익÷매출.`,
    });
    parts.push({
      title: "매출 성장률 (전년比)",
      value: cols.length > 1 ? "연도별 요약" : "데이터 부족",
      detail: growthStr ? `<ul>${growthStr}</ul>` : "2개 연도 이상 입력 시 계산됩니다.",
    });

    els.incomeMetrics.innerHTML = parts
      .map(
        (p) => `<div class="metric-card"><h3>${p.title}</h3><div class="metric-value">${p.value}</div><div class="metric-detail">${p.detail}</div></div>`
      )
      .join("");
  }

  function renderBalanceMetrics(cols) {
    if (!cols.length) {
      els.balanceMetrics.innerHTML = "";
      return;
    }
    const last = cols[cols.length - 1];
    const debtRatio =
      last.totalEquity && last.totalEquity !== 0 && last.totalLiabilities !== null
        ? (last.totalLiabilities / last.totalEquity) * 100
        : null;
    const currentRatio =
      last.currentLiab && last.currentLiab !== 0 && last.currentAssets !== null
        ? last.currentAssets / last.currentLiab
        : null;

    let trend = "";
    if (cols.length >= 2) {
      const a = cols[cols.length - 1];
      const b = cols[cols.length - 2];
      const drA =
        a.totalEquity && a.totalEquity !== 0 && a.totalLiabilities !== null
          ? (a.totalLiabilities / a.totalEquity) * 100
          : null;
      const drB =
        b.totalEquity && b.totalEquity !== 0 && b.totalLiabilities !== null
          ? (b.totalLiabilities / b.totalEquity) * 100
          : null;
      if (drA !== null && drB !== null) {
        const d = drA - drB;
        trend = `전년 대비 부채비율 ${d >= 0 ? "+" : ""}${d.toFixed(1)}%p.`;
      }
    }

    els.balanceMetrics.innerHTML = `
      <div class="metric-card"><h3>부채비율</h3><div class="metric-value">${fmtPct(debtRatio)}</div>
        <div class="metric-detail">${last.year} 기준: 부채총계 ÷ 자본총계 × 100 (한국 공시에서 흔한 정의). ${trend}</div></div>
      <div class="metric-card"><h3>유동비율</h3><div class="metric-value">${fmtRatio(currentRatio)}배</div>
        <div class="metric-detail">${last.year} 기준: 유동자산 ÷ 유동부채. 1 미만이면 단기 유동성 압박 신호로 해석할 수 있음.</div></div>
    `;
  }

  function cfSign(x) {
    if (x === null || !Number.isFinite(x)) return "unknown";
    if (x > 0) return "pos";
    if (x < 0) return "neg";
    return "zero";
  }

  function renderCashflowPattern(last, prev) {
    if (!last) {
      els.cashflowPattern.innerHTML = "<p>연도별 현금흐름을 입력하세요.</p>";
      return;
    }
    const sO = cfSign(last.cfo);
    const sI = cfSign(last.cfi);
    const sF = cfSign(last.cff);
    const map = { pos: "흑자(유입)", neg: "적자(유출)", zero: "0에 근접", unknown: "미입력" };

    const patterns = {
      "pos-neg-neg": "전형적 성장기: 영업에서 돈을 벌고, 투자(설비·M&A)와 부채 상환·배당으로 자금이 나감.",
      "pos-neg-pos": "영업이 버티고 투자 지출이 있으며, 차입 또는 증자로 자금을 보충하는 형태(성장+레버리지 또는 방어적 조달).",
      "pos-pos-neg": "영업·투자 모두 현금 유입(자산 처분·투자 회수 등)과 함께 재무에서 상환·배당 등으로 배출되는 패턴.",
      "neg-pos-pos": "핵심 영업이 현금을 쓰거나 일시적이며, 자산 매각·조달로 버티는 구조 — 지속가능성 점검이 필요.",
      "neg-neg-pos": "영업·투자 모두 유출이면 재무조달(차입·유상증자) 의존도가 높은지 확인이 필요.",
    };
    const key = `${sO}-${sI}-${sF}`;
    const desc = patterns[key] || `영업 ${map[sO]}, 투자 ${map[sI]}, 재무 ${map[sF]}. 업종·전년 대비 증감을 함께 보세요.`;

    let yoy = "";
    if (prev && prev.cfo !== null && last.cfo !== null && prev.cfo !== 0) {
      const g = ((last.cfo - prev.cfo) / Math.abs(prev.cfo)) * 100;
      yoy = `<li>영업현금흐름 YoY: <strong>${g >= 0 ? "+" : ""}${g.toFixed(1)}%</strong> (${prev.year} → ${last.year})</li>`;
    }

    els.cashflowPattern.innerHTML = `
      <p><strong>${last.year}년 패턴:</strong> ${desc}</p>
      <ul>
        <li>영업현금흐름: ${map[sO]}</li>
        <li>투자현금흐름: ${map[sI]}</li>
        <li>재무현금흐름: ${map[sF]}</li>
        ${yoy}
      </ul>
    `;
  }

  function renderValuationMetrics(last) {
    const price = num(els.stockPrice.value);
    const shares = num(els.sharesOutstanding.value);
    const debtIn = num(els.interestBearingDebt.value);
    const cashIn = num(els.cashAndEquiv.value);
    const depr = num(els.depreciation.value);
    const scale = num(els.unitScale.value) || 1;
    const debt = debtIn !== null ? debtIn * scale : null;
    const cash = cashIn !== null ? cashIn * scale : null;

    if (!last) {
      els.valuationMetrics.innerHTML = "";
      return;
    }

    const equityWon = last.totalEquity;
    const netIncomeWon = last.netIncome;
    const opIncWon = last.opIncome;

    let per = null;
    let pbr = null;
    let roe = null;
    let evEbitda = null;

    if (shares && shares > 0 && netIncomeWon !== null) {
      const eps = netIncomeWon / shares;
      if (eps > 0 && price !== null && price > 0) per = price / eps;
    }
    if (shares && shares > 0 && equityWon !== null && equityWon > 0) {
      const bps = equityWon / shares;
      if (bps > 0 && price !== null && price > 0) pbr = price / bps;
    }
    if (equityWon && equityWon > 0 && netIncomeWon !== null) {
      roe = (netIncomeWon / equityWon) * 100;
    }

    const ebitda =
      opIncWon !== null && depr !== null && depr >= 0
        ? opIncWon + depr * scale
        : opIncWon !== null && depr === null
          ? null
          : null;
    if (price !== null && price > 0 && shares && shares > 0 && ebitda !== null && ebitda > 0) {
      const mktCap = price * shares;
      const netDebt =
        debt !== null && cash !== null ? debt - cash : debt !== null ? debt : cash !== null ? -cash : null;
      const ev = netDebt !== null ? mktCap + netDebt : mktCap;
      evEbitda = ev / ebitda;
    }

    const parts = [
      {
        title: "PER",
        value: per === null ? "—" : `${fmtRatio(per, 1)}배`,
        detail: "주가 ÷ EPS. EPS = 당기순이익 ÷ 주식수. 적자·흑자 전환기에는 해석이 왜곡될 수 있음.",
      },
      {
        title: "PBR",
        value: pbr === null ? "—" : `${fmtRatio(pbr, 2)}배`,
        detail: "주가 ÷ BPS. BPS = 자본총계 ÷ 주식수. 자산 기반·금융 업종에서 상대비교에 자주 사용.",
      },
      {
        title: "EV/EBITDA",
        value: evEbitda === null ? "—" : `${fmtRatio(evEbitda, 2)}배`,
        detail:
          "EV = 시가총액 + 순차입(이자부채−현금). EBITDA = 영업이익 + 감가상각(입력). 입력 누락 시 산출 불가.",
      },
      {
        title: "ROE",
        value: fmtPct(roe),
        detail: `${last.year} 기준: 당기순이익 ÷ 자본총계. 평균자본 ROE가 아닌 기말자본 기준 근사치.`,
      },
    ];

    els.valuationMetrics.innerHTML = parts
      .map(
        (p) => `<div class="metric-card"><h3>${p.title}</h3><div class="metric-value">${p.value}</div><div class="metric-detail">${p.detail}</div></div>`
      )
      .join("");
  }

  function renderInvestmentThesis(cols, last, prev) {
    const name = els.companyName.value.trim() || "해당 기업";
    const code = els.stockCode.value.trim();
    const header = code ? `${name} (${code})` : name;

    if (!last || cols.length < 2) {
      els.investmentThesis.innerHTML = `<p>${header}: 분석을 위해 최소 2개 연도 이상 재무를 입력하세요.</p>`;
      return;
    }

    const bullets = [];

    const revG = growth(last.revenue, prev.revenue);
    if (revG !== null) {
      if (revG >= 5) bullets.push(`매출이 전년 대비 <strong>${revG.toFixed(1)}%</strong> 성장해 최근 실적 모멘텀이 양호한 편입니다.`);
      else if (revG <= -5)
        bullets.push(`매출이 전년 대비 <strong>${revG.toFixed(1)}%</strong> 감소해 수요·가격·환율 등 매출 동력 점검이 필요합니다.`);
      else bullets.push(`매출 성장률은 전년 대비 <strong>${revG.toFixed(1)}%</strong>로 완만한 흐름입니다.`);
    }

    const opM = last.revenue && last.revenue !== 0 && last.opIncome !== null ? (last.opIncome / last.revenue) * 100 : null;
    const netM = last.revenue && last.revenue !== 0 && last.netIncome !== null ? (last.netIncome / last.revenue) * 100 : null;
    if (opM !== null) {
      if (opM >= 15) bullets.push(`영업이익률 <strong>${opM.toFixed(1)}%</strong>로(상대적으로) 높은 수익성을 시사합니다.`);
      else if (opM <= 3 && opM > -100)
        bullets.push(`영업이익률 <strong>${opM.toFixed(1)}%</strong>로 낮아 비용 구조·가격력·믹스 개선 여지를 살펴볼 만합니다.`);
    }
    if (netM !== null && netM < 0) bullets.push(`순이익이 적자(<strong>${netM.toFixed(1)}%</strong>)입니다. 일회성 요인·레버리지·이자비용을 구분해 봐야 합니다.`);

    const debtRatio =
      last.totalEquity && last.totalEquity !== 0 && last.totalLiabilities !== null
        ? (last.totalLiabilities / last.totalEquity) * 100
        : null;
    const curR =
      last.currentLiab && last.currentLiab !== 0 && last.currentAssets !== null ? last.currentAssets / last.currentLiab : null;
    if (debtRatio !== null) {
      if (debtRatio >= 200) bullets.push(`부채비율이 <strong>${debtRatio.toFixed(0)}%</strong>로 높습니다. 이자보상·만기 구조·순차입금 추이를 확인하세요.`);
      else if (debtRatio <= 80) bullets.push(`부채비율 <strong>${debtRatio.toFixed(0)}%</strong> 수준으로 재무 레버리지는 상대적으로 절제된 편으로 읽을 수 있습니다.`);
    }
    if (curR !== null) {
      if (curR < 1) bullets.push(`유동비율 <strong>${curR.toFixed(2)}</strong>배로 1 미만 — 단기 상환능력·운전자본 관리를 집중 점검할 가치가 있습니다.`);
      else if (curR >= 1.5) bullets.push(`유동비율 <strong>${curR.toFixed(2)}</strong>배로 단기 유동성 여유가 있는 편입니다.`);
    }

    if (last.cfo !== null && prev.cfo !== null) {
      if (last.cfo > 0 && last.netIncome !== null && last.netIncome > 0 && last.cfo < last.netIncome * 0.5) {
        bullets.push("영업현금흐름이 당기순이익 대비 크게 부족합니다. <strong>이익의 질(현금화)</strong>·운전자본 증가·일회성 이익 여부를 의심해 볼 수 있습니다.");
      } else if (last.cfo > 0 && last.netIncome !== null && last.netIncome > 0 && last.cfo >= last.netIncome) {
        bullets.push("영업현금흐름이 당기순이익 수준 이상이면 <strong>이익의 현금화</strong>는 비교적 양호한 신호입니다.");
      }
    }

    const roe =
      last.totalEquity && last.totalEquity > 0 && last.netIncome !== null ? (last.netIncome / last.totalEquity) * 100 : null;
    if (roe !== null) {
      if (roe >= 15) bullets.push(`ROE(기말자본 기준) <strong>${roe.toFixed(1)}%</strong>로 자본 효율이 높은 축에 속합니다.`);
      else if (roe <= 0) bullets.push(`ROE가 <strong>${roe.toFixed(1)}%</strong>로 자본 수익성이 약하거나 적자입니다.`);
    }

    const price = num(els.stockPrice.value);
    const shares = num(els.sharesOutstanding.value);
    if (price && shares && last.netIncome !== null && last.netIncome > 0) {
      const eps = last.netIncome / shares;
      const per = eps > 0 ? price / eps : null;
      if (per !== null && per < 10) bullets.push(`PER이 <strong>${per.toFixed(1)}배</strong>로 낮게 나타납니다. 저평가일 수 있으나 성장성·업종 평균·지속가능 이익과 교차검증이 필요합니다.`);
      if (per !== null && per > 40)
        bullets.push(`PER이 <strong>${per.toFixed(1)}배</strong>로 높습니다. 기대 성장이 실적에 반영된 상태인지, 밸류에이션 부담을 감안해야 합니다.`);
    }

    if (!bullets.length) bullets.push("입력된 수치만으로는 요약 근거를 충분히 만들기 어렵습니다. 매출·이익·자본 항목을 보완해 주세요.");

    els.investmentThesis.innerHTML = `<p><strong>${header}</strong> — 최근 ${cols.length}개 연도 기준 자동 요약:</p><ul>${bullets.map((b) => `<li>${b}</li>`).join("")}</ul>`;
  }

  function loadSample() {
    els.companyName.value = "데모 테크";
    els.stockCode.value = "000000";
    els.stockPrice.value = "70000";
    els.sharesOutstanding.value = "50000000";
    els.interestBearingDebt.value = "1200000";
    els.cashAndEquiv.value = "800000";
    els.depreciation.value = "350000";

    const count = 4;
    els.yearCount.value = String(count);
    yearLabels = ["2022", "2023", "2024", "2025"];
    const sample = {
      revenue: [5000000, 5500000, 6000000, 6300000],
      opIncome: [480000, 560000, 620000, 550000],
      netIncome: [360000, 420000, 460000, 400000],
      totalAssets: [28000000, 29500000, 31000000, 32500000],
      totalLiabilities: [12000000, 12200000, 12500000, 12800000],
      totalEquity: [16000000, 17300000, 18500000, 19700000],
      currentAssets: [8500000, 9000000, 9400000, 9800000],
      currentLiab: [5200000, 5400000, 5500000, 5600000],
      cfo: [510000, 580000, 620000, 540000],
      cfi: [-420000, -480000, -550000, -380000],
      cff: [-120000, -150000, -140000, -180000],
    };

    els.wrap.innerHTML = "";
    let html = "<table class='data-table'><thead><tr><th scope='col'>항목</th>";
    for (let c = 0; c < count; c++) {
      html += `<th scope='col'><input type='text' class='year-head' data-col='${c}' value='${yearLabels[c]}' aria-label='연도 ${c + 1}' /></th>`;
    }
    html += "</tr></thead><tbody>";
    const sections = [...new Set(ROWS.map((r) => r.section))];
    for (const sec of sections) {
      html += `<tr class='section-row'><th colspan='${count + 1}' scope='colgroup'>${sec}</th></tr>`;
      for (const row of ROWS.filter((r) => r.section === sec)) {
        html += `<tr><td>${row.label}</td>`;
        for (let c = 0; c < count; c++) {
          const v = sample[row.key][c];
          html += `<td><input type='text' inputmode='decimal' data-key='${row.key}' data-col='${c}' value='${v}' /></td>`;
        }
        html += "</tr>";
      }
    }
    html += "</tbody></table>";
    els.wrap.innerHTML = html;
    els.wrap.querySelectorAll("input").forEach((inp) => {
      inp.addEventListener("input", () => scheduleRecalc());
      inp.addEventListener("change", () => scheduleRecalc());
    });
    recalc();
  }

  function clearAll() {
    els.companyName.value = "";
    els.stockCode.value = "";
    els.stockPrice.value = "";
    els.sharesOutstanding.value = "";
    els.interestBearingDebt.value = "";
    els.cashAndEquiv.value = "";
    els.depreciation.value = "";
    buildTable();
    recalc();
  }

  els.yearCount.addEventListener("change", () => buildTable());
  els.unitScale.addEventListener("change", () => scheduleRecalc());
  [
    els.stockPrice,
    els.sharesOutstanding,
    els.interestBearingDebt,
    els.cashAndEquiv,
    els.depreciation,
    els.companyName,
    els.stockCode,
  ].forEach((el) => el.addEventListener("input", () => scheduleRecalc()));

  document.getElementById("btnSample").addEventListener("click", loadSample);
  document.getElementById("btnClear").addEventListener("click", clearAll);

  buildTable();
  recalc();
})();
