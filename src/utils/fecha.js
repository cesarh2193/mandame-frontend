// "Hoy" en fecha LOCAL, como YYYY-MM-DD.
//
// NUNCA usar `new Date().toISOString().slice(0, 10)` para esto: toISOString
// convierte a UTC primero, y como Guatemala está en UTC-6, a partir de las
// 18:00 hora local esa fecha ya cae en el día siguiente en UTC. El backend
// usa CURDATE() (fecha del servidor, en su zona local) para filtrar "hoy",
// así que un frontend que manda la fecha de mañana después de las 6pm
// termina sin encontrar nada — parece un problema de la base de datos pero
// es este desfase de zona horaria.
export function hoyLocal() {
  const ahora = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${ahora.getFullYear()}-${pad(ahora.getMonth() + 1)}-${pad(ahora.getDate())}`;
}

// Convierte una fecha YYYY-MM-DD (o cualquier string que empiece así) a DD/MM/YYYY para mostrar en pantalla.
export function formatearFechaDisplay(fecha) {
  if (!fecha) return '';
  const [anio, mes, dia] = String(fecha).slice(0, 10).split('-');
  return `${dia}/${mes}/${anio}`;
}

// Año + número de semana ISO (lunes a domingo) de hoy, como valor listo
// para un <input type="week"> (formato "YYYY-Www"). Mismo cálculo que
// calcularSemanaISO en el backend, para que "semana actual" coincida
// en frontend y backend.
export function semanaActualISO() {
  const hoy = new Date();
  const objetivo = new Date(hoy.valueOf());
  const diaSemana = (hoy.getDay() + 6) % 7;
  objetivo.setDate(objetivo.getDate() - diaSemana + 3);
  const primerJueves = new Date(objetivo.getFullYear(), 0, 4);
  const diff = objetivo - primerJueves;
  const semana = 1 + Math.round(diff / (7 * 24 * 60 * 60 * 1000));
  return `${objetivo.getFullYear()}-W${String(semana).padStart(2, '0')}`;
}

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Semana ISO (lunes a domingo) de una fecha: { valor: "2026-W48", numero, anio, lunes, domingo }.
function semanaISODe(fecha) {
  const objetivo = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  const diaSemana = (objetivo.getDay() + 6) % 7; // 0 = lunes
  const lunes = new Date(objetivo); lunes.setDate(objetivo.getDate() - diaSemana);
  const domingo = new Date(lunes); domingo.setDate(lunes.getDate() + 6);
  const jueves = new Date(lunes); jueves.setDate(lunes.getDate() + 3);
  const primerJueves = new Date(jueves.getFullYear(), 0, 4);
  const numero = 1 + Math.round((jueves - primerJueves) / (7 * 24 * 60 * 60 * 1000));
  const anio = jueves.getFullYear();
  return { valor: `${anio}-W${String(numero).padStart(2, '0')}`, numero, anio, lunes, domingo };
}

/**
 * Lista de semanas para elegir, de la actual hacia atrás:
 * [{ valor: "2026-W48", texto: "Semana 48 · 23 al 29 nov 2026 (actual)" }, ...]
 */
export function listaSemanasISO(cantidad = 53) {
  const hoy = new Date();
  const semanas = [];
  for (let i = 0; i < cantidad; i++) {
    const f = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - i * 7);
    const s = semanaISODe(f);
    const rango = s.lunes.getMonth() === s.domingo.getMonth()
      ? `${s.lunes.getDate()} al ${s.domingo.getDate()} ${MESES_CORTOS[s.domingo.getMonth()]}`
      : `${s.lunes.getDate()} ${MESES_CORTOS[s.lunes.getMonth()]} al ${s.domingo.getDate()} ${MESES_CORTOS[s.domingo.getMonth()]}`;
    const etiqueta = i === 0 ? ' (actual)' : i === 1 ? ' (pasada)' : '';
    semanas.push({ valor: s.valor, texto: `Semana ${s.numero} · ${rango} ${s.domingo.getFullYear()}${etiqueta}` });
  }
  return semanas;
}
