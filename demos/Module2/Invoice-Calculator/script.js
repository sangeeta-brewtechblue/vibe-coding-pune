const itemsBody = document.getElementById("items-body");
const addItemBtn = document.getElementById("add-item-btn");
const discountValueInput = document.getElementById("discount-value");
const discountTypeSelect = document.getElementById("discount-type");
const gstRateInput = document.getElementById("gst-rate");

const subtotalEl = document.getElementById("subtotal-val");
const discountEl = document.getElementById("discount-val");
const taxableEl = document.getElementById("taxable-val");
const gstLabelEl = document.getElementById("gst-label");
const gstEl = document.getElementById("gst-val");
const totalEl = document.getElementById("total-val");

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function calculateInvoice(items, discountValue, discountType, gstRate) {
  const subtotal = items.reduce((sum, item) => sum + item.qty * item.price, 0);

  let discount = 0;
  if (discountType === "percent") {
    const pct = Math.min(Math.max(discountValue, 0), 100);
    discount = subtotal * (pct / 100);
  } else {
    discount = Math.min(Math.max(discountValue, 0), subtotal);
  }

  const taxableAmount = Math.max(subtotal - discount, 0);
  const safeGstRate = Math.max(gstRate, 0);
  const gstAmount = taxableAmount * (safeGstRate / 100);
  const grandTotal = taxableAmount + gstAmount;

  return {
    subtotal,
    discount,
    taxableAmount,
    gstRate: safeGstRate,
    gstAmount,
    grandTotal,
  };
}

function createItemRow(description = "", qty = 1, price = 0) {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="item-desc" placeholder="Item description" value="${description}" /></td>
    <td class="num"><input type="number" class="item-qty" min="0" step="1" value="${qty}" /></td>
    <td class="num"><input type="number" class="item-price" min="0" step="0.01" value="${price}" /></td>
    <td class="num line-total">$0.00</td>
    <td class="action"><button type="button" class="btn-remove" aria-label="Remove item">&times;</button></td>
  `;

  tr.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", recalculate);
  });

  tr.querySelector(".btn-remove").addEventListener("click", () => {
    tr.remove();
    recalculate();
  });

  itemsBody.appendChild(tr);
  recalculate();
}

function recalculate() {
  const rows = Array.from(itemsBody.querySelectorAll("tr"));
  const items = rows.map((row) => {
    const qty = Math.max(parseFloat(row.querySelector(".item-qty").value) || 0, 0);
    const price = Math.max(parseFloat(row.querySelector(".item-price").value) || 0, 0);
    const lineTotal = qty * price;
    row.querySelector(".line-total").textContent = currency.format(lineTotal);
    return { qty, price };
  });

  const discountValue = parseFloat(discountValueInput.value) || 0;
  const discountType = discountTypeSelect.value;
  const gstRate = parseFloat(gstRateInput.value) || 0;

  const result = calculateInvoice(items, discountValue, discountType, gstRate);

  subtotalEl.textContent = currency.format(result.subtotal);
  discountEl.textContent = `-${currency.format(result.discount)}`;
  taxableEl.textContent = currency.format(result.taxableAmount);
  gstLabelEl.textContent = `GST (${result.gstRate}%)`;
  gstEl.textContent = currency.format(result.gstAmount);
  totalEl.textContent = currency.format(result.grandTotal);
}

addItemBtn.addEventListener("click", () => createItemRow("", 1, 0));
discountValueInput.addEventListener("input", recalculate);
discountTypeSelect.addEventListener("change", recalculate);
gstRateInput.addEventListener("input", recalculate);

// Seed with sample items
createItemRow("Web Design", 1, 500);
createItemRow("Hosting (Annual)", 2, 120);
