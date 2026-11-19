class Product {
  constructor(data) {
    this.image        = data.imagem        || null;
    this.name         = data.nome          || "-";
    this.link         = data.link          || null;
    this.code         = data.codigo        || "-";
    this.quantity     = data.quantidade    || "-";
    this.unitPrice    = data.precoUnitario || "-";
    this.totalPrice   = data.precoTotal    || "-";
    this.isExtra      = data.isAcrescimo   || false;
  }

  async convertImage(converter) {
    if (this.image && !this.image.startsWith("data:")) {
      this.image = await converter.toBase64(this.image);
    }
  }

  // "R$ 1.234,56" -> 1234.56; texto sem número -> 0
  static parsePrice(value) {
    if (typeof value === "number") return value;
    return parseFloat(String(value ?? "").replace(/[^\d,]/g, "").replace(",", ".")) || 0;
  }

  calcTotal() {
    return Product.parsePrice(this.totalPrice);
  }
}
