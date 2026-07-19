const PERSONAL_STORAGE_KEY = "budget-tracker-transactions";
const BUSINESS_TX_STORAGE_KEY = "budget-tracker-business-transactions";
const BUSINESS_UNITS_STORAGE_KEY = "budget-tracker-business-units";
const PERSONAL_GOALS_STORAGE_KEY = "budget-tracker-personal-goals";
const BUSINESS_GOALS_STORAGE_KEY = "budget-tracker-business-goals";

const PERSONAL_CATEGORIES = {
  expense: ["Food", "Transport", "Housing", "Utilities", "Entertainment", "Health", "Shopping", "Other"],
  income: ["Salary", "Freelance", "Gift", "Investment", "Other"]
};

const BUSINESS_CATEGORIES = {
  income: ["Rent", "Late Fee", "Other Income"],
  expense: ["Utilities", "Internet", "Maintenance", "Repairs", "Insurance", "Property Tax", "Management Fee", "Other"]
};

const CATEGORY_COLORS = {
  Food: "#f59e0b",
  Transport: "#3b82f6",
  Housing: "#8b5cf6",
  Utilities: "#06b6d4",
  Entertainment: "#ec4899",
  Health: "#10b981",
  Shopping: "#f43f5e",
  Other: "#6b7280",
  Salary: "#16a34a",
  Freelance: "#22c55e",
  Gift: "#84cc16",
  Investment: "#059669",
  Rent: "#16a34a",
  "Late Fee": "#f97316",
  "Other Income": "#84cc16",
  Internet: "#3b82f6",
  Maintenance: "#f59e0b",
  Repairs: "#ef4444",
  Insurance: "#8b5cf6",
  "Property Tax": "#6366f1",
  "Management Fee": "#0ea5e9"
};

// ---------- Shared helpers ----------

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function formatMoney(n) {
  return "$" + n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/"/g, "&quot;");
}

function getMonthKey(dateStr) {
  return dateStr.slice(0, 7); // YYYY-MM
}

function getMonthLabel(key) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function getMonthShortLabel(key) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString(undefined, { month: "short" }) + " " + String(y).slice(2);
}

