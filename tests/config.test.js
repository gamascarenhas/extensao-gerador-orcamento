const test   = require("node:test");
const assert = require("node:assert");
const fs     = require("node:fs");
const path   = require("node:path");
const vm     = require("node:vm");

// Config.js é script de navegador (sem export): carrega e devolve a classe
const code   = fs.readFileSync(path.join(__dirname, "../src/services/Config.js"), "utf8");
const Config = new vm.Script(code + "\nConfig;").runInNewContext();

test("config.example.json é JSON válido e vira empresas/atendentes", () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "../config.example.json"), "utf8"));
  // JSON: objetos criados no vm são de outro contexto
  const cfg  = JSON.parse(JSON.stringify(Config.fromJSON(data)));

  assert.deepStrictEqual(cfg.companies[0], { label: "Empresa A", tradeName: "Empresa A LTDA", cnpj: "00.000.000/0001-00" });
  assert.deepStrictEqual(cfg.attendants[0], { label: "Maria", fullName: "Maria Silva" });
});

test("atendente sem nome completo usa o nome curto", () => {
  const cfg = Config.fromJSON({ atendentes: [{ nomeCurto: "Imperial Brindes" }] });
  assert.strictEqual(cfg.attendants[0].fullName, "Imperial Brindes");
  assert.strictEqual(cfg.companies.length, 0);
});
