import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import logoMandame from '../assets/logo-mandame.png';

// Capturas del sistema para las guías (src/assets/ayuda). Se tomaron con
// nombres y datos de ejemplo: ninguna muestra datos reales del personal.
const IMAGENES = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/ayuda/*.jpg', { eager: true, import: 'default' }))
    .map(([ruta, url]) => [ruta.split('/').pop().replace('.jpg', ''), url])
);

// ── Piezas de texto ───────────────────────────────────────────────
function Campo({ children }) {
  return (
    <span style={{
      display: 'inline-block', background: 'var(--input-bg)', border: '1px solid var(--line)',
      borderRadius: 6, padding: '1px 7px', fontSize: '0.92em', fontWeight: 700, color: 'var(--navy)'
    }}>
      {children}
    </span>
  );
}
function Boton({ children, color = 'teal-dark' }) {
  return (
    <span style={{
      display: 'inline-block', background: `var(--${color})`, color: '#fff', borderRadius: 6,
      padding: '1px 8px', fontSize: '0.92em', fontWeight: 700
    }}>
      {children}
    </span>
  );
}
function Nota({ children, tipo = 'info' }) {
  const esAviso = tipo === 'aviso';
  return (
    <div style={{
      background: esAviso ? 'var(--coral-light)' : 'var(--teal-light)',
      borderLeft: `3px solid var(--${esAviso ? 'coral-dark' : 'teal-dark'})`,
      borderRadius: '0 8px 8px 0', padding: '10px 14px', fontSize: 13, lineHeight: 1.55, margin: '10px 0'
    }}>
      {children}
    </div>
  );
}

// ── Guías paso a paso ─────────────────────────────────────────────
// roles: quién la ve, con los mismos permisos del menú. 'todos' = cualquier
// usuario. El Administrador ve todas las guías.
const GUIAS = [
  {
    id: 'primeros-pasos',
    titulo: 'Primeros pasos',
    resumen: 'Entrar al sistema, recuperar o cambiar la contraseña, buscar en las listas y el cierre por inactividad.',
    roles: ['todos'],
    pasos: [
      {
        titulo: 'Entrar al sistema',
        img: 'a1-login',
        texto: <>Escriba su <Campo>Usuario</Campo> y su <Campo>Contraseña</Campo> y presione <Boton>Iniciar sesión</Boton>. Escriba el usuario <b>exactamente como se lo entregaron</b>, respetando mayúsculas y minúsculas.</>
      },
      {
        titulo: '¿Olvidó su contraseña?',
        img: 'a2-olvide',
        texto: <>Toque <b>¿Olvidaste tu contraseña?</b> y escriba su usuario. Le llegará un enlace a su correo para crear una contraseña nueva. El enlace se puede usar una sola vez; si no le llega, revise la carpeta de correo no deseado o pida ayuda a su supervisor.</>
      },
      {
        titulo: 'Cambiar su contraseña',
        img: 'a3-cambiar-clave',
        texto: <>En el menú <b>Soporte → Cambiar contraseña</b> escriba su contraseña actual y la nueva dos veces. Use una contraseña que solo usted conozca y no la comparta.</>
      },
      {
        titulo: 'Buscar en las listas de CAD y motoristas',
        img: 'a4-lista-buscable',
        texto: <>Las listas de CAD y de motoristas se filtran mientras escribe. Por ejemplo, al escribir <Campo>xela</Campo> aparecen todos los CAD de Xela. No importan las tildes ni las mayúsculas. En el celular, la lista se abre a pantalla completa para que sea fácil elegir.</>
      },
      {
        titulo: 'Cierre de sesión por inactividad',
        texto: <>
          Por seguridad, si no usa el sistema durante <b>15 minutos</b> (10 minutos para el Administrador), la sesión se cierra sola. <b>Un minuto antes</b> aparece un aviso con una cuenta regresiva: presione <Boton>Seguir trabajando</Boton> para continuar.
          <Nota>Antes de dejar la computadora, guarde lo que esté haciendo o cierre la sesión con el botón <b>Cerrar sesión</b> de arriba.</Nota>
        </>
      }
    ]
  },
  {
    id: 'subir-boleta',
    titulo: 'Subir la boleta de un motorista',
    resumen: 'Elegir fecha y CAD, tomar la foto, revisar el recorte automático, agregar un comentario y subirla.',
    roles: ['Supervisor', 'Digitador'],
    nuevo: true,
    pasos: [
      {
        titulo: 'Elegir la fecha y el CAD',
        img: 'b1-subir-fecha-cad',
        texto: <>Entre a <b>Informes → Subir boleta</b>. Elija la <Campo>Fecha</Campo> y el <Campo>CAD (sucursal)</Campo> y presione <Boton>Buscar</Boton>. Aparecen los motoristas con asistencia y cierre de turno autorizado ese día.
          <Nota>Si un motorista no tiene usuario, use <b>Generar link para compartir hoy</b> y envíeselo por WhatsApp: con ese enlace sube su propia boleta del día. El enlace vence a las 12 horas.</Nota>
        </>
      },
      {
        titulo: 'Presionar "Subir boleta"',
        img: 'b2-subir-boton',
        texto: <>Busque al motorista y presione <Boton>Subir boleta</Boton>. Elija la foto de la galería o tómela en el momento. Si el motorista ya tiene boleta, el botón dice <b>Reemplazar</b>.</>
      },
      {
        titulo: 'Revisar la vista previa',
        img: 'b3-vista-previa',
        texto: <>El sistema <b>recorta la hoja automáticamente</b>, la deja vertical y la reduce de tamaño para que suba rápido. Revise que se lea <b>toda</b> la boleta: nombre, código, repartos, horas y fecha.</>
      },
      {
        titulo: 'Girar o usar la foto completa',
        img: 'b4-girar-completa',
        texto: <>Si la foto quedó de lado, presione <Boton color="navy">↻ Girar</Boton>. Si el recorte cortó alguna parte de la boleta, presione <Boton color="navy">Ver foto completa</Boton> para subir la foto sin recortar.
          <Nota>Para una buena foto: hoja sobre una mesa oscura, buena luz y sin sombras encima de la boleta.</Nota>
        </>
      },
      {
        titulo: 'Agregar un comentario (opcional)',
        img: 'b5-comentario',
        texto: <>En <Campo>Comentario</Campo> puede escribir algo como <i>"8 horas"</i>, <i>"plaza fija"</i> o <i>"cubre plaza de Juan Pérez"</i>. El comentario forma parte del nombre del archivo, como se ve en <b>Se guardará como</b>, y aparece en la Revisión de boletas.</>
      },
      {
        titulo: 'Subir la boleta',
        img: 'b6-subir-final',
        texto: <>Presione <Boton color="navy">Subir boleta</Boton>. La boleta queda guardada en el sistema y en Google Drive, en la carpeta de la semana y del CAD.
          <Nota>Si reemplaza una boleta, la anterior se envía a la papelera de Drive y solo queda la nueva. Desde la papelera se puede recuperar durante 30 días.</Nota>
        </>
      }
    ]
  },
  {
    id: 'ficha-personal',
    titulo: 'Ficha de personal y exportar a Excel',
    resumen: 'Consultar los motoristas por CAD, exportar todos los datos de la ficha a Excel y generar la ficha en PDF.',
    roles: ['Gerente', 'Supervisor', 'Digitador'],
    nuevo: true,
    pasos: [
      {
        titulo: 'Consultar los motoristas',
        img: 'c1-ficha-consulta',
        texto: <>Entre a <b>Informes → Ficha de personal</b>. Elija un <Campo>CAD</Campo> (o todos los que tiene a cargo) y, si quiere, un <Campo>Motorista</Campo>. Presione <Boton>Consultar</Boton>: se muestran el código, el nombre y el CAD de cada motorista activo.</>
      },
      {
        titulo: 'Exportar a Excel',
        img: 'c2-ficha-excel',
        texto: <>Presione <Boton color="navy">Exportar a Excel</Boton> para descargar <b>todos los datos de la ficha</b> de los motoristas del filtro: datos personales, contacto de emergencia, datos bancarios, IGSS, fechas de labores, padres, placa, licencia y qué documentos tiene cargados.
          <Nota>Los datos bancarios, IGSS y familiares solo aparecen para Administrador, Gerente y Supervisor.</Nota>
        </>
      },
      {
        titulo: 'Ficha en PDF de un motorista',
        img: 'c3-ficha-pdf',
        texto: <>En la fila del motorista, presione <b>Ficha PDF</b> para descargar su ficha completa, con foto y documentos adjuntos.</>
      },
      {
        titulo: 'En el celular',
        img: 'c4-ficha-movil',
        movil: true,
        texto: <>En el celular la consulta se muestra en tarjetas, con el botón <b>PDF</b> en cada una.</>
      }
    ]
  },
  {
    id: 'bajas',
    titulo: 'Dar de baja y reactivar personal',
    resumen: 'Los 3 motivos de baja, qué guarda el sistema, el historial de bajas y reactivaciones, y cómo reactivar.',
    roles: ['Supervisor'],
    nuevo: true,
    pasos: [
      {
        titulo: 'Abrir la ficha de la persona',
        img: 'd1-personal-editar',
        texto: <>Entre a <b>Administración → Personal</b>, busque a la persona y presione el lápiz <b>Editar</b>.</>
      },
      {
        titulo: 'Estado laboral',
        img: 'd2-estado-laboral',
        texto: <>Baje hasta <b>Estado laboral</b>. Ahí se ve si la persona está <b>Activa</b> o <b>Dada de baja</b>, su <b>historial de bajas y reactivaciones</b> y el botón <Boton color="navy">Dar de baja</Boton>.</>
      },
      {
        titulo: 'Elegir el motivo y confirmar',
        img: 'd3-motivo-baja',
        texto: <>Elija uno de los 3 motivos y confirme con <Boton color="navy">Dar de baja</Boton>. El botón no se activa hasta que elija un motivo: no se puede dar de baja sin motivo.
          <Nota tipo="aviso">Una persona dada de baja ya no se puede asignar ni marcar asistencia.</Nota>
        </>
      },
      {
        titulo: 'Los 3 motivos de baja',
        img: 'd3-motivo-baja',
        texto: <>
          <table className="tabla-compacta" style={{ marginTop: 2 }}>
            <thead><tr><th>Motivo</th><th>Cuándo usarlo</th></tr></thead>
            <tbody>
              <tr><td><b>1. Renuncia</b></td><td>La persona decide dejar de trabajar y lo avisa.</td></tr>
              <tr><td><b>2. Despido</b></td><td>La empresa da por terminada la relación laboral.</td></tr>
              <tr><td><b>3. Abandono de trabajo</b></td><td>La persona deja de presentarse sin avisar ni justificar.</td></tr>
            </tbody>
          </table>
          <p style={{ marginTop: 10 }}>El motivo aparece en la lista de Personal, en la ficha, en el informe <b>Personal de baja</b> y en su historial.</p>
        </>
      },
      {
        titulo: 'Qué guarda el sistema: el historial',
        img: 'd5-historial-bajas',
        texto: <>
          Cada baja y cada reactivación quedan en el <b>Historial de bajas y reactivaciones</b> de la persona, del más reciente al más antiguo:
          <ul style={{ margin: '8px 0', paddingLeft: 20 }}>
            <li><b>Baja:</b> fecha y hora exactas, motivo y el usuario que la registró. Si la persona no tenía fecha de fin de labores, se pone la fecha del día.</li>
            <li><b>Reactivación (recontratación):</b> fecha y hora en que volvió a quedar activa y el usuario que la reactivó.</li>
            <li>Las bajas y reactivaciones anteriores <b>se conservan</b>: si alguien sale y vuelve varias veces, se ve toda su historia.</li>
          </ul>
          <Nota>Las bajas anteriores a noviembre de 2026 aparecen como <b>"Carga inicial"</b>, con una nota que indica si la fecha es exacta o aproximada (tomada del último movimiento de la persona en el sistema).</Nota>
        </>
      },
      {
        titulo: 'Corregir el motivo o reactivar',
        img: 'd6-estado-baja',
        texto: <>
          Si la persona está dada de baja, en su Estado laboral se ve desde cuándo y su motivo:
          <ul style={{ margin: '8px 0', paddingLeft: 20 }}>
            <li><b>Corregir el motivo:</b> elija el motivo correcto en <Campo>Motivo de baja</Campo> y presione <b>Guardar cambios</b>. Se corrige la misma baja; no se crea un registro nuevo en el historial.</li>
            <li><b>Reactivar:</b> presione <Boton color="navy">Reactivar</Boton> y confirme. La persona vuelve a quedar <b>Activa</b> y se puede asignar de nuevo; el historial agrega la reactivación con su fecha y usuario.</li>
          </ul>
        </>
      },
      {
        titulo: 'Ver a todos los dados de baja',
        img: 'd4-lista-bajas',
        texto: <>Marque <Campo>Mostrar dados de baja</Campo> para verlos en la lista con su <b>fecha de baja</b> y <b>motivo</b>. Desde ahí también puede reactivar con el botón de flecha circular. Para un informe por CAD, fechas y motivo, use <b>Informes → Personal de baja</b>.</>
      }
    ]
  },
  {
    id: 'documentos',
    titulo: 'Documentos del expediente (Finiquito)',
    resumen: 'Subir, ver y reemplazar documentos del personal, incluido el finiquito.',
    roles: ['Supervisor'],
    nuevo: true,
    pasos: [
      {
        titulo: 'Subir un documento',
        img: 'e1-finiquito',
        texto: <>En <b>Personal → Editar → Documentos</b>, abra el grupo que necesita (Identificación, Administrativo o Salud). El <b>Finiquito</b> está en <b>Administrativo</b>. Presione <b>Subir</b> y elija el archivo: acepta <b>PDF</b> y fotos.</>
      },
      {
        titulo: 'Ver o reemplazar',
        img: 'e1-finiquito',
        texto: <>El punto <span style={{ color: 'var(--teal-dark)', fontWeight: 800 }}>verde</span> indica que el documento ya está cargado y el <span style={{ color: 'var(--coral-dark)', fontWeight: 800 }}>rojo</span> que falta. Cuando ya está cargado aparecen <b>Ver</b> y <b>Reemplazar</b>.
          <Nota>El finiquito es opcional: no baja el porcentaje del expediente de quien no lo tiene.</Nota>
        </>
      }
    ]
  },
  {
    id: 'personal-baja',
    titulo: 'Informe de personal de baja e historial de turnos',
    resumen: 'Consultar quién se dio de baja, cuándo y por qué, y descargar el historial de turnos trabajados.',
    roles: ['Gerente', 'Supervisor', 'Digitador'],
    nuevo: true,
    pasos: [
      {
        titulo: 'Elegir los filtros',
        img: 'f1-baja-filtros',
        texto: <>Entre a <b>Informes → Personal de baja</b>. Elija el <Campo>CAD</Campo>, las fechas (o un rango rápido: <b>Este mes</b>, <b>Mes pasado</b>, <b>Últimos 30 días</b>, <b>Este año</b>), el <Campo>Motivo</Campo> y si quiere solo motoristas o todo el personal.</>
      },
      {
        titulo: 'Consultar y descargar el PDF',
        img: 'f2-baja-resultados',
        texto: <>Presione <Boton>Consultar</Boton> para ver el resumen por motivo y la lista, de 20 en 20. Con <b>Ver PDF</b> o <b>Descargar PDF</b> obtiene el mismo informe en PDF.</>
      },
      {
        titulo: 'Historial de turnos',
        img: 'f3-baja-historial',
        texto: <>Con <b>Ver historial</b> o <b>Descargar historial</b> obtiene un PDF de todas las personas del filtro con su <b>fecha de inicio</b>, <b>plaza fija o tiempo parcial</b>, <b>total de turnos trabajados</b> y <b>cada fecha que trabajó</b>, agrupada por mes.</>
      }
    ]
  },
  {
    id: 'boleta-motorista',
    titulo: 'Subir su boleta desde el celular',
    resumen: 'Guía para el motorista: entrar, tomar la foto de la boleta del día y subirla.',
    roles: ['Motorista', 'Supervisor', 'Digitador'],
    pasos: [
      {
        titulo: 'Entrar desde el celular',
        img: 'm1-login-movil',
        movil: true,
        texto: <>Abra el sistema en el navegador del celular y entre con el usuario y la contraseña que le dio su supervisor.</>
      },
      {
        titulo: 'Su pantalla de boletas',
        img: 'm2-boleta-movil',
        movil: true,
        texto: <>El sistema lo lleva directo a <b>Boletas cierre</b>, con la fecha de hoy. Presione <Boton>Buscar</Boton>. Si dice que no hay motoristas con cierre de turno, su supervisor todavía no ha cerrado su turno: intente más tarde.</>
      },
      {
        titulo: 'Tomar la foto',
        img: 'm3-boton-movil',
        movil: true,
        texto: <>Presione <Boton>Subir boleta</Boton> y tome la foto de su boleta, con la hoja completa, buena luz y sin sombras.</>
      },
      {
        titulo: 'Revisar y subir',
        img: 'm4-vista-previa-movil',
        movil: true,
        texto: <>Revise que se lea toda la boleta. Si salió de lado, presione <b>Girar</b>; si se cortó algo, <b>Ver foto completa</b>. Si quiere, escriba un comentario y presione <Boton color="navy">Subir boleta</Boton>.
          <Nota tipo="aviso">Solo se puede subir la boleta del día de hoy. Si se equivocó, vuelva a subirla: la nueva reemplaza a la anterior.</Nota>
        </>
      }
    ]
  }
];

function tipoManual(roles) {
  if (roles.includes('Admin')) return 'admin';
  if (roles.length > 0 && roles.every((r) => r === 'Motorista')) return 'motorista';
  return 'operador';
}

function guiaVisible(guia, rolesUsuario) {
  if (guia.roles.includes('todos') || rolesUsuario.includes('Admin')) return true;
  return guia.roles.some((r) => rolesUsuario.includes(r));
}

const normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ── Pantalla principal ────────────────────────────────────────────
export default function Ayuda() {
  const { usuario } = useAuth();
  const tipo = tipoManual(usuario?.roles ?? []);
  const rolesUsuario = usuario?.roles ?? [];
  const guias = useMemo(() => GUIAS.filter((g) => guiaVisible(g, rolesUsuario)), [rolesUsuario.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const [abierta, setAbierta] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [generando, setGenerando] = useState(false);
  const impresionRef = useRef(null);

  const filtradas = useMemo(() => {
    const q = normalizar(busqueda.trim());
    if (!q) return guias;
    return guias.filter((g) => normalizar([g.titulo, g.resumen, ...g.pasos.map((p) => p.titulo)].join(' ')).includes(q));
  }, [guias, busqueda]);

  async function descargarPDF() {
    setGenerando(true);
    try {
      const { default: html2pdf } = await import('html2pdf.js');
      await html2pdf()
        .set({
          margin: 10,
          filename: `manual-${tipo}-mandame.pdf`,
          image: { type: 'jpeg', quality: 0.9 },
          html2canvas: { scale: 1.6, useCORS: true, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'avoid-all'] }
        })
        .from(impresionRef.current)
        .save();
    } finally {
      setGenerando(false);
    }
  }

  const guiaAbierta = guias.find((g) => g.id === abierta);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1 className="page-title">Ayuda</h1>
          <p className="page-sub">Guías paso a paso, con imágenes del sistema. Elija lo que necesita hacer.</p>
        </div>
        <button className="btn btn-ghost" onClick={descargarPDF} disabled={generando}>
          {generando ? 'Generando PDF...' : 'Descargar manual en PDF'}
        </button>
      </div>

      {guiaAbierta ? (
        <GuiaPasoAPaso guia={guiaAbierta} onSalir={() => setAbierta(null)} />
      ) : (
        <>
          <div className="card field" style={{ marginBottom: 16 }}>
            <label>¿Qué necesita hacer?</label>
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Ej.: boleta, contraseña, baja, Excel, finiquito..."
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
            {filtradas.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => { setAbierta(g.id); window.scrollTo(0, 0); }}
                className="card"
                style={{ textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 8, border: '1px solid var(--line)', font: 'inherit', color: 'inherit' }}
              >
                {g.pasos.find((p) => p.img) && (
                  <div style={{ height: 120, borderRadius: 8, overflow: 'hidden', background: 'var(--chip-bg)' }}>
                    <img src={IMAGENES[g.pasos.find((p) => p.img).img]} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 15.5 }}>{g.titulo}</strong>
                  {g.nuevo && <span className="status-pill ok">Nuevo</span>}
                </div>
                <span style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5 }}>{g.resumen}</span>
                <span style={{ fontSize: 12.5, color: 'var(--teal-dark)', fontWeight: 700, marginTop: 'auto' }}>{g.pasos.length} pasos →</span>
              </button>
            ))}
            {filtradas.length === 0 && (
              <p className="page-sub">No hay guías para "{busqueda}". Pruebe con otra palabra o revise la referencia rápida de abajo.</p>
            )}
          </div>

          <ReferenciaRapida tipo={tipo} roles={rolesUsuario} />
        </>
      )}

      {/* Versión completa para el PDF: todas las guías con todos sus pasos. */}
      <div style={{ position: 'absolute', left: -10000, top: 0, width: 780 }} aria-hidden="true">
        <div ref={impresionRef} style={{ background: '#fff', color: '#1C222E', padding: 8 }}>
          <Portada tipo={tipo} />
          {guias.map((g) => (
            <div key={g.id} style={{ marginBottom: 18 }}>
              <h2 style={{ fontSize: 18, margin: '0 0 8px', breakAfter: 'avoid' }}>{g.titulo}</h2>
              {g.pasos.map((p, i) => (
                <div key={i} style={{ breakInside: 'avoid', marginBottom: 14, border: '1px solid #DFE2EA', borderRadius: 8, padding: 12 }}>
                  <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 6 }}>Paso {i + 1}. {p.titulo}</div>
                  <div style={{ fontSize: 12.5, lineHeight: 1.55 }}>{p.texto}</div>
                  {p.img && <img src={IMAGENES[p.img]} alt="" style={{ display: 'block', marginTop: 8, maxWidth: '100%', maxHeight: p.movil ? 300 : 280, width: 'auto', border: '1px solid #DFE2EA', borderRadius: 6 }} />}
                </div>
              ))}
            </div>
          ))}
          <ReferenciaRapida tipo={tipo} roles={rolesUsuario} abierta />
        </div>
      </div>
    </div>
  );
}

