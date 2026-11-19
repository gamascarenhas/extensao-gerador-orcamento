class PDFGenerator {
  static DEFAULT_PAYMENT    = "PIX e BOLETO à vista, cartão em até 6x sem juros ou 50% à vista e 50% em boleto 30 dias (mediante análise financeira).";
  static DEFAULT_PRODUCTION = "Personalização em até 15 dias úteis após pagamento e aprovação da arte, mais prazo dos Correios ou transportadora.";
  static PLACEHOLDER_IMG    =
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIGZpbGw9IiNFMEUwRTAiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjgiIGZpbGw9IiM5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5TZW0gaW1hZ2VtPC90ZXh0Pjwvc3ZnPg==";

  constructor(quote) {
    this.quote = quote;

    this.COLOR_PRIMARY   = "#066e94";
    this.COLOR_YELLOW    = "#ffc107";
    this.COLOR_BG        = "#f8f9fa";
    this.COLOR_WARNING   = "#fff3cd";
    this.COLOR_WARNING_TX = "#856404";
    this.COLOR_TEXT      = "#333333";
    this.COLOR_WHITE     = "#ffffff";
  }

  async _logoToBase64() {
    return new Promise((resolve) => {
      const url = chrome.runtime.getURL("assets/images/imperial-logo.png");
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width  = img.width;
        canvas.height = img.height;
        canvas.getContext("2d").drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  _buildDocDef(logoBase64, paymentMethod, productionTime) {
    const { company, client, attendant, products } = this.quote;

    const header = {
      table: {
        widths: ["*"],
        body: [[{
          stack: logoBase64
            ? [{ image: logoBase64, width: 160, alignment: "center", margin: [0, 0, 0, 0] }]
            : [{ text: "Imperial Brindes", fontSize: 18, bold: true, color: this.COLOR_WHITE, alignment: "center" }],
          fillColor: this.COLOR_PRIMARY,
        }]],
      },
      layout: {
        hLineWidth: () => 0, vLineWidth: () => 0,
        paddingLeft: () => 10, paddingRight: () => 10,
        paddingTop: () => 12, paddingBottom: () => 4,
      },
    };

    const yellowBar = {
      // largura útil do A4: 595.28 - 30 de margem de cada lado
      canvas: [{ type: "rect", x: 0, y: 0, w: 595.28 - 60, h: 4, color: this.COLOR_YELLOW }],
      margin: [0, 0, 0, 10],
    };

    const title = {
      stack: [
        { text: "Proposta de Aquisição de Brindes", fontSize: 16, bold: true, color: this.COLOR_PRIMARY, alignment: "center" },
        { text: `Data: ${this.quote.getFormattedDate()}`, fontSize: 10, color: this.COLOR_TEXT, alignment: "center", margin: [0, 4, 0, 0] },
      ],
      margin: [0, 0, 0, 10],
    };

    const companyHeader = {
      table: {
        widths: ["*", "*"],
        body: [[
          { text: [{ text: "Razão Social: ", bold: true, color: this.COLOR_PRIMARY }, { text: company.getTradeName() }], fontSize: 9 },
          { text: [{ text: "CNPJ: ",         bold: true, color: this.COLOR_PRIMARY }, { text: company.getCnpj() }],       fontSize: 9 },
        ]],
      },
      layout: "noBorders",
      margin: [0, 0, 0, 6],
    };

    const companyDetails = {
      table: {
        widths: ["*"],
        body: [[{
          stack: [
            { text: [{ text: "Endereço: ",  bold: true, color: this.COLOR_PRIMARY }, { text: "R. Marcos Lombardi, 305 - Santos Dumont, Uberaba - MG, 38050-170" }], fontSize: 9, margin: [0, 2, 0, 2] },
            { text: [{ text: "Email: ",     bold: true, color: this.COLOR_PRIMARY }, { text: "contato@imperialbrindes.com.br", link: "https://imperialbrindes.com.br/index.php?route=information/contact", color: this.COLOR_TEXT, decoration: "underline" }], fontSize: 9, margin: [0, 2, 0, 2] },
            { text: [{ text: "Telefone: ",  bold: true, color: this.COLOR_PRIMARY }, { text: "(34) 3315-5809" }], fontSize: 9, margin: [0, 2, 0, 2] },
            { text: [{ text: "Whatsapp: ",  bold: true, color: this.COLOR_PRIMARY }, { text: "(34) 99990-1945" }], fontSize: 9, margin: [0, 2, 0, 2] },
          ],
          fillColor: this.COLOR_BG,
        }]],
      },
      layout: { hLineWidth: () => 0, vLineWidth: (i) => (i === 0 ? 3 : 0), vLineColor: () => this.COLOR_PRIMARY, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 6, paddingBottom: () => 6 },
      margin: [0, 0, 0, 8],
    };

    const clientHeader = {
      table: {
        widths: ["*", "*", "*"],
        body: [[
          { text: [{ text: "Cliente: ",  bold: true, color: this.COLOR_PRIMARY }, { text: client.getName() }],    fontSize: 9 },
          { text: [{ text: "Empresa: ",  bold: true, color: this.COLOR_PRIMARY }, { text: client.getCompany() }], fontSize: 9 },
          { text: [{ text: "CNPJ: ",     bold: true, color: this.COLOR_PRIMARY }, { text: client.getCnpj() }],    fontSize: 9 },
        ]],
      },
      layout: "noBorders",
      margin: [0, 0, 0, 10],
    };

    const tableHeader = [
      { text: "Imagem",      bold: true, color: this.COLOR_WHITE, fillColor: this.COLOR_PRIMARY, alignment: "center", fontSize: 9 },
      { text: "Produto",     bold: true, color: this.COLOR_WHITE, fillColor: this.COLOR_PRIMARY, alignment: "center", fontSize: 9 },
      { text: "Código",      bold: true, color: this.COLOR_WHITE, fillColor: this.COLOR_PRIMARY, alignment: "center", fontSize: 9 },
      { text: "Qtd.",        bold: true, color: this.COLOR_WHITE, fillColor: this.COLOR_PRIMARY, alignment: "center", fontSize: 9 },
      { text: "Preço Unit.", bold: true, color: this.COLOR_WHITE, fillColor: this.COLOR_PRIMARY, alignment: "center", fontSize: 9 },
      { text: "Preço Total", bold: true, color: this.COLOR_WHITE, fillColor: this.COLOR_PRIMARY, alignment: "center", fontSize: 9 },
    ];

    const productRows = products.map((product, idx) => {
      const bg = idx % 2 === 0 ? "#ffffff" : "#f0f8fb";

      const imgCell = product.image?.startsWith("data:")
        ? { image: product.image, width: 45, height: 45, alignment: "center", fillColor: bg }
        : { text: "—", alignment: "center", fillColor: bg, fontSize: 9 };

      const nameCell = product.link
        ? { text: product.name, link: product.link, color: this.COLOR_PRIMARY, decoration: "underline", bold: true, fontSize: 9, fillColor: bg }
        : { text: product.name || "—", fontSize: 9, fillColor: bg };

      return [
        imgCell,
        { ...nameCell, margin: [2, 0, 2, 0] },
        { text: String(product.code       || "—"), fontSize: 9, alignment: "center", fillColor: bg },
        { text: String(product.quantity   || "—"), fontSize: 9, alignment: "center", fillColor: bg },
        { text: String(product.unitPrice  || "—"), fontSize: 9, alignment: "center", fillColor: bg },
        { text: String(product.totalPrice || "—"), fontSize: 9, alignment: "center", fillColor: bg },
      ];
    });

    const productsTable = {
      table: { widths: [50, "*", 60, 35, 65, 65], headerRows: 1, body: [tableHeader, ...productRows], dontBreakRows: true },
      layout: {
        hLineWidth: (i, node) => (i === 0 || i === node.table.body.length ? 0 : 0.5),
        vLineWidth: () => 0,
        hLineColor: () => "#e0e0e0",
        paddingLeft: () => 6, paddingRight: () => 6,
        paddingTop: () => 6, paddingBottom: () => 6,
      },
    };

    const totalRow = {
      table: {
        widths: ["*"],
        body: [[{
          text: [{ text: "Valor Total: ", fontSize: 11 }, { text: this.quote.getFormattedTotal(), fontSize: 13, bold: true }],
          color: this.COLOR_WHITE, fillColor: this.COLOR_PRIMARY, alignment: "right",
        }]],
      },
      layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 10, paddingRight: () => 14, paddingTop: () => 8, paddingBottom: () => 8 },
      margin: [0, 0, 0, 12],
    };

    const pmText = paymentMethod  || PDFGenerator.DEFAULT_PAYMENT;
    const ptText = productionTime || PDFGenerator.DEFAULT_PRODUCTION;

    const generalInfo = {
      table: {
        widths: ["*"],
        body: [[{
          stack: [
            { text: [{ text: "FORMA DE PAGAMENTO: ",         bold: true, color: this.COLOR_PRIMARY }, { text: pmText }], fontSize: 9, margin: [0, 3, 0, 3] },
            { text: [{ text: "PRAZO DE PRODUÇÃO / ENTREGA: ", bold: true, color: this.COLOR_PRIMARY }, { text: ptText }], fontSize: 9, margin: [0, 3, 0, 3] },
            { text: [{ text: "ARTE: ",                        bold: true, color: this.COLOR_PRIMARY }, { text: "Fornecida pelo cliente em alta resolução (JPEG/PNG) ou vetorizada (SVG, EPS, PDF, CDR, AI)." }], fontSize: 9, margin: [0, 3, 0, 3] },
          ],
          fillColor: this.COLOR_BG,
        }]],
      },
      layout: { hLineWidth: () => 0, vLineWidth: (i) => (i === 0 ? 3 : 0), vLineColor: () => this.COLOR_PRIMARY, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 6, paddingBottom: () => 6 },
      margin: [0, 0, 0, 10],
    };

    const disclaimer = {
      table: {
        widths: ["*"],
        body: [[{
          text: "Por se tratar de um produto personalizado, não é possível cancelar ou devolver após o início da personalização. Conforme as normas do setor gráfico, podem ocorrer variações de até 15% na tonalidade das cores. Essas variações são consideradas normais e não caracterizam defeito.",
          fontSize: 9, color: this.COLOR_WARNING_TX, bold: true, alignment: "center", fillColor: this.COLOR_WARNING,
        }]],
      },
      layout: { hLineWidth: () => 0, vLineWidth: (i) => (i === 0 ? 3 : 0), vLineColor: () => this.COLOR_YELLOW, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 8, paddingBottom: () => 8 },
      margin: [0, 0, 0, 12],
    };

    const footer = {
      stack: [
        { text: "Estamos à disposição e aguardamos seu retorno. Um grande abraço e muito sucesso!", fontSize: 9, italics: true, color: this.COLOR_TEXT, alignment: "center", margin: [0, 0, 0, 4] },
        { text: [{ text: "Atenciosamente: " }, { text: attendant || "Imperial Brindes", bold: true, color: this.COLOR_PRIMARY, fontSize: 11 }], fontSize: 9, alignment: "center" },
      ],
    };

    return {
      pageSize: "A4",
      pageMargins: [30, 30, 30, 30],
      content: [header, yellowBar, title, companyHeader, companyDetails, clientHeader, productsTable, totalRow, generalInfo, disclaimer, footer],
      defaultStyle: { font: "Roboto", fontSize: 10, color: this.COLOR_TEXT },
    };
  }

  // Monta o PDF (o mesmo para a prévia e para o download) e o nome do arquivo.
  async build(paymentMethod = null, productionTime = null) {
    if (typeof pdfMake === "undefined") throw new Error("pdfmake not loaded");

    const logo      = await this._logoToBase64();
    const docDef    = this._buildDocDef(logo, paymentMethod, productionTime);
    // Ex.: "proposta de aquisição de brindes lyvia 19-11-2026" (sem caracteres proibidos no Windows)
    const who      = this.quote.client.name || this.quote.client.company || "";
    const title    = `proposta de aquisição de brindes ${who} ${this.quote.getFormattedDate().replaceAll("/", "-")}`
      .toLocaleLowerCase("pt-BR").replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim();
    docDef.info    = { title };

    return { pdf: pdfMake.createPdf(docDef), filename: `${title}.pdf` };
  }
}