function getMonthRange(dates) {
  if (!dates.length) return [];
  const keys = dates.map(getMonthKey);
  const minKey = keys.reduce((a, b) => (a < b ? a : b));
  const maxKey = keys.reduce((a, b) => (a > b ? a : b));

  const result = [];
  let [y, m] = minKey.split("-").map(Number);
  const [maxY, maxM] = maxKey.split("-").map(Number);
  while (y < maxY || (y === maxY && m <= maxM)) {
    result.push(`${y}-${String(m).padStart(2, "0")}`);
    m++;
    if (m > 12) { m = 1; y++; }
  }
  return result;
}

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function nowLocalDateTimeString() {
  const d = new Date();
  const pad = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateTime(dtStr) {
  const d = new Date(dtStr);
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function renderPieChart(wrapEl, entries) {
  wrapEl.innerHTML = "";

  if (!entries.length) {
    const p = document.createElement("p");
    p.className = "empty-note";
    p.textContent = "Add an expense to see the breakdown.";
    wrapEl.appendChild(p);
    return;
  }

  const total = entries.reduce((s, [, amt]) => s + amt, 0);
  const sorted = entries.slice().sort((a, b) => b[1] - a[1]);

  const size = 200;
  const r = 90;
  const cx = size / 2;
  const cy = size / 2;
  let startAngle = -90;

  const svgParts = [];
  sorted.forEach(([cat, amt]) => {
    const fraction = amt / total;
    const angle = fraction * 360;
    const endAngle = startAngle + angle;
    const largeArc = angle > 180 ? 1 : 0;

    const x1 = cx + r * Math.cos((Math.PI / 180) * startAngle);
    const y1 = cy + r * Math.sin((Math.PI / 180) * startAngle);
    const x2 = cx + r * Math.cos((Math.PI / 180) * endAngle);
    const y2 = cy + r * Math.sin((Math.PI / 180) * endAngle);

    const color = CATEGORY_COLORS[cat] || "#6b7280";

    if (fraction >= 0.999) {
      svgParts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"></circle>`);
    } else {
      svgParts.push(`<path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${largeArc} 1 ${x2},${y2} Z" fill="${color}"></path>`);
    }

    startAngle = endAngle;
  });

  const svg = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${svgParts.join("")}<circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="var(--panel)"></circle></svg>`;

  const legend = document.createElement("div");
  legend.className = "legend";
  sorted.forEach(([cat, amt]) => {
    const color = CATEGORY_COLORS[cat] || "#6b7280";
    const item = document.createElement("div");
    item.className = "legend-item";
    item.innerHTML = `
      <span class="legend-swatch" style="background:${color}"></span>
      <span class="legend-label">${escapeHtml(cat)}</span>
      <span class="legend-amount">${formatMoney(amt)}</span>
    `;
    legend.appendChild(item);
  });

  const chartDiv = document.createElement("div");
  chartDiv.innerHTML = svg;
  wrapEl.appendChild(chartDiv);
  wrapEl.appendChild(legend);
}

function renderExpenseTrendChart(wrapEl, transactions) {
  wrapEl.innerHTML = "";

  const months = getMonthRange(transactions.map(t => t.date));
  if (months.length < 2) {
    const p = document.createElement("p");
    p.className = "empty-note";
    p.textContent = "Add expenses across at least two months to see a trend.";
    wrapEl.appendChild(p);
    return;
  }

  const totals = months.map(mk =>
    transactions
      .filter(t => t.type === "expense" && getMonthKey(t.date) === mk)
      .reduce((s, t) => s + t.amount, 0)
  );

  const height = 220;
  const paddingLeft = 56;
  const paddingRight = 16;
  const paddingTop = 16;
  const paddingBottom = 30;
  const width = Math.max(640, months.length * 60);
  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  const maxVal = Math.max(...totals, 1);
  const stepX = months.length > 1 ? chartWidth / (months.length - 1) : 0;

  const points = totals.map((v, i) => ({
    x: paddingLeft + i * stepX,
    y: paddingTop + chartHeight - (v / maxVal) * chartHeight,
    v,
    month: months[i]
  }));

  const linePath = points.map((p, i) => (i === 0 ? "M" : "L") + p.x + "," + p.y).join(" ");

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(frac => {
    const y = paddingTop + chartHeight * (1 - frac);
    return `
      <line x1="${paddingLeft}" y1="${y}" x2="${width - paddingRight}" y2="${y}" stroke="var(--border)" stroke-width="1"></line>
      <text x="${paddingLeft - 8}" y="${y + 4}" font-size="10" fill="var(--muted)" text-anchor="end">${formatMoney(maxVal * frac)}</text>
    `;
  }).join("");

  const labelEvery = Math.ceil(months.length / 8);
  const xLabels = points.map((p, i) => {
    if (i % labelEvery !== 0 && i !== points.length - 1) return "";
    return `<text x="${p.x}" y="${height - 8}" font-size="10" fill="var(--muted)" text-anchor="middle">${getMonthShortLabel(p.month)}</text>`;
  }).join("");

  const dots = points.map(p => `
    <circle cx="${p.x}" cy="${p.y}" r="4" fill="var(--accent)" stroke="var(--panel)" stroke-width="2">
      <title>${escapeHtml(getMonthLabel(p.month))}: ${formatMoney(p.v)}</title>
    </circle>
  `).join("");

  wrapEl.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" style="width:100%; min-width:${width}px; height:auto;">
      ${gridLines}
      <path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="2.5"></path>
      ${dots}
      ${xLabels}
    </svg>
  `;
}

function populateMonthFilterEl(selectEl, monthKeys, currentValue) {
  const keys = Array.from(new Set(monthKeys)).sort().reverse();
  selectEl.innerHTML = "";

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All time";
  selectEl.appendChild(allOpt);

  keys.forEach(key => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = getMonthLabel(key);
    selectEl.appendChild(opt);
  });

  selectEl.value = (keys.includes(currentValue) || currentValue === "all") ? currentValue : "all";
}

// ---------- Tabs ----------

const tabBtns = document.querySelectorAll(".tab-btn");
const personalView = document.getElementById("personalView");
const businessView = document.getElementById("businessView");

tabBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    tabBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const view = btn.dataset.view;
    personalView.classList.toggle("hidden", view !== "personal");
    businessView.classList.toggle("hidden", view !== "business");
  });
});

// ---------- Personal ledger ----------

let personalTx = loadJSON(PERSONAL_STORAGE_KEY, []);
let personalType = "expense";

const pForm = document.getElementById("txForm");
const pDesc = document.getElementById("desc");
const pAmount = document.getElementById("amount");
const pCategory = document.getElementById("category");
const pDate = document.getElementById("date");
const pToggleBtns = pForm.querySelectorAll(".toggle-btn");
const pMonthFilter = document.getElementById("monthFilter");
const pTxList = document.getElementById("txList");
const pListEmpty = document.getElementById("listEmpty");
const pChartWrap = document.getElementById("chartWrap");
const pTrendChartWrap = document.getElementById("trendChartWrap");