// ── Una guía, paso por paso ───────────────────────────────────────
function GuiaPasoAPaso({ guia, onSalir }) {
  const [indice, setIndice] = useState(0);
  const [ampliada, setAmpliada] = useState(false);
  const paso = guia.pasos[indice];
  const ultimo = indice === guia.pasos.length - 1;

  useEffect(() => {
    const alTeclear = (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') setIndice((i) => Math.min(i + 1, guia.pasos.length - 1));
      if (e.key === 'ArrowLeft') setIndice((i) => Math.max(i - 1, 0));
      if (e.key === 'Escape') setAmpliada(false);
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [guia.pasos.length]);

  return (
    <div>
      <button type="button" className="btn btn-ghost" onClick={onSalir} style={{ marginBottom: 12 }}>← Todas las guías</button>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{guia.titulo}</h2>
          <span style={{ fontSize: 13, color: 'var(--text-2)', fontWeight: 700 }}>Paso {indice + 1} de {guia.pasos.length}</span>
        </div>

        {/* Barra de pasos: se puede tocar cualquiera para saltar a él. */}
        <div style={{ display: 'flex', gap: 6, margin: '12px 0 16px' }} role="tablist" aria-label="Pasos">
          {guia.pasos.map((p, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === indice}
              title={`Paso ${i + 1}: ${p.titulo}`}
              onClick={() => setIndice(i)}
              style={{
                flex: 1, height: 8, borderRadius: 99, border: 0, cursor: 'pointer', padding: 0,
                background: i <= indice ? 'var(--teal-dark)' : 'var(--line)'
              }}
            />
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 18, alignItems: 'start' }}>
          <div style={{ order: 2, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{
                width: 30, height: 30, borderRadius: '50%', background: 'var(--teal-dark)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flexShrink: 0
              }}>{indice + 1}</span>
              <h3 style={{ margin: 0, fontSize: 16.5 }}>{paso.titulo}</h3>
            </div>
            <div style={{ fontSize: 14.5, lineHeight: 1.65, color: 'var(--text-2)' }}>{paso.texto}</div>
          </div>
          {paso.img && (
            <button
              type="button"
              onClick={() => setAmpliada(true)}
              title="Ver la imagen más grande"
              style={{ order: 1, padding: 0, border: '1px solid var(--line)', borderRadius: 10, overflow: 'hidden', background: 'var(--chip-bg)', cursor: 'zoom-in', display: 'flex', justifyContent: 'center' }}
            >
              <img
                key={paso.img}
                src={IMAGENES[paso.img]}
                alt={`Paso ${indice + 1}: ${paso.titulo}`}
                style={{ display: 'block', width: paso.movil ? 'auto' : '100%', maxWidth: '100%', maxHeight: paso.movil ? 460 : 420, objectFit: 'contain' }}
              />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 18 }}>
          <button type="button" className="btn btn-ghost" disabled={indice === 0} onClick={() => setIndice(indice - 1)}>← Anterior</button>
          {ultimo
            ? <button type="button" className="btn btn-primary" onClick={onSalir}>Terminar ✓</button>
            : <button type="button" className="btn btn-primary" onClick={() => setIndice(indice + 1)}>Siguiente →</button>}
        </div>
      </div>

      {ampliada && paso.img && (
        <div
          role="dialog"
          aria-label="Imagen ampliada"
          onClick={() => setAmpliada(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(10,14,24,.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, cursor: 'zoom-out' }}
        >
          <img src={IMAGENES[paso.img]} alt={paso.titulo} style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 8, objectFit: 'contain' }} />
        </div>
      )}
    </div>
  );
}

// ── Portada (solo PDF) ────────────────────────────────────────────
const TITULOS_MANUAL = { admin: 'Guía del Administrador', operador: 'Guía del Operador', motorista: 'Guía del Motorista' };
function Portada({ tipo }) {
  return (
    <div style={{ background: '#1A2340', color: '#fff', borderRadius: 12, padding: '22px 24px', display: 'flex', alignItems: 'center', gap: 18, marginBottom: 18 }}>
      <img src={logoMandame} alt="Mandame Guatemala" style={{ width: 64, height: 64, objectFit: 'contain', background: '#fff', borderRadius: 10, padding: 6, flexShrink: 0 }} />
      <div>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: '#9FD9CB', marginBottom: 4 }}>Manual de usuario</div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#fff' }}>{TITULOS_MANUAL[tipo]}</h1>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#C3CBDC' }}>Dirigido a: {tipo === 'admin' ? 'Administrador' : tipo === 'operador' ? 'Supervisor, Gerente y Digitador' : 'Motorista'}</p>
      </div>
    </div>
  );
}

