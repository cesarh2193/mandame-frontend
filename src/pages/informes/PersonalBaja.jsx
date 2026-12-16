import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../api/client';
import ListaBuscable from '../../components/ListaBuscable';

const MOTIVOS = [
  { valor: 'RENUNCIA', texto: 'Renuncia' },
  { valor: 'DESPIDO', texto: 'Despido' },
  { valor: 'ABANDONO', texto: 'Abandono de trabajo' }
];
const COLOR_MOTIVO = { Renuncia: 'ok', Despido: 'warn', 'Abandono de trabajo': 'pending', 'Sin registrar': 'pending' };

const POR_PAGINA = 20;
const dosDig = (n) => String(n).padStart(2, '0');
const aISO = (d) => `${d.getFullYear()}-${dosDig(d.getMonth() + 1)}-${dosDig(d.getDate())}`;
const aTexto = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

// Rangos rápidos para no tener que abrir el calendario.
function rangosRapidos() {
  const hoy = new Date();
  const y = hoy.getFullYear(), m = hoy.getMonth();
  const hace30 = new Date(hoy); hace30.setDate(hoy.getDate() - 29);
  return [
    { id: 'todas', texto: 'Todas las fechas', desde: '', hasta: '' },
    { id: 'mes', texto: 'Este mes', desde: aISO(new Date(y, m, 1)), hasta: aISO(hoy) },
    { id: 'mes-pasado', texto: 'Mes pasado', desde: aISO(new Date(y, m - 1, 1)), hasta: aISO(new Date(y, m, 0)) },
    { id: '30', texto: 'Últimos 30 días', desde: aISO(hace30), hasta: aISO(hoy) },
    { id: 'anio', texto: 'Este año', desde: aISO(new Date(y, 0, 1)), hasta: aISO(hoy) }
  ];
}

function useEsMovil() {
  const [esMovil, setEsMovil] = useState(() => window.matchMedia('(max-width: 860px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 860px)');
    const alCambiar = () => setEsMovil(media.matches);
    media.addEventListener('change', alCambiar);
    return () => media.removeEventListener('change', alCambiar);
  }, []);
  return esMovil;
}

// "2026-12-02 14:35:10" -> "02/12/2026 14:35" (armado a mano: Safari no entiende ese formato)
function fechaHora(f) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(f || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : 'Sin registrar';
}

