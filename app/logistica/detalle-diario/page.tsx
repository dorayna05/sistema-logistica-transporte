
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Search,
  Plus,
  Trash2,
  ClipboardList,
  X,
  Pencil,
  Share2,
  Truck,
  User,
  Printer,
} from 'lucide-react';

type Camion = {
  id: string;
  rotulo: string;
  placa: string;
};

type Conductor = {
  id: string;
  nombre: string;
  carnet: string;
  cedula: string;
  celular: string;
};

type Transportista = {
  id: string;
  nombre: string;
  camiones: Camion[];
  conductores: Conductor[];
};

type Operacion = {
  id: number;
  fecha: string;
  cliente: string;
  tipoServicio: string;
  contenedor: string;
  origen: string;
  destino: string;
  transportista: string;
  pagoTransportista?: number;
  transportistaId?: string;
  camionId?: string;
  conductorId?: string;
};

type AsignacionAnterior = {
  operacionId: string;
  transportistaId: string;
  camionId: string;
  conductorId: string;
};

type TarifaCliente = {
  cliente?: string;
};

const CLAVE_OPERACIONES = 'sistema-logistica-detalle-diario-v1';
const CLAVE_TRANSPORTISTAS = 'sistema-logistica-transportistas-v1';
const CLAVE_ASIGNACIONES = 'sistema-logistica-asignaciones-v1';
const CLAVE_CATALOGOS = 'sistema-logistica-catalogos-v1';
const CLAVE_CLIENTES_TARIFAS = 'sistema-logistica-clientes-tarifas-v1';

const TIPOS_SERVICIO = ['Viaje', 'Retorno', 'Movimiento'];

function normalizar(valor: string) {
  return valor.trim().toLocaleLowerCase('es');
}

function agregarSinDuplicar(lista: string[], valor: string) {
  const limpio = valor.trim();
  if (!limpio) return lista;

  const existente = lista.find(
    (item) => normalizar(item) === normalizar(limpio)
  );

  return existente ? lista : [...lista, limpio];
}

function resolverValor(valor: string, opciones: string[]) {
  const limpio = valor.trim();

  return opciones.find(
    (item) => normalizar(item) === normalizar(limpio)
  ) ?? limpio;
}

function CampoSelector({
  etiqueta,
  valor,
  opciones,
  onChange,
  requerido = true,
  anchoCompleto = false,
}: {
  etiqueta: string;
  valor: string;
  opciones: string[];
  onChange: (valor: string) => void;
  requerido?: boolean;
  anchoCompleto?: boolean;
}) {
  const [modoManual, setModoManual] = useState(false);

  const opcionesUnicas = useMemo(() => {
    const resultado: string[] = [];

    [...opciones, ...(valor ? [valor] : [])].forEach((item) => {
      const limpio = item.trim();

      if (
        limpio &&
        !resultado.some(
          (existente) => normalizar(existente) === normalizar(limpio)
        )
      ) {
        resultado.push(limpio);
      }
    });

    return resultado;
  }, [opciones, valor]);

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#183451] focus:ring-2 focus:ring-blue-100';

  return (
    <div className={anchoCompleto ? 'md:col-span-2 xl:col-span-3' : ''}>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        {etiqueta}
      </label>

      {!modoManual ? (
        <select
          value={valor}
          required={requerido}
          onChange={(e) => {
            if (e.target.value === '__nuevo__') {
              setModoManual(true);
              onChange('');
            } else {
              onChange(e.target.value);
            }
          }}
          className={inputClass}
        >
          <option value="">Seleccionar {etiqueta.toLowerCase()}</option>

          {opcionesUnicas.map((opcion) => (
            <option key={opcion} value={opcion}>
              {opcion}
            </option>
          ))}

          <option value="__nuevo__">+ Escribir una opción nueva</option>
        </select>
      ) : (
        <div className="space-y-2">
          <input
            autoFocus
            type="text"
            value={valor}
            required={requerido}
            onChange={(e) => onChange(e.target.value)}
            placeholder={`Escribir ${etiqueta.toLowerCase()}`}
            className={inputClass}
          />

          <button
            type="button"
            onClick={() => {
              setModoManual(false);
              onChange('');
            }}
            className="text-xs font-semibold text-[#183451] hover:underline"
          >
            Volver a las opciones registradas
          </button>
        </div>
      )}
    </div>
  );
}

