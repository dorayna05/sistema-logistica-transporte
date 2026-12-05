
'use client';

import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Truck,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ShieldCheck,
  CalendarDays,
  Wallet,
  AlertTriangle,
} from 'lucide-react';

type Pago = {
  id: string;
  fechaLimite: string;
  fechaPago: string;
  monto: number;
  mora: number;
};

type Camion = {
  id: string;
  brand: string;
  model: string;
  color: string;
  year: string;
  plate: string;
  file: string;
  rotulo: string;
  fuelConsumption: number;
  camarote: string;
  aseguradora: string;
  vigenciaSeguro: string;
  montoSeguro: number;
  proximoPagoSeguro: string;
  tieneFinanciamiento: boolean;
  montoCuota: number;
  proximoPagoFinanciamiento: string;
  pagosSeguro: Pago[];
  pagosFinanciamiento: Pago[];
};

const STORAGE_KEY = 'sistema-transporte-camiones-vehicles-v1';

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#183451] focus:ring-2 focus:ring-slate-100';

const labelClass =
  'mb-1.5 block text-xs font-semibold text-slate-600';

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#183451] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#244866]';

const secondaryClass =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50';

const hoy = () => {
  const fecha = new Date();
  return new Date(
    fecha.getTime() - fecha.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 10);
};

const numero = (valor: string | number | undefined) =>
  Math.max(0, Number(valor) || 0);

const moneda = (valor: number) =>
  new Intl.NumberFormat('es-DO', {
    style: 'currency',
    currency: 'DOP',
    minimumFractionDigits: 2,
  }).format(valor || 0);

const formularioVacio = () => ({
  brand: '',
  model: '',
  color: '',
  year: '',
  plate: '',
  file: '',
  rotulo: '',
  fuelConsumption: '0',
  camarote: '',
  aseguradora: '',
  vigenciaSeguro: '',
  montoSeguro: '0',
  proximoPagoSeguro: '',
  tieneFinanciamiento: false,
  montoCuota: '0',
  proximoPagoFinanciamiento: '',
});

type Formulario = ReturnType<typeof formularioVacio>;

function normalizarCamion(item: Partial<Camion>): Camion {
  return {
    id: item.id || crypto.randomUUID(),
    brand: item.brand || '',
    model: item.model || '',
    color: item.color || '',
    year: item.year || '',
    plate: item.plate || '',
    file: item.file || '',
    rotulo: item.rotulo || '',
    fuelConsumption: numero(item.fuelConsumption),
    camarote: item.camarote || '',
    aseguradora: item.aseguradora || '',
    vigenciaSeguro: item.vigenciaSeguro || '',
    montoSeguro: numero(item.montoSeguro),
    proximoPagoSeguro: item.proximoPagoSeguro || '',
    tieneFinanciamiento: Boolean(item.tieneFinanciamiento),
    montoCuota: numero(item.montoCuota),
    proximoPagoFinanciamiento:
      item.proximoPagoFinanciamiento || '',
    pagosSeguro: Array.isArray(item.pagosSeguro)
      ? item.pagosSeguro
      : [],
    pagosFinanciamiento: Array.isArray(item.pagosFinanciamiento)
      ? item.pagosFinanciamiento
      : [],
  };
}

function diasRestantes(fecha: string, fechaActual: string) {
  if (!fecha || !fechaActual) return null;

  const [anioActual, mesActual, diaActual] = fechaActual
    .split('-')
    .map(Number);
  const [anioVencimiento, mesVencimiento, diaVencimiento] = fecha
    .split('-')
    .map(Number);

  const actual = Date.UTC(anioActual, mesActual - 1, diaActual);
  const vencimiento = Date.UTC(
    anioVencimiento,
    mesVencimiento - 1,
    diaVencimiento
  );

  return Math.ceil((vencimiento - actual) / (1000 * 60 * 60 * 24));
}

function textoAlerta(fecha: string, fechaActual: string) {
  const dias = diasRestantes(fecha, fechaActual);

  if (dias === null) return null;
  if (dias < 0) return `Vencido hace ${Math.abs(dias)} días`;
  if (dias === 0) return 'Vence hoy';
  if (dias <= 5) return `Vence en ${dias} días`;

  return null;
}

