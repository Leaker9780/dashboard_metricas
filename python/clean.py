import pandas as pd

df = pd.read_excel('Base_a_corregir.xlsx', dtype={'DNI': str})

columnas_fijas = [
    'DNI', 'APELLIDOS Y NOMBRES', 'CARGO', 'CLIENTE', 'DIRECCION', 
    'SUPERVISOR', 'JORNADA', 'HORARIO', 'DESCANSO', 
    'UNIDAD', 'FECHA DE INGRESO', 'FECHA DE CESE'
]

columnas_fechas = [col for col in df.columns if col not in columnas_fijas]

df_largo = pd.melt(
    df,
    id_vars=columnas_fijas,
    value_vars=columnas_fechas,
    var_name='fecha_serial',
    value_name='estado'
)

df_largo['fecha_serial'] = pd.to_numeric(df_largo['fecha_serial'])
df_largo['fecha'] = pd.to_datetime('1899-12-30') + pd.to_timedelta(df_largo['fecha_serial'], unit='D')

df_largo = df_largo.drop(columns=['fecha_serial'])

df_largo = df_largo.sort_values(by=['DNI', 'fecha']).reset_index(drop=True)


import numpy as np

df_largo['estado'] = df_largo['estado'].astype(str).str.strip().str.upper()

df_largo['estado'] = df_largo['estado'].replace('NAN', np.nan)

condiciones = [
    df_largo['estado'].isin(['A', 'D', 'F', 'C', 'DM', 'M', 'LSG']),
    df_largo['estado'].isin(['20', '16', '20.0', '16.0']),
    df_largo['estado'].isna()
]

resultados = [
    df_largo['estado'], 
    'Atipico',          
    'Vacio/Nulo'        
]

df_largo['estado_normalizado'] = np.select(condiciones, resultados, default='No Mapeado')

print(df_largo[['DNI', 'fecha', 'estado', 'estado_normalizado']].head(15))

df_largo.to_csv('Correction.csv', index=False, encoding='utf-8')
print("'Correction.csv' crado")