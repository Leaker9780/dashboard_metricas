// @ts-nocheck
/* eslint-disable */
'use client'
import { useEffect, useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import * as XLSX from 'xlsx';


const formatearFecha = (fechaString) => {
  if (!fechaString) return '';
  const fechaLimpia = fechaString.split('T')[0];
  const [anio, mes, dia] = fechaLimpia.split('-');
  return `${dia}/${mes}/${anio}`;
};

export default function Dashboard() {
  const [datos, setDatos] = useState([]);
  const [cargando, setCargando] = useState(true);

  const [filtroCliente, setFiltroCliente] = useState('Todos');
  const [filtroUnidad, setFiltroUnidad] = useState('Todas');
  const [filtroEstado, setFiltroEstado] = useState('Todos');
  const [filtroSupervisor, setFiltroSupervisor] = useState('Todos');
  const [filtroCargo, setFiltroCargo] = useState('Todos');
  const [filtroJornada, setFiltroJornada] = useState('Todas');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');

  useEffect(() => {
    fetch('/api/metrics')
      .then((res) => {
        if (!res.ok) throw new Error('Error en la red');
        return res.json();
      })
      .then((data) => {
        setDatos(data);
        setCargando(false);
      })
      .catch((error) => {
        console.error("Hubo un problema:", error);
        setCargando(false);
      });
  }, []);

  if (cargando) return <div className="p-10 text-xl font-bold flex justify-center items-center h-screen">Cargando base de datos y métricas...</div>;
  if (!Array.isArray(datos) || datos.length === 0) return <div className="p-10 text-xl font-bold text-red-600">No hay datos disponibles o la API falló.</div>;

  const clientesUnicos = ['Todos', ...new Set(datos.map(d => d.cliente).filter(Boolean))];
  const unidadesUnicas = ['Todas', ...new Set(datos.map(d => d.unidad).filter(Boolean))];
  const estadosUnicos = ['Todos', ...new Set(datos.map(d => d.estado_normalizado).filter(Boolean))];
  const supervisoresUnicos = ['Todos', ...new Set(datos.map(d => d.supervisor).filter(Boolean))];
  const cargosUnicos = ['Todos', ...new Set(datos.map(d => d.cargo).filter(Boolean))];
  const jornadasUnicas = ['Todas', ...new Set(datos.map(d => d.jornada).filter(Boolean))];

  const datosFiltrados = datos.filter(d => {
    const dFecha = new Date(d.fecha.split('T')[0]);
    const cumpleInicio = fechaInicio ? dFecha >= new Date(fechaInicio) : true;
    const cumpleFin = fechaFin ? dFecha <= new Date(fechaFin) : true;

    return (filtroCliente === 'Todos' || d.cliente === filtroCliente) &&
           (filtroUnidad === 'Todas' || d.unidad === filtroUnidad) &&
           (filtroEstado === 'Todos' || d.estado_normalizado === filtroEstado) &&
           (filtroSupervisor === 'Todos' || d.supervisor === filtroSupervisor) &&
           (filtroCargo === 'Todos' || d.cargo === filtroCargo) &&
           (filtroJornada === 'Todas' || d.jornada === filtroJornada) &&
           cumpleInicio && cumpleFin;
  });

  const totalRegistros = datosFiltrados.length;
  const headcountActivo = new Set(datosFiltrados.map(d => d.dni)).size; 
  
  const totalAsistencias = datosFiltrados.filter(d => d.estado === 'A' || d.estado_normalizado === 'A').length;
  const tasaAsistencia = totalRegistros > 0 ? ((totalAsistencias / totalRegistros) * 100).toFixed(1) : 0;

  const totalFaltas = datosFiltrados.filter(d => d.estado === 'F' || d.estado_normalizado === 'F').length;
  const tasaFaltas = totalRegistros > 0 ? ((totalFaltas / totalRegistros) * 100).toFixed(1) : 0;

  const totalDescansos = datosFiltrados.filter(d => d.estado === 'D' || d.estado === 'DM').length;
  const totalCeses = datosFiltrados.filter(d => d.estado === 'C').length;
  const totalAtipicos = datosFiltrados.filter(d => d.estado_normalizado === 'Atipico').length;


  const fechasOrdenadas = [...new Set(datosFiltrados.map(d => d.fecha.split('T')[0]))].sort();
  const dataSerieDiaria = fechasOrdenadas.map(fecha => {
    const registrosDia = datosFiltrados.filter(d => d.fecha.startsWith(fecha));
    return {
      fecha: formatearFecha(fecha),
      Asistencias: registrosDia.filter(d => d.estado_normalizado === 'A' || d.estado === 'A').length,
      Faltas: registrosDia.filter(d => d.estado_normalizado === 'F' || d.estado === 'F').length,
    };
  });

  const registrosFaltas = datosFiltrados.filter(d => d.estado_normalizado === 'F' || d.estado === 'F');
  const dataRankingFaltas = [...new Set(registrosFaltas.map(d => d.unidad))].map(unidad => ({
    unidad: unidad,
    Faltas: registrosFaltas.filter(d => d.unidad === unidad).length
  })).sort((a, b) => b.Faltas - a.Faltas).slice(0, 10);

 
  // Nueva Función de Descarga a Excel (.xlsx)
  const descargarExcel = () => {
    if (datosFiltrados.length === 0) return alert('No hay datos para exportar');
  
    const datosOrdenados = datosFiltrados.map(d => ({
      "Fecha de Marcación": formatearFecha(d.fecha),
      "DNI": d.dni,
      "Apellidos y Nombres": d.nombre,
      "Cargo": d.cargo,
      "Cliente": d.cliente,
      "Unidad Operativa": d.unidad,
      "Supervisor": d.supervisor,
      "Jornada": d.jornada,
      "Estado Limpio": d.estado_normalizado
    }));

    const worksheet = XLSX.utils.json_to_sheet(datosOrdenados);
    
    const colWidths = [
      { wch: 15 }, 
      { wch: 12 }, 
      { wch: 35 }, 
      { wch: 20 }, 
      { wch: 25 }, 
      { wch: 25 }, 
      { wch: 25 }, 
      { wch: 15 }, 
      { wch: 15 }  
    ];
    worksheet['!cols'] = colWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Limpia");
    
    XLSX.writeFile(workbook, `Reporte_Asistencia_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="p-8 bg-gray-100 min-h-screen font-sans text-gray-800">
      
      {/* Header y Botones */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-extrabold text-blue-900">Panel de Asistencia y Métricas</h1>
        <button onClick={descargarExcel} className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded shadow-md transition-all">
          Descargar Base Limpia
        </button>
      </div>

      {/* Sección de Filtros Masivos */}
      <div className="bg-white p-5 rounded-lg shadow-md border border-gray-200 mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Rango: Desde</label>
          <input type="date" className="w-full border p-2 rounded" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Rango: Hasta</label>
          <input type="date" className="w-full border p-2 rounded" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Cliente</label>
          <select className="w-full border p-2 rounded" value={filtroCliente} onChange={(e) => setFiltroCliente(e.target.value)}>
            {clientesUnicos.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Unidad</label>
          <select className="w-full border p-2 rounded" value={filtroUnidad} onChange={(e) => setFiltroUnidad(e.target.value)}>
            {unidadesUnicas.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Supervisor</label>
          <select className="w-full border p-2 rounded" value={filtroSupervisor} onChange={(e) => setFiltroSupervisor(e.target.value)}>
            {supervisoresUnicos.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Cargo</label>
          <select className="w-full border p-2 rounded" value={filtroCargo} onChange={(e) => setFiltroCargo(e.target.value)}>
            {cargosUnicos.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Jornada</label>
          <select className="w-full border p-2 rounded" value={filtroJornada} onChange={(e) => setFiltroJornada(e.target.value)}>
            {jornadasUnicas.map(j => <option key={j} value={j}>{j}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Estado</label>
          <select className="w-full border p-2 rounded" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
            {estadosUnicos.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
      </div>

      {/* KPIs Superiores */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg shadow border-l-4 border-indigo-500 text-center">
          <h3 className="text-gray-500 text-xs font-bold uppercase">Headcount Activo</h3>
          <p className="text-2xl font-black text-indigo-700">{headcountActivo}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border-l-4 border-green-500 text-center">
          <h3 className="text-gray-500 text-xs font-bold uppercase">Tasa Asistencia</h3>
          <p className="text-2xl font-black text-green-600">{tasaAsistencia}%</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border-l-4 border-red-500 text-center">
          <h3 className="text-gray-500 text-xs font-bold uppercase">Tasa Faltas</h3>
          <p className="text-2xl font-black text-red-600">{tasaFaltas}%</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border-l-4 border-yellow-400 text-center">
          <h3 className="text-gray-500 text-xs font-bold uppercase">Descansos</h3>
          <p className="text-2xl font-black text-yellow-600">{totalDescansos}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border-l-4 border-gray-800 text-center">
          <h3 className="text-gray-500 text-xs font-bold uppercase">Ceses</h3>
          <p className="text-2xl font-black text-gray-800">{totalCeses}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border-l-4 border-orange-500 text-center">
          <h3 className="text-gray-500 text-xs font-bold uppercase">Datos Atípicos</h3>
          <p className="text-2xl font-black text-orange-600">{totalAtipicos}</p>
        </div>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-lg font-bold mb-4 text-gray-800">Serie Diaria de Estados</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dataSerieDiaria}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="fecha" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="Asistencias" stroke="#16a34a" strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="Faltas" stroke="#dc2626" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-lg font-bold mb-4 text-gray-800">Top 10 Ranking de Faltas por Unidad</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dataRankingFaltas} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis dataKey="unidad" type="category" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="Faltas" fill="#ef4444" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tabla Detalle */}
      <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
        <h2 className="text-xl font-bold mb-4">Detalle Filtrable ({datosFiltrados.length} registros)</h2>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="min-w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-800 text-white sticky top-0 z-10">
              <tr>
                <th className="p-3">Fecha</th>
                <th className="p-3">DNI</th>
                <th className="p-3">Nombre</th>
                <th className="p-3">Cargo</th>
                <th className="p-3">Unidad</th>
                <th className="p-3">Supervisor</th>
                <th className="p-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {datosFiltrados.slice(0, 500).map((fila, index) => (
                <tr key={index} className="border-b hover:bg-blue-50">
                  <td className="p-3">{formatearFecha(fila.fecha)}</td>
                  <td className="p-3">{fila.dni}</td>
                  <td className="p-3">{fila.nombre}</td>
                  <td className="p-3">{fila.cargo}</td>
                  <td className="p-3">{fila.unidad}</td>
                  <td className="p-3">{fila.supervisor}</td>
                  <td className="p-3 font-bold">
                    <span className={`px-2 py-1 rounded text-xs ${fila.estado === 'A' ? 'bg-green-100 text-green-800' : fila.estado === 'F' ? 'bg-red-100 text-red-800' : 'bg-gray-200 text-gray-800'}`}>
                      {fila.estado}
                    </span>
                  </td>
                </tr>
              ))}
              {datosFiltrados.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-gray-500">No hay datos que coincidan con los filtros.</td>
                </tr>
              )}
            </tbody>
          </table>
          {datosFiltrados.length > 500 && (
            <p className="text-center text-xs text-gray-400 mt-4">* Mostrando los primeros 500 registros para optimizar rendimiento. Use el botón de descarga para ver toda la data.</p>
          )}
        </div>
      </div>
    </div>
  );
}