export default function CamionesPage() {
  const [camiones, setCamiones] = useState<Camion[]>([]);
  const [form, setForm] = useState<Formulario>(formularioVacio());
  const [editando, setEditando] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [cargado, setCargado] = useState(false);
  const [fechaActual, setFechaActual] = useState('');

  const [pagoAbierto, setPagoAbierto] = useState<{
    camionId: string;
    tipo: 'seguro' | 'financiamiento';
  } | null>(null);

  const [pagoForm, setPagoForm] = useState({
    fechaLimite: '',
    fechaPago: '',
    monto: '',
    mora: '0',
  });

  useEffect(() => {
    const fechaDeHoy = hoy();
    setFechaActual(fechaDeHoy);
    setPagoForm((actual) => ({
      ...actual,
      fechaPago: fechaDeHoy,
    }));

    try {
      const guardados = localStorage.getItem(STORAGE_KEY);

      if (guardados) {
        const datos = JSON.parse(guardados);

        if (Array.isArray(datos)) {
          setCamiones(datos.map(normalizarCamion));
        }
      }
    } catch (error) {
      console.error('No se pudieron cargar los camiones:', error);
    }

    setCargado(true);
  }, []);

  useEffect(() => {
    if (!cargado) return;

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(camiones)
    );
  }, [camiones, cargado]);

  const camionesFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    return camiones.filter((camion) =>
      [
        camion.brand,
        camion.model,
        camion.plate,
        camion.file,
        camion.rotulo,
        camion.color,
      ]
        .join(' ')
        .toLowerCase()
        .includes(texto)
    );
  }, [camiones, busqueda]);

  const alertas = useMemo(() => {
    return camiones.flatMap((camion) => {
      const resultado: {
        id: string;
        camion: string;
        concepto: string;
        fecha: string;
        mensaje: string;
      }[] = [];

      const seguro = textoAlerta(camion.vigenciaSeguro, fechaActual);

      if (seguro) {
        resultado.push({
          id: `${camion.id}-seguro`,
          camion: `${camion.brand} ${camion.model} · ${camion.plate}`,
          concepto: 'Vigencia del seguro',
          fecha: camion.vigenciaSeguro,
          mensaje: seguro,
        });
      }

      const pagoSeguro = textoAlerta(camion.proximoPagoSeguro, fechaActual);

      if (pagoSeguro) {
        resultado.push({
          id: `${camion.id}-pago-seguro`,
          camion: `${camion.brand} ${camion.model} · ${camion.plate}`,
          concepto: 'Pago del seguro',
          fecha: camion.proximoPagoSeguro,
          mensaje: pagoSeguro,
        });
      }

      if (camion.tieneFinanciamiento) {
        const financiamiento = textoAlerta(
          camion.proximoPagoFinanciamiento,
          fechaActual
        );

        if (financiamiento) {
          resultado.push({
            id: `${camion.id}-financiamiento`,
            camion: `${camion.brand} ${camion.model} · ${camion.plate}`,
            concepto: 'Cuota de financiamiento',
            fecha: camion.proximoPagoFinanciamiento,
            mensaje: financiamiento,
          });
        }
      }

      return resultado;
    });
  }, [camiones, fechaActual]);

  function actualizarCampo(
    campo: keyof Formulario,
    valor: string | boolean
  ) {
    setForm((actual) => ({
      ...actual,
      [campo]: valor,
    }));
  }

  function limpiarFormulario() {
    setForm(formularioVacio());
    setEditando(null);
    setMostrarFormulario(false);
  }

  function guardarCamion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!form.brand.trim() || !form.plate.trim()) {
      alert('Debes indicar la marca y la placa del camión.');
      return;
    }

    const placaDuplicada = camiones.some(
      (camion) =>
        camion.plate.trim().toLowerCase() ===
          form.plate.trim().toLowerCase() &&
        camion.id !== editando
    );

    if (placaDuplicada) {
      alert('Ya existe un camión registrado con esa placa.');
      return;
    }

    const anterior = camiones.find(
      (camion) => camion.id === editando
    );

    const nuevo: Camion = {
      id: editando || crypto.randomUUID(),
      brand: form.brand.trim(),
      model: form.model.trim(),
      color: form.color.trim(),
      year: form.year.trim(),
      plate: form.plate.trim(),
      file: form.file.trim(),
      rotulo: form.rotulo.trim(),
      fuelConsumption: numero(form.fuelConsumption),
      camarote: form.camarote,
      aseguradora: form.aseguradora.trim(),
      vigenciaSeguro: form.vigenciaSeguro,
      montoSeguro: numero(form.montoSeguro),
      proximoPagoSeguro: form.proximoPagoSeguro,
      tieneFinanciamiento: form.tieneFinanciamiento,
      montoCuota: numero(form.montoCuota),
      proximoPagoFinanciamiento:
        form.proximoPagoFinanciamiento,
      pagosSeguro: anterior?.pagosSeguro || [],
      pagosFinanciamiento:
        anterior?.pagosFinanciamiento || [],
    };

    setCamiones((actuales) =>
      editando
        ? actuales.map((item) =>
            item.id === editando ? nuevo : item
          )
        : [nuevo, ...actuales]
    );

    limpiarFormulario();
  }

  function editarCamion(camion: Camion) {
    setEditando(camion.id);

    setForm({
      brand: camion.brand,
      model: camion.model,
      color: camion.color,
      year: camion.year,
      plate: camion.plate,
      file: camion.file,
      rotulo: camion.rotulo,
      fuelConsumption: String(camion.fuelConsumption),
      camarote: camion.camarote,
      aseguradora: camion.aseguradora,
      vigenciaSeguro: camion.vigenciaSeguro,
      montoSeguro: String(camion.montoSeguro),
      proximoPagoSeguro: camion.proximoPagoSeguro,
      tieneFinanciamiento: camion.tieneFinanciamiento,
      montoCuota: String(camion.montoCuota),
      proximoPagoFinanciamiento:
        camion.proximoPagoFinanciamiento,
    });

    setMostrarFormulario(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function eliminarCamion(camion: Camion) {
    if (
      !confirm(
        `¿Seguro que deseas eliminar el camión ${camion.plate}?`
      )
    ) {
      return;
    }

    setCamiones((actuales) =>
      actuales.filter((item) => item.id !== camion.id)
    );
  }

  function abrirPago(
    camionId: string,
    tipo: 'seguro' | 'financiamiento'
  ) {
    setPagoAbierto({ camionId, tipo });
    setPagoForm({
      fechaLimite: '',
      fechaPago: hoy(),
      monto: '',
      mora: '0',
    });
  }

  function guardarPago(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!pagoAbierto || !pagoForm.fechaLimite || !pagoForm.monto) {
      alert('Completa la fecha límite y el monto del pago.');
      return;
    }

    const pago: Pago = {
      id: crypto.randomUUID(),
      fechaLimite: pagoForm.fechaLimite,
      fechaPago: pagoForm.fechaPago,
      monto: numero(pagoForm.monto),
      mora: numero(pagoForm.mora),
    };

    setCamiones((actuales) =>
      actuales.map((camion) => {
        if (camion.id !== pagoAbierto.camionId) return camion;

        return pagoAbierto.tipo === 'seguro'
          ? {
              ...camion,
              pagosSeguro: [...camion.pagosSeguro, pago],
            }
          : {
              ...camion,
              pagosFinanciamiento: [
                ...camion.pagosFinanciamiento,
                pago,
              ],
            };
      })
    );

    setPagoAbierto(null);
  }

  function eliminarPago(
    camionId: string,
    tipo: 'seguro' | 'financiamiento',
    pagoId: string
  ) {
    if (!confirm('¿Eliminar este registro de pago?')) return;

    setCamiones((actuales) =>
      actuales.map((camion) => {
        if (camion.id !== camionId) return camion;

        return tipo === 'seguro'
          ? {
              ...camion,
              pagosSeguro: camion.pagosSeguro.filter(
                (pago) => pago.id !== pagoId
              ),
            }
          : {
              ...camion,
              pagosFinanciamiento:
                camion.pagosFinanciamiento.filter(
                  (pago) => pago.id !== pagoId
                ),
            };
      })
    );
  }

  if (!cargado) {
    return (
      <div className="p-8 text-center text-slate-500">
        Cargando camiones...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-4 text-slate-800 md:p-7">
      <div className="mx-auto max-w-7xl space-y-6">

        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
            >
              <ArrowLeft size={20} />
            </Link>

            <div>
              <h1 className="text-2xl font-bold text-[#183451]">
                Camiones
              </h1>
              <p className="text-sm text-slate-500">
                Registro y administración de la flota de Transporte
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              limpiarFormulario();
              setMostrarFormulario(true);
            }}
            className={buttonClass}
          >
            <Plus size={18} />
            Registrar camión
          </button>
        </header>

        {alertas.length > 0 && (
          <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="mb-3 flex items-center gap-2 font-bold text-amber-800">
              <AlertTriangle size={19} />
              Alertas de vencimientos
            </div>

            <div className="grid gap-2 md:grid-cols-2">
              {alertas.map((alerta) => (
                <div
                  key={alerta.id}
                  className="rounded-lg border border-amber-200 bg-white p-3 text-sm"
                >
                  <p className="font-semibold text-slate-800">
                    {alerta.camion}
                  </p>
                  <p className="text-slate-600">
                    {alerta.concepto}: {alerta.fecha}
                  </p>
                  <p className="font-semibold text-amber-700">
                    {alerta.mensaje}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {mostrarFormulario && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="font-bold text-[#183451]">
                  {editando ? 'Editar camión' : 'Registrar camión'}
                </h2>
                <p className="text-xs text-slate-500">
                  Información del vehículo, seguro y financiamiento
                </p>
              </div>

              <button
                type="button"
                onClick={limpiarFormulario}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={guardarCamion} className="space-y-6 p-5">
              <div>
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-[#183451]">
                  <Truck size={18} />
                  Datos del camión
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {([
                    ['brand', 'Marca', 'Ej. Mack'],
                    ['model', 'Modelo', 'Modelo'],
                    ['color', 'Color', 'Color'],
                    ['year', 'Año', 'Año'],
                    ['plate', 'Placa', 'Placa'],
                    ['file', 'Ficha', 'Número de ficha'],
                    ['rotulo', 'Rótulo', 'Rótulo'],
                  ] as const).map(([campo, etiqueta, placeholder]) => (
                    <label key={campo}>
                      <span className={labelClass}>{etiqueta}</span>
                      <input
                        className={inputClass}
                        value={form[campo]}
                        placeholder={placeholder}
                        onChange={(e) =>
                          actualizarCampo(campo, e.target.value)
                        }
                        required={campo === 'brand' || campo === 'plate'}
                      />
                    </label>
                  ))}

                  <label>
                    <span className={labelClass}>Consumo (gal/km)</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={inputClass}
                      value={form.fuelConsumption}
                      onChange={(e) =>
                        actualizarCampo('fuelConsumption', e.target.value)
                      }
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Camarote</span>
                    <select
                      className={inputClass}
                      value={form.camarote}
                      onChange={(e) =>
                        actualizarCampo('camarote', e.target.value)
                      }
                    >
                      <option value="">Seleccionar</option>
                      <option value="Sí">Sí</option>
                      <option value="No">No</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-[#183451]">
                  <ShieldCheck size={18} />
                  Seguro
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <label>
                    <span className={labelClass}>Aseguradora</span>
                    <input
                      className={inputClass}
                      value={form.aseguradora}
                      onChange={(e) =>
                        actualizarCampo('aseguradora', e.target.value)
                      }
                      placeholder="Nombre de aseguradora"
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Vigencia del seguro</span>
                    <input
                      type="date"
                      className={inputClass}
                      value={form.vigenciaSeguro}
                      onChange={(e) =>
                        actualizarCampo('vigenciaSeguro', e.target.value)
                      }
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Monto del seguro</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={inputClass}
                      value={form.montoSeguro}
                      onChange={(e) =>
                        actualizarCampo('montoSeguro', e.target.value)
                      }
                    />
                  </label>

                  <label>
                    <span className={labelClass}>Próximo pago del seguro</span>
                    <input
                      type="date"
                      className={inputClass}
                      value={form.proximoPagoSeguro}
                      onChange={(e) =>
                        actualizarCampo('proximoPagoSeguro', e.target.value)
                      }
                    />
                  </label>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 font-semibold text-[#183451]">
                    <Wallet size={18} />
                    Financiamiento
                  </h3>

                  <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={form.tieneFinanciamiento}
                      onChange={(e) =>
                        actualizarCampo(
                          'tieneFinanciamiento',
                          e.target.checked
                        )
                      }
                      className="h-4 w-4 accent-[#183451]"
                    />
                    Tiene financiamiento
                  </label>
                </div>

                {form.tieneFinanciamiento && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label>
                      <span className={labelClass}>Monto de la cuota</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className={inputClass}
                        value={form.montoCuota}
                        onChange={(e) =>
                          actualizarCampo('montoCuota', e.target.value)
                        }
                      />
                    </label>

                    <label>
                      <span className={labelClass}>
                        Próximo pago de financiamiento
                      </span>
                      <input
                        type="date"
                        className={inputClass}
                        value={form.proximoPagoFinanciamiento}
                        onChange={(e) =>
                          actualizarCampo(
                            'proximoPagoFinanciamiento',
                            e.target.value
                          )
                        }
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
                <button type="submit" className={buttonClass}>
                  {editando ? 'Guardar cambios' : 'Registrar camión'}
                </button>

                <button
                  type="button"
                  onClick={limpiarFormulario}
                  className={secondaryClass}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#183451]">
                Camiones registrados ({camionesFiltrados.length})
              </h2>
              <p className="text-xs text-slate-500">
                Busca por marca, modelo, placa, ficha o rótulo
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                className={`${inputClass} pl-9`}
                placeholder="Buscar camión..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
          </div>

          {camionesFiltrados.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
              {camiones.length === 0
                ? 'Todavía no hay camiones registrados.'
                : 'No se encontraron camiones.'}
            </div>
          ) : (
            <div className="space-y-5">
              {camionesFiltrados.map((camion) => (
                <article
                  key={camion.id}
                  className="overflow-hidden rounded-xl border border-slate-200"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
                    <div>
                      <h3 className="font-bold text-[#183451]">
                        {camion.brand} {camion.model}
                      </h3>
                      <p className="text-sm text-slate-500">
                        Placa: {camion.plate}
                        {camion.rotulo && ` · Rótulo: ${camion.rotulo}`}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => editarCamion(camion)}
                        className={secondaryClass}
                      >
                        <Pencil size={15} />
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => eliminarCamion(camion)}
                        className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={15} />
                        Eliminar
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <p className="text-xs text-slate-500">Color</p>
                      <p className="text-sm font-medium">{camion.color || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Año</p>
                      <p className="text-sm font-medium">{camion.year || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Ficha</p>
                      <p className="text-sm font-medium">{camion.file || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Camarote</p>
                      <p className="text-sm font-medium">{camion.camarote || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Consumo</p>
                      <p className="text-sm font-medium">{camion.fuelConsumption} gal/km</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Aseguradora</p>
                      <p className="text-sm font-medium">{camion.aseguradora || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Vigencia del seguro</p>
                      <p className="text-sm font-medium">{camion.vigenciaSeguro || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Monto del seguro</p>
                      <p className="text-sm font-medium">{moneda(camion.montoSeguro)}</p>
                    </div>
                  </div>

                  <div className="grid gap-4 border-t border-slate-100 p-4 md:grid-cols-2">
                    <div className="rounded-lg bg-slate-50 p-4">
                      <h4 className="mb-2 flex items-center gap-2 font-semibold text-[#183451]">
                        <ShieldCheck size={17} />
                        Pagos del seguro
                      </h4>

                      <p className="mb-3 text-sm text-slate-600">
                        Próximo pago: {camion.proximoPagoSeguro || 'No indicado'}
                      </p>

                      <button
                        type="button"
                        onClick={() => abrirPago(camion.id, 'seguro')}
                        className={secondaryClass}
                      >
                        <Plus size={15} />
                        Registrar pago
                      </button>

                      {camion.pagosSeguro.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {camion.pagosSeguro.map((pago) => (
                            <div
                              key={pago.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs"
                            >
                              <div>
                                <p className="font-semibold">{moneda(pago.monto)}</p>
                                <p className="text-slate-500">
                                  Límite: {pago.fechaLimite} · Pagado: {pago.fechaPago || 'Pendiente'}
                                </p>
                                {pago.mora > 0 && (
                                  <p className="text-red-600">Mora: {moneda(pago.mora)}</p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  eliminarPago(camion.id, 'seguro', pago.id)
                                }
                                className="text-red-500 hover:text-red-700"
                                title="Eliminar pago"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-lg bg-slate-50 p-4">
                      <h4 className="mb-2 flex items-center gap-2 font-semibold text-[#183451]">
                        <Wallet size={17} />
                        Financiamiento
                      </h4>

                      {camion.tieneFinanciamiento ? (
                        <>
                          <p className="text-sm text-slate-600">
                            Cuota: {moneda(camion.montoCuota)}
                          </p>
                          <p className="mb-3 text-sm text-slate-600">
                            Próximo pago: {camion.proximoPagoFinanciamiento || 'No indicado'}
                          </p>

                          <button
                            type="button"
                            onClick={() =>
                              abrirPago(camion.id, 'financiamiento')
                            }
                            className={secondaryClass}
                          >
                            <Plus size={15} />
                            Registrar pago
                          </button>

                          {camion.pagosFinanciamiento.length > 0 && (
                            <div className="mt-3 space-y-2">
                              {camion.pagosFinanciamiento.map((pago) => (
                                <div
                                  key={pago.id}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs"
                                >
                                  <div>
                                    <p className="font-semibold">{moneda(pago.monto)}</p>
                                    <p className="text-slate-500">
                                      Límite: {pago.fechaLimite} · Pagado: {pago.fechaPago || 'Pendiente'}
                                    </p>
                                    {pago.mora > 0 && (
                                      <p className="text-red-600">Mora: {moneda(pago.mora)}</p>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      eliminarPago(
                                        camion.id,
                                        'financiamiento',
                                        pago.id
                                      )
                                    }
                                    className="text-red-500 hover:text-red-700"
                                    title="Eliminar pago"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-sm text-slate-500">
                          Este camión no tiene financiamiento.
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {pagoAbierto && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <section className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-bold text-[#183451]">
                  Registrar pago de {pagoAbierto.tipo}
                </h2>
                <button
                  type="button"
                  onClick={() => setPagoAbierto(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={19} />
                </button>
              </div>

              <form onSubmit={guardarPago} className="space-y-4">
                <label className="block">
                  <span className={labelClass}>Fecha límite</span>
                  <input
                    type="date"
                    className={inputClass}
                    value={pagoForm.fechaLimite}
                    onChange={(e) =>
                      setPagoForm({
                        ...pagoForm,
                        fechaLimite: e.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>Fecha de pago</span>
                  <input
                    type="date"
                    className={inputClass}
                    value={pagoForm.fechaPago}
                    onChange={(e) =>
                      setPagoForm({
                        ...pagoForm,
                        fechaPago: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>Monto pagado</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className={inputClass}
                    value={pagoForm.monto}
                    onChange={(e) =>
                      setPagoForm({
                        ...pagoForm,
                        monto: e.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>Mora</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className={inputClass}
                    value={pagoForm.mora}
                    onChange={(e) =>
                      setPagoForm({
                        ...pagoForm,
                        mora: e.target.value,
                      })
                    }
                  />
                </label>

                <div className="flex gap-3 pt-2">
                  <button type="submit" className={buttonClass}>
                    Guardar pago
                  </button>
                  <button
                    type="button"
                    onClick={() => setPagoAbierto(null)}
                    className={secondaryClass}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
