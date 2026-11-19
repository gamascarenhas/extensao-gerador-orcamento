const test   = require("node:test");
const assert = require("node:assert");
const fs     = require("node:fs");
const path   = require("node:path");
const vm     = require("node:vm");

// Product.js é script de navegador (sem export): carrega e devolve a classe
const code    = fs.readFileSync(path.join(__dirname, "../src/models/Product.js"), "utf8");
const Product = new vm.Script(code + "\nProduct;").runInNewContext();

test("parsePrice lê preço em reais", () => {
  assert.strictEqual(Product.parsePrice("R$ 1.234,56"), 1234.56);
  assert.strictEqual(Product.parsePrice("R$ 0,99"), 0.99);
  assert.strictEqual(Product.parsePrice("R$ 0,00"), 0);
  assert.strictEqual(Product.parsePrice("---"), 0);
  assert.strictEqual(Product.parsePrice(undefined), 0);
  assert.strictEqual(Product.parsePrice(12.5), 12.5);
});

test("calcTotal usa o preço total do produto", () => {
  assert.strictEqual(new Product({ precoTotal: "R$ 2.500,10" }).calcTotal(), 2500.1);
  assert.strictEqual(new Product({}).calcTotal(), 0);
});
