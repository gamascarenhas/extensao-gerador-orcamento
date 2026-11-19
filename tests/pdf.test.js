// O PDF vai por e-mail: não pode ter JavaScript (provedores barram) e tem de ser A4.
const test   = require("node:test");
const assert = require("node:assert");
const fs     = require("node:fs");
const path   = require("node:path");
const vm     = require("node:vm");

const root = path.join(__dirname, "..");

// pdfmake é o build de navegador: procura "window" e lê as fontes do vfs_fonts
globalThis.window  = globalThis;
globalThis.pdfMake = require(path.join(root, "lib/pdfmake.min.js"));
pdfMake.vfs        = require(path.join(root, "lib/vfs_fonts.js")).pdfMake.vfs;

for (const file of ["src/models/Client.js", "src/models/Company.js", "src/models/Product.js", "src/models/Quote.js", "src/services/PDFGenerator.js"]) {
  const name = path.basename(file, ".js");
  vm.runInThisContext(`${fs.readFileSync(path.join(root, file), "utf8")}\nglobalThis.${name} = ${name};`);
}

async function buildPdf(productCount) {
  const products = Array.from({ length: productCount }, (_, i) => new Product({
    nome: `Produto ${i}`, codigo: `C${i}`, quantidade: "10",
    precoUnitario: "R$1,00", precoTotal: "R$10,00", link: "https://imperialbrindes.com.br/",
  }));
  const quote = new Quote(new Company("Empresa A LTDA", "00.000.000/0001-00"), new Client("Lyvia"), "Maria Silva", products);
  const generator = new PDFGenerator(quote);
  generator._logoToBase64 = async () => null; // o logo usa canvas, que só existe no navegador

  const { pdf, filename } = await generator.build();
  const buffer = await new Promise((resolve) => pdf.getBuffer(resolve));
  return { filename, text: Buffer.from(buffer).toString("latin1") };
}

test("PDF sem JavaScript, em A4, quebrando em várias páginas", async () => {
  const { text, filename } = await buildPdf(26);

  assert.doesNotMatch(text, /\/JavaScript|\/OpenAction|\/Launch/);
  assert.match(text, /\/MediaBox \[0 0 595\.28 841\.89\]/);
  assert.strictEqual((text.match(/\/Type \/Page\b/g) || []).length, 2);

  const today = new Date().toLocaleDateString("pt-BR").replaceAll("/", "-");
  assert.strictEqual(filename, `proposta de aquisição de brindes lyvia ${today}.pdf`);
});
