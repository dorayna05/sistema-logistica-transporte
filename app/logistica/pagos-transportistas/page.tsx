
"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Search, Printer } from "lucide-react";
import Link from "next/link";

type Tarifa = {
  id: number | string;
  cliente: string;
  tipoServicio: string;
  destino: string;
  pagoTransportista: number;
};

type Operacion = {
  id: number | string;
  fecha: string;
  cliente: string;
  tipoServicio: string;
  contenedor: string;
  origen: string;
  destino: string;
  transportista: string;
};

type CombustibleViaje = {
  galones: number;
  precioGalon: number;
};

type CombustibleGuardado = {
  [operacionId: string]: CombustibleViaje | undefined;
};

type MarcasRDC = {
  [operacionId: string]: {
    cond: boolean;
    vacio: boolean;
    ret: boolean;
  } | undefined;
};

const KEY_TARIFAS = "sistema-logistica-clientes-tarifas-v1";
const KEY_OPERACIONES = "sistema-logistica-detalle-diario-v1";
const KEY_COMBUSTIBLE =
  "sistema-logistica-combustible-transportistas-v1";
const KEY_RDC = "sistema-logistica-recepcion-documentos-rdc-v1";

const TODOS = "__todos__";

const normalizar = (valor: string | undefined) =>
  (valor || "").trim().toLowerCase();

const moneda = (valor: number) =>
  new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 2,
  }).format(valor || 0);

const numero = (valor: string | number | undefined) => {
  const resultado = Number(valor);
  return Number.isFinite(resultado) && resultado >= 0
    ? resultado
    : 0;
};

