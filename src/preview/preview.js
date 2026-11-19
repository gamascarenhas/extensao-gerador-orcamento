let currentQuote    = null;
let editedDataCache = null;
let built           = null; // { pdf, filename }: o mesmo PDF da prévia é o que se baixa

// id vem na URL: cada aba mostra o seu orçamento, mesmo com várias abertas
const currentQuoteId = new URLSearchParams(location.search).get("id");

document.addEventListener("DOMContentLoaded", async () => {
  try {
    if (!currentQuoteId) {
      await Dialog.alert("Nenhum orçamento encontrado!");
      window.close();
      return;
    }

    const stored = await chrome.storage.local.get([`data_${currentQuoteId}`, `edited_${currentQuoteId}`]);
    const raw    = stored[`data_${currentQuoteId}`];
    const edited = stored[`edited_${currentQuoteId}`];

    if (!raw?.quoteProducts?.length) {
      await Dialog.alert("Dados incompletos!");
      window.close();
      return;
    }

    const { popupData, quoteProducts } = raw;

    const company  = new Company(popupData.razaoSocial, popupData.cnpjEmpresa);
    const client   = Client.fromJSON(popupData);
    const products = quoteProducts.map((p) => new Product(p));
    currentQuote   = new Quote(company, client, popupData.atendente, products);

    if (edited) {
      editedDataCache = edited;
      if (edited.products) currentQuote.products = edited.products.map((p) => new Product(p));
    }

    // acréscimos usam o ícone da extensão por URL; o PDF só aceita imagem data:
    await currentQuote.convertProductImages(ImageConverter);

    built = await new PDFGenerator(currentQuote).build(
      editedDataCache?.paymentMethod || null,
      editedDataCache?.productionTime || null,
    );

    const buffer = await new Promise((resolve) => built.pdf.getBuffer(resolve));
    await renderPages(buffer);
    document.getElementById("status").textContent = "";
  } catch (err) {
    console.error("[preview] Load error:", err);
    document.getElementById("status").textContent = "Erro ao gerar a prévia.";
    Dialog.alert("Erro ao carregar orçamento: " + err.message);
  }
});

// Desenha cada página do PDF num canvas (pdf.js), para a prévia ficar idêntica ao arquivo.
async function renderPages(buffer) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL("lib/pdf.worker.min.js");
  // isEvalSupported: false — a política de segurança da extensão não permite eval
  const doc = await pdfjsLib.getDocument({ data: buffer, isEvalSupported: false }).promise;
  const container = document.getElementById("pdfPreview");

  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    // 96/72 converte pontos do PDF em pixels CSS (folha A4 = 794px de largura).
    // Desenha com no mínimo 2× os pixels e mostra no tamanho CSS: sem isso o texto fica borrado.
    const cssViewport = page.getViewport({ scale: 96 / 72 });
    const density     = Math.max(window.devicePixelRatio || 1, 2);
    const viewport    = page.getViewport({ scale: (96 / 72) * density });
    const canvas      = document.createElement("canvas");
    canvas.width        = Math.floor(viewport.width);
    canvas.height       = Math.floor(viewport.height);
    canvas.style.width  = `${cssViewport.width}px`;
    container.append(canvas);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  }
}

document.getElementById("btnGerarPdf").addEventListener("click", async () => {
  try {
    if (!built) { Dialog.alert("A prévia ainda está sendo gerada, aguarde."); return; }

    // nenhum produto pode sair sem imagem no PDF sem a pessoa saber
    const missing = currentQuote.products.filter((p) => !p.image?.startsWith("data:")).map((p) => `- ${p.name}`);
    if (missing.length && !(await Dialog.confirm(
      `Estes produtos vão sair SEM imagem no PDF:\n${missing.join("\n")}\n\nGerar mesmo assim?`, "Gerar mesmo assim",
    ))) return;

    // Os dados não são apagados aqui: o popup limpa orçamentos com mais de 1 dia.
    await new Promise((resolve) => built.pdf.download(built.filename, resolve));

    // quem quiser ajustar e gerar de novo continua na página
    if (await Dialog.confirm("PDF baixado. Deseja fechar esta página?", "Fechar página", "Continuar aqui")) window.close();
  } catch (err) {
    console.error("[preview] PDF error:", err);
    Dialog.alert("Erro ao gerar PDF: " + err.message);
  }
});

// o editor lê o orçamento direto do storage (data_ e edited_), pelo id
document.getElementById("btnEditar").addEventListener("click", () => {
  if (!currentQuote) { Dialog.alert("Orçamento não carregado!"); return; }
  window.location.href = chrome.runtime.getURL(`src/editor/editor.html?id=${currentQuoteId}`);
});
