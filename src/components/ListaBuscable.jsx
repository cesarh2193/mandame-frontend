import { useEffect, useId, useMemo, useRef, useState } from 'react';

// Quita tildes y pasa a minúsculas para buscar "xela" y encontrar "XELA",
// o "peten" y encontrar "PETÉN".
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
export default function ListaBuscable({ value, onChange, opciones, opcionVacia, disabled = false, placeholder = 'Escriba para buscar...' }) {
  const id = useId();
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

  useEffect(() => {
    if (!abierta) return undefined;
    const fuera = (e) => { if (!cajaRef.current?.contains(e.target)) cerrar(); };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('touchstart', fuera);
    return () => {
      document.removeEventListener('mousedown', fuera);
      document.removeEventListener('touchstart', fuera);
    };
  }, [abierta]);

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
        value={abierta ? texto : (elegida?.texto ?? '')}
        placeholder={abierta ? (elegida?.texto || placeholder) : placeholder}
        onFocus={abrir}
        onClick={() => { if (!abierta) abrir(); }}
        onChange={(e) => { setTexto(e.target.value); setActiva(0); if (!abierta) setAbierta(true); }}
        onKeyDown={onTecla}
        autoComplete="off"
        style={{
          paddingRight: 32, cursor: disabled ? 'not-allowed' : 'pointer',
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%237A8197' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
          backgroundRepeat: 'no-repeat', backgroundPosition: 'right 11px center', backgroundSize: 12
        }}
      />
      {abierta && (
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