export default function PersonalBaja() {
  const { usuario } = useAuth();
  const mostrarToast = useToast();
  const [sucursalId, setSucursalId] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [motivo, setMotivo] = useState('');
  const [alcance, setAlcance] = useState('motoristas');
  const [buscando, setBuscando] = useState(false);
  const [generandoPDF, setGenerandoPDF] = useState(null);
  const [datos, setDatos] = useState(null);
  const [pagina, setPagina] = useState(1);
  const esMovil = useEsMovil();
  const rangos = rangosRapidos();
  const rangoActivo = rangos.find((r) => r.desde === desde && r.hasta === hasta)?.id;

  function elegirRango(r) {
    setDesde(r.desde);
    setHasta(r.hasta);
    setDatos(null);
  }

  const params = () => ({
    sucursalId: sucursalId || undefined, desde: desde || undefined, hasta: hasta || undefined,
    motivo: motivo || undefined, alcance: alcance === 'todos' ? 'todos' : undefined
  });
  const limpiar = (fn) => (v) => { fn(v); setDatos(null); };

  async function consultar() {
    if (desde && hasta && desde > hasta) {
      mostrarToast('La fecha "desde" no puede ser mayor que "hasta".', 'error');
      return;
    }
    setBuscando(true);
    try {
      const res = await api.get('/informes/personal-baja/preview', { params: params() });
      setDatos(res.data);
      setPagina(1);
    } catch (err) {
      setDatos(null);
      mostrarToast(err?.response?.data?.error || 'No se pudo consultar el informe.', 'error');
    } finally {
      setBuscando(false);
    }
  }

  // ver = true abre el PDF en otra pestaña; si no, lo descarga.
  // historial = true pide el historial de turnos en vez del listado.
  async function pdf(ver, historial = false) {
    // La pestaña se abre antes de pedir el PDF: si se abre después, el navegador la bloquea.
    const pestana = ver ? window.open('', '_blank') : null;
    setGenerandoPDF(historial ? 'historial' : 'lista');
    try {
      const ruta = historial ? '/informes/personal-baja/historial-pdf' : '/informes/personal-baja/pdf';
      const res = await api.get(ruta, { params: params(), responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      if (pestana) {
        pestana.location.href = url;
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = historial ? 'historial-personal-de-baja.pdf' : 'personal-de-baja.pdf';
        a.click();
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      }
    } catch (err) {
      if (pestana) pestana.close();
      mostrarToast(err?.response?.data?.error || 'No se pudo generar el PDF.', 'error');
    } finally {
      setGenerandoPDF(null);
    }
  }

  return (
    <div>
      <h1 className="page-title">Personal de baja</h1>
      <p className="page-sub">Quién se dio de baja, cuándo y por qué motivo, por CAD. Se puede ver en pantalla o en PDF.</p>

      <div className="card">
        <div className="form-grid-3">
          <div className="field">
            <label>CAD (sucursal)</label>
            <ListaBuscable
              value={sucursalId}
              onChange={limpiar(setSucursalId)}
              opciones={(usuario?.sucursales ?? []).map((s) => ({ valor: s.id, texto: s.nombre }))}
              titulo="Seleccione un CAD"
              opcionVacia="Todos los CAD a los que tengo acceso"
            />
          </div>
          <div className="rango-fechas">
          <div className="field">
            <label>Desde</label>
            <input type="date" value={desde} max={hasta || undefined} onChange={(e) => limpiar(setDesde)(e.target.value)} />
          </div>
          <div className="field">
            <label>Hasta</label>
            <input type="date" value={hasta} min={desde || undefined} onChange={(e) => limpiar(setHasta)(e.target.value)} />
          </div>
          </div>
        </div>
        <div className="chips-rango" role="group" aria-label="Rangos de fecha rápidos">
          {rangos.map((r) => (
            <button key={r.id} type="button" className={`chip-rango ${rangoActivo === r.id ? 'activo' : ''}`} onClick={() => elegirRango(r)}>
              {r.texto}
            </button>
          ))}
          {(desde || hasta) && !rangoActivo && (
            <span style={{ fontSize: 12.5, color: 'var(--text-2)', alignSelf: 'center' }}>
              {desde ? `Del ${aTexto(desde)}` : 'Desde el inicio'} {hasta ? `al ${aTexto(hasta)}` : 'a hoy'}
            </span>
          )}
        </div>
        <div className="form-grid-3">
          <div className="field">
            <label>Motivo</label>
            <select value={motivo} onChange={(e) => limpiar(setMotivo)(e.target.value)}>
              <option value="">Todos los motivos</option>
              {MOTIVOS.map((m) => <option key={m.valor} value={m.valor}>{m.texto}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Personal</label>
            <select value={alcance} onChange={(e) => limpiar(setAlcance)(e.target.value)}>
              <option value="motoristas">Solo motoristas (pilotos)</option>
              <option value="todos">Todo el personal</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          <button className="btn btn-submodal" onClick={consultar} disabled={buscando}>
            {buscando ? 'Consultando...' : 'Consultar'}
          </button>
          <button className="btn btn-ghost" onClick={() => pdf(true)} disabled={!!generandoPDF}>
            {generandoPDF === 'lista' ? 'Generando...' : 'Ver PDF'}
          </button>
          <button className="btn btn-primary" onClick={() => pdf(false)} disabled={!!generandoPDF}>
            Descargar PDF
          </button>
        </div>
        <div style={{ borderTop: '1px solid var(--line)', marginTop: 14, paddingTop: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>Historial de turnos</div>
          <p style={{ fontSize: 12.5, color: 'var(--text-2)', margin: '2px 0 10px' }}>
            De todas las personas del filtro: fecha de inicio, plaza fija o tiempo parcial, total de turnos y cada fecha que trabajó.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-ghost" onClick={() => pdf(true, true)} disabled={!!generandoPDF}>
              {generandoPDF === 'historial' ? 'Generando...' : 'Ver historial'}
            </button>
            <button className="btn btn-primary" onClick={() => pdf(false, true)} disabled={!!generandoPDF}>
              Descargar historial
            </button>
          </div>
        </div>
      </div>

      {datos && (
        <div className="card" style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <Resumen etiqueta="Total" valor={datos.resumen.total} />
            {Object.entries(datos.resumen.porMotivo)
              .filter(([k, v]) => v || k !== 'Sin registrar')
              .map(([k, v]) => <Resumen key={k} etiqueta={k} valor={v} />)}
          </div>

          {datos.filas.length === 0 ? (
            <p className="page-sub">No hay personal dado de baja con estos filtros.</p>
          ) : (
            <>
              {(() => {
                const totalPaginas = Math.max(1, Math.ceil(datos.filas.length / POR_PAGINA));
                const actual = Math.min(pagina, totalPaginas);
                const inicio = (actual - 1) * POR_PAGINA;
                const visibles = datos.filas.slice(inicio, inicio + POR_PAGINA);
                return (
                  <>
                    {esMovil ? (
                      <div className="mobile-personal-list">
                        {visibles.map((f) => (
                          <div key={f.personaId} className="mobile-personal-card">
                            <div className="mobile-personal-top">
                              <div>
                                <div className="mobile-personal-code">{f.codigo} · {f.puesto}</div>
                                <div className="mobile-personal-name">{f.nombre}</div>
                              </div>
                              <span className={`status-pill ${COLOR_MOTIVO[f.motivo] || 'pending'}`} style={{ flexShrink: 0 }}>{f.motivo}</span>
                            </div>
                            <div className="mobile-personal-meta">
                              <span className="mobile-personal-label">CAD</span>
                              <span className="mobile-personal-value">{f.codigoCad ? `${f.codigoCad} · ` : ''}{f.sucursal}</span>
                            </div>
                            <div className="mobile-personal-meta">
                              <span className="mobile-personal-label">Baja</span>
                              <span className="mobile-personal-value">{fechaHora(f.fechaBaja)}{f.fechaAproximada ? ' *' : ''}</span>
                            </div>
                            <div className="mobile-personal-meta">
                              <span className="mobile-personal-label">Registró</span>
                              <span className="mobile-personal-value">{f.bajaPor}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table>
                          <thead>
                            <tr>
                              <th>Código</th>
                              <th>Nombre</th>
                              <th>Puesto</th>
                              <th>CAD</th>
                              <th>Fecha de baja</th>
                              <th>Motivo</th>
                              <th>Registró</th>
                            </tr>
                          </thead>
                          <tbody>
                            {visibles.map((f) => (
                              <tr key={f.personaId}>
                                <td>{f.codigo}</td>
                                <td>{f.nombre}</td>
                                <td>{f.puesto}</td>
                                <td>{f.codigoCad ? `${f.codigoCad} · ` : ''}{f.sucursal}</td>
                                <td style={{ whiteSpace: 'nowrap' }}>
                                  {fechaHora(f.fechaBaja)}
                                  {f.fechaAproximada && <span title="Fecha aproximada" style={{ color: 'var(--text-3)' }}> *</span>}
                                </td>
                                <td><span className={`status-pill ${COLOR_MOTIVO[f.motivo] || 'pending'}`}>{f.motivo}</span></td>
                                <td>{f.bajaPor}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                      <span style={{ fontSize: 12.5, color: 'var(--text-2)' }}>
                        {inicio + 1}–{inicio + visibles.length} de {datos.filas.length} · página {actual} de {totalPaginas}
                      </span>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="btn btn-ghost" disabled={actual <= 1} onClick={() => setPagina(actual - 1)}>Anterior</button>
                        <button type="button" className="btn btn-ghost" disabled={actual >= totalPaginas} onClick={() => setPagina(actual + 1)}>Siguiente</button>
                      </div>
                    </div>
                  </>
                );
              })()}
              {datos.filas.some((f) => f.fechaAproximada) && (
                <p style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 10 }}>
                  * Fecha aproximada: bajas anteriores a noviembre de 2026, tomadas del último movimiento registrado de la persona.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Resumen({ etiqueta, valor }) {
  return (
    <div style={{ border: '1px solid var(--line)', borderRadius: 10, padding: '10px 14px', minWidth: 120 }}>
      <div style={{ fontSize: 22, fontWeight: 800 }}>{valor}</div>
      <div style={{ fontSize: 12.5, color: 'var(--text-2)' }}>{etiqueta}</div>
    </div>
  );
}