pDate.valueAsDate = new Date();
populatePersonalCategories();

pToggleBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    pToggleBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    personalType = btn.dataset.type;
    populatePersonalCategories();
  });
});

pForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const amount = parseFloat(pAmount.value);
  if (!pDesc.value.trim() || isNaN(amount) || amount <= 0) return;

  personalTx.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    desc: pDesc.value.trim(),
    amount,
    type: personalType,
    category: pCategory.value,
    date: pDate.value
  });
  saveJSON(PERSONAL_STORAGE_KEY, personalTx);

  pForm.reset();
  pDate.valueAsDate = new Date();
  personalType = "expense";
  pToggleBtns.forEach(b => b.classList.toggle("active", b.dataset.type === "expense"));
  populatePersonalCategories();
  renderPersonal();
});

pMonthFilter.addEventListener("change", renderPersonal);

function populatePersonalCategories() {
  pCategory.innerHTML = "";
  PERSONAL_CATEGORIES[personalType].forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    pCategory.appendChild(opt);
  });
}

function deletePersonalTx(id) {
  personalTx = personalTx.filter(t => t.id !== id);
  saveJSON(PERSONAL_STORAGE_KEY, personalTx);
  renderPersonal();
}

function renderPersonal() {
  populateMonthFilterEl(pMonthFilter, personalTx.map(t => getMonthKey(t.date)), pMonthFilter.value || "all");
  const filter = pMonthFilter.value || "all";
  const filtered = (filter === "all" ? personalTx : personalTx.filter(t => getMonthKey(t.date) === filter))
    .slice().sort((a, b) => b.date.localeCompare(a.date));

  const income = filtered.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = filtered.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  document.getElementById("totalIncome").textContent = formatMoney(income);
  document.getElementById("totalExpense").textContent = formatMoney(expense);
  document.getElementById("totalBalance").textContent = formatMoney(income - expense);

  pTxList.innerHTML = "";
  pListEmpty.style.display = filtered.length ? "none" : "block";
  filtered.forEach(t => {
    const li = document.createElement("li");
    li.className = "tx-item";
    const color = CATEGORY_COLORS[t.category] || "#6b7280";
    li.innerHTML = `
      <div class="tx-left">
        <span class="tx-dot" style="background:${color}"></span>
        <div class="tx-info">
          <span class="tx-desc">${escapeHtml(t.desc)}</span>
          <span class="tx-meta">${escapeHtml(t.category)} · ${t.date}</span>
        </div>
      </div>
      <div class="tx-right">
        <span class="tx-amount ${t.type}">${t.type === "income" ? "+" : "-"}${formatMoney(t.amount)}</span>
        <button class="delete-btn" data-id="${t.id}" title="Delete">✕</button>
      </div>
    `;
    pTxList.appendChild(li);
  });
  pTxList.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", () => deletePersonalTx(btn.dataset.id));
  });

  const catTotals = {};
  filtered.filter(t => t.type === "expense").forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });
  renderPieChart(pChartWrap, Object.entries(catTotals));
  renderExpenseTrendChart(pTrendChartWrap, personalTx);
}

// ---------- Business ledger ----------

const MAX_TENANTS_PER_UNIT = 4;

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function loadUnits() {
  const raw = loadJSON(BUSINESS_UNITS_STORAGE_KEY, []);
  // Migrate old single-tenant shape ({ tenant, rent }) into the tenants[] array.
  return raw.map(u => {
    if (Array.isArray(u.tenants)) return u;
    const tenants = [];
    if (u.tenant || u.rent) {
      tenants.push({ id: newId(), name: u.tenant || "", rent: u.rent || 0 });
    }
    return { id: u.id, name: u.name, tenants };
  });
}

let businessTx = loadJSON(BUSINESS_TX_STORAGE_KEY, []);
let units = loadUnits();
let businessType = "income";
let editingUnitId = null;
let editingTenantKey = null;
let selectedUnitId = units.length ? units[0].id : null;

const bForm = document.getElementById("bizForm");
const bDesc = document.getElementById("bizDesc");
const bAmount = document.getElementById("bizAmount");
const bCategory = document.getElementById("bizCategory");
const bUnit = document.getElementById("bizUnit");
const bTenant = document.getElementById("bizTenant");
const bDate = document.getElementById("bizDate");
const bToggleBtns = bForm.querySelectorAll(".toggle-btn");
const bMonthFilter = document.getElementById("bizMonthFilter");
const bTxList = document.getElementById("bizTxList");
const bListEmpty = document.getElementById("bizListEmpty");
const bChartWrap = document.getElementById("bizChartWrap");

