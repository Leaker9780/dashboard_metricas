1. Paso a Paso de lo Realizado

La construcción de esta solución se dividió en tres fases principales:
Fase A: Extracción y Transformación (ETL)

-Se desarrolló un script en Python (clean.py) utilizando Pandas para leer el archivo Excel original.
-Se aplicó una transformación de despivoteo (Melt) para pasar de una matriz horizontal de fechas a un formato tabular vertical.
-Se normalizaron los estados de asistencia: se trataron los valores nulos convirtiéndolos a 'S/R' (Sin Registro) y se agruparon los valores numéricos de horas (16, 20) bajo la  categoría 'Atipico'. El resultado se exportó a un archivo limpio en formato CSV.

Fase B: Modelado y Carga a Base de Datos

-Se diseñó un modelo de datos utilizando PostgreSQL, primeramente se probo en PostgreSQL nativo y despues es alojado en Supabase.
-Mediante el script upload.py y la librería SQLAlchemy, se generaron las tablas de dimensiones (Cliente, Unidad, Trabajador, Estado, Calendario) eliminando valores duplicados.
-Se cargó la tabla de hechos (fact_asistencia) filtrando las llaves primarias para evitar registros duplicados por error humano desde el Excel original.

Fase C: Desarrollo del Dashboard Frontend

-Se inicializó un proyecto en Next.js y Tailwind CSS.
-Se creó una ruta de API local (app/api/metrics/route.js) para consultar la base de datos de Supabase mediante consultas SQL con JOIN, asegurando la extracción completa de los registros.
-Se diseñó el componente principal (page.tsx) integrando filtros múltiples, cálculo de KPIs dinámicos, gráficos con Recharts y una funcionalidad nativa de exportación a formato .xlsx.
-Se desplegó la aplicación en Vercel, omitiendo el renderizado estático estricto para permitir consultas en tiempo real a la base de datos.

2. Decisiones Técnicas

-Uso de Session Pooler en Supabase: Se optó por conectar la API mediante el puerto 6543 (Pooler IPv4) en lugar de la conexión directa por defecto. Esto previno bloqueos de red ocasionados por proveedores de internet que aún no soportan el protocolo IPv6 de manera nativa.
-Bypass de renderizado estático en Next.js: Se aplicó export const dynamic = 'force-dynamic' en la API para evitar que el compilador de Vercel intentara cachear la base de datos durante el despliegue de producción.
-Generación nativa de Excel (.xlsx): En lugar de exportar un CSV básico separado por comas, se decidió implementar la librería xlsx (SheetJS) para entregar un archivo ordenado, con anchos de columna definidos y formato nativo de Excel, mejorando la experiencia del usuario final.

3. Supuestos

-Estructura del origen: Se asume que los reportes de Excel futuros mantendrán la misma estructura de columnas fijas establecidas en el código (DNI, APELLIDOS Y NOMBRES, CARGO, CLIENTE, etc.).
-Calidad de datos: Se asume que los estados que no sean 'A', 'F', 'D', 'DM' o 'C' y que correspondan a valores numéricos son netamente registros atípicos de horas de trabajo no mapeadas en la lógica estándar.

4. Pendientes y Futuras Mejoras

-Automatización del ETL: Actualmente el proceso de limpieza y subida de datos requiere ejecutar los scripts de Python manualmente. Queda pendiente migrar este proceso a un servicio Cloud que lea el Excel directamente desde una carpeta compartida o un bucket.
-Autenticación: El dashboard es de acceso público a través de la URL de Vercel. Se debe implementar un sistema de autenticación (ej. NextAuth o Supabase Auth) para restringir la visualización a usuarios autorizados.

5. Instrucciones de Ejecución
Para evaluar la solución en un entorno local, seguir estos pasos:

Si quiere limpiar la data necesita ejecutar el python, ya con la data limpia, puede subir la data al supabase, ahi se vera reflejado la data subida

Requisitos Previos:

Python 3.12+

Node.js v18+