// Preenche razões sociais e atendentes a partir do config.json
let companies = [];
Config.load()
  .then((config) => {
    companies = config.companies;
    const add = (selectId, value, label) => document.getElementById(selectId).append(new Option(label, value));
    companies.forEach((c, i) => add("valorRazaoSocial", i, c.label));
    config.attendants.forEach((a) => add("atendente", a.fullName, a.label));
  })
  .catch((err) => Dialog.alert(err.message));

document.getElementById("gerarOrcamento").addEventListener("click", async (e) => {
  e.preventDefault();

  const companyIndex = document.getElementById("valorRazaoSocial").value;
  const attendant    = document.getElementById("atendente").value;

  if (companyIndex === "" || !attendant) {
    Dialog.alert("Preencha os campos obrigatórios!");
    return;
  }

  // o orçamento guarda a razão social e o CNPJ, não uma referência ao config.json
  const company   = companies[companyIndex];
  const popupData = {
    nomeCliente:  document.getElementById("nomeCliente").value.trim(),
    nomeEmpresa:  document.getElementById("nomeEmpresa").value.trim(),
    cnpjCliente:  document.getElementById("cnpjCliente").value.trim(),
    atendente:    attendant,
    razaoSocial:  company.tradeName,
    cnpjEmpresa:  company.cnpj,
  };

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: async () => {
        // Imagens abaixo da tela ainda não carregaram (lazy loading) e, desenhadas assim,
        // viram quadrado preto. Carrega cada uma de novo e só desenha depois de pronta.
        const toDataUrl = async (imgEl) => {
          const src = imgEl.dataset.src || imgEl.currentSrc || imgEl.src;
          try {
            const img = new Image();
            img.src = src;
            await img.decode();
            const canvas = document.createElement("canvas");
            canvas.width  = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext("2d");
            // JPEG não tem transparência: sem fundo branco, PNG transparente vira preto
            ctx.fillStyle = "#fff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            return canvas.toDataURL("image/jpeg", 0.8);
          } catch {
            return src; // o preview tenta converter de novo pela URL
          }
        };

        const rows = [...document.querySelectorAll("#content table tbody tr")];

        const products = await Promise.all(rows.map(async (row) => {
          const imgEl  = row.querySelector("td img");
          const nameEl = row.querySelector("td:nth-child(2) a");
          if (!nameEl) return null;

          // produto sem foto no site não tem <img>; o preview avisa
          const image = imgEl ? await toDataUrl(imgEl) : null;

          return {
            imagem:        image,
            nome:          nameEl.innerText.trim()                               || null,
            link:          nameEl.href                                           || null,
            codigo:        row.querySelector("td:nth-child(3)")?.innerText?.trim() || null,
            quantidade:    row.querySelector("td:nth-child(4) input")?.value      || null,
            precoUnitario: row.querySelector("td:nth-child(5)")?.innerText?.trim() || null,
            precoTotal:    row.querySelector("td:nth-child(6)")?.innerText?.trim() || null,
          };
        }));

        return products.filter(Boolean);
      },
    });

    const products = result[0].result;

    if (!products?.length) {
      Dialog.alert("Nenhum produto encontrado no carrinho!");
      return;
    }

    const quoteId = `quote_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

    // Limpa orçamentos abandonados há mais de 1 dia (o id guarda o horário de criação),
    // para o storage não crescer para sempre (cada orçamento guarda as imagens).
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    const all   = await chrome.storage.local.get(null);
    const stale = Object.keys(all).filter((key) => {
      // toEdit_ e currentQuote: chaves da versão antiga
      const createdAt = /^(?:data|edited|toEdit)_quote_(\d+)_/.exec(key)?.[1];
      return key === "currentQuote" || (createdAt && Date.now() - Number(createdAt) > ONE_DAY_MS);
    });
    if (stale.length) await chrome.storage.local.remove(stale);

    await chrome.storage.local.set({
      [`data_${quoteId}`]: { popupData, quoteProducts: products, timestamp: Date.now() },
    });

    chrome.tabs.create({ url: chrome.runtime.getURL(`src/preview/preview.html?id=${quoteId}`) });
  } catch (err) {
    console.error("[popup] Error collecting products:", err);
    Dialog.alert("Erro ao coletar produtos: " + err.message);
  }
});
