import { readdir, readFile, writeFile, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const RAIZ = process.cwd();
const PASTAS_IMAGENS = ['public', 'src'];
const PASTAS_CODIGO = ['src'];
const ARQUIVOS_CODIGO_RAIZ = ['index.html'];
const IGNORAR = new Set(['node_modules', 'dist', '.git', '.vercel']);
const EXT_IMAGEM = /\.(jpe?g|png)$/i;
const EXT_CODIGO = /\.(jsx?|tsx?|mjs|css|scss|html)$/i;
const NAO_TROCAR_NA_LINHA = /og:image|twitter:image|"image"\s*:/;

const args = process.argv.slice(2);
const opcao = (nome, padrao) => {
  const achado = args.find((a) => a.startsWith('--' + nome + '='));
  return achado ? Number(achado.split('=')[1]) : padrao;
};
const SIMULAR = args.includes('--simular');
const APAGAR = args.includes('--apagar');
const QUALIDADE = opcao('qualidade', 80);
const LARGURA_MAX = opcao('largura', 1920);

async function listar(pasta, filtro) {
  let entradas;
  try {
    entradas = await readdir(pasta, { withFileTypes: true });
  } catch {
    return [];
  }
  const resultado = [];
  for (const e of entradas) {
    if (IGNORAR.has(e.name)) continue;
    const caminho = path.join(pasta, e.name);
    if (e.isDirectory()) resultado.push(...(await listar(caminho, filtro)));
    else if (filtro.test(e.name)) resultado.push(caminho);
  }
  return resultado;
}

const kb = (bytes) => (bytes / 1024).toFixed(0) + ' KB';

async function converter(imagens) {
  const convertidas = new Set();
  let antes = 0;
  let depois = 0;

  for (const origem of imagens) {
    const destino = origem.replace(EXT_IMAGEM, '.webp');
    const tamanhoAntes = (await stat(origem)).size;

    if (SIMULAR) {
      console.log('  [simulação] ' + path.relative(RAIZ, origem));
      convertidas.add(path.resolve(origem));
      continue;
    }

    try {
      await sharp(origem)
        .rotate()
        .resize({ width: LARGURA_MAX, withoutEnlargement: true })
        .webp({ quality: QUALIDADE, effort: 5 })
        .toFile(destino);
    } catch (erro) {
      console.log('  ✗ ' + path.relative(RAIZ, origem) + ' — ' + erro.message);
      continue;
    }

    const tamanhoDepois = (await stat(destino)).size;
    antes += tamanhoAntes;
    depois += tamanhoDepois;
    convertidas.add(path.resolve(origem));
    console.log('  ✓ ' + path.relative(RAIZ, origem) + '  ' + kb(tamanhoAntes) + ' → ' + kb(tamanhoDepois));
  }

  return { convertidas, antes, depois };
}

function resolverCaminho(ref, arquivoCodigo) {
  const limpo = ref.split(/[?#]/)[0];
  if (limpo.startsWith('/')) return path.resolve(RAIZ, 'public', '.' + limpo);
  if (limpo.startsWith('./') || limpo.startsWith('../')) return path.resolve(path.dirname(arquivoCodigo), limpo);
  if (limpo.startsWith('@/')) return path.resolve(RAIZ, 'src', limpo.slice(2));
  return null;
}

async function atualizarCodigo(convertidas) {
  const arquivos = [
    ...ARQUIVOS_CODIGO_RAIZ.map((a) => path.join(RAIZ, a)),
    ...(await Promise.all(PASTAS_CODIGO.map((p) => listar(path.join(RAIZ, p), EXT_CODIGO)))).flat(),
  ];
  const padrao = /[^\s"'`()=,]+\.(?:jpe?g|png)(?=[?#"'`)\s,]|$)/gi;
  let totalTrocas = 0;
  const protegidos = new Set();
  const avisos = [];

  for (const arquivo of arquivos) {
    let conteudo;
    try {
      conteudo = await readFile(arquivo, 'utf8');
    } catch {
      continue;
    }

    let trocas = 0;
    const novo = conteudo
      .split('\n')
      .map((linha) => {
        const protegida = NAO_TROCAR_NA_LINHA.test(linha);
        return linha.replace(padrao, (ref) => {
          const externo = /^(https?:)?\/\//i.test(ref);
          if (protegida) {
            const local = externo ? resolverCaminho(new URL(ref, 'https://x').pathname, arquivo) : resolverCaminho(ref, arquivo);
            if (local) protegidos.add(local);
            return ref;
          }
          if (externo || ref.startsWith('data:')) return ref;
          const absoluto = resolverCaminho(ref, arquivo);
          if (!absoluto || !convertidas.has(absoluto)) {
            avisos.push(path.relative(RAIZ, arquivo) + ': ' + ref);
            return ref;
          }
          trocas++;
          return ref.replace(EXT_IMAGEM, '.webp');
        });
      })
      .join('\n');

    if (trocas > 0) {
      totalTrocas += trocas;
      console.log('  ✎ ' + path.relative(RAIZ, arquivo) + '  (' + trocas + ' referência' + (trocas > 1 ? 's' : '') + ')');
      if (!SIMULAR) await writeFile(arquivo, novo);
    }
  }

  if (avisos.length > 0) {
    console.log('\n  ⚠ Referências que não foram trocadas (confira à mão):');
    for (const a of avisos) console.log('    ' + a);
  }

  return { totalTrocas, protegidos };
}

async function main() {
  console.log('\nProcurando imagens em: ' + PASTAS_IMAGENS.join(', '));
  const imagens = (await Promise.all(PASTAS_IMAGENS.map((p) => listar(path.join(RAIZ, p), EXT_IMAGEM)))).flat();

  if (imagens.length === 0) {
    console.log('Nenhuma imagem JPG/JPEG/PNG encontrada. Rode o script na raiz do projeto.\n');
    return;
  }

  console.log(imagens.length + ' imagens encontradas.\n\nConvertendo para WebP (qualidade ' + QUALIDADE + ', largura máx. ' + LARGURA_MAX + 'px):');
  const { convertidas, antes, depois } = await converter(imagens);

  console.log('\nAtualizando referências no código:');
  const { totalTrocas: trocas, protegidos } = await atualizarCodigo(convertidas);
  if (trocas === 0) console.log('  nenhuma referência encontrada');

  if (APAGAR && !SIMULAR) {
    console.log('\nApagando originais:');
    for (const arquivo of convertidas) {
      if (protegidos.has(arquivo)) {
        console.log('  ⏭ ' + path.relative(RAIZ, arquivo) + ' (mantido: usado na prévia de compartilhamento)');
        continue;
      }
      await unlink(arquivo);
      console.log('  🗑 ' + path.relative(RAIZ, arquivo));
    }
  }

  console.log('\n────────────────────────────────');
  console.log('Imagens convertidas: ' + convertidas.size + ' de ' + imagens.length);
  console.log('Referências trocadas: ' + trocas);
  if (!SIMULAR && antes > 0) {
    const economia = Math.round((1 - depois / antes) * 100);
    console.log('Tamanho: ' + kb(antes) + ' → ' + kb(depois) + '  (' + economia + '% menor)');
  }
  if (SIMULAR) console.log('Modo simulação: nada foi alterado.');
  else if (!APAGAR) console.log('Os originais foram mantidos. Depois de testar, rode com --apagar para removê-los.');
  console.log('');
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});