const unitForm = document.getElementById("unitForm");
const unitNameInput = document.getElementById("unitName");
const unitSelector = document.getElementById("unitSelector");
const unitList = document.getElementById("unitList");
const unitEmpty = document.getElementById("unitEmpty");

const rentMonth = document.getElementById("rentMonth");
const rentStatusList = document.getElementById("rentStatusList");
const rentStatusEmpty = document.getElementById("rentStatusEmpty");

bDate.valueAsDate = new Date();
rentMonth.value = currentMonthKey();
populateBusinessCategories();
populateUnitDropdown();
populateTenantDropdown();
populateUnitSelector();

bToggleBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    bToggleBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    businessType = btn.dataset.type;
    populateBusinessCategories();
  });
});

bUnit.addEventListener("change", populateTenantDropdown);

unitSelector.addEventListener("change", () => {
  selectedUnitId = unitSelector.value || null;
  editingUnitId = null;
  editingTenantKey = null;
  renderUnits();
  renderRentStatus();
});

bForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const amount = parseFloat(bAmount.value);
  if (!bDesc.value.trim() || isNaN(amount) || amount <= 0) return;

  businessTx.push({
    id: newId(),
    desc: bDesc.value.trim(),
    amount,
    type: businessType,
    category: bCategory.value,
    unitId: bUnit.value || "",
    tenantId: bTenant.value || "",
    date: bDate.value
  });
  saveJSON(BUSINESS_TX_STORAGE_KEY, businessTx);

  bForm.reset();
  bDate.valueAsDate = new Date();
  businessType = "income";
  bToggleBtns.forEach(b => b.classList.toggle("active", b.dataset.type === "income"));
  populateBusinessCategories();
  populateUnitDropdown();
  populateTenantDropdown();
  renderBusiness();
  renderRentStatus();
});

bMonthFilter.addEventListener("change", renderBusiness);
rentMonth.addEventListener("change", renderRentStatus);

unitForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = unitNameInput.value.trim();
  if (!name) return;

  const unit = { id: newId(), name, tenants: [] };
  units.push(unit);
  saveJSON(BUSINESS_UNITS_STORAGE_KEY, units);
  unitForm.reset();
  selectedUnitId = unit.id;
  populateUnitDropdown();
  populateTenantDropdown();
  populateUnitSelector();
  renderUnits();
  renderRentStatus();
});

unitList.addEventListener("submit", (e) => {
  if (e.target.matches(".add-tenant-form")) {
    e.preventDefault();
    const unitId = e.target.dataset.unitId;
    const unit = units.find(u => u.id === unitId);
    if (!unit || unit.tenants.length >= MAX_TENANTS_PER_UNIT) return;

    const nameInput = e.target.querySelector(".tenant-name-input");
    const rentInput = e.target.querySelector(".tenant-rent-input");
    const name = nameInput.value.trim();
    if (!name) return;
    const rent = parseFloat(rentInput.value);

    unit.tenants.push({ id: newId(), name, rent: isNaN(rent) ? 0 : rent });
    saveJSON(BUSINESS_UNITS_STORAGE_KEY, units);
    populateTenantDropdown();
    renderUnits();
    renderRentStatus();
    return;
  }

  if (e.target.matches(".edit-unit-form")) {
    e.preventDefault();
    const unit = units.find(u => u.id === e.target.dataset.unitId);
    if (!unit) return;
    const name = e.target.querySelector(".edit-unit-name-input").value.trim();
    if (!name) return;

    unit.name = name;
    saveJSON(BUSINESS_UNITS_STORAGE_KEY, units);
    editingUnitId = null;
    populateUnitDropdown();
    renderUnits();
    renderRentStatus();
    renderBusiness();
    return;
  }

  if (e.target.matches(".edit-tenant-form")) {
    e.preventDefault();
    const unit = units.find(u => u.id === e.target.dataset.unitId);
    const tenant = unit && unit.tenants.find(t => t.id === e.target.dataset.tenantId);
    if (!tenant) return;
    const name = e.target.querySelector(".tenant-name-input").value.trim();
    if (!name) return;
    const rent = parseFloat(e.target.querySelector(".tenant-rent-input").value);

    tenant.name = name;
    tenant.rent = isNaN(rent) ? 0 : rent;
    saveJSON(BUSINESS_UNITS_STORAGE_KEY, units);
    editingTenantKey = null;
    populateTenantDropdown();
    renderUnits();
    renderRentStatus();
    renderBusiness();
  }
});

