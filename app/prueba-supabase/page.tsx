
'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function PruebaSupabase() {
  const [resultado, setResultado] = useState('Pendiente de prueba');

  async function probarConexion() {
    setResultado('Conectando...');

    try {
      const { error } = await supabase
        .from('prueba_conexion')
        .select('*')
        .limit(1);

      if (error) {
        setResultado('Respuesta de Supabase: ' + error.message);
        return;
      }

      setResultado('¡Conexión correcta con Supabase!');
    } catch (error) {
      setResultado('Error: ' + String(error));
    }
  }

  return (
    <main style={{ padding: 30 }}>
      <h1>Prueba de conexión Supabase</h1>
      <button onClick={probarConexion}>
        Probar conexión
      </button>
      <p>{resultado}</p>
    </main>
  );
}
