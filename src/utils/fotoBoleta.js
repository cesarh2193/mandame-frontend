// Prepara la foto de una boleta antes de subirla: busca el papel en la
// foto, lo recorta con un pequeño margen, lo deja vertical y la achica a
// un tamaño razonable (menos datos móviles y menos espacio en Drive).
//
// La detección es simple y liviana (sin librerías): la boleta suele ser
// papel claro sobre un fondo más oscuro, así que se separan los píxeles
// claros de los oscuros y se toma la mancha clara más grande. Si no se
// encuentra un papel claro (fondo blanco, poca luz, foto ya recortada),
// se deja la foto completa: nunca se recorta "a ciegas".

const LADO_MAXIMO = 2000;   // px del lado mayor de la imagen final
const LADO_ANALISIS = 320;  // px del lado mayor de la copia chica que se analiza
const AREA_MINIMA = 0.12;   // el papel debe ocupar al menos el 12 % de la foto
const CASI_TODA = 0.92;     // si ya ocupa el 92 % de ancho y alto, no se recorta
const MARGEN = 0.05;        // margen alrededor del papel (5 % del lado mayor)
// Las partes del papel en sombra quedan más oscuras que el umbral; se suman
// a la mancha si pasan este punto entre el tono medio del fondo y el del papel.
const TOLERANCIA_SOMBRA = 0.35;

/**
 * Lee la foto y propone recorte y giro. Devuelve null si el navegador no
 * puede abrir la imagen (por ejemplo HEIC en una computadora): en ese
 * caso se sube el archivo tal cual y el servidor la convierte.
 */
export async function analizarFotoBoleta(archivo) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  } catch {
    return null;
  }
  let recorte = null;
  try {
    recorte = detectarPapel(bitmap);
  } catch {
    recorte = null;
  }
  const r = recorte || { w: bitmap.width, h: bitmap.height };
  const giro = r.w > r.h ? 90 : 0;
  return { bitmap, recorte, giro };
}

/** Dibuja la foto con el recorte y giro dados y la devuelve como JPG. */
export function dibujarFotoBoleta(bitmap, recorte, giro) {
  const r = recorte || { x: 0, y: 0, w: bitmap.width, h: bitmap.height };
  const escala = Math.min(1, LADO_MAXIMO / Math.max(r.w, r.h));
  const ancho = Math.max(1, Math.round(r.w * escala));
  const alto = Math.max(1, Math.round(r.h * escala));
  const acostada = giro % 180 !== 0;

  const canvas = document.createElement('canvas');
  canvas.width = acostada ? alto : ancho;
  canvas.height = acostada ? ancho : alto;
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((giro * Math.PI) / 180);
  ctx.drawImage(bitmap, r.x, r.y, r.w, r.h, -ancho / 2, -alto / 2, ancho, alto);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo preparar la foto.'))), 'image/jpeg', 0.88);
  });
}

function detectarPapel(bitmap) {
  const escala = LADO_ANALISIS / Math.max(bitmap.width, bitmap.height);
  const w = Math.max(1, Math.round(bitmap.width * escala));
  const h = Math.max(1, Math.round(bitmap.height * escala));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const total = w * h;
  const gris = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    gris[i] = (data[i * 4] * 299 + data[i * 4 + 1] * 587 + data[i * 4 + 2] * 114) / 1000;
  }

  const caja = buscarPapel(gris, w, h);
  if (!caja) return null;

  // Coordenadas en la foto original, con margen y sin salirse de ella.
  const margen = MARGEN * Math.max(w, h);
  const x0 = Math.max(0, (caja.minX - margen) / escala);
  const y0 = Math.max(0, (caja.minY - margen) / escala);
  const x1 = Math.min(bitmap.width, (caja.maxX + 1 + margen) / escala);
  const y1 = Math.min(bitmap.height, (caja.maxY + 1 + margen) / escala);
  return { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
}

/**
 * Busca el papel en una imagen en grises (w×h). Devuelve la caja
 * {minX, maxX, minY, maxY} o null si no conviene recortar.
 *
 * 1) Toma la mancha clara más grande (píxeles sobre el umbral de Otsu).
 * 2) La hace crecer hacia los vecinos algo más oscuros: así entra la parte
 *    del papel que quedó en sombra y no se corta el borde de la boleta.
 * Si al crecer se come casi toda la foto (fondo parecido al papel), se
 * deja la foto completa: es mejor no recortar que cortar la boleta.
 */