unitList.addEventListener("click", (e) => {
  const delUnitBtn = e.target.closest(".delete-unit-btn");
  if (delUnitBtn) {
    deleteUnit(delUnitBtn.dataset.unitId);
    return;
  }
  const delTenantBtn = e.target.closest(".delete-tenant-btn");
  if (delTenantBtn) {
    deleteTenant(delTenantBtn.dataset.unitId, delTenantBtn.dataset.tenantId);
    return;
  }
  const editUnitBtn = e.target.closest(".edit-unit-btn");
  if (editUnitBtn) {
    editingUnitId = editUnitBtn.dataset.unitId;
    editingTenantKey = null;
    renderUnits();
    return;
  }
  const cancelUnitBtn = e.target.closest(".cancel-unit-edit-btn");
  if (cancelUnitBtn) {
    editingUnitId = null;
    renderUnits();
    return;
  }
  const editTenantBtn = e.target.closest(".edit-tenant-btn");
  if (editTenantBtn) {
    editingTenantKey = `${editTenantBtn.dataset.unitId}:${editTenantBtn.dataset.tenantId}`;
    editingUnitId = null;
    renderUnits();
    return;
  }
  const cancelTenantBtn = e.target.closest(".cancel-tenant-edit-btn");
  if (cancelTenantBtn) {
    editingTenantKey = null;
    renderUnits();
  }
});

function populateBusinessCategories() {
  bCategory.innerHTML = "";
  BUSINESS_CATEGORIES[businessType].forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    bCategory.appendChild(opt);
  });
}

function populateUnitDropdown() {
  const prevValue = bUnit.value;
  bUnit.innerHTML = "";
  const generalOpt = document.createElement("option");
  generalOpt.value = "";
  generalOpt.textContent = "General / not unit-specific";
  bUnit.appendChild(generalOpt);
  units.forEach(u => {
    const opt = document.createElement("option");
    opt.value = u.id;
    opt.textContent = u.name;
    bUnit.appendChild(opt);
  });
  bUnit.value = units.some(u => u.id === prevValue) ? prevValue : "";
}

function populateTenantDropdown() {
  const prevValue = bTenant.value;
  const unit = units.find(u => u.id === bUnit.value);
  const tenants = unit ? unit.tenants : [];

  bTenant.innerHTML = "";
  const generalOpt = document.createElement("option");
  generalOpt.value = "";
  generalOpt.textContent = "General / not tenant-specific";
  bTenant.appendChild(generalOpt);
  tenants.forEach(t => {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = t.name;
    bTenant.appendChild(opt);
  });
  bTenant.value = tenants.some(t => t.id === prevValue) ? prevValue : "";
}

function deleteBusinessTx(id) {
  businessTx = businessTx.filter(t => t.id !== id);
  saveJSON(BUSINESS_TX_STORAGE_KEY, businessTx);
  renderBusiness();
  renderRentStatus();
}

function populateUnitSelector() {
  unitSelector.innerHTML = "";
  units.forEach(u => {
    const opt = document.createElement("option");
    opt.value = u.id;
    opt.textContent = u.name;
    unitSelector.appendChild(opt);
  });

  if (!units.some(u => u.id === selectedUnitId)) {
    selectedUnitId = units.length ? units[0].id : null;
  }
  if (selectedUnitId) unitSelector.value = selectedUnitId;
  unitSelector.classList.toggle("hidden", units.length === 0);
}

function deleteUnit(id) {
  units = units.filter(u => u.id !== id);
  saveJSON(BUSINESS_UNITS_STORAGE_KEY, units);
  if (selectedUnitId === id) {
    selectedUnitId = units.length ? units[0].id : null;
  }
  populateUnitDropdown();
  populateTenantDropdown();
  populateUnitSelector();
  renderUnits();
  renderRentStatus();
}

function deleteTenant(unitId, tenantId) {
  const unit = units.find(u => u.id === unitId);
  if (!unit) return;
  unit.tenants = unit.tenants.filter(t => t.id !== tenantId);
  saveJSON(BUSINESS_UNITS_STORAGE_KEY, units);
  populateTenantDropdown();
  renderUnits();
  renderRentStatus();
}

function unitLabel(unitId) {
  if (!unitId) return "General";
  const u = units.find(u => u.id === unitId);
  return u ? u.name : "General";
}

function tenantLabel(unitId, tenantId) {
  if (!tenantId) return "General";
  const u = units.find(u => u.id === unitId);
  const t = u && u.tenants.find(t => t.id === tenantId);
  return t ? t.name : "General";
}

function renderUnits() {
  unitList.innerHTML = "";
  unitEmpty.style.display = units.length ? "none" : "block";
  units.filter(u => u.id === selectedUnitId).forEach(u => {
    const block = document.createElement("div");
    block.className = "unit-block";

    const tenantRows = u.tenants.map(t => {
      if (editingTenantKey === `${u.id}:${t.id}`) {
        return `
          <li class="tenant-row">
            <form class="edit-tenant-form" data-unit-id="${u.id}" data-tenant-id="${t.id}">
              <input type="text" class="tenant-name-input" value="${escapeAttr(t.name)}" required>
              <input type="number" class="tenant-rent-input" value="${t.rent}" step="0.01" min="0">
              <button type="submit" class="submit-btn small">Save</button>
              <button type="button" class="cancel-btn cancel-tenant-edit-btn" data-unit-id="${u.id}" data-tenant-id="${t.id}">Cancel</button>
            </form>
          </li>
        `;
      }
      return `
        <li class="tenant-row">
          <div class="tenant-info">
            <span class="tenant-name">${escapeHtml(t.name)}</span>
            <span class="tenant-meta">${formatMoney(t.rent)}/mo</span>
          </div>
          <div class="rent-status-right">
            <button class="icon-btn edit-tenant-btn" data-unit-id="${u.id}" data-tenant-id="${t.id}" title="Edit tenant">✎</button>
            <button class="delete-btn delete-tenant-btn" data-unit-id="${u.id}" data-tenant-id="${t.id}" title="Remove tenant">✕</button>
          </div>
        </li>
      `;
    }).join("");

    const addTenantHtml = u.tenants.length < MAX_TENANTS_PER_UNIT
      ? `
        <form class="add-tenant-form" data-unit-id="${u.id}">
          <input type="text" class="tenant-name-input" placeholder="Tenant name" required>
          <input type="number" class="tenant-rent-input" placeholder="Monthly rent" step="0.01" min="0">
          <button type="submit" class="submit-btn small">Add Tenant</button>
        </form>
      `
      : `<p class="tenant-limit-note">Maximum of ${MAX_TENANTS_PER_UNIT} tenants reached.</p>`;

    const headerHtml = editingUnitId === u.id
      ? `
        <form class="edit-unit-form" data-unit-id="${u.id}">
          <input type="text" class="edit-unit-name-input" value="${escapeAttr(u.name)}" required>
          <button type="submit" class="submit-btn small">Save</button>
          <button type="button" class="cancel-btn cancel-unit-edit-btn" data-unit-id="${u.id}">Cancel</button>
        </form>
      `
      : `
        <span class="unit-name">${escapeHtml(u.name)}</span>
        <div class="rent-status-right">
          <span class="unit-tenant-count">${u.tenants.length}/${MAX_TENANTS_PER_UNIT} tenants</span>
          <button class="icon-btn edit-unit-btn" data-unit-id="${u.id}" title="Rename unit">✎</button>
          <button class="delete-btn delete-unit-btn" data-unit-id="${u.id}" title="Delete unit">✕</button>
        </div>
      `;

    block.innerHTML = `
      <div class="unit-block-header">${headerHtml}</div>
      <ul class="tenant-list">${tenantRows}</ul>
      ${addTenantHtml}
    `;
    unitList.appendChild(block);
  });
}

function renderRentStatus() {
  const month = rentMonth.value || currentMonthKey();
  rentStatusList.innerHTML = "";
  const unitsWithTenants = units.filter(u => u.id === selectedUnitId && u.tenants.length > 0);
  rentStatusEmpty.style.display = unitsWithTenants.length ? "none" : "block";
  rentStatusEmpty.textContent = units.length
    ? "This unit has no tenants yet."
    : "Add a unit to see rent status here.";

  unitsWithTenants.forEach(u => {
    const group = document.createElement("li");
    group.className = "rent-status-unit";

    const tenantRows = u.tenants.map(t => {
      const collected = businessTx
        .filter(tx => tx.type === "income" && tx.category === "Rent" && tx.unitId === u.id && tx.tenantId === t.id && getMonthKey(tx.date) === month)
        .reduce((s, tx) => s + tx.amount, 0);

      let statusClass = "na";
      let statusText = "N/A";
      if (t.rent > 0) {
        if (collected >= t.rent) { statusClass = "paid"; statusText = "Paid"; }
        else if (collected > 0) { statusClass = "partial"; statusText = "Partial"; }
        else { statusClass = "unpaid"; statusText = "Unpaid"; }
      }

      return `
        <li class="rent-status-item">
          <div class="rent-status-info">
            <span class="rent-status-name">${escapeHtml(t.name)}</span>
          </div>
          <div class="rent-status-right">
            <span class="rent-amounts"><strong>${formatMoney(collected)}</strong> / ${formatMoney(t.rent)}</span>
            <span class="status-badge ${statusClass}">${statusText}</span>
          </div>
        </li>
      `;
    }).join("");

    group.innerHTML = `
      <p class="rent-status-unit-name">${escapeHtml(u.name)}</p>
      <ul class="rent-status-list">${tenantRows}</ul>
    `;
    rentStatusList.appendChild(group);
  });
}

