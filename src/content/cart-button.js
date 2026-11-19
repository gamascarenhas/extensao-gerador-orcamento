// Adiciona "Gerar orçamento" ao lado de "Finalizar pedido" no carrinho; o clique abre o popup da extensão.
(() => {
  const finalizar = [...document.querySelectorAll("#content a, #content button")]
    .find((el) => /finalizar pedido/i.test(el.textContent));
  if (!finalizar || !document.querySelector("#content table tbody tr")) return;

  const btn = document.createElement("a");
  btn.href        = "#";
  btn.className   = finalizar.className; // mesmo visual do botão do site
  btn.textContent = "Gerar orçamento";
  btn.style.marginRight = "8px";
  // azul da marca com texto branco; "important" vence o CSS do site (inclusive no hover)
  btn.style.setProperty("background", "#066e94", "important");
  btn.style.setProperty("color", "#fff", "important");
  // sem borda, contorno ou sublinhado (o site aplica isso no hover/foco)
  btn.style.setProperty("border", "none", "important");
  btn.style.setProperty("outline", "none", "important");
  btn.style.setProperty("box-shadow", "none", "important");
  btn.style.setProperty("text-decoration", "none", "important");

  btn.addEventListener("click", async (e) => {
    e.preventDefault();

    let opened;
    try {
      opened = await chrome.runtime.sendMessage("abrirPopup");
    } catch {
      // a extensão foi recarregada/atualizada e este script ficou desconectado dela
      // (sendMessage lança erro na hora): recarregar a página carrega o script novo
      await Dialog.alert("A extensão foi atualizada. A página será recarregada; depois clique de novo em Gerar orçamento.");
      location.reload();
      return;
    }

    if (!opened) Dialog.alert("Clique no ícone da extensão Orçamento Imperial Brindes na barra do Chrome para gerar o orçamento.");
  });

  finalizar.before(btn);
})();