// ── Referencia rápida por pantalla ────────────────────────────────
// El Gerente no tiene Planificación, Asignación ni Cierre en su menú.
const SOLO_OPERACION = ['El ciclo diario, en 4 pasos', 'Planificación', 'Asignación y Asistencia', 'Cierre y Autorización de turno'];

function ReferenciaRapida({ tipo, roles = [], abierta = false }) {
  const soloGerente = roles.includes('Gerente') && !roles.some((r) => ['Admin', 'Supervisor', 'Digitador'].includes(r));
  const base = tipo === 'admin' ? REF_ADMIN : tipo === 'motorista' ? REF_MOTORISTA : REF_OPERADOR;
  const secciones = soloGerente ? base.filter(([t]) => !SOLO_OPERACION.includes(t)) : base;
  const [abiertas, setAbiertas] = useState({});
  return (
    <div style={{ marginTop: 26 }}>
      <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 4px' }}>Referencia rápida por pantalla</h2>
      <p className="page-sub" style={{ marginTop: 0 }}>Qué hace cada pantalla, en pocas palabras.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {secciones.map(([titulo, contenido]) => {
          const visible = abierta || abiertas[titulo];
          return (
            <div key={titulo} className="card" style={{ padding: 0, breakInside: 'avoid' }}>
              <button
                type="button"
                onClick={() => setAbiertas((a) => ({ ...a, [titulo]: !a[titulo] }))}
                style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'transparent', border: 0, cursor: 'pointer', font: 'inherit', color: 'inherit', textAlign: 'left' }}
              >
                <strong style={{ fontSize: 14.5 }}>{titulo}</strong>
                <span style={{ color: 'var(--text-3)' }}>{visible ? '⌄' : '›'}</span>
              </button>
              {visible && <div style={{ padding: '0 16px 14px', fontSize: 13.5, lineHeight: 1.65, color: 'var(--text-2)' }}>{contenido}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const TABLA_INFORMES = (
  <table className="tabla-compacta" style={{ marginTop: 4 }}>
    <thead><tr><th>Informe</th><th>Para qué sirve</th></tr></thead>
    <tbody>
      <tr><td>Boletas cierre</td><td>Ver las boletas ya cargadas de un CAD y fecha.</td></tr>
      <tr><td>Subir boleta</td><td>Cargar boletas, o generar un enlace para que el motorista la suba por WhatsApp.</td></tr>
      <tr><td>Revisión de boletas</td><td>Estado de las boletas de todos los motoristas en un rango de fechas, con sus comentarios, exportable a PDF.</td></tr>
      <tr><td>Informe de asistencia</td><td>Asistencia de un motorista en un rango de fechas.</td></tr>
      <tr><td>Asistencia general</td><td>Asistencia y cierre de un rango de fechas, uno o todos los CAD, en PDF o Excel.</td></tr>
      <tr><td>Ficha de personal</td><td>Consulta de motoristas por CAD, exportación a Excel con todos sus datos y ficha individual en PDF.</td></tr>
      <tr><td>Documentos motoristas</td><td>Qué documentos tiene cargados cada motorista y cuáles le faltan.</td></tr>
      <tr><td>Personal de baja</td><td>Quién se dio de baja, cuándo y por qué, con PDF e historial de turnos.</td></tr>
    </tbody>
  </table>
);

const REF_ADMIN = [
  ['Hoy', <p key="1">Resumen del día en todos los CAD: gráfica de <b>Cuadre de CADs</b> (porcentaje de cumplimiento, los más atrasados primero) y <b>Pendientes por cerrar</b> (motoristas todavía en turno).</p>],
  ['Monitoreo', <p key="1">Quién tiene y quién no tiene movimiento hoy (ingreso o salida), por CAD. <Boton>Exportar PDF</Boton> descarga el listado.</p>],
  ['Planificación', <p key="1">Registre cuántos motoristas se esperan por <Campo>CAD</Campo> y <Campo>Fecha</Campo>. Es obligatoria antes de asignar motoristas ese día.</p>],
  ['Asignación y Asistencia', <>
    <p>Elija <Campo>CAD</Campo>, <Campo>Fecha</Campo> y <Campo>Tipo de asignación</Campo> (Titular o Apoyo), marque los motoristas y presione <Boton>Asignar seleccionados a esta CAD</Boton>: quedan asignados y con ingreso marcado en el mismo paso.</p>
    <p><b>Es Asueto:</b> en un feriado entre semana muestra también a los motoristas de turno. <b>Descanso:</b> para el día libre de un motorista fijo, <Boton color="amber-dark">Descanso</Boton> lo deja pagado y autorizado. <b>Cubrir con motorista de otro CAD:</b> busque por nombre a un motorista libre de otro CAD.</p>
  </>],
  ['Cierre y Autorización de turno', <>
    <p>Busque al motorista en turno, presione <Boton>Cerrar turno</Boton>, confirme <Campo>Cantidad de repartos</Campo> (mayor a 0) y <Campo>Tarifa aplicable</Campo>, y presione <Boton>Guardar y autorizar cierre de turno</Boton>. En "Autorizados hoy" puede <Boton color="coral-dark">Revertir</Boton> un cierre con error.</p>
    <Nota>Un turno que quedó abierto de un día para otro también se puede cerrar con normalidad; el sistema lo registra en el día real que se trabajó.</Nota>
  </>],
  ['Informes', <>{TABLA_INFORMES}<p style={{ marginTop: 8 }}><b>Informe semanal:</b> pago por motorista de la semana, exportable a Excel. Solo para el Administrador.</p></>],
  ['Empresas y sucursales', <>
    <p><b>Empresas:</b> crear, editar o dar de baja. <b>Sucursales (CAD):</b> crear indicando empresa, código y supervisor; editar o dar de baja.</p>
    <Nota>Un CAD dado de baja deja de aparecer en todas las listas del sistema, aunque su información se conserva.</Nota>
  </>],
  ['Tarifas', <p key="1">Tarifas de pago (motorista fijo, turno, asueto, hora extra) que se eligen al cerrar un turno.</p>],
  ['Personal', <p key="1">El <b>código</b> lo asigna el sistema. Si la persona también es motorista, se activan sus datos de motorista (licencia, placa, tipo). Cada persona tiene su expediente de <b>Documentos</b> y su <b>Estado laboral</b>, donde se da de baja con su motivo o se reactiva (ver las guías). Solo el Administrador puede eliminar a una persona en forma definitiva.</p>],
  ['Usuarios y permisos', <p key="1">Elija la <Campo>Persona</Campo>, complete <Campo>Usuario</Campo> y <Campo>Correo</Campo>, marque sus <b>Roles</b> y los <b>CAD</b> a los que tendrá acceso. Para el primer acceso elija <b>invitación por correo</b> (le llega un enlace para crear su contraseña) o <b>contraseña temporal</b> (debe cambiarla al entrar). Desde la lista puede <Boton>Editar</Boton> o <Boton color="coral-dark">Bloquear</Boton> un usuario.</p>],
  ['Preguntas frecuentes', <>
    <p><b>¿Se puede corregir un cierre ya guardado?</b> Sí, el Administrador puede corregir la cantidad de repartos o la hora de salida.</p>
    <p><b>¿Puedo dejar la licencia en blanco al crear un motorista?</b> Sí, se completa después.</p>
    <p><b>¿Por qué no aparece el CAD "Administración" al asignar?</b> Es un CAD interno, no operativo; se oculta a propósito.</p>
  </>]
];

const REF_OPERADOR = [
  ['Sus CAD', <p key="1">Solo verá los CAD que el Administrador le asignó. Si tiene varios, cambie de uno a otro con la lista <Campo>CAD (sucursal)</Campo> de cada pantalla.</p>],
  ['El ciclo diario, en 4 pasos', <p key="1">En el celular hay una barra de accesos abajo, en orden: <b>Hoy</b> (resumen) → <b>Planifica</b> (cuántos espera hoy) → <b>Asistencia</b> (asigna y quedan con ingreso marcado) → <b>Cierre</b> (cierra su turno al terminar).</p>],
  ['Planificación', <p key="1">Registre cuántos motoristas planifica para su CAD hoy. Es obligatoria: sin ella no se puede asignar.</p>],
  ['Asignación y Asistencia', <>
    <p>Elija <Campo>Fecha</Campo> y <Campo>Tipo de asignación</Campo>, marque los disponibles y presione <Boton>Asignar seleccionados a esta CAD</Boton>.</p>
    <p><b>Es Asueto:</b> en un feriado entre semana muestra también a los motoristas de turno. <b>Descanso:</b> para el día libre de un fijo, use <Boton color="amber-dark">Descanso</Boton>: queda pagado y autorizado. <b>Cubrir con motorista de otro CAD:</b> para una emergencia, busque por nombre a uno libre de otro CAD.</p>
  </>],
  ['Cierre y Autorización de turno', <>
    <p>Presione <Boton>Cerrar turno</Boton>, confirme <Campo>Cantidad de repartos</Campo> (mayor a 0) y <Campo>Tarifa</Campo>, y guarde.</p>
    <Nota><b>Supervisor:</b> su cierre queda autorizado de inmediato y puede <Boton color="coral-dark">Revertir</Boton> uno con error.<br /><b>Digitador:</b> su cierre queda pendiente hasta que un Supervisor, Gerente o Administrador lo autorice.</Nota>
  </>],
  ['Informes', TABLA_INFORMES],
  ['Personal', <p key="1">En Administración → Personal se consulta el personal de sus CAD. El Supervisor además puede dar de alta personal nuevo (el código se asigna solo), subir sus documentos y foto, y darlo de baja con su motivo (ver las guías).</p>],
  ['Preguntas frecuentes', <>
    <p><b>Asigné a alguien por error, ¿qué hago?</b> En "Asignaciones activas hoy", presione <Boton color="coral-dark">Anular</Boton> (no se puede si ya cerró turno).</p>
    <p><b>Un motorista quedó en turno desde ayer, ¿lo puedo cerrar hoy?</b> Sí, búsquelo en la lista y ciérrelo con normalidad.</p>
    <p><b>¿Por qué no puedo guardar un cierre con 0 repartos?</b> El sistema lo impide a propósito, para evitar cierres sin entregas.</p>
  </>]
];

const REF_MOTORISTA = [
  ['Su pantalla', <p key="1">Al entrar, el sistema lo lleva directo a <b>Boletas cierre</b>. No verá otros menús: es a propósito.</p>],
  ['Estados de su boleta', <table key="1" className="tabla-compacta"><thead><tr><th>Estado</th><th>Qué significa</th></tr></thead><tbody><tr><td>Pendiente</td><td>Todavía no ha subido la boleta de hoy.</td></tr><tr><td>Cargada</td><td>Ya se subió correctamente y quedó guardada.</td></tr></tbody></table>],
  ['Si le envían un enlace por WhatsApp', <p key="1">Si todavía no tiene usuario, su supervisor le puede enviar un enlace para subir su boleta de hoy sin cuenta. Solo funciona el mismo día y vence a las 12 horas.</p>],
  ['Preguntas frecuentes', <>
    <p><b>Subí la boleta equivocada, ¿la puedo corregir?</b> Sí, vuelva a presionar <Boton>Subir boleta</Boton> y suba la correcta: la nueva es la que cuenta.</p>
    <p><b>No me deja subir la foto, ¿qué hago?</b> Revise su señal e intente de nuevo; si sigue igual, avise a su supervisor.</p>
    <p><b>¿Puedo ver la boleta de otro motorista?</b> No, solo la suya.</p>
  </>]
];
