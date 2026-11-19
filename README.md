# Orçamento Imperial Brindes

Extensão para Google Chrome que automatiza a geração de orçamentos em PDF a partir do carrinho de compras do site da Imperial Brindes.

## Como funciona

1. Acesse o site da Imperial Brindes e monte o carrinho com os produtos desejados
2. Clique no ícone da extensão
3. Preencha os dados do cliente e selecione o atendente
4. Clique em **Gerar Orçamento** — a extensão coleta os produtos automaticamente
5. Revise o preview, edite se necessário e clique em **Gerar PDF**

## Funcionalidades

- Coleta automática de produtos, imagens e preços do carrinho
- Preview do orçamento antes de gerar o PDF
- Edição de produtos, quantidades, preços e forma de pagamento
- Adição de itens extras (acréscimos)
- Geração de PDF vetorial com pdfmake — texto selecionável e sem JavaScript embutido
- Suporte a múltiplas razões sociais

## Estrutura do projeto

```
ExtensionImperialBrindes/
├── manifest.json
├── config.example.json → modelo do config.json (razões sociais, CNPJs, atendentes; fora do git)
├── assets/
│   ├── icons/
│   └── images/
├── lib/
│   ├── pdf.min.js         → pdf.js 3.11.174 (desenha a prévia das páginas)
│   ├── pdf.worker.min.js
│   ├── pdfmake.min.js
│   └── vfs_fonts.js
├── tests/              → node --test (preço, config, PDF sem JavaScript)
└── src/
    ├── background.js   → abre o popup pelo botão do carrinho
    ├── content/        → botão "Gerar orçamento" na página do carrinho
    ├── models/
    ├── services/
    ├── ui/             → janelas de aviso/confirmação (Dialog.js)
    ├── popup/          → interface de coleta de dados
    ├── preview/        → prévia em folhas A4 e download do PDF
    └── editor/         → edição do orçamento
```

## Instalação

1. Baixe ou clone este repositório
2. Copie `config.example.json` para `config.json` e preencha razões sociais, CNPJs e atendentes
   (o `config.json` fica fora do git; peça o arquivo preenchido a quem administra a extensão)
3. No Chrome, acesse `chrome://extensions`
4. Ative o **Modo do desenvolvedor** (canto superior direito)
5. Clique em **Carregar sem compactação** e selecione a pasta do projeto

## Requisitos

- Google Chrome
- Acesso ao site [imperialbrindes.com.br](https://imperialbrindes.com.br)
