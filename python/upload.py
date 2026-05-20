import pandas as pd
from sqlalchemy import create_engine
from urllib.parse import quote_plus

password_sql = quote_plus('Express@9780')

#engine = create_engine(f'postgresql://postgres:{password_sql}@localhost:5432/DB_dim')
engine = create_engine('postgresql://postgres.yjyajqtokryqytxbttbc:0iqAX6ASyNMrV34E@aws-1-sa-east-1.pooler.supabase.com:6543/postgres')

df = pd.read_csv('Correction.csv', dtype={'DNI': str})

df = df.rename(columns={
    'CLIENTE': 'cliente',
    'UNIDAD': 'unidad',
    'DIRECCION': 'direccion',
    'APELLIDOS Y NOMBRES': 'nombres',
    'CARGO': 'cargo',
    'SUPERVISOR': 'supervisor',
    'HORARIO': 'horario'
})

df['estado'] = df['estado'].fillna('S/R')
df['fecha'] = pd.to_datetime(df['fecha'])

print("Iniciando la carga de dimensiones...")


clientes = df[['cliente']].drop_duplicates().rename(columns={'cliente': 'razon_social'})
clientes.to_sql('dim_cliente', engine, if_exists='append', index=False)

db_clientes = pd.read_sql('SELECT cliente_id, razon_social as cliente FROM dim_cliente', engine)
df = df.merge(db_clientes, on='cliente', how='left')


unidades = df[['unidad', 'direccion', 'cliente_id']].drop_duplicates()
unidades.to_sql('dim_unidad', engine, if_exists='append', index=False)
db_unidades = pd.read_sql('SELECT unidad_id, unidad FROM dim_unidad', engine)
df = df.merge(db_unidades, on='unidad', how='left')


trabajadores = df[['DNI', 'nombres', 'cargo']].drop_duplicates().rename(columns={'DNI': 'dni', 'nombres': 'nombre'})
trabajadores.to_sql('dim_trabajador', engine, if_exists='append', index=False)
db_trabajadores = pd.read_sql('SELECT trabajador_id, dni as "DNI" FROM dim_trabajador', engine)
df = df.merge(db_trabajadores, on='DNI', how='left')


estados = df[['estado', 'estado_normalizado']].drop_duplicates().rename(columns={'estado': 'codigo', 'estado_normalizado': 'grupo'})
estados.to_sql('dim_estado', engine, if_exists='append', index=False)
db_estados = pd.read_sql('SELECT estado_id, codigo as estado FROM dim_estado', engine)
df = df.merge(db_estados, on='estado', how='left')


calendario = df[['fecha']].drop_duplicates().copy()
calendario['anio'] = calendario['fecha'].dt.year
calendario['mes'] = calendario['fecha'].dt.month
calendario['semana'] = calendario['fecha'].dt.isocalendar().week
calendario['dia_semana'] = calendario['fecha'].dt.weekday + 1 # Lunes = 1
calendario['es_domingo'] = calendario['dia_semana'] == 7
calendario.to_sql('dim_calendario', engine, if_exists='append', index=False)

fact = df[['trabajador_id', 'fecha', 'unidad_id', 'supervisor', 'horario', 'estado_id']]
fact = fact.drop_duplicates(subset=['trabajador_id', 'fecha'])
fact.to_sql('fact_asistencia', engine, if_exists='append', index=False)

print("subido")
