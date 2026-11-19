let products        = [];

const currentQuoteId = new URLSearchParams(location.search).get("id");
const previewUrl     = () => chrome.runtime.getURL(`src/preview/preview.html?id=${currentQuoteId}`);

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const quoteId = currentQuoteId;

    if (!quoteId) {
      alert("Nenhum orçamento para editar!");
      window.close();
      return;
    }

    const stored = await chrome.storage.local.get([`data_${quoteId}`, `edited_${quoteId}`]);
    const raw    = stored[`data_${quoteId}`];
    const edited = stored[`edited_${quoteId}`];

    if (!raw?.quoteProducts?.length) {
      alert("Nenhum orçamento para editar!");
      window.close();
      return;
    }

    products = [...raw.quoteProducts];

    if (edited) {
      document.getElementById("formaPagamento").value = edited.paymentMethod || "";
      document.getElementById("prazoProducao").value  = edited.productionTime || "";
      if (edited.products) products = [...edited.products];
    } else {
      document.getElementById("formaPagamento").value = PDFGenerator.DEFAULT_PAYMENT;
      document.getElementById("prazoProducao").value  = PDFGenerator.DEFAULT_PRODUCTION;
    }

    renderProducts();

    document.getElementById("btnSalvar").addEventListener("click", saveChanges);
    document.getElementById("btnCancelar").addEventListener("click", () => {
      window.location.href = previewUrl();
    });
    document.getElementById("btnAddAcrescimo").addEventListener("click", addExtra);
  } catch (err) {
    console.error("[editor] Load error:", err);
    alert("Erro ao carregar dados: " + err.message);
  }
});

function addExtra() {
  products.push({
    imagem:        chrome.runtime.getURL("assets/icons/icon-logo.png"),
    nome:          "",
    link:          null,
    codigo:        "",
    quantidade:    "",
    precoUnitario: "",
    precoTotal:    "",
    isAcrescimo:   true,
  });

  renderProducts();

  const lastRow = document.querySelector("#tabelaProdutos tbody tr:last-child");
  lastRow?.querySelector(".input-nome")?.focus();
}

function renderProducts() {
  const tbody = document.querySelector("#tabelaProdutos tbody");
  tbody.innerHTML = "";

  const placeholder = PDFGenerator.PLACEHOLDER_IMG;

  products.forEach((product, index) => {
    const tr        = document.createElement("tr");
    tr.dataset.index = index;

    const qty        = extractNumber(product.quantidade);
    const unitPrice  = Product.parsePrice(product.precoUnitario);
    const total      = qty * unitPrice;
    const isExtra    = product.isAcrescimo === true;

    if (isExtra) {
      tr.innerHTML = `
        <td><img src="${escapeHtml(product.imagem || placeholder)}" alt="Acréscimo"></td>
        <td><input type="text"   class="input-nome"      value="${escapeHtml(product.nome)}"   placeholder="Digite o nome *"  data-index="${index}"></td>
        <td><input type="text"   class="input-codigo"    value="${escapeHtml(product.codigo)}" placeholder="Código"           data-index="${index}"></td>
        <td><input type="number" class="input-quantidade" value="${qty || ""}"     placeholder="Qtd" min="1" step="1" data-index="${index}"></td>
        <td><input type="text"   class="input-preco"     value="${product.precoUnitario ? formatCurrency(unitPrice) : ""}" placeholder="R$ 0,00" data-index="${index}"></td>
        <td><input type="text"   class="input-total"     value="${product.precoTotal ? formatCurrency(Product.parsePrice(product.precoTotal)) : ""}" placeholder="R$ 0,00 *" data-index="${index}"></td>
        <td><button class="btn-excluir" data-index="${index}">Excluir</button></td>`;
    } else {
      tr.innerHTML = `
        <td><img src="${escapeHtml(product.imagem || placeholder)}" alt="${escapeHtml(product.nome)}"></td>
        <td>${escapeHtml(product.nome || "-")}</td>
        <td>${escapeHtml(product.codigo || "-")}</td>
        <td><input type="number" class="input-quantidade" value="${qty}"               min="1" step="1" data-index="${index}"></td>
        <td><input type="text"   class="input-preco"      value="${formatCurrency(unitPrice)}"           data-index="${index}"></td>
        <td class="preco-total">${formatCurrency(total)}</td>
        <td><button class="btn-excluir" data-index="${index}">Excluir</button></td>`;
    }

    tbody.appendChild(tr);
  });

  tbody.querySelectorAll(".input-nome").forEach((el) => el.addEventListener("input", syncExtra));
  tbody.querySelectorAll(".input-codigo").forEach((el) => el.addEventListener("input", syncExtra));
  tbody.querySelectorAll(".input-quantidade").forEach((el) => el.addEventListener("input", recalcTotal));
  tbody.querySelectorAll(".input-preco").forEach((el) => {
    el.addEventListener("input", maskCurrency);
    el.addEventListener("blur",  recalcTotal);
  });
  tbody.querySelectorAll(".input-total").forEach((el) => {
    el.addEventListener("input", maskCurrency);
    el.addEventListener("blur",  syncExtra);
  });
  tbody.querySelectorAll(".btn-excluir").forEach((el) => el.addEventListener("click", deleteProduct));

  calcGrandTotal();
}

