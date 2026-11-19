// Abre o popup quando o botão "Gerar orçamento" do carrinho é clicado.
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg !== "abrirPopup") return;
  chrome.action.openPopup({ windowId: sender.tab.windowId })
    .then(() => sendResponse(true), () => sendResponse(false));
  return true; // resposta assíncrona
});
