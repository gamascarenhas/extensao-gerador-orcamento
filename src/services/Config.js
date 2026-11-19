// Dados da empresa ficam em config.json (fora do git), na raiz da extensão.
// Modelo público: config.example.json. Para adicionar empresa ou atendente, basta incluir no arquivo.
class Config {
  static async load() {
    let res;
    try {
      res = await fetch(chrome.runtime.getURL("config.json"));
    } catch {
      res = null;
    }
    if (!res?.ok) {
      throw new Error("Arquivo config.json não encontrado na pasta da extensão. Copie config.example.json para config.json e preencha.");
    }

    try {
      return Config.fromJSON(await res.json());
    } catch (err) {
      throw new Error(`config.json com erro (confira vírgulas e aspas): ${err.message}`);
    }
  }

  static fromJSON({ empresas = [], atendentes = [] }) {
    return {
      companies: empresas.map((e) => ({ label: e.nomeCurto, tradeName: e.razaoSocial, cnpj: e.cnpj })),
      attendants: atendentes.map((a) => ({ label: a.nomeCurto, fullName: a.nomeCompleto || a.nomeCurto })),
    };
  }
}
