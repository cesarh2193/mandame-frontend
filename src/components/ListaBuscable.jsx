import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Quita tildes y pasa a minúsculas para buscar "xela" y encontrar "XELA",
// o "peten" y encontrar "PETÉN".
// En celular la lista se abre a pantalla completa: el desplegable debajo del
// campo quedaba tapado por el teclado y la barra inferior.
function useEsMovil() {
  const consulta = '(max-width: 860px)';
  const [esMovil, setEsMovil] = useState(() => window.matchMedia(consulta).matches);
  useEffect(() => {
    const media = window.matchMedia(consulta);
    const alCambiar = () => setEsMovil(media.matches);
    media.addEventListener('change', alCambiar);
    return () => media.removeEventListener('change', alCambiar);
  }, []);
  return esMovil;
}

const normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Reemplazo de <select> para listas largas (CAD, motoristas): al tocarlo
 * muestra la lista completa y, al escribir, la filtra al instante. Se
 * maneja con el teclado (flechas, Enter, Escape) y se cierra al tocar fuera.
 *
 * opciones: [{ valor, texto }]. opcionVacia: texto de la opción con valor ""
 * (ej. "Todos los CAD a los que tengo acceso"); si no se pasa, no existe.
 * onChange recibe el valor elegido como texto, igual que un <select>.
 */
