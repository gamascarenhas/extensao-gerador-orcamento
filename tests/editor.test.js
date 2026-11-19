// Contas do editor: o total da tela tem de ser o mesmo que vai para o PDF.
const test   = require("node:test");
const assert = require("node:assert");
const fs     = require("node:fs");
const path   = require("node:path");
const vm     = require("node:vm");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

// editor.js é script de navegador: roda num contexto com um DOM mínimo (só o que as contas leem)
function loadEditor(rows) {
  const valorTotal = { textContent: "" };
  const ctx = vm.createContext({
    URLSearchParams,
    location: { search: "" },
    document: {
      addEventListener: () => {},
      getElementById: (id) => (id === "valorTotal" ? valorTotal : null),
      querySelector: (sel) => rows[/data-index="(\d+)"/.exec(sel)?.[1]],
    },
  });
  vm.runInContext(`${read("src/models/Product.js")}\n${read("src/editor/editor.js")}`, ctx);
  return { ctx, valorTotal, parse: (v) => vm.runInContext("Product.parsePrice", ctx)(v) };
}

const row = (fields) => ({ querySelector: (sel) => fields[sel] });

test("total do editor é o total do site (o mesmo do PDF), até editar a quantidade", () => {
  const fields = { ".input-quantidade": { value: "100" }, ".input-preco": { value: "R$ 0,35" }, ".preco-total": { textContent: "" } };
  const { ctx, valorTotal, parse } = loadEditor([row(fields)]);

  // site cobra R$ 34,50 (preço unitário arredondado na tela): 100 × 0,35 daria 35,00
  vm.runInContext(`products = [{ quantidade: "100", precoUnitario: "R$ 0,35", precoTotal: "R$ 34,50" }]; calcGrandTotal();`, ctx);
  assert.strictEqual(parse(valorTotal.textContent), 34.5);

  fields[".input-quantidade"].value = "200";
  vm.runInContext(`recalcTotal({ target: { dataset: { index: "0" } } });`, ctx);
  assert.strictEqual(parse(valorTotal.textContent), 70);
  assert.strictEqual(parse(vm.runInContext("products[0].precoTotal", ctx)), 70);
});

test("acréscimo com preço unitário e sem quantidade mantém o total digitado", () => {
  const fields = { ".input-quantidade": { value: "" }, ".input-preco": { value: "R$ 10,00" }, ".input-total": { value: "R$ 100,00" } };
  const { ctx, valorTotal, parse } = loadEditor([row(fields)]);

  vm.runInContext(`products = [{ isAcrescimo: true, nome: "Frete", quantidade: "", precoUnitario: "", precoTotal: "R$ 100,00" }];
    recalcTotal({ target: { dataset: { index: "0" } } });`, ctx);

  assert.strictEqual(fields[".input-total"].value, "R$ 100,00");
  assert.strictEqual(parse(vm.runInContext("products[0].precoTotal", ctx)), 100);
  assert.strictEqual(parse(vm.runInContext("products[0].precoUnitario", ctx)), 10);
  assert.strictEqual(parse(valorTotal.textContent), 100);
});
