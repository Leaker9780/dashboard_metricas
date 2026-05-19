'use client'
import { useEffect, useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const [datos, setDatos] = useState([]);
  const [cargando, setCargando] = useState(true);

  const [filtroCliente, setFiltroCliente] = useState('Todos');
  const [filtroUnidad, setFiltroUnidad] = useState('Todas');
  const [filtroEstado, setFiltroEstado] = useState('Todos');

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

  if (cargando) return <div className="p-10 text-xl font-bold">Cargando base de datos...</div>;
  if (!Array.isArray(datos)) return <div className="p-10 text-xl font-bold text-red-600">Error: La API falló.</div>;

  const clientesUnicos = ['Todos', ...new Set(datos.map(d => d.cliente).filter(Boolean))];
  const unidadesUnicas = ['Todas', ...new Set(datos.map(d => d.unidad).filter(Boolean))];
  const estadosUnicos = ['Todos', ...new Set(datos.map(d => d.estado_normalizado).filter(Boolean))];


  const datosFiltrados = datos.filter(d => {
    const cumpleCliente = filtroCliente === 'Todos' || d.cliente === filtroCliente;
    const cumpleUnidad = filtroUnidad === 'Todas' || d.unidad === filtroUnidad;
    const cumpleEstado = filtroEstado === 'Todos' || d.estado_normalizado === filtroEstado;
    return cumpleCliente && cumpleUnidad && cumpleEstado;
  });

  const totalRegistros = datosFiltrados.length;
  const totalAsistencias = datosFiltrados.filter(d => d.estado_normalizado === 'A').length;
  const tasaAsistencia = totalRegistros > 0 ? ((totalAsistencias / totalRegistros) * 100).toFixed(1) : 0;

  const totalFaltas = datosFiltrados.filter(d => d.estado_normalizado === 'F').length;
  const tasaFaltas = totalRegistros > 0 ? ((totalFaltas / totalRegistros) * 100).toFixed(1) : 0;

  const totalAtipicos = datosFiltrados.filter(d => d.estado_normalizado === 'Atipico' || d.estado_normalizado === '16' || d.estado_normalizado === '20').length;

  
  const fechasUnicas = [...new Set(datosFiltrados.map(d => d.fecha))].sort();
  const dataSerieDiaria = fechasUnicas.map(fecha => {
    const registrosDia = datosFiltrados.filter(d => d.fecha === fecha);
    return {
      fecha: new Date(fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
      Asistencias: registrosDia.filter(d => d.estado_normalizado === 'A').length,
      Faltas: registrosDia.filter(d => d.estado_normalizado === 'F').length,
      Atipicos: registrosDia.filter(d => d.estado_normalizado === 'Atipico').length,
    };
  });

  const registrosFaltas = datosFiltrados.filter(d => d.estado_normalizado === 'F');
  const unidadesFaltas = [...new Set(registrosFaltas.map(d => d.unidad))];
  const dataRankingFaltas = unidadesFaltas.map(unidad => ({
    unidad: unidad,
    Faltas: registrosFaltas.filter(d => d.unidad === unidad).length
  })).sort((a, b) => b.Faltas - a.Faltas); 

  return (
    <div className="p-8 bg-gray-50 min-h-screen font-sans text-gray-800">
      <h1 className="text-3xl font-bold mb-6">Panel de Asistencia y Métricas</h1>

      {/* filtos */}
      <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200 mb-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Filtrar por Cliente</label>
          <select
            className="w-full border border-gray-300 p-2 rounded-md bg-gray-50 outline-none focus:ring-2 focus:ring-blue-500"
            value={filtroCliente}
            onChange={(e) => setFiltroCliente(e.target.value)}
          >
            {clientesUnicos.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Filtrar por Unidad</label>
          <select
            className="w-full border border-gray-300 p-2 rounded-md bg-gray-50 outline-none focus:ring-2 focus:ring-blue-500"
            value={filtroUnidad}
            onChange={(e) => setFiltroUnidad(e.target.value)}
          >
            {unidadesUnicas.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Filtrar por estado_normalizado</label>
          <select
            className="w-full border border-gray-300 p-2 rounded-md bg-gray-50 outline-none focus:ring-2 focus:ring-blue-500"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
          >
            {estadosUnicos.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-gray-500 text-sm font-semibold">Total Registros</h3>
          <p className="text-3xl font-bold">{totalRegistros}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-gray-500 text-sm font-semibold">Tasa Asistencia</h3>
          <p className="text-3xl font-bold text-green-600">{tasaAsistencia}%</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-gray-500 text-sm font-semibold">Tasa Faltas</h3>
          <p className="text-3xl font-bold text-red-600">{tasaFaltas}%</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-gray-500 text-sm font-semibold">Datos Atípicos</h3>
          <p className="text-3xl font-bold text-orange-500">{totalAtipicos}</p>
        </div>
      </div>

      {/* graficos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">

        {/* grafico1 */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-bold mb-4 text-gray-800">Evolución Diaria de Asistencias y Faltas</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dataSerieDiaria}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="fecha" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="Asistencias" stroke="#16a34a" strokeWidth={2} name="Asistencias (A)" />
                <Line type="monotone" dataKey="Faltas" stroke="#dc2626" strokeWidth={2} name="Faltas (F)" />
                <Line type="monotone" dataKey="Atipicos" stroke="#f97316" strokeWidth={2} name="Atípicos (16/20)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* grafico2 */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-bold mb-4 text-gray-800">Ranking de Faltas por Unidad</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dataRankingFaltas} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis dataKey="unidad" type="category" width={100} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="Faltas" fill="#dc2626" radius={[0, 4, 4, 0]} name="Total de Faltas" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* tabla */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold mb-4">Detalle de Asistencia ({datosFiltrados.length} registros)</h2>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-gray-100 text-gray-600 sticky top-0">
              <tr>
                <th className="p-3">Fecha</th>
                <th className="p-3">Nombre</th>
                <th className="p-3">Cliente</th>
                <th className="p-3">Unidad</th>
                <th className="p-3">estado_normalizado</th>
              </tr>
            </thead>
            <tbody>
              {datosFiltrados.map((fila, index) => (
                <tr key={index} className="border-b hover:bg-gray-50">
                  <td className="p-3">{new Date(fila.fecha).toLocaleDateString()}</td>
                  <td className="p-3">{fila.nombre}</td>
                  <td className="p-3">{fila.cliente}</td>
                  <td className="p-3">{fila.unidad}</td>
                  <td className="p-3 font-bold">{fila.estado_normalizado}</td>
                </tr>
              ))}
              {datosFiltrados.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-gray-500">No hay datos que coincidan con los filtros.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}