export default function ListaBuscable({ value, onChange, opciones, opcionVacia, disabled = false, placeholder = 'Escriba para buscar...', titulo = 'Seleccione una opción' }) {
  const id = useId();
  const esMovil = useEsMovil();
  const buscadorRef = useRef(null);
  const cajaRef = useRef(null);
  const listaRef = useRef(null);
  const [abierta, setAbierta] = useState(false);
  const [texto, setTexto] = useState('');
  const [activa, setActiva] = useState(0);

  const todas = useMemo(
    () => (opcionVacia ? [{ valor: '', texto: opcionVacia }, ...opciones] : opciones),
    [opciones, opcionVacia]
  );
  const elegida = todas.find((o) => String(o.valor) === String(value ?? ''));
  const filtradas = useMemo(() => {
    const q = normalizar(texto.trim());
    return q ? todas.filter((o) => normalizar(o.texto).includes(q)) : todas;
  }, [todas, texto]);

  // En celular: enfocar el buscador al abrir y no dejar que la página se mueva detrás.
  useEffect(() => {
    if (!abierta || !esMovil) return undefined;
    const t = setTimeout(() => buscadorRef.current?.focus(), 50);
    const overflowAntes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { clearTimeout(t); document.body.style.overflow = overflowAntes; };
  }, [abierta, esMovil]);

  useEffect(() => {
    if (!abierta || esMovil) return undefined;
    const fuera = (e) => { if (!cajaRef.current?.contains(e.target)) cerrar(); };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('touchstart', fuera);
    return () => {
      document.removeEventListener('mousedown', fuera);
      document.removeEventListener('touchstart', fuera);
    };
  }, [abierta, esMovil]);

  // Mantiene visible la opción marcada al moverse con las flechas.
  useEffect(() => {
    listaRef.current?.children[activa]?.scrollIntoView({ block: 'nearest' });
  }, [activa, abierta]);

  function abrir() {
    if (disabled) return;
    setTexto('');
    setActiva(Math.max(0, todas.findIndex((o) => String(o.valor) === String(value ?? ''))));
    setAbierta(true);
  }

  function cerrar() {
    setAbierta(false);
    setTexto('');
  }

  function elegir(o) {
    onChange(String(o.valor));
    cerrar();
  }

  function onTecla(e) {
    if (!abierta && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      e.preventDefault();
      abrir();
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiva((i) => Math.min(i + 1, filtradas.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActiva((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (filtradas[activa]) elegir(filtradas[activa]); }
    else if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
    else if (e.key === 'Tab') cerrar();
  }

  return (
    <div ref={cajaRef} style={{ position: 'relative' }}>
      <input
        role="combobox"
        aria-expanded={abierta}
        aria-controls={`${id}-lista`}
        aria-autocomplete="list"
        disabled={disabled}
        value={abierta && !esMovil ? texto : (elegida?.texto ?? '')}
        placeholder={abierta && !esMovil ? (elegida?.texto || placeholder) : placeholder}
        readOnly={esMovil}
        inputMode={esMovil ? 'none' : undefined}
        onFocus={esMovil ? undefined : abrir}
        onClick={() => { if (!abierta) abrir(); }}
        onChange={(e) => { setTexto(e.target.value); setActiva(0); if (!abierta) setAbierta(true); }}
        onKeyDown={onTecla}
        autoComplete="off"
        style={{
          paddingRight: 32, cursor: disabled ? 'not-allowed' : 'pointer', WebkitTapHighlightColor: 'transparent',
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%237A8197' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
          backgroundRepeat: 'no-repeat', backgroundPosition: 'right 11px center', backgroundSize: 12
        }}
      />
      {abierta && esMovil && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={titulo}
          style={{
            position: 'fixed', inset: 0, zIndex: 300, background: 'var(--card)',
            display: 'flex', flexDirection: 'column', height: '100dvh',
            paddingTop: 'env(safe-area-inset-top, 0px)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '14px 16px 8px' }}>
            <strong style={{ fontSize: 17 }}>{titulo}</strong>
            <button type="button" className="btn btn-ghost" onClick={cerrar}>Cerrar</button>
          </div>
          <div style={{ padding: '0 16px 10px' }}>
            <input
              ref={buscadorRef}
              type="search"
              value={texto}
              onChange={(e) => { setTexto(e.target.value); setActiva(0); }}
              onKeyDown={(e) => { if (e.key === 'Enter' && filtradas[0]) { e.preventDefault(); elegir(filtradas[0]); } }}
              placeholder={placeholder}
              autoComplete="off"
              enterKeyHint="search"
              style={{
                width: '100%', boxSizing: 'border-box', minHeight: 46, padding: '10px 14px', fontSize: 16,
                border: '1px solid var(--line)', borderRadius: 10, background: 'var(--input-bg)', color: 'var(--text)'
              }}
            />
          </div>
          <ul
            id={`${id}-lista`}
            role="listbox"
            style={{ listStyle: 'none', margin: 0, padding: '0 8px calc(16px + env(safe-area-inset-bottom, 0px))', overflowY: 'auto', flex: 1, WebkitOverflowScrolling: 'touch' }}
          >
            {filtradas.length === 0 && (
              <li style={{ padding: '16px', fontSize: 15, color: 'var(--text-3)' }}>Ningún resultado para "{texto}"</li>
            )}
            {filtradas.map((o) => {
              const marcada = String(o.valor) === String(value ?? '');
              return (
                <li
                  key={`${o.valor}`}
                  role="option"
                  aria-selected={marcada}
                  onClick={() => elegir(o)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                    padding: '14px 12px', fontSize: 16, borderBottom: '1px solid var(--line)', cursor: 'pointer', WebkitTapHighlightColor: 'transparent',
                    fontWeight: marcada ? 700 : 500, color: o.valor === '' ? 'var(--text-2)' : 'var(--text)'
                  }}
                >
                  <span>{o.texto}</span>
                  {marcada && <span aria-hidden="true" style={{ color: 'var(--teal-dark)', fontWeight: 800 }}>✓</span>}
                </li>
              );
            })}
          </ul>
        </div>,
        document.body
      )}
      {abierta && !esMovil && (
        <ul
          id={`${id}-lista`}
          ref={listaRef}
          role="listbox"
          style={{
            position: 'absolute', zIndex: 80, left: 0, right: 0, top: 'calc(100% + 4px)', margin: 0, padding: 4,
            listStyle: 'none', maxHeight: 280, overflowY: 'auto', background: 'var(--card)',
            border: '1px solid var(--line)', borderRadius: 8, boxShadow: '0 8px 24px rgba(15,20,30,.18)'
          }}
        >
          {filtradas.length === 0 && (
            <li style={{ padding: '8px 10px', fontSize: 13, color: 'var(--text-3)' }}>Ningún resultado para "{texto}"</li>
          )}
          {filtradas.map((o, i) => {
            const marcada = String(o.valor) === String(value ?? '');
            return (
              <li
                key={`${o.valor}`}
                role="option"
                aria-selected={marcada}
                onMouseDown={(e) => { e.preventDefault(); elegir(o); }}
                onMouseEnter={() => setActiva(i)}
                style={{
                  padding: '8px 10px', borderRadius: 6, fontSize: 13.5, cursor: 'pointer',
                  background: i === activa ? 'var(--chip-bg)' : 'transparent',
                  fontWeight: marcada ? 700 : 400, color: o.valor === '' ? 'var(--text-2)' : 'var(--text)'
                }}
              >
                {o.texto}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