function renderBusiness() {
  populateMonthFilterEl(bMonthFilter, businessTx.map(t => getMonthKey(t.date)), bMonthFilter.value || "all");
  const filter = bMonthFilter.value || "all";
  const filtered = (filter === "all" ? businessTx : businessTx.filter(t => getMonthKey(t.date) === filter))
    .slice().sort((a, b) => b.date.localeCompare(a.date));

  const income = filtered.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = filtered.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  document.getElementById("bizTotalIncome").textContent = formatMoney(income);
  document.getElementById("bizTotalExpense").textContent = formatMoney(expense);
  document.getElementById("bizTotalBalance").textContent = formatMoney(income - expense);

  bTxList.innerHTML = "";
  bListEmpty.style.display = filtered.length ? "none" : "block";
  filtered.forEach(t => {
    const li = document.createElement("li");
    li.className = "tx-item";
    const color = CATEGORY_COLORS[t.category] || "#6b7280";
    li.innerHTML = `
      <div class="tx-left">
        <span class="tx-dot" style="background:${color}"></span>
        <div class="tx-info">
          <span class="tx-desc">${escapeHtml(t.desc)}</span>
          <span class="tx-meta">${escapeHtml(t.category)} · ${escapeHtml(unitLabel(t.unitId))}${t.tenantId ? " › " + escapeHtml(tenantLabel(t.unitId, t.tenantId)) : ""} · ${t.date}</span>
        </div>
      </div>
      <div class="tx-right">
        <span class="tx-amount ${t.type}">${t.type === "income" ? "+" : "-"}${formatMoney(t.amount)}</span>
        <button class="delete-btn" data-id="${t.id}" title="Delete">✕</button>
      </div>
    `;
    bTxList.appendChild(li);
  });
  bTxList.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", () => deleteBusinessTx(btn.dataset.id));
  });

  const catTotals = {};
  filtered.filter(t => t.type === "expense").forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });
  renderPieChart(bChartWrap, Object.entries(catTotals));
}

// ---------- Goal tracker (shared by Personal and Business) ----------

