class ImageConverter {
  // Baixa a imagem pela extensão: com host_permissions no manifest o fetch não depende
  // de CORS (o site não envia Access-Control-Allow-Origin). Tenta 3 vezes antes de desistir.
  static async toBase64(url, tries = 3) {
    for (let i = 0; i < tries; i++) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const bitmap = await createImageBitmap(await res.blob());

        const canvas = document.createElement("canvas");
        canvas.width  = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext("2d");
        // JPEG não tem transparência: sem fundo branco, PNG transparente vira preto
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0);
        return canvas.toDataURL("image/jpeg", 0.8);
      } catch (err) {
        console.warn(`[ImageConverter] tentativa ${i + 1} falhou para ${url}:`, err);
        // falha de rede curta ou 503 costuma passar em meio segundo
        if (i < tries - 1) await new Promise((r) => setTimeout(r, 500 * (i + 1)));
      }
    }
    return url;
  }
}
