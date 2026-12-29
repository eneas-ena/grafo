# Grafo

Editor de texto do Bispo Enéas Araújo (Igreja Vidas), no estilo do Word, que roda no navegador e no iPad.

**Endereço:** https://eneas-ena.github.io/grafo

## O que faz
- Documentos com páginas, estilos, tabelas, imagens, colunas, notas, Bíblia (Inserir versículo) e exportação em Word, PDF e HTML.
- IA para escrever, corrigir e traduzir (as respostas aparecem marcadas como geradas por IA).
- Todo texto que a IA escreve (sermão, estudo de célula, devocional, aula, reescrita, conversa) segue o Perfil Teológico do Bispo (Prompt Mestre nº 001, v1.0), fixo no código em `PERFIL_TEOLOGICO` (src/ia.js). Nos Ajustes da IA só entram acréscimos.
- Revisão doutrinária (aba IA): marca, só na tela, os trechos que não batem com o Perfil Teológico (texto completo em src/prompt-mestre.js); o autor decide se deixa assim ou altera.
- Reduzir / ampliar (aba IA): ajusta o texto em % mantendo títulos, pontos, frases de impacto e versículos.
- Mover texto marcado: entende linhas (parágrafo comum ou cada linha entre quebras Shift+Enter); linha inteira vai inteira. Mac: clicar no texto marcado e arrastar; ⌥⇧↑/↓ sobe e desce a linha (em lista, o item). iPad: barrinha ↑ ✥ ↓ na margem esquerda (setas sobem e descem; ✥ arrasta).
- Gerar slides com IA (aba IA ou ✦ IA nos slides): monta a apresentação a partir do sermão aberto (moderno, minimalista, letras grandes); o texto dos versículos vem da Bíblia do Grafo, nunca da IA. "Enxugar o texto deste slide" deixa o slide com até 3 linhas curtas.
- Livro digital (.epub): em Salvar como (o documento vira capítulos a cada Título 1) e em Livros → EPUB; com capa, folha de rosto, sumário e notas. Validado com o EPUBCheck.
- Ortografia ao digitar (aba Revisão): Hunspell (hunspell-asm, MIT) com o dicionário VERO pt-BR (LGPL-3.0 ou MPL-2.0, ver public/ortografia/LICENCA-VERO.txt), num worker (public/ortografia-worker.js, gerado de codigo/ortografia-worker.js com esbuild). As marcas do dicionário foram convertidas para FLAG num. "Meu dicionário" fica na conta (user_metadata grafo_dicionario). Revisão gramatical = Corrigir da IA.
- Notas de exegese (n1, n2…): coluna à direita na tela; no papel, Word e EPUB, lista "Notas de exegese" no fim do texto (ou de cada capítulo). "Sugerir exegese" (aba IA) propõe notas para aprovar.
- Ajuda: F1, ⌘? ou o ícone ? no alto.
- PDF com senha: o Grafo pede a senha ao abrir (carregarPdf em src/pdf.js); ela fica só na memória da sessão. Ler, anotar e imprimir funcionam; mexer nas páginas (pdf-lib) não, e o Grafo avisa.
- PDFs: leitura, marca-texto, anotações, páginas (inserir, excluir, girar, mover, juntar) e impressão. Ficam em "Meus documentos" e na nuvem (balde `grafo`, pasta `<usuário>/pdfs/`), sincronizando entre aparelhos.
- Livros: capítulos em ordem, folha de rosto, sumário, medidas da gráfica (tamanho final, margens interna/externa, sangria, área de segurança, marcas de corte) e "Preparar para gráfica", que gera o PDF com sangria, margens espelhadas, TrimBox/BleedBox e páginas até múltiplo de 4.
- Arquivos de fora (.docx, .xlsx, .pptx): ao abrir, o Grafo avisa o que o arquivo tem e ele não guarda (macros, tabela dinâmica, comentários, gráficos, controle de alterações, fórmulas desconhecidas…) e lembra disso ao salvar no mesmo formato.
- Configurar página e texto: margens, fonte, tamanho, entrelinhas, alinhamento, espaço e recuo; "Salvar como meu padrão" faz todo documento novo nascer assim (guardado na conta, vale no Mac e no iPad).
- Apresentações: montar slides, apresentar (inclusive no datashow com visão do pregador) e salvar em PPTX.
- Planilhas: fórmulas em português, XLSX/CSV, ordenar, filtrar, destacar, gráficos e IA.
- Editor de código (só para o administrador).
- Abas com vários arquivos abertos, sincronizadas entre Mac e iPad.

## Como funciona
- Página única (`index.html`) gerada com Vite. Arquivos que só carregam quando precisam: `codigo.js` (editor de código), `pptx.js` (PowerPoint), `planilha.js` (planilhas), `pdf*.mjs` (PDF).
- Login pelo `porteiro.js` (e-mail e senha do Supabase, sessão `bispo-auth`). Novas contas dependem da aprovação do administrador.
- Dados no Supabase (projeto principal): tabela `grafo_documentos` e o bucket `grafo` (imagens das apresentações e os PDFs). Cada conta só enxerga os próprios documentos (regras de acesso no banco).
- A IA passa pelo worker `promptflow-ia`; nenhuma chave secreta fica neste repositório (só a chave pública do Supabase, que é feita para ficar no navegador).
- `sw.js` guarda o app no aparelho; o Grafo avisa quando há versão nova ("Atualizar agora").

## Privacidade
Os textos de cada pessoa ficam na conta dela. Ao usar a IA, só o trecho escolhido é enviado ao serviço de IA para gerar a resposta. Pedidos sobre dados: eneaspr+vidas@gmail.com.

## Publicação
Arquivos enviados pela interface web do GitHub. A versão aparece no topo do app (ex.: v0.20.2) e no nome do cache em `sw.js`.
