class Client {
  constructor(name = "", company = "", cnpj = "") {
    this.name = name;
    this.company = company;
    this.cnpj = cnpj;
  }

  getName()    { return this.name    || "---"; }
  getCompany() { return this.company || "---"; }
  getCnpj()    { return this.cnpj    || "---"; }

  static fromJSON(data) {
    return new Client(data.nomeCliente, data.nomeEmpresa, data.cnpjCliente);
  }
}
