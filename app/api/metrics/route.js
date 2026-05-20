export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { Pool } from 'pg';

//const contra = 'Express@1578963';
//0iqAX6ASyNMrV34E
const pool = new Pool({
  connectionString: 'postgresql://postgres.yjyajqtokryqytxbttbc:0iqAX6ASyNMrV34E@aws-1-sa-east-1.pooler.supabase.com:6543/postgres',
  ssl: {
    rejectUnauthorized: false
  }
});

export async function GET() {
  try {
    
    const query = `
      SELECT 
        f.fecha, 
        t.dni, 
        t.nombre, 
        t.cargo,
        f.supervisor,
        f.horario as jornada,
        c.razon_social as cliente, 
        u.unidad, 
        e.codigo as estado, 
        e.grupo as estado_normalizado
      FROM fact_asistencia f
      JOIN dim_trabajador t ON f.trabajador_id = t.trabajador_id
      JOIN dim_unidad u ON f.unidad_id = u.unidad_id
      JOIN dim_cliente c ON u.cliente_id = c.cliente_id
      JOIN dim_estado e ON f.estado_id = e.estado_id
    `;
    
    const { rows } = await pool.query(query);
    return NextResponse.json(rows);
  } catch (error) {
    console.error('Error BD:', error);
    return NextResponse.json({ error: 'error' }, { status: 500 });
  }
}