export default function DetalleDiarioPage() {
  const router = useRouter();

  const [operaciones, setOperaciones] = useState<Operacion[]>([]);
  const [transportistas, setTransportistas] = useState<Transportista[]>([]);
  const [catalogos, setCatalogos] = useState<Record<string, string[]>>({});
  const [clientesRegistrados, setClientesRegistrados] = useState<string[]>([]);
  const [datosCargados, setDatosCargados] = useState(false);

  const [busqueda, setBusqueda] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const [fecha, setFecha] = useState('');
  const [cliente, setCliente] = useState('');
  const [tipoServicio, setTipoServicio] = useState('Viaje');
  const [contenedor, setContenedor] = useState('');
  const [origen, setOrigen] = useState('');
  const [destino, setDestino] = useState('');
  const [transportistaNombre, setTransportistaNombre] = useState('');
  const [pagoTransportista, setPagoTransportista] = useState('');
  const [transportistaId, setTransportistaId] = useState('');
  const [camionId, setCamionId] = useState('');
  const [conductorId, setConductorId] = useState('');

  useEffect(() => {
    setFecha(new Date().toLocaleDateString('en-CA'));

    try {
      const guardadas = localStorage.getItem(CLAVE_OPERACIONES);
      const transportistasGuardados = localStorage.getItem(CLAVE_TRANSPORTISTAS);
      const asignacionesGuardadas = localStorage.getItem(CLAVE_ASIGNACIONES);
      const catalogosGuardados = localStorage.getItem(CLAVE_CATALOGOS);
      const tarifasGuardadas = localStorage.getItem(CLAVE_CLIENTES_TARIFAS);

      const operacionesCargadas: Operacion[] = guardadas
        ? JSON.parse(guardadas)
        : [];

      const transportistasCargados: Transportista[] = transportistasGuardados
        ? JSON.parse(transportistasGuardados)
        : [];

      const asignacionesAnteriores: AsignacionAnterior[] = asignacionesGuardadas
        ? JSON.parse(asignacionesGuardadas)
        : [];

      const catalogosCargados: Record<string, string[]> = catalogosGuardados
        ? JSON.parse(catalogosGuardados)
        : {};

      const tarifasCargadas: TarifaCliente[] = tarifasGuardadas
        ? JSON.parse(tarifasGuardadas)
        : [];

      const clientesDeTarifas = Array.isArray(tarifasCargadas)
        ? tarifasCargadas.reduce(
            (lista: string[], tarifa) =>
              agregarSinDuplicar(lista, tarifa.cliente ?? ''),
            []
          )
        : [];

      const operacionesConAsignacion = operacionesCargadas.map((operacion) => {
        const asignacion = asignacionesAnteriores.find(
          (item) => String(item.operacionId) === String(operacion.id)
        );

        if (!asignacion) {
          return {
            ...operacion,
            pagoTransportista: Number(operacion.pagoTransportista) || 0,
          };
        }

        return {
          ...operacion,
          pagoTransportista: Number(operacion.pagoTransportista) || 0,
          transportistaId:
            operacion.transportistaId || asignacion.transportistaId,
          camionId: operacion.camionId || asignacion.camionId,
          conductorId: operacion.conductorId || asignacion.conductorId,
        };
      });

      setOperaciones(operacionesConAsignacion);
      setTransportistas(transportistasCargados);
      setCatalogos(catalogosCargados);
      setClientesRegistrados(clientesDeTarifas);
    } catch (error) {
      console.error('No se pudieron cargar los registros:', error);
      alert('Ocurrió un problema al cargar los registros guardados.');
    } finally {
      setDatosCargados(true);
    }
  }, []);

  useEffect(() => {
    if (!datosCargados) return;

    try {
      localStorage.setItem(
        CLAVE_OPERACIONES,
        JSON.stringify(operaciones)
      );
    } catch (error) {
      console.error('No se pudieron guardar las operaciones:', error);
    }
  }, [operaciones, datosCargados]);

  useEffect(() => {
    if (!datosCargados) return;

    try {
      localStorage.setItem(
        CLAVE_TRANSPORTISTAS,
        JSON.stringify(transportistas)
      );
      localStorage.setItem(
        CLAVE_CATALOGOS,
        JSON.stringify(catalogos)
      );
    } catch (error) {
      console.error('No se pudieron guardar los catálogos:', error);
    }
  }, [transportistas, catalogos, datosCargados]);

  const transportistaSeleccionado = transportistas.find(
    (item) => item.id === transportistaId
  );

  const camionesDisponibles = transportistaSeleccionado?.camiones ?? [];
  const conductoresDisponibles = transportistaSeleccionado?.conductores ?? [];

  const clientesDisponibles = useMemo(() => {
    let lista = [...clientesRegistrados];

    (catalogos.clientes ?? []).forEach((item) => {
      lista = agregarSinDuplicar(lista, item);
    });

    operaciones.forEach((item) => {
      lista = agregarSinDuplicar(lista, item.cliente);
    });

    return lista;
  }, [clientesRegistrados, operaciones, catalogos]);

  const contenedoresDisponibles = useMemo(
    () =>
      operaciones.reduce(
        (lista, item) => agregarSinDuplicar(lista, item.contenedor),
        [...(catalogos.contenedores ?? [])]
      ),
    [operaciones, catalogos]
  );

  const origenesDisponibles = useMemo(
    () =>
      operaciones.reduce(
        (lista, item) => agregarSinDuplicar(lista, item.origen),
        [...(catalogos.origenes ?? [])]
      ),
    [operaciones, catalogos]
  );

  const destinosDisponibles = useMemo(
    () =>
      operaciones.reduce(
        (lista, item) => agregarSinDuplicar(lista, item.destino),
        [...(catalogos.destinos ?? [])]
      ),
    [operaciones, catalogos]
  );

  const transportistasDisponibles = useMemo(() => {
    let lista = transportistas.map((item) => item.nombre);

    operaciones.forEach((item) => {
      lista = agregarSinDuplicar(lista, item.transportista);
    });

    return lista;
  }, [transportistas, operaciones]);

  function limpiarFormulario() {
    setFecha(new Date().toLocaleDateString('en-CA'));
    setCliente('');
    setTipoServicio('Viaje');
    setContenedor('');
    setOrigen('');
    setDestino('');
    setTransportistaNombre('');
    setPagoTransportista('');
    setTransportistaId('');
    setCamionId('');
    setConductorId('');
    setEditandoId(null);
  }

  function cancelarRegistro() {
    limpiarFormulario();
    setMostrarFormulario(false);
  }

  function seleccionarTransportista(nombre: string) {
    const nombreFinal = resolverValor(nombre, transportistasDisponibles);

    setTransportistaNombre(nombreFinal);

    const existente = transportistas.find(
      (item) => normalizar(item.nombre) === normalizar(nombreFinal)
    );

    setTransportistaId(existente?.id ?? '');
    setCamionId('');
    setConductorId('');
  }

  function abrirEdicion(operacion: Operacion) {
    const transportistaExistente = transportistas.find(
      (item) =>
        item.id === operacion.transportistaId ||
        normalizar(item.nombre) === normalizar(operacion.transportista)
    );

    setEditandoId(operacion.id);
    setFecha(operacion.fecha);
    setCliente(operacion.cliente);
    setTipoServicio(operacion.tipoServicio);
    setContenedor(operacion.contenedor);
    setOrigen(operacion.origen);
    setDestino(operacion.destino);
    setTransportistaNombre(transportistaExistente?.nombre ?? operacion.transportista);
    setPagoTransportista(String(operacion.pagoTransportista ?? 0));
    setTransportistaId(transportistaExistente?.id ?? '');
    setCamionId(operacion.camionId ?? '');
    setConductorId(operacion.conductorId ?? '');
    setMostrarFormulario(true);
  }

  function guardarOpcionCatalogo(
    nombre: string,
    valor: string,
    existentes: string[]
  ) {
    if (!valor.trim()) return valor;

    const valorFinal = resolverValor(valor, existentes);

    setCatalogos((actuales) => ({
      ...actuales,
      [nombre]: agregarSinDuplicar(actuales[nombre] ?? [], valorFinal),
    }));

    return valorFinal;
  }

  function guardarTransportistaManual(nombre: string) {
    const limpio = nombre.trim();
    if (!limpio) return '';

    const existente = transportistas.find(
      (item) => normalizar(item.nombre) === normalizar(limpio)
    );

    if (existente) return existente.id;

    const nuevo: Transportista = {
      id: crypto.randomUUID(),
      nombre: limpio,
      camiones: [],
      conductores: [],
    };

    setTransportistas((actuales) => [...actuales, nuevo]);
    return nuevo.id;
  }

  function registrarOperacion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (
      !fecha ||
      !cliente.trim() ||
      !tipoServicio.trim() ||
      !contenedor.trim() ||
      !origen.trim() ||
      !destino.trim() ||
      !transportistaNombre.trim() ||
      pagoTransportista.trim() === '' ||
      !Number.isFinite(Number(pagoTransportista)) ||
      Number(pagoTransportista) < 0
    ) {
      alert('Completa todos los campos antes de registrar.');
      return;
    }

    const clienteFinal = guardarOpcionCatalogo(
      'clientes',
      cliente,
      clientesDisponibles
    );

    const contenedorFinal = guardarOpcionCatalogo(
      'contenedores',
      contenedor,
      contenedoresDisponibles
    );

    const origenFinal = guardarOpcionCatalogo(
      'origenes',
      origen,
      origenesDisponibles
    );

    const destinoFinal = guardarOpcionCatalogo(
      'destinos',
      destino,
      destinosDisponibles
    );

    const tipoFinal = guardarOpcionCatalogo(
      'tiposServicio',
      tipoServicio,
      TIPOS_SERVICIO
    );

    const transportistaNombreFinal = resolverValor(
      transportistaNombre,
      transportistasDisponibles
    );

    const idTransportistaFinal =
      transportistaId ||
      guardarTransportistaManual(transportistaNombreFinal);

    const nuevaOperacion: Operacion = {
      id: editandoId ?? Date.now(),
      fecha,
      cliente: clienteFinal,
      tipoServicio: tipoFinal,
      contenedor: contenedorFinal,
      origen: origenFinal,
      destino: destinoFinal,
      transportista: transportistaNombreFinal,
      pagoTransportista: Number(pagoTransportista),
      transportistaId: idTransportistaFinal || undefined,
      camionId: camionId || undefined,
      conductorId: conductorId || undefined,
    };

    if (editandoId !== null) {
      setOperaciones((actuales) =>
        actuales.map((operacion) =>
          operacion.id === editandoId ? nuevaOperacion : operacion
        )
      );
    } else {
      setOperaciones((actuales) => [nuevaOperacion, ...actuales]);
    }

    cancelarRegistro();
  }

  function eliminarOperacion(id: number) {
    if (!confirm('¿Deseas eliminar esta operación?')) return;

    setOperaciones((actuales) =>
      actuales.filter((operacion) => operacion.id !== id)
    );
  }

  function obtenerDatosAsignacion(operacion: Operacion) {
    const transportista = transportistas.find(
      (item) =>
        item.id === operacion.transportistaId ||
        normalizar(item.nombre) === normalizar(operacion.transportista)
    );

    const camion = transportista?.camiones.find(
      (item) => item.id === operacion.camionId
    );

    const conductor = transportista?.conductores.find(
      (item) => item.id === operacion.conductorId
    );

    return { transportista, camion, conductor };
  }

  async function compartirAsignacion(operacion: Operacion) {
    const { camion, conductor } = obtenerDatosAsignacion(operacion);

    if (!conductor || !camion) {
      alert('Esta operación todavía no tiene conductor y camión asignados.');
      return;
    }

    const mensaje = [
      `Nombre: ${conductor.nombre}`,
      `Cédula: ${conductor.cedula}`,
      `Carnet: ${conductor.carnet}`,
      `Cel.: ${conductor.celular}`,
      `Placa: ${camion.placa}`,
      `Rótulo: ${camion.rotulo}`,
      `Contenedor: ${operacion.contenedor}`,
    ].join('\n');

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Asignación de transporte',
          text: mensaje,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(mensaje);
      alert(
        'El menú de compartir no está disponible en este dispositivo. El mensaje se copió; puedes pegarlo en la aplicación que prefieras.'
      );
    } catch (error) {
      console.error('No se pudo compartir ni copiar el mensaje:', error);
      alert('No se pudo compartir el mensaje desde este navegador.');
    }
  }

  const operacionesFiltradas = useMemo(() => {
    const termino = normalizar(busqueda);

    // Ordenar por la fecha de la operación, no por la fecha de registro.
    const operacionesOrdenadas = [...operaciones].sort((a, b) =>
      String(a.fecha || '').localeCompare(String(b.fecha || ''))
    );

    if (!termino) return operacionesOrdenadas;

    return operacionesOrdenadas.filter((operacion) => {
      const { camion, conductor } = obtenerDatosAsignacion(operacion);

      return [
        operacion.fecha,
        operacion.cliente,
        operacion.tipoServicio,
        operacion.contenedor,
        operacion.origen,
        operacion.destino,
        operacion.transportista,
        String(operacion.pagoTransportista ?? ''),
        camion?.placa ?? '',
        camion?.rotulo ?? '',
        conductor?.nombre ?? '',
      ]
        .join(' ')
        .toLocaleLowerCase('es')
        .includes(termino);
    });
  }, [operaciones, busqueda, transportistas]);

  const formatoFecha = (valor: string) => {
    if (!valor) return '';

    const [anio, mes, dia] = valor.split('-').map(Number);
    const fechaLocal = new Date(anio, mes - 1, dia);

    return new Intl.DateTimeFormat('es-DO', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    }).format(fechaLocal);
  };

  const moneda = (valor: number) =>
    new Intl.NumberFormat('es-DO', {
      style: 'currency',
      currency: 'DOP',
      minimumFractionDigits: 2,
    }).format(valor || 0);

  const camionSeleccionado = camionesDisponibles.find(
    (item) => item.id === camionId
  );

  const conductorSeleccionado = conductoresDisponibles.find(
    (item) => item.id === conductorId
  );

  return (
    <main className="min-h-screen bg-slate-100 p-5 md:p-8">
      <style jsx global>{`
        @page {
          size: landscape;
          margin: 10mm;
        }

        @media print {
          body {
            background: white !important;
          }

          .print-hidden {
            display: none !important;
          }

          main {
            min-height: auto !important;
            padding: 0 !important;
            background: white !important;
          }

          main > div {
            max-width: none !important;
            width: 100% !important;
          }

          .print-table-container {
            overflow: visible !important;
          }

          .print-table {
            width: 100% !important;
            min-width: 0 !important;
            table-layout: auto !important;
            font-size: 8px !important;
          }

          .print-table th,
          .print-table td {
            padding: 5px 4px !important;
            white-space: normal !important;
            color: black !important;
          }

          .print-table thead {
            display: table-header-group;
          }

          .print-table tr {
            break-inside: avoid;
          }

          .print-section {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
          }

          h1 {
            font-size: 22px !important;
            color: black !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-7xl">

        <button
          onClick={() => router.push('/logistica')}
          className="print-hidden mb-6 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft size={18} />
          Volver a Logística
        </button>

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[#183451]">
              <CalendarDays size={20} />
              <span className="text-sm font-semibold uppercase tracking-wider">
                Módulo de Logística
              </span>
            </div>

            <h1 className="text-3xl font-bold text-slate-900">
              Detalle diario
            </h1>

            <p className="mt-2 text-sm text-slate-500 print-hidden">
              Registro de operaciones y asignación de camiones y conductores.
            </p>
          </div>

          <div className="print-hidden flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center justify-center gap-2 rounded-lg border border-[#183451] bg-white px-5 py-3 text-sm font-semibold text-[#183451] transition hover:bg-slate-50"
            >
              <Printer size={19} />
              Imprimir
            </button>

            <button
              onClick={() => {
                limpiarFormulario();
                setMostrarFormulario(true);
              }}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#183451] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#244766]"
            >
              <Plus size={19} />
              Registrar operación
            </button>
          </div>
        </div>

        <div className="print-hidden mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Operaciones registradas</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {operaciones.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Operaciones encontradas</p>
            <p className="mt-2 text-3xl font-bold text-[#183451]">
              {operacionesFiltradas.length}
            </p>
          </div>
        </div>

        <section className="print-section rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-center gap-3">
              <div className="print-hidden flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#183451]">
                <ClipboardList size={21} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Operaciones registradas
                </h2>
                <p className="text-sm text-slate-500 print-hidden">
                  Historial de operaciones diarias.
                </p>
              </div>
            </div>

            <div className="print-hidden relative w-full md:max-w-xs">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar operación..."
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#183451] focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="print-table-container overflow-x-auto">
            <table className="print-table w-full min-w-[1550px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-4 py-3 font-semibold">Fecha</th>
                  <th className="px-4 py-3 font-semibold">Cliente</th>
                  <th className="px-4 py-3 font-semibold">Servicio</th>
                  <th className="px-4 py-3 font-semibold">Contenedor</th>
                  <th className="px-4 py-3 font-semibold">Origen</th>
                  <th className="px-4 py-3 font-semibold">Destino</th>
                  <th className="px-4 py-3 font-semibold">Transportista</th>
                  <th className="px-4 py-3 font-semibold">Pago a transportista</th>
                  <th className="px-4 py-3 font-semibold">Camión</th>
                  <th className="px-4 py-3 font-semibold">Conductor</th>
                  <th className="print-hidden px-4 py-3 text-center font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>

              <tbody>
                {operacionesFiltradas.length === 0 ? (
                  <tr>
                    <td
                      colSpan={11}
                      className="px-4 py-12 text-center text-slate-400"
                    >
                      No hay operaciones registradas.
                    </td>
                  </tr>
                ) : (
                  operacionesFiltradas.map((operacion) => {
                    const { camion, conductor } =
                      obtenerDatosAsignacion(operacion);

                    return (
                      <tr
                        key={operacion.id}
                        className="border-b border-slate-100 hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-4 py-3">
                          {formatoFecha(operacion.fecha)}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {operacion.cliente}
                        </td>
                        <td className="px-4 py-3">{operacion.tipoServicio}</td>
                        <td className="px-4 py-3">{operacion.contenedor}</td>
                        <td className="px-4 py-3">{operacion.origen}</td>
                        <td className="px-4 py-3">{operacion.destino}</td>
                        <td className="px-4 py-3">{operacion.transportista}</td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#183451]">
                          {moneda(operacion.pagoTransportista ?? 0)}
                        </td>
                        <td className="px-4 py-3">
                          {camion
                            ? `${camion.rotulo} · ${camion.placa}`
                            : 'Sin asignar'}
                        </td>
                        <td className="px-4 py-3">
                          {conductor?.nombre ?? 'Sin asignar'}
                        </td>
                        <td className="print-hidden px-4 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => abrirEdicion(operacion)}
                              title="Editar operación y asignación"
                              className="rounded-lg p-2 text-[#183451] transition hover:bg-blue-50"
                            >
                              <Pencil size={18} />
                            </button>

                            <button
                              type="button"
                              onClick={() => compartirAsignacion(operacion)}
                              title="Compartir asignación"
                              className="rounded-lg p-2 text-green-600 transition hover:bg-green-50"
                            >
                              <Share2 size={18} />
                            </button>

                            <button
                              type="button"
                              onClick={() => eliminarOperacion(operacion.id)}
                              title="Eliminar operación"
                              className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {mostrarFormulario && (
          <div className="print-hidden fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
            <div className="my-auto w-full max-w-5xl rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {editandoId !== null
                      ? 'Editar operación'
                      : 'Registrar operación'}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Selecciona los datos existentes o escribe una opción nueva.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={cancelarRegistro}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  title="Cerrar"
                >
                  <X size={22} />
                </button>
              </div>

              <form onSubmit={registrarOperacion} className="p-6">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Fecha
                    </label>
                    <input
                      type="date"
                      value={fecha}
                      onChange={(e) => setFecha(e.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-[#183451] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <CampoSelector
                    etiqueta="Cliente"
                    valor={cliente}
                    opciones={clientesDisponibles}
                    onChange={setCliente}
                  />

                  <CampoSelector
                    etiqueta="Tipo de servicio"
                    valor={tipoServicio}
                    opciones={TIPOS_SERVICIO}
                    onChange={setTipoServicio}
                  />

                  <CampoSelector
                    etiqueta="Contenedor"
                    valor={contenedor}
                    opciones={contenedoresDisponibles}
                    onChange={setContenedor}
                  />

                  <CampoSelector
                    etiqueta="Origen"
                    valor={origen}
                    opciones={origenesDisponibles}
                    onChange={setOrigen}
                  />

                  <CampoSelector
                    etiqueta="Destino"
                    valor={destino}
                    opciones={destinosDisponibles}
                    onChange={setDestino}
                  />

                  <CampoSelector
                    etiqueta="Transportista"
                    valor={transportistaNombre}
                    opciones={transportistasDisponibles}
                    onChange={seleccionarTransportista}
                    anchoCompleto
                  />

                  <div className="md:col-span-2 xl:col-span-3">
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Pago a transportista (pago bruto)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={pagoTransportista}
                      onChange={(e) => setPagoTransportista(e.target.value)}
                      required
                      placeholder="Escribir el monto que se pagará al transportista"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-[#183451] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                </div>

                <div className="mt-7 rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Truck size={20} className="text-[#183451]" />
                    <h3 className="font-bold text-[#183451]">
                      Asignación de transporte
                    </h3>
                  </div>

                  {!transportistaId ? (
                    <p className="text-sm text-slate-500">
                      Selecciona un transportista registrado para mostrar sus camiones y conductores.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                          Camión
                        </label>
                        <select
                          value={camionId}
                          onChange={(e) => setCamionId(e.target.value)}
                          required={camionesDisponibles.length > 0}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-[#183451] focus:ring-2 focus:ring-blue-100"
                        >
                          <option value="">Seleccionar camión</option>
                          {camionesDisponibles.map((camion) => (
                            <option key={camion.id} value={camion.id}>
                              {camion.rotulo} · {camion.placa}
                            </option>
                          ))}
                        </select>
                        {camionesDisponibles.length === 0 && (
                          <p className="mt-2 text-xs text-amber-700">
                            Este transportista no tiene camiones registrados.
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                          Conductor
                        </label>
                        <select
                          value={conductorId}
                          onChange={(e) => setConductorId(e.target.value)}
                          required={conductoresDisponibles.length > 0}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-[#183451] focus:ring-2 focus:ring-blue-100"
                        >
                          <option value="">Seleccionar conductor</option>
                          {conductoresDisponibles.map((conductor) => (
                            <option key={conductor.id} value={conductor.id}>
                              {conductor.nombre}
                            </option>
                          ))}
                        </select>
                        {conductoresDisponibles.length === 0 && (
                          <p className="mt-2 text-xs text-amber-700">
                            Este transportista no tiene conductores registrados.
                          </p>
                        )}
                      </div>

                    </div>
                  )}

                  {transportistaSeleccionado && (
                    <div className="mt-4 grid gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm sm:grid-cols-2">
                      <div className="flex items-center gap-2 text-slate-600">
                        <Truck size={17} />
                        <span>
                          {camionSeleccionado
                            ? `${camionSeleccionado.rotulo} · ${camionSeleccionado.placa}`
                            : 'Camión pendiente'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600">
                        <User size={17} />
                        <span>
                          {conductorSeleccionado?.nombre ?? 'Conductor pendiente'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-7 flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                  <button
                    type="button"
                    onClick={cancelarRegistro}
                    className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    className="flex items-center justify-center gap-2 rounded-lg bg-[#183451] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#244766]"
                  >
                    {editandoId !== null ? (
                      <Pencil size={18} />
                    ) : (
                      <Plus size={18} />
                    )}
                    {editandoId !== null
                      ? 'Guardar cambios'
                      : 'Guardar operación'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