export function buscarPapel(gris, w, h) {
  const total = w * h;
  const otsu = umbralOtsu(gris);
  if (!otsu) return null; // foto pareja, sin papel que se distinga del fondo
  const { umbral, mediaOscura, mediaClara } = otsu;

  // Mancha clara más grande (vecinos arriba/abajo/izquierda/derecha).
  const marca = new Int32Array(total); // 0 = sin visitar; n = mancha n
  const pila = new Int32Array(total);
  let mejor = null;
  let numero = 0;
  for (let inicio = 0; inicio < total; inicio++) {
    if (marca[inicio] || gris[inicio] <= umbral) continue;
    numero++;
    let tope = 0;
    pila[tope++] = inicio;
    marca[inicio] = numero;
    let cantidad = 0;
    while (tope > 0) {
      const p = pila[--tope];
      cantidad++;
      const x = p % w;
      if (x > 0 && !marca[p - 1] && gris[p - 1] > umbral) { marca[p - 1] = numero; pila[tope++] = p - 1; }
      if (x < w - 1 && !marca[p + 1] && gris[p + 1] > umbral) { marca[p + 1] = numero; pila[tope++] = p + 1; }
      if (p >= w && !marca[p - w] && gris[p - w] > umbral) { marca[p - w] = numero; pila[tope++] = p - w; }
      if (p + w < total && !marca[p + w] && gris[p + w] > umbral) { marca[p + w] = numero; pila[tope++] = p + w; }
    }
    if (!mejor || cantidad > mejor.cantidad) mejor = { cantidad, numero };
  }
  if (!mejor || mejor.cantidad < total * AREA_MINIMA) return null;

  // Crecer la mancha elegida hacia las zonas en sombra.
  const umbralBajo = Math.min(umbral, mediaOscura + (mediaClara - mediaOscura) * TOLERANCIA_SOMBRA);
  const dentro = new Uint8Array(total);
  let tope = 0;
  for (let p = 0; p < total; p++) {
    if (marca[p] === mejor.numero) { dentro[p] = 1; pila[tope++] = p; }
  }
  let minX = w, maxX = 0, minY = h, maxY = 0, cantidad = 0;
  while (tope > 0) {
    const p = pila[--tope];
    cantidad++;
    const x = p % w;
    const y = (p - x) / w;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (x > 0 && !dentro[p - 1] && gris[p - 1] > umbralBajo) { dentro[p - 1] = 1; pila[tope++] = p - 1; }
    if (x < w - 1 && !dentro[p + 1] && gris[p + 1] > umbralBajo) { dentro[p + 1] = 1; pila[tope++] = p + 1; }
    if (p >= w && !dentro[p - w] && gris[p - w] > umbralBajo) { dentro[p - w] = 1; pila[tope++] = p - w; }
    if (p + w < total && !dentro[p + w] && gris[p + w] > umbralBajo) { dentro[p + w] = 1; pila[tope++] = p + w; }
  }

  const anchoPapel = maxX - minX + 1;
  const altoPapel = maxY - minY + 1;
  if (anchoPapel >= w * CASI_TODA && altoPapel >= h * CASI_TODA) return null;
  // El papel es un rectángulo: si la mancha llena poco su caja, se metió
  // fondo o sombras raras; no se arriesga el recorte.
  if (cantidad < anchoPapel * altoPapel * 0.6) return null;
  return { minX, maxX, minY, maxY };
}

// Umbral que mejor separa claros de oscuros (método de Otsu). null si la
// foto casi no tiene contraste.
function umbralOtsu(gris) {
  const hist = new Array(256).fill(0);
  for (const g of gris) hist[g]++;
  const total = gris.length;
  let sumaTotal = 0;
  for (let i = 0; i < 256; i++) sumaTotal += i * hist[i];

  let sumaFondo = 0, pesoFondo = 0, mejorVarianza = 0, umbral = null, mediaOscura = 0, mediaClara = 0;
  for (let t = 0; t < 256; t++) {
    pesoFondo += hist[t];
    if (!pesoFondo) continue;
    const pesoFrente = total - pesoFondo;
    if (!pesoFrente) break;
    sumaFondo += t * hist[t];
    const mediaFondo = sumaFondo / pesoFondo;
    const mediaFrente = (sumaTotal - sumaFondo) / pesoFrente;
    const varianza = pesoFondo * pesoFrente * (mediaFondo - mediaFrente) ** 2;
    if (varianza > mejorVarianza) {
      mejorVarianza = varianza;
      umbral = t;
      mediaOscura = mediaFondo;
      mediaClara = mediaFrente;
    }
  }
  // Diferencia de medias menor a ~25 niveles de gris: no hay papel claro distinguible.
  if (umbral === null || mejorVarianza / (total * total) < (25 / 2) ** 2) return null;
  return { umbral, mediaOscura, mediaClara };
}
