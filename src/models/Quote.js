class Quote {
  constructor(company, client, attendant, products = []) {
    this.company   = company;
    this.client    = client;
    this.attendant = attendant;
    this.products  = products;
    this.date      = new Date();
  }

  calcTotal() {
    return this.products.reduce((sum, p) => sum + p.calcTotal(), 0);
  }

  getFormattedTotal() {
    return this.calcTotal().toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  getFormattedDate() {
    return this.date.toLocaleDateString("pt-BR");
  }

  async convertProductImages(converter) {
    await Promise.all(this.products.map((p) => p.convertImage(converter)));
  }
}
