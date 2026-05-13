const amountInput = document.querySelector(".amount input");
const msgEl = document.querySelector(".msg");
const form = document.querySelector("form");
const dropList = document.querySelectorAll(".dropdown select");
const fromImg = document.querySelector(".from img");
const toImg = document.querySelector(".to img");
const swapIcon = document.querySelector(".dropdown .fa-arrow-right-arrow-left");

function currencyCodes() {
  return Object.keys(countryList).sort();
}

function fillSelects() {
  const codes = currencyCodes();
  for (const select of dropList) {
    select.replaceChildren();
    for (const code of codes) {
      const opt = document.createElement("option");
      opt.value = code;
      opt.textContent = code;
      select.append(opt);
    }
  }
  dropList[0].value = "USD";
  dropList[1].value = "PKR";
  updateFlags();
}

function updateFlags() {
  const from = dropList[0].value;
  const to = dropList[1].value;
  const fromFlag = countryList[from];
  const toFlag = countryList[to];
  if (fromFlag) fromImg.src = `https://flagsapi.com/${fromFlag}/flat/64.png`;
  if (toFlag) toImg.src = `https://flagsapi.com/${toFlag}/flat/64.png`;
}

async function getExchangeRate() {
  const raw = amountInput.value.trim().replace(",", ".");
  const amount = Number.parseFloat(raw);

  if (!Number.isFinite(amount) || amount < 0) {
    msgEl.textContent = "Enter a valid amount.";
    return;
  }

  const from = dropList[0].value;
  const to = dropList[1].value;

  if (from === to) {
    msgEl.textContent = `1 ${from} = 1 ${to} · ${amount} ${from} = ${amount.toFixed(2)} ${to}`;
    return;
  }

  msgEl.textContent = "Loading rate…";

  try {
    const rate = await fetchRate(from, to);
    if (rate == null) throw new Error("missing rate");

    const converted = (amount * rate).toFixed(2);
    const perUnit = rate.toFixed(4);
    msgEl.textContent = `1 ${from} = ${perUnit} ${to} · ${amount} ${from} = ${converted} ${to}`;
  } catch {
    msgEl.textContent =
      "Could not load the rate. Some currencies are not supported; try another pair.";
  }
}

/** https://www.exchangerate-api.com/docs/free */
async function fetchRateExchangeRateApi(from, to) {
  const res = await fetch(
    `https://api.exchangerate-api.com/v4/latest/${encodeURIComponent(from)}`
  );
  if (!res.ok) return null;
  const data = await res.json();
  const r = data.rates?.[to];
  return typeof r === "number" && Number.isFinite(r) ? r : null;
}

/** https://github.com/fawazahmed0/currency-api — served on jsDelivr */
async function fetchRateFawaz(from, to) {
  const base = from.toLowerCase();
  const quote = to.toLowerCase();
  const res = await fetch(
    `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${encodeURIComponent(base)}.json`
  );
  if (!res.ok) return null;
  const data = await res.json();
  const bucket = data[base];
  const r = bucket?.[quote];
  return typeof r === "number" && Number.isFinite(r) ? r : null;
}

async function fetchRate(from, to) {
  return (
    (await fetchRateExchangeRateApi(from, to)) ?? (await fetchRateFawaz(from, to))
  );
}

dropList.forEach((select) => select.addEventListener("change", updateFlags));

if (swapIcon) {
  swapIcon.addEventListener("click", () => {
    const a = dropList[0].value;
    dropList[0].value = dropList[1].value;
    dropList[1].value = a;
    updateFlags();
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  getExchangeRate();
});

fillSelects();
getExchangeRate();