function syncExtra(e) {
  const index = e.target.dataset.index;
  if (!products[index].isAcrescimo) return;

  const tr = document.querySelector(`tr[data-index="${index}"]`);
  products[index].nome          = tr.querySelector(".input-nome")?.value      || "";
  products[index].codigo        = tr.querySelector(".input-codigo")?.value    || "";
  products[index].quantidade    = tr.querySelector(".input-quantidade")?.value || "";
  products[index].precoUnitario = tr.querySelector(".input-preco")?.value     || "";
  products[index].precoTotal    = tr.querySelector(".input-total")?.value     || "";
}

function recalcTotal(e) {
  const index = e.target.dataset.index;
  const tr    = document.querySelector(`tr[data-index="${index}"]`);
  const qty   = parseInt(tr.querySelector(".input-quantidade").value) || 0;
  const price = Product.parsePrice(tr.querySelector(".input-preco").value);
  const total = qty * price;

  // acréscimo sem preço unitário: mantém o total digitado à mão
  if (products[index].isAcrescimo && price === 0) {
    products[index].quantidade = qty;
    calcGrandTotal();
    return;
  }

  const totalCell  = tr.querySelector(".preco-total");
  const totalInput = tr.querySelector(".input-total");

  if (totalCell)  totalCell.textContent  = formatCurrency(total);
  if (totalInput) totalInput.value       = formatCurrency(total);

  products[index].quantidade    = qty;
  products[index].precoUnitario = formatCurrency(price);
  products[index].precoTotal    = formatCurrency(total);

  calcGrandTotal();
}

function calcGrandTotal() {
  let total = 0;

  document.querySelectorAll("tr[data-index]").forEach((tr) => {
    const index = tr.dataset.index;
    if (products[index].isAcrescimo) {
      total += Product.parsePrice(tr.querySelector(".input-total")?.value || "0");
    } else {
      const qty   = parseInt(tr.querySelector(".input-quantidade").value) || 0;
      const price = Product.parsePrice(tr.querySelector(".input-preco").value);
      total += qty * price;
    }
  });

  document.getElementById("valorTotal").textContent = formatCurrency(total);
}

function deleteProduct(e) {
  const index = parseInt(e.target.dataset.index);

  if (products.length === 1) {
    alert("Não é possível excluir o último produto!");
    return;
  }

  if (confirm(`Deseja realmente excluir o produto "${products[index].nome || "este item"}"?`)) {
    products.splice(index, 1);
    renderProducts();
  }
}

async function saveChanges() {
  try {
    const paymentMethod  = document.getElementById("formaPagamento").value.trim();
    const productionTime = document.getElementById("prazoProducao").value.trim();

    if (!paymentMethod || !productionTime) {
      alert("Preencha todos os campos obrigatórios!");
      return;
    }

    for (let i = 0; i < products.length; i++) {
      if (!products[i].isAcrescimo) {
        if (!extractNumber(products[i].quantidade) || !Product.parsePrice(products[i].precoUnitario)) {
          alert(`Preencha quantidade e preço do produto na linha ${i + 1}`);
          return;
        }
        continue;
      }

      if (!products[i].nome?.trim()) {
        alert(`Preencha o nome do acréscimo na linha ${i + 1}`);
        return;
      }
      if (!products[i].precoTotal || Product.parsePrice(products[i].precoTotal) === 0) {
        alert(`Preencha o valor total do acréscimo na linha ${i + 1}`);
        return;
      }

      if (!products[i].codigo?.trim())        products[i].codigo        = "---";
      if (!products[i].quantidade)            products[i].quantidade    = "---";
      if (!products[i].precoUnitario?.trim()) products[i].precoUnitario = "---";
    }

    await chrome.storage.local.set({
      [`edited_${currentQuoteId}`]: { paymentMethod, productionTime, products: [...products] },
    });

    alert("Alterações salvas com sucesso!");
    window.location.href = previewUrl();
  } catch (err) {
    console.error("[editor] Save error:", err);
    alert("Erro ao salvar alterações: " + err.message);
  }
}

function extractNumber(value) {
  if (typeof value === "number") return value;
  return parseInt(String(value).replace(/\D/g, "")) || 0;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function formatCurrency(value) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function maskCurrency(e) {
  let raw = e.target.value.replace(/\D/g, "");
  if (!raw) { e.target.value = "R$ 0,00"; return; }
  e.target.value = formatCurrency(parseInt(raw) / 100);
}
