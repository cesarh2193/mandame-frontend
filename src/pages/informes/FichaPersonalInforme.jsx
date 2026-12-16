import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../api/client';
import ListaBuscable from '../../components/ListaBuscable';

const POR_PAGINA = 20;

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

function descargar(blob, nombre) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

/**
 * Ficha de personal: consulta de motoristas activos por CAD (o uno solo),
 * exportación a Excel con todos los datos de la ficha y ficha individual
 * en PDF. En pantalla solo se muestra código, nombre y CAD para que se lea
 * bien en el celular; el detalle completo va en el Excel o en el PDF.
 */
export default function FichaPersonalInforme() {
  const { usuario } = useAuth();
  const mostrarToast = useToast();
  const esMovil = useEsMovil();
  const [sucursalId, setSucursalId] = useState('');
  const [motoristas, setMotoristas] = useState([]);
  const [motoristaId, setMotoristaId] = useState('');
  const [filas, setFilas] = useState(null);
  const [pagina, setPagina] = useState(1);
  const [buscando, setBuscando] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [generandoId, setGenerandoId] = useState(null);

  // Motoristas activos del CAD elegido (o de todos los CAD del usuario).
  useEffect(() => {
    let activo = true;
    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/informes/asistencia/motoristas', { params: { sucursalId: sucursalId || undefined } });
        if (activo) setMotoristas(res.data ?? []);
      } catch {
        if (activo) setMotoristas([]);
      }
    }, 200);
    return () => { activo = false; clearTimeout(timer); };
  }, [sucursalId]);

  const params = () => ({ sucursalId: sucursalId || undefined, personaId: motoristaId || undefined });

  async function consultar() {
    setBuscando(true);
    try {
      const res = await api.get('/informes/ficha-personal/lista', { params: params() });
      setFilas(res.data ?? []);
      setPagina(1);
    } catch (err) {
      setFilas(null);
      mostrarToast(err?.response?.data?.error || 'No se pudo consultar.', 'error');
    } finally {
      setBuscando(false);
    }
  }

  async function exportarExcel() {
    setExportando(true);
    try {
      const res = await api.get('/informes/ficha-personal/excel', { params: params(), responseType: 'blob' });
      const cad = (usuario?.sucursales ?? []).find((s) => String(s.id) === String(sucursalId));
      const sufijo = cad ? `-${cad.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}` : '';
      descargar(new Blob([res.data]), `fichas-de-personal${sufijo}.xlsx`);
    } catch (err) {
      mostrarToast(err?.response?.data?.error || 'No se pudo exportar a Excel.', 'error');
    } finally {
      setExportando(false);
    }
  }

  async function fichaPDF(id, codigo) {
    setGenerandoId(id);
    try {
      const res = await api.get('/informes/ficha-personal', { params: { personaId: id }, responseType: 'blob' });
      descargar(new Blob([res.data], { type: 'application/pdf' }), `ficha-personal-${codigo || id}.pdf`);
    } catch (err) {
      mostrarToast(err?.response?.data?.error || 'No se pudo generar la ficha.', 'error');
    } finally {
      setGenerandoId(null);
    }
  }

  const totalPaginas = filas ? Math.max(1, Math.ceil(filas.length / POR_PAGINA)) : 1;
  const actual = Math.min(pagina, totalPaginas);
  const inicio = (actual - 1) * POR_PAGINA;
  const visibles = filas ? filas.slice(inicio, inicio + POR_PAGINA) : [];
  const textoCad = (f) => `${f.codigoCad ? `${f.codigoCad} · ` : ''}${f.sucursal || 'Sin CAD'}`;

  return (
    <div>
      <h1 className="page-title">Ficha de personal</h1>
      <p className="page-sub">
        Consulte los motoristas activos por CAD o uno en particular. Exporte a Excel todos los datos de la ficha,
        o genere la ficha completa en PDF de cada motorista.
      </p>

      <div className="card">
        <div className="form-grid-3">
          <div className="field">
            <label>CAD (sucursal)</label>
            <ListaBuscable
              value={sucursalId}
              onChange={(v) => { setSucursalId(v); setMotoristaId(''); setFilas(null); }}
              opciones={(usuario?.sucursales ?? []).map((s) => ({ valor: s.id, texto: s.nombre }))}
              titulo="Seleccione un CAD"
              opcionVacia="Todos los CAD a los que tengo acceso"
            />
          </div>
          <div className="field">
            <label>Motorista</label>
            <ListaBuscable
              value={motoristaId}
              onChange={(v) => { setMotoristaId(v); setFilas(null); }}
              opciones={motoristas.map((m) => ({ valor: m.motoristaId, texto: m.codigo ? `${m.codigo} · ${m.nombre}` : m.nombre }))}
              titulo="Seleccione un motorista"
              opcionVacia="Todos los motoristas"
            />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          <button className="btn btn-submodal" onClick={consultar} disabled={buscando}>
            {buscando ? 'Consultando...' : 'Consultar'}
          </button>
          <button className="btn btn-primary" onClick={exportarExcel} disabled={exportando}>
            {exportando ? 'Exportando...' : 'Exportar a Excel'}
          </button>
        </div>
      </div>

      {filas && (
        <div className="card" style={{ marginTop: 16 }}>
          <div style={{ fontSize: 13.5, color: 'var(--text-2)', marginBottom: 12 }}>
            <strong style={{ color: 'var(--text)', fontSize: 18 }}>{filas.length}</strong> motorista{filas.length === 1 ? '' : 's'} activo{filas.length === 1 ? '' : 's'}
          </div>

          {filas.length === 0 ? (
            <p className="page-sub">No hay motoristas activos con estos filtros.</p>
          ) : (
            <>
              {esMovil ? (
                <div className="mobile-personal-list">
                  {visibles.map((f) => (
                    <div key={f.id} className="mobile-personal-card">
                      <div className="mobile-personal-top">
                        <div style={{ minWidth: 0 }}>
                          <div className="mobile-personal-code">{f.codigo || 'Sin código'}</div>
                          <div className="mobile-personal-name">{f.nombre}</div>
                        </div>
                        <button type="button" className="btn btn-ghost" style={{ flexShrink: 0 }} disabled={generandoId === f.id} onClick={() => fichaPDF(f.id, f.codigo)}>
                          {generandoId === f.id ? '...' : 'PDF'}
                        </button>
                      </div>
                      <div className="mobile-personal-meta">
                        <span className="mobile-personal-label">CAD</span>
                        <span className="mobile-personal-value">{textoCad(f)}</span>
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
                        <th>CAD</th>
                        <th style={{ width: 1 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibles.map((f) => (
                        <tr key={f.id}>
                          <td>{f.codigo}</td>
                          <td>{f.nombre}</td>
                          <td>{textoCad(f)}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <button type="button" className="btn btn-ghost" disabled={generandoId === f.id} onClick={() => fichaPDF(f.id, f.codigo)}>
                              {generandoId === f.id ? 'Generando...' : 'Ficha PDF'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {totalPaginas > 1 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                  <span style={{ fontSize: 12.5, color: 'var(--text-2)' }}>
                    {inicio + 1}–{inicio + visibles.length} de {filas.length} · página {actual} de {totalPaginas}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-ghost" disabled={actual <= 1} onClick={() => setPagina(actual - 1)}>Anterior</button>
                    <button type="button" className="btn btn-ghost" disabled={actual >= totalPaginas} onClick={() => setPagina(actual + 1)}>Siguiente</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
