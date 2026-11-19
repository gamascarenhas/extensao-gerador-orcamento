class Company {
  // razão social e CNPJ escolhidos no popup (vêm do config.json)
  constructor(tradeName, cnpj) {
    this.tradeName = tradeName || "---";
    this.cnpj      = cnpj      || "---";
  }

  getTradeName() { return this.tradeName; }
  getCnpj()      { return this.cnpj; }
}