export default function PagosTransportistasPage() {
  const [tarifas, setTarifas] = useState<Tarifa[]>([]);
  const [operaciones, setOperaciones] = useState<Operacion[]>([]);
  const [combustible, setCombustible] =
    useState<CombustibleGuardado>({});
  const [marcasRDC, setMarcasRDC] = useState<MarcasRDC>({});
  const [cargado, setCargado] = useState(false);

  const [transportistaSeleccionado, setTransportistaSeleccionado] =
    useState("");

  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [filtroInicio, setFiltroInicio] = useState("");
  const [filtroFin, setFiltroFin] = useState("");
  const [filtroAplicado, setFiltroAplicado] = useState(false);

  useEffect(() => {
    try {
      const tarifasGuardadas = localStorage.getItem(KEY_TARIFAS);
      const operacionesGuardadas =
        localStorage.getItem(KEY_OPERACIONES);
      const combustibleGuardado =
        localStorage.getItem(KEY_COMBUSTIBLE);
      const marcasGuardadas = localStorage.getItem(KEY_RDC);

      if (tarifasGuardadas) {
        const datos = JSON.parse(tarifasGuardadas);
        setTarifas(Array.isArray(datos) ? datos : []);
      }

      if (operacionesGuardadas) {
        const datos = JSON.parse(operacionesGuardadas);
        setOperaciones(Array.isArray(datos) ? datos : []);
      }

      if (combustibleGuardado) {
        const datos = JSON.parse(combustibleGuardado);
        setCombustible(
          datos && typeof datos === "object" ? datos : {}
        );
      }

      if (marcasGuardadas) {
        const datos = JSON.parse(marcasGuardadas);
        setMarcasRDC(
          datos && typeof datos === "object" ? datos : {}
        );
      }
    } catch (error) {
      console.error("Error al cargar los datos:", error);
    }

    setCargado(true);
  }, []);

  useEffect(() => {
    if (cargado) {
      localStorage.setItem(
        KEY_COMBUSTIBLE,
        JSON.stringify(combustible)
      );
    }
  }, [combustible, cargado]);

  useEffect(() => {
    if (cargado) {
      localStorage.setItem(
        KEY_RDC,
        JSON.stringify(marcasRDC)
      );
    }
  }, [marcasRDC, cargado]);

  const transportistas = useMemo(() => {
    const lista: string[] = [];

    operaciones.forEach((operacion) => {
      const nombre = operacion.transportista?.trim();

      if (
        nombre &&
        normalizar(nombre) !== "propio" &&
        !lista.some(
          (existente) =>
            normalizar(existente) === normalizar(nombre)
        )
      ) {
        lista.push(nombre);
      }
    });

    return lista.sort((a, b) => a.localeCompare(b, "es"));
  }, [operaciones]);

  const viajes = useMemo(() => {
    if (!transportistaSeleccionado) return [];

    return operaciones
      .filter((operacion) => {
        const mismoTransportista =
          transportistaSeleccionado === TODOS ||
          normalizar(operacion.transportista) ===
            normalizar(transportistaSeleccionado);

        const dentroInicio =
          !filtroAplicado ||
          !filtroInicio ||
          operacion.fecha >= filtroInicio;

        const dentroFin =
          !filtroAplicado ||
          !filtroFin ||
          operacion.fecha <= filtroFin;

        return (
          mismoTransportista &&
          normalizar(operacion.transportista) !== "propio" &&
          dentroInicio &&
          dentroFin
        );
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [
    operaciones,
    transportistaSeleccionado,
    filtroInicio,
    filtroFin,
    filtroAplicado,
  ]);

  const gruposViajes = useMemo(() => {
    const grupos: { nombre: string; viajes: Operacion[] }[] = [];

    viajes.forEach((operacion) => {
      const nombre = operacion.transportista.trim();

      let grupo = grupos.find(
        (item) => normalizar(item.nombre) === normalizar(nombre)
      );

      if (!grupo) {
        grupo = { nombre, viajes: [] };
        grupos.push(grupo);
      }

      grupo.viajes.push(operacion);
    });

    return grupos.sort((a, b) =>
      a.nombre.localeCompare(b.nombre, "es")
    );
  }, [viajes]);

  function obtenerTarifa(operacion: Operacion) {
    return tarifas.find(
      (item) =>
        normalizar(item.cliente) ===
          normalizar(operacion.cliente) &&
        normalizar(item.tipoServicio) ===
          normalizar(operacion.tipoServicio) &&
        normalizar(item.destino) ===
          normalizar(operacion.destino)
    );
  }

  function obtenerPagoViaje(operacion: Operacion) {
    const tarifa = obtenerTarifa(operacion);
    return tarifa ? numero(tarifa.pagoTransportista) : 0;
  }

  function obtenerCombustible(operacionId: string) {
    return combustible[operacionId] || {
      galones: 0,
      precioGalon: 0,
    };
  }

  function actualizarCombustible(
    operacionId: string,
    campo: keyof CombustibleViaje,
    valor: number
  ) {
    setCombustible((actual) => ({
      ...actual,
      [operacionId]: {
        ...actual[operacionId],
        galones: actual[operacionId]?.galones || 0,
        precioGalon:
          actual[operacionId]?.precioGalon || 0,
        [campo]: valor,
      },
    }));
  }

  function actualizarMarcaRDC(
    operacionId: string,
    campo: "cond" | "vacio" | "ret",
    marcado: boolean
  ) {
    setMarcasRDC((actual) => ({
      ...actual,
      [operacionId]: {
        cond: actual[operacionId]?.cond || false,
        vacio: actual[operacionId]?.vacio || false,
        ret: actual[operacionId]?.ret || false,
        [campo]: marcado,
      },
    }));
  }

  function filtrarViajes() {
    if (
      fechaInicio &&
      fechaFin &&
      fechaInicio > fechaFin
    ) {
      alert(
        "La fecha inicial no puede ser posterior a la fecha final."
      );
      return;
    }

    setFiltroInicio(fechaInicio);
    setFiltroFin(fechaFin);
    setFiltroAplicado(true);
  }

  function limpiarFechas() {
    setFechaInicio("");
    setFechaFin("");
    setFiltroInicio("");
    setFiltroFin("");
    setFiltroAplicado(false);
  }

  function obtenerResumen(lista: Operacion[]) {
    return lista.reduce(
      (total, operacion) => {
        const pago = obtenerPagoViaje(operacion);

        const datosCombustible =
          combustible[String(operacion.id)] || {
            galones: 0,
            precioGalon: 0,
          };

        const galones = numero(datosCombustible.galones);
        const descuento =
          galones * numero(datosCombustible.precioGalon);

        total.bruto += pago;
        total.galones += galones;
        total.descuento += descuento;
        total.aPagar += pago - descuento;

        return total;
      },
      {
        bruto: 0,
        galones: 0,
        descuento: 0,
        aPagar: 0,
      }
    );
  }

  function calcularRDC() {
    return viajes.reduce((total, operacion) => {
      const marcas = marcasRDC[String(operacion.id)];

      if (marcas?.cond && marcas?.vacio && marcas?.ret) {
        const pago = obtenerPagoViaje(operacion);
        const datos = obtenerCombustible(String(operacion.id));
        const descuento =
          numero(datos.galones) * numero(datos.precioGalon);

        total += pago - descuento;
      }

      return total;
    }, 0);
  }

  if (!cargado) {
    return (
      <div className="p-8 text-center text-gray-500">
        Cargando pagos...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <Link
              href="/logistica"
              className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft size={16} />
              Volver a Logística
            </Link>

            <h1 className="text-2xl font-bold text-slate-900">
              Pago por transportista
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Consulta de viajes, combustible y total a pagar por transportista.
            </p>
          </div>

          {transportistaSeleccionado && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-lg border border-slate-200 bg-white px-5 py-2.5">
                <p className="text-xs font-medium text-slate-500">
                  RDC
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {moneda(calcularRDC())}
                </p>
              </div>

              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 rounded-lg bg-[#183451] px-5 py-2.5 font-medium text-white hover:bg-[#244766]"
              >
                <Printer size={18} />
                {transportistaSeleccionado === TODOS
                  ? "Imprimir todos"
                  : "Imprimir"}
              </button>
            </div>
          )}
        </div>

        {/* PRIMERO: SELECCIÓN DE FECHAS */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 print:hidden">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays
              className="text-[#183451]"
              size={20}
            />

            <h3 className="font-semibold text-slate-900">
              1. Seleccionar período de fechas
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Fecha inicial
              </label>

              <input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-2.5 outline-none focus:border-[#183451]"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Fecha final
              </label>

              <input
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-2.5 outline-none focus:border-[#183451]"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={filtrarViajes}
              className="flex items-center gap-2 rounded-lg bg-[#183451] px-5 py-2.5 font-medium text-white hover:bg-[#244766]"
            >
              <Search size={18} />
              Aplicar fechas
            </button>

            <button
              onClick={limpiarFechas}
              className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 font-medium text-gray-700 hover:bg-gray-50"
            >
              Mostrar todos
            </button>
          </div>
        </section>

        {/* SEGUNDO: SELECCIÓN DE TRANSPORTISTA */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 print:hidden">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900">
              2. Seleccionar transportista
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Puedes consultar cada transportista por separado o seleccionar todos para imprimirlos juntos.
            </p>
          </div>

          <select
            value={transportistaSeleccionado}
            onChange={(e) =>
              setTransportistaSeleccionado(e.target.value)
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-slate-400"
          >
            <option value="">
              Seleccionar transportista...
            </option>

            <option value={TODOS}>
              TODOS LOS TRANSPORTISTAS
            </option>

            {transportistas.map((nombre) => (
              <option
                key={normalizar(nombre)}
                value={nombre}
              >
                {nombre}
              </option>
            ))}
          </select>

          {transportistas.length === 0 && (
            <p className="mt-4 text-center text-sm text-slate-400">
              No hay transportistas con viajes registrados.
            </p>
          )}
        </section>

        {/* RESULTADOS */}

        {transportistaSeleccionado && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {transportistaSeleccionado === TODOS
                    ? "Todos los transportistas"
                    : transportistaSeleccionado}
                </h2>

                <p className="text-sm text-slate-500">
                  {viajes.length}{" "}
                  {viajes.length === 1
                    ? "viaje registrado"
                    : "viajes registrados"}
                </p>
              </div>
            </div>

            {filtroAplicado && (
              <p className="text-sm text-slate-500 print:hidden">
                Período: {filtroInicio || "Inicio"} al{" "}
                {filtroFin || "Actualidad"}
              </p>
            )}

            {gruposViajes.length === 0 ? (
              <section className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-400">
                No hay viajes para el transportista y las fechas seleccionadas.
              </section>
            ) : (
              gruposViajes.map((grupo) => {
                const resumen = obtenerResumen(grupo.viajes);

                return (
                  <div
                    key={normalizar(grupo.nombre)}
                    className="space-y-5 print:break-after-page"
                  >
                    <section className="rounded-2xl border border-slate-200 bg-white p-5">
                      <div className="mb-5">
                        <h3 className="text-lg font-semibold text-slate-900">
                          {grupo.nombre}
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          {grupo.viajes.length}{" "}
                          {grupo.viajes.length === 1
                            ? "viaje registrado"
                            : "viajes registrados"}
                        </p>
                      </div>

                      <div className="mb-5">
                        <h4 className="text-lg font-semibold text-slate-900">
                          Detalle de viajes
                        </h4>

                        <p className="mt-1 text-sm text-slate-500">
                          El pago bruto se obtiene de Clientes y tarifas.
                          El combustible se descuenta para calcular el pago neto.
                        </p>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[1150px] text-left text-sm">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500">
                              <th className="px-3 py-3 font-medium">Fecha</th>
                              <th className="px-3 py-3 font-medium">Cliente</th>
                              <th className="px-3 py-3 font-medium">Contenedor</th>
                              <th className="px-3 py-3 font-medium">Pago bruto</th>
                              <th className="px-3 py-3 font-medium print:hidden">Galones</th>
                              <th className="px-3 py-3 font-medium print:hidden">Precio x galón</th>
                              <th className="px-3 py-3 font-medium">Descuento combustible</th>
                              <th className="px-3 py-3 font-medium">Pago neto</th>
                              <th className="px-3 py-3 font-medium print:hidden">COND.</th>
                              <th className="px-3 py-3 font-medium print:hidden">VACÍO</th>
                              <th className="px-3 py-3 font-medium print:hidden">RET.</th>
                            </tr>
                          </thead>

                          <tbody>
                            {grupo.viajes.map((operacion) => {
                              const tarifa = obtenerTarifa(operacion);
                              const pago = obtenerPagoViaje(operacion);

                              const datos = obtenerCombustible(
                                String(operacion.id)
                              );

                              const descuento =
                                datos.galones * datos.precioGalon;

                              const total = pago - descuento;
                              const marcas =
                                marcasRDC[String(operacion.id)];

                              return (
                                <tr
                                  key={String(operacion.id)}
                                  className="border-b border-slate-100 last:border-0"
                                >
                                  <td className="whitespace-nowrap px-3 py-4">
                                    {operacion.fecha}
                                  </td>

                                  <td className="px-3 py-4 font-medium text-slate-800">
                                    {operacion.cliente}
                                  </td>

                                  <td className="px-3 py-4">
                                    {operacion.contenedor}
                                  </td>

                                  <td className="whitespace-nowrap px-3 py-4 font-semibold">
                                    {tarifa ? (
                                      moneda(pago)
                                    ) : (
                                      <span className="text-amber-600">
                                        Sin tarifa coincidente
                                      </span>
                                    )}
                                  </td>

                                  <td className="px-3 py-4 print:hidden">
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={datos.galones || ""}
                                      onChange={(e) =>
                                        actualizarCombustible(
                                          String(operacion.id),
                                          "galones",
                                          numero(e.target.value)
                                        )
                                      }
                                      placeholder="0"
                                      className="w-24 rounded-lg border border-slate-200 px-2 py-2 outline-none focus:border-slate-400"
                                    />
                                  </td>

                                  <td className="px-3 py-4 print:hidden">
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={datos.precioGalon || ""}
                                      onChange={(e) =>
                                        actualizarCombustible(
                                          String(operacion.id),
                                          "precioGalon",
                                          numero(e.target.value)
                                        )
                                      }
                                      placeholder="0.00"
                                      className="w-28 rounded-lg border border-slate-200 px-2 py-2 outline-none focus:border-slate-400"
                                    />
                                  </td>

                                  <td className="whitespace-nowrap px-3 py-4 font-medium text-red-600">
                                    {moneda(descuento)}
                                  </td>

                                  <td className="whitespace-nowrap px-3 py-4 font-bold text-slate-900">
                                    {moneda(total)}
                                  </td>

                                  <td className="px-3 py-4 text-center print:hidden">
                                    <input
                                      type="checkbox"
                                      checked={marcas?.cond || false}
                                      onChange={(e) =>
                                        actualizarMarcaRDC(
                                          String(operacion.id),
                                          "cond",
                                          e.target.checked
                                        )
                                      }
                                      className="h-5 w-5 cursor-pointer accent-[#183451]"
                                    />
                                  </td>

                                  <td className="px-3 py-4 text-center print:hidden">
                                    <input
                                      type="checkbox"
                                      checked={marcas?.vacio || false}
                                      onChange={(e) =>
                                        actualizarMarcaRDC(
                                          String(operacion.id),
                                          "vacio",
                                          e.target.checked
                                        )
                                      }
                                      className="h-5 w-5 cursor-pointer accent-[#183451]"
                                    />
                                  </td>

                                  <td className="px-3 py-4 text-center print:hidden">
                                    <input
                                      type="checkbox"
                                      checked={marcas?.ret || false}
                                      onChange={(e) =>
                                        actualizarMarcaRDC(
                                          String(operacion.id),
                                          "ret",
                                          e.target.checked
                                        )
                                      }
                                      className="h-5 w-5 cursor-pointer accent-[#183451]"
                                    />
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <p className="mt-4 text-xs text-slate-400 print:hidden">
                        Los galones y precios se guardan automáticamente en este
                        navegador y quedan asociados a cada viaje.
                      </p>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5">
                      <h3 className="mb-5 text-lg font-semibold text-slate-900">
                        Resumen total de {grupo.nombre}
                      </h3>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-sm text-slate-500">
                            Pago bruto
                          </p>

                          <p className="mt-2 text-xl font-bold text-slate-900">
                            {moneda(resumen.bruto)}
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-sm text-slate-500">
                            Total de galones
                          </p>

                          <p className="mt-2 text-xl font-bold text-slate-900">
                            {resumen.galones.toLocaleString("es-DO", {
                              maximumFractionDigits: 2,
                            })}{" "}
                            gls
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-sm text-slate-500">
                            Descuento combustible
                          </p>

                          <p className="mt-2 text-xl font-bold text-red-600">
                            {moneda(resumen.descuento)}
                          </p>
                        </div>

                        <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                          <p className="text-sm text-green-700">
                            Pago neto
                          </p>

                          <p className="mt-2 text-2xl font-bold text-green-800">
                            {moneda(resumen.aPagar)}
                          </p>
                        </div>
                      </div>
                    </section>
                  </div>
                );
              })
            )}
          </>
        )}
      </div>

      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm;
          }

          body {
            background: white !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          body * {
            visibility: hidden;
          }

          main,
          main * {
            visibility: visible;
          }

          main {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0 !important;
            margin: 0 !important;
          }

          button,
          input,
          a {
            display: none !important;
          }

          section {
            break-inside: avoid;
          }

          table {
            width: 100% !important;
            min-width: 0 !important;
            border-collapse: collapse;
          }

          th,
          td {
            padding: 8px !important;
            font-size: 11px !important;
          }

          th:nth-child(5),
          th:nth-child(6),
          td:nth-child(5),
          td:nth-child(6) {
            display: none !important;
          }
        }
      `}</style>
    </main>
  );
}
