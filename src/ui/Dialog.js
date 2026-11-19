// Avisos e confirmações dentro da página, no lugar do alert/confirm do navegador.
// Usa o <dialog> nativo: Esc fecha (equivale a cancelar) e o foco fica preso na janela.
class Dialog {
  static alert(message) {
    return Dialog._open(message, [{ label: "OK", value: true, primary: true }]);
  }

  // Resolve true no botão de confirmar; false no cancelar ou no Esc.
  static confirm(message, okLabel = "Confirmar", cancelLabel = "Cancelar") {
    return Dialog._open(message, [
      { label: cancelLabel, value: false },
      { label: okLabel, value: true, primary: true },
    ]);
  }

  static _open(message, buttons) {
    return new Promise((resolve) => {
      const dialog = document.createElement("dialog");
      dialog.className = "ib-dialog";

      const text = document.createElement("p");
      text.textContent = message;

      const actions = document.createElement("div");
      actions.className = "ib-dialog-actions";
      for (const { label, value, primary } of buttons) {
        const btn = document.createElement("button");
        btn.type        = "button";
        btn.textContent = label;
        if (primary) btn.className = "ib-primary";
        btn.addEventListener("click", () => dialog.close(String(value)));
        actions.append(btn);
      }

      dialog.append(text, actions);
      dialog.addEventListener("close", () => {
        dialog.remove();
        resolve(dialog.returnValue === "true");
      });
      document.body.append(dialog);
      dialog.showModal();
      actions.lastChild.focus();
    });
  }
}