function setupGoalTracker({ storageKey, formEl, nameInput, targetInput, listEl, emptyEl }) {
  let goals = loadJSON(storageKey, []);
  let editingGoalId = null;

  function save() {
    saveJSON(storageKey, goals);
  }

  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const target = parseFloat(targetInput.value);
    if (!name || isNaN(target) || target <= 0) return;

    goals.push({ id: newId(), name, target, contributions: [] });
    save();
    formEl.reset();
    render();
  });

  listEl.addEventListener("submit", (e) => {
    if (e.target.matches(".add-contribution-form")) {
      e.preventDefault();
      const goal = goals.find(g => g.id === e.target.dataset.goalId);
      if (!goal) return;

      const amount = parseFloat(e.target.querySelector(".contribution-amount-input").value);
      const dateVal = e.target.querySelector(".contribution-date-input").value;
      if (isNaN(amount) || amount <= 0 || !dateVal) return;

      goal.contributions.push({ id: newId(), amount, date: dateVal });
      save();
      render();
      return;
    }

    if (e.target.matches(".edit-goal-form")) {
      e.preventDefault();
      const goal = goals.find(g => g.id === e.target.dataset.goalId);
      if (!goal) return;

      const name = e.target.querySelector(".edit-goal-name-input").value.trim();
      const target = parseFloat(e.target.querySelector(".edit-goal-target-input").value);
      if (!name || isNaN(target) || target <= 0) return;

      goal.name = name;
      goal.target = target;
      save();
      editingGoalId = null;
      render();
    }
  });

  listEl.addEventListener("click", (e) => {
    const delGoalBtn = e.target.closest(".delete-goal-btn");
    if (delGoalBtn) {
      goals = goals.filter(g => g.id !== delGoalBtn.dataset.goalId);
      save();
      render();
      return;
    }

    const delContribBtn = e.target.closest(".delete-contribution-btn");
    if (delContribBtn) {
      const goal = goals.find(g => g.id === delContribBtn.dataset.goalId);
      if (goal) {
        goal.contributions = goal.contributions.filter(c => c.id !== delContribBtn.dataset.contribId);
        save();
        render();
      }
      return;
    }

    const editBtn = e.target.closest(".edit-goal-btn");
    if (editBtn) {
      editingGoalId = editBtn.dataset.goalId;
      render();
      return;
    }

    const cancelBtn = e.target.closest(".cancel-goal-edit-btn");
    if (cancelBtn) {
      editingGoalId = null;
      render();
    }
  });

  function render() {
    listEl.innerHTML = "";
    emptyEl.style.display = goals.length ? "none" : "block";

    goals.forEach(g => {
      const saved = g.contributions.reduce((s, c) => s + c.amount, 0);
      const pct = g.target > 0 ? Math.min(100, (saved / g.target) * 100) : 0;
      const reached = g.target > 0 && saved >= g.target;

      const contribRows = g.contributions
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(c => `
          <li class="contribution-row">
            <span class="contribution-amount">+${formatMoney(c.amount)}</span>
            <span class="contribution-date">${formatDateTime(c.date)}</span>
            <button class="delete-btn delete-contribution-btn" data-goal-id="${g.id}" data-contrib-id="${c.id}" title="Remove">✕</button>
          </li>
        `).join("");

      const headerHtml = editingGoalId === g.id
        ? `
          <form class="edit-goal-form" data-goal-id="${g.id}">
            <input type="text" class="edit-goal-name-input" value="${escapeAttr(g.name)}" required>
            <input type="number" class="edit-goal-target-input" value="${g.target}" step="0.01" min="0.01" required>
            <button type="submit" class="submit-btn small">Save</button>
            <button type="button" class="cancel-btn cancel-goal-edit-btn" data-goal-id="${g.id}">Cancel</button>
          </form>
        `
        : `
          <span class="goal-name">${escapeHtml(g.name)}</span>
          <div class="rent-status-right">
            ${reached ? '<span class="status-badge paid">Goal reached</span>' : ""}
            <button class="icon-btn edit-goal-btn" data-goal-id="${g.id}" title="Edit goal">✎</button>
            <button class="delete-btn delete-goal-btn" data-goal-id="${g.id}" title="Delete goal">✕</button>
          </div>
        `;

      const block = document.createElement("div");
      block.className = "goal-block";
      block.innerHTML = `
        <div class="goal-block-header">${headerHtml}</div>
        <div class="goal-progress">
          <div class="goal-progress-bar"><div class="goal-progress-fill${reached ? " reached" : ""}" style="width:${pct}%"></div></div>
          <div class="goal-progress-text">${formatMoney(saved)} / ${formatMoney(g.target)} (${pct.toFixed(0)}%)</div>
        </div>
        <form class="add-contribution-form" data-goal-id="${g.id}">
          <input type="number" class="contribution-amount-input" placeholder="Amount added" step="0.01" min="0.01" required>
          <input type="datetime-local" class="contribution-date-input" value="${nowLocalDateTimeString()}" required>
          <button type="submit" class="submit-btn small">Add</button>
        </form>
        <ul class="contribution-list">${contribRows}</ul>
      `;
      listEl.appendChild(block);
    });
  }

  render();
}

// ---------- Init ----------

renderPersonal();
renderUnits();
renderRentStatus();
renderBusiness();

setupGoalTracker({
  storageKey: PERSONAL_GOALS_STORAGE_KEY,
  formEl: document.getElementById("goalForm"),
  nameInput: document.getElementById("goalName"),
  targetInput: document.getElementById("goalTarget"),
  listEl: document.getElementById("goalList"),
  emptyEl: document.getElementById("goalEmpty")
});

setupGoalTracker({
  storageKey: BUSINESS_GOALS_STORAGE_KEY,
  formEl: document.getElementById("bizGoalForm"),
  nameInput: document.getElementById("bizGoalName"),
  targetInput: document.getElementById("bizGoalTarget"),
  listEl: document.getElementById("bizGoalList"),
  emptyEl: document.getElementById("bizGoalEmpty")
});
