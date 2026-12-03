import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { puedeVerItem } from '../utils/permisos';

const SECCIONES = [
  { titulo: 'Operación diaria', items: [
    { to: '/hoy', label: 'Hoy', rolesExcluidos: ['Motorista'] },
    { to: '/monitoreo', label: 'Monitoreo', roles: ['Admin', 'Gerente'] }
  ]},
  { titulo: 'Planificación', items: [
    { to: '/planificacion', label: 'Planificación', rolesExcluidos: ['Gerente', 'Motorista'] }
  ]},
  { titulo: 'Ciclo', items: [
    { to: '/asignaciones', label: 'Asignación y Asistencia', rolesExcluidos: ['Gerente', 'Motorista'] },
    { to: '/cierre-turno', label: 'Cierre y Autorización turno', rolesExcluidos: ['Gerente', 'Motorista'] }
  ]},
  { titulo: 'Informes', items: [
    { to: '/informes/boletas-cierre', label: 'Boletas cierre', rolesExcluidos: ['Motorista'] },
    { to: '/informes/subir-boleta', label: 'Subir boleta', rolesExcluidos: ['Gerente', 'Motorista'] },
    { to: '/informes/subir-boleta', label: 'Boletas cierre', roles: ['Motorista'] },
    { to: '/informes/revision-boletas', label: 'Revisión de boletas', rolesExcluidos: ['Motorista'] },
    { to: '/informes/asistencia', label: 'Informe de asistencia', rolesExcluidos: ['Motorista'] },
    { to: '/informes/asistencia-general', label: 'Asistencia general', rolesExcluidos: ['Motorista'] },
    { to: '/informes/ficha-personal', label: 'Ficha de personal', rolesExcluidos: ['Motorista'] },
    { to: '/informes/semanal', label: 'Informe semanal', roles: ['Admin'] },
    { to: '/informes/documentos-motoristas', label: 'Documentos motoristas', rolesExcluidos: ['Motorista'] },
    { to: '/informes/personal-baja', label: 'Personal de baja', rolesExcluidos: ['Motorista'] }
  ]},
  { titulo: 'Administración', items: [
    { to: '/catalogos/empresas', label: 'Empresas y sucursales', roles: ['Admin', 'Gerente'] },
    { to: '/catalogos/tarifas', label: 'Tarifas', roles: ['Admin', 'Gerente'] },
    { to: '/catalogos/personal', label: 'Personal', rolesExcluidos: ['Motorista'] },
    { to: '/catalogos/usuarios', label: 'Usuarios y permisos', roles: ['Admin'] }
  ]},
  { titulo: 'Soporte', items: [
    { to: '/ayuda', label: 'Ayuda' },
    { to: '/cambiar-clave', label: 'Cambiar contraseña' }
  ]}
];

export default function Sidebar({ abierto, onCerrar }) {
  const { usuario } = useAuth();
  const [colapsado, setColapsado] = useState(false);
  const [seccionesCerradas, setSeccionesCerradas] = useState({});

  const toggleSeccion = (titulo) =>
    setSeccionesCerradas((prev) => ({ ...prev, [titulo]: !prev[titulo] }));

  const rolesUsuario = usuario?.roles ?? [];
  const secciones = SECCIONES
    .map((seccion) => ({ ...seccion, items: seccion.items.filter((item) => puedeVerItem(item, rolesUsuario)) }))
    .filter((seccion) => seccion.items.length > 0);

  return (
    <aside className={`sidebar${colapsado ? ' collapsed' : ''}${abierto ? ' mobile-open' : ''}`}>
      {secciones.map((seccion) => (
        <div className="nav-section" key={seccion.titulo}>
          <div className="nav-group" onClick={() => toggleSeccion(seccion.titulo)}>
            {seccion.titulo}
            <span>{seccionesCerradas[seccion.titulo] ? '›' : '⌄'}</span>
          </div>
          {!seccionesCerradas[seccion.titulo] && (
            <div className="nav-items">
              {seccion.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onCerrar}
                  className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          )}
        </div>
      ))}
      <button className="btn btn-ghost collapse-btn" style={{ margin: '16px 20px', width: 'calc(100% - 40px)' }} onClick={() => setColapsado((c) => !c)}>
        {colapsado ? '»' : '« Contraer menú'}
      </button>
    </aside>
  );
}
