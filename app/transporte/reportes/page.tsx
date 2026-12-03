
"use client";

import { useEffect, useMemo, useState } from "react";

type Viaje = {
  id?: number;
  fecha?: string;
  cliente?: string;
  tipoServicio?: string;
  contenedor?: string;
  origen?: string;
  destino?: string;
  precioViaje?: string | number;
  conductor?: string;
  camion?: string;
  rotulo?: string;
  pagoConductor?: string | number;
};

type Gasto = {
  id: number;
  fecha: string;
  categoria: "Dieta" | "Peaje" | "Otros";
  descripcion: string;
  vehiculo: string;
  conductor: string;
  monto: string;
  metodoPago: string;
  estado: "Pagado" | "Pendiente";
  observaciones: string;
};

type Combustible = {
  id: number;
  fecha: string;
  tipo: "Gasolina" | "Gasoil";
  vehiculo: string;
  conductor: string;
  combustibleExistente: string;
  cantidadSuministrada: string;
  precioGalon: string;
  formaPago: string;
};

type Empleado = {
  id: number;
  nombre: string;
  cedula: string;
  tipoSalario: "Fijo" | "Cavala";
  salario?: string;
};

type PagoNomina = {
  id: number;
  empleadoId: number;
  tipo: "Fijo" | "Cavala";
  fechaDesde: string;
  fechaHasta: string;
  fechaPago: string;
  monto: string;
  observacion: string;
};

const KEYS = {
  viajes: "sistema-transporte-detalle-diario-v1",
  gastos: "transporte-logista-actual-gastos-v1",
  combustible: "sistema-transporte-combustible-v1",
  empleados: "sistema-transporte-nomina-empleados-v1",
  pagos: "sistema-transporte-nomina-pagos-v1",
};

function leerLista<T>(clave: string): T[] {
  try {
    const contenido = localStorage.getItem(clave);
    if (!contenido) return [];

    const datos = JSON.parse(contenido);
    return Array.isArray(datos) ? datos : [];
  } catch {
    return [];
  }
}

function numero(valor: unknown): number {
  const resultado = Number(valor ?? 0);
  return Number.isFinite(resultado) ? resultado : 0;
}

function dinero(valor: number): string {
  return valor.toLocaleString("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 2,
  });
}

function cantidad(valor: number): string {
  return valor.toLocaleString("es-DO", {
    maximumFractionDigits: 2,
  });
}

function fechaIncluida(
  fecha: string | undefined,
  desde: string,
  hasta: string
): boolean {
  if (!desde && !hasta) return true;
  if (!fecha) return false;

  if (desde && fecha < desde) return false;
  if (hasta && fecha > hasta) return false;

  return true;
}

function normalizar(texto: string): string {
  return texto.trim().toLocaleLowerCase("es");
}

function sumar<T>(lista: T[], obtener: (elemento: T) => number): number {
  return lista.reduce((total, elemento) => total + obtener(elemento), 0);
}

function Tarjeta({
  titulo,
  valor,
  detalle,
}: {
  titulo: string;
  valor: string;
  detalle?: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-gray-500">{titulo}</p>
      <p className="mt-2 text-2xl font-bold text-gray-900">{valor}</p>
      {detalle && (
        <p className="mt-1 text-xs text-gray-500">{detalle}</p>
      )}
    </div>
  );
}

function TituloSeccion({
  titulo,
  descripcion,
}: {
  titulo: string;
  descripcion?: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-bold text-gray-900">{titulo}</h2>
      {descripcion && (
        <p className="mt-1 text-sm text-gray-500">{descripcion}</p>
      )}
    </div>
  );
}

function SinRegistros({ mensaje = "No hay registros para este período." }: { mensaje?: string }) {
  return (
    <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
      {mensaje}
    </div>
  );
}

export default function ReportesTransportePage() {
  const [viajes, setViajes] = useState<Viaje[]>([]);
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [combustibles, setCombustibles] = useState<Combustible[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [pagos, setPagos] = useState<PagoNomina[]>([]);
  const [cargando, setCargando] = useState(true);

  const [desdeBorrador, setDesdeBorrador] = useState("");
  const [hastaBorrador, setHastaBorrador] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  useEffect(() => {
    try {
      setViajes(leerLista<Viaje>(KEYS.viajes));
      setGastos(leerLista<Gasto>(KEYS.gastos));
      setCombustibles(leerLista<Combustible>(KEYS.combustible));
      setEmpleados(leerLista<Empleado>(KEYS.empleados));
      setPagos(leerLista<PagoNomina>(KEYS.pagos));
    } finally {
      setCargando(false);
    }
  }, []);

  const viajesPeriodo = useMemo(
    () => viajes.filter((v) => fechaIncluida(v.fecha, desde, hasta)),
    [viajes, desde, hasta]
  );

  const gastosPeriodo = useMemo(
    () => gastos.filter((g) => fechaIncluida(g.fecha, desde, hasta)),
    [gastos, desde, hasta]
  );

  const combustiblePeriodo = useMemo(
    () => combustibles.filter((c) => fechaIncluida(c.fecha, desde, hasta)),
    [combustibles, desde, hasta]
  );

  const pagosPeriodo = useMemo(
    () => pagos.filter((p) => fechaIncluida(p.fechaPago, desde, hasta)),
    [pagos, desde, hasta]
  );

  const ingresos = sumar(viajesPeriodo, (v) => numero(v.precioViaje));

  const totalDietas = sumar(
    gastosPeriodo.filter((g) => g.categoria === "Dieta"),
    (g) => numero(g.monto)
  );

  const totalPeajes = sumar(
    gastosPeriodo.filter((g) => g.categoria === "Peaje"),
    (g) => numero(g.monto)
  );

  const totalOtros = sumar(
    gastosPeriodo.filter((g) => g.categoria === "Otros"),
    (g) => numero(g.monto)
  );

  const totalGastos = totalDietas + totalPeajes + totalOtros;

  const gastosPagados = sumar(
    gastosPeriodo.filter((g) => g.estado === "Pagado"),
    (g) => numero(g.monto)
  );

  const gastosPendientes = sumar(
    gastosPeriodo.filter((g) => g.estado === "Pendiente"),
    (g) => numero(g.monto)
  );

  const gasolina = combustiblePeriodo.filter((c) => c.tipo === "Gasolina");
  const gasoil = combustiblePeriodo.filter((c) => c.tipo === "Gasoil");

  const galonesGasolina = sumar(
    gasolina,
    (c) => numero(c.cantidadSuministrada)
  );

  const galonesGasoil = sumar(
    gasoil,
    (c) => numero(c.cantidadSuministrada)
  );

  const costoGasolina = sumar(
    gasolina,
    (c) => numero(c.cantidadSuministrada) * numero(c.precioGalon)
  );

  const costoGasoil = sumar(
    gasoil,
    (c) => numero(c.cantidadSuministrada) * numero(c.precioGalon)
  );

  const totalCombustible = costoGasolina + costoGasoil;

  const pagoConductores = sumar(
    viajesPeriodo,
    (v) => numero(v.pagoConductor)
  );

  const pagosFijos = sumar(
    pagosPeriodo.filter((p) => p.tipo === "Fijo"),
    (p) => numero(p.monto)
  );

  const pagosCavala = sumar(
    pagosPeriodo.filter((p) => p.tipo === "Cavala"),
    (p) => numero(p.monto)
  );

  const resultadoAntesCavala =
    ingresos - totalGastos - totalCombustible - pagoConductores - pagosFijos;

  const resultadoDespuesCavala = resultadoAntesCavala - pagosCavala;

  const conductores = useMemo(() => {
    const grupos = new Map<
      string,
      { nombre: string; viajes: number; ingresos: number; pago: number }
    >();

    viajesPeriodo.forEach((v) => {
      const nombre = (v.conductor || "Sin conductor").trim();
      const clave = normalizar(nombre);

      const actual = grupos.get(clave) || {
        nombre,
        viajes: 0,
        ingresos: 0,
        pago: 0,
      };

      actual.viajes += 1;
      actual.ingresos += numero(v.precioViaje);
      actual.pago += numero(v.pagoConductor);

      grupos.set(clave, actual);
    });

    return Array.from(grupos.values()).sort((a, b) =>
      a.nombre.localeCompare(b.nombre)
    );
  }, [viajesPeriodo]);

  const empleadosResumen = useMemo(() => {
    return empleados.map((empleado) => {
      const pagosEmpleado = pagosPeriodo.filter(
        (p) => Number(p.empleadoId) === Number(empleado.id)
      );

      return {
        ...empleado,
        totalPagado: sumar(pagosEmpleado, (p) => numero(p.monto)),
        cantidadPagos: pagosEmpleado.length,
      };
    });
  }, [empleados, pagosPeriodo]);

  const resumenVehiculos = useMemo(() => {
    const grupos = new Map<
      string,
      {
        nombre: string;
        viajes: number;
        ingresos: number;
        gastos: number;
        galonesGasolina: number;
        galonesGasoil: number;
        costoCombustible: number;
      }
    >();

    function obtener(nombreOriginal: string) {
      const nombre = nombreOriginal.trim() || "Sin vehículo";
      const clave = normalizar(nombre);

      if (!grupos.has(clave)) {
        grupos.set(clave, {
          nombre,
          viajes: 0,
          ingresos: 0,
          gastos: 0,
          galonesGasolina: 0,
          galonesGasoil: 0,
          costoCombustible: 0,
        });
      }

      return grupos.get(clave)!;
    }

    viajesPeriodo.forEach((v) => {
      const item = obtener(v.camion || "Sin vehículo");
      item.viajes += 1;
      item.ingresos += numero(v.precioViaje);
    });

    gastosPeriodo.forEach((g) => {
      const item = obtener(g.vehiculo || "Sin vehículo");
      item.gastos += numero(g.monto);
    });

    combustiblePeriodo.forEach((c) => {
      const item = obtener(c.vehiculo || "Sin vehículo");
      const galones = numero(c.cantidadSuministrada);
      const costo = galones * numero(c.precioGalon);

      if (c.tipo === "Gasolina") {
        item.galonesGasolina += galones;
      } else if (c.tipo === "Gasoil") {
        item.galonesGasoil += galones;
      }

      item.costoCombustible += costo;
    });

    return Array.from(grupos.values()).sort((a, b) =>
      a.nombre.localeCompare(b.nombre)
    );
  }, [viajesPeriodo, gastosPeriodo, combustiblePeriodo]);

  const totalViajes = viajesPeriodo.length;

  function consultar() {
    setDesde(desdeBorrador);
    setHasta(hastaBorrador);
  }

  function limpiarFiltros() {
    setDesdeBorrador("");
    setHastaBorrador("");
    setDesde("");
    setHasta("");
  }

  if (cargando) {
    return (
      <main className="p-6">
        <p className="text-sm text-gray-500">Cargando reportes...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-7">
      <div className="mx-auto max-w-7xl space-y-7">

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
              Transporte
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">
              Reportes
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Consulta de ingresos, gastos, nómina, combustible y actividad de los vehículos.
            </p>
          </div>

          <button
            onClick={() => window.print()}
            className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Imprimir reporte
          </button>
        </div>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm print:hidden">
          <TituloSeccion
            titulo="Período del reporte"
            descripcion="Sin fechas seleccionadas se muestran todos los registros."
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Desde
              </label>
              <input
                type="date"
                value={desdeBorrador}
                onChange={(e) => setDesdeBorrador(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Hasta
              </label>
              <input
                type="date"
                value={hastaBorrador}
                onChange={(e) => setHastaBorrador(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm"
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                onClick={consultar}
                className="flex-1 rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Consultar
              </button>
              <button
                onClick={limpiarFiltros}
                className="rounded-lg border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Limpiar
              </button>
            </div>
          </div>

          <p className="mt-3 text-xs text-gray-500">
            {desde || hasta
              ? `Filtro aplicado: ${desde || "Inicio"} hasta ${hasta || "Actualidad"}`
              : "Mostrando todos los registros disponibles."}
          </p>
        </section>

        <section>
          <TituloSeccion titulo="Resumen general" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Tarjeta
              titulo="Ingresos por viajes"
              valor={dinero(ingresos)}
              detalle={`${totalViajes} viajes registrados`}
            />
            <Tarjeta
              titulo="Gastos registrados"
              valor={dinero(totalGastos)}
              detalle="Dietas, peajes y otros"
            />
            <Tarjeta
              titulo="Combustible"
              valor={dinero(totalCombustible)}
              detalle={`${cantidad(galonesGasolina + galonesGasoil)} galones suministrados`}
            />
            <Tarjeta
              titulo="Pagos a conductores"
              valor={dinero(pagoConductores)}
              detalle="Según pagoConductor en los viajes"
            />
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <TituloSeccion
            titulo="Ingresos y gastos"
            descripcion="Desglose de los movimientos registrados durante el período."
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Tarjeta titulo="Dietas" valor={dinero(totalDietas)} />
            <Tarjeta titulo="Peajes" valor={dinero(totalPeajes)} />
            <Tarjeta titulo="Otros gastos" valor={dinero(totalOtros)} />
            <Tarjeta titulo="Total gastos" valor={dinero(totalGastos)} />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg bg-green-50 p-4">
              <p className="text-sm text-green-800">Gastos pagados</p>
              <p className="mt-1 text-xl font-bold text-green-900">
                {dinero(gastosPagados)}
              </p>
            </div>
            <div className="rounded-lg bg-amber-50 p-4">
              <p className="text-sm text-amber-800">Gastos pendientes</p>
              <p className="mt-1 text-xl font-bold text-amber-900">
                {dinero(gastosPendientes)}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <TituloSeccion
            titulo="Combustible"
            descripcion="Los costos se calculan con galones suministrados por precio por galón. El combustible existente no se suma como compra."
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Tarjeta
              titulo="Gasolina"
              valor={dinero(costoGasolina)}
              detalle={`${cantidad(galonesGasolina)} galones`}
            />
            <Tarjeta
              titulo="Gasoil"
              valor={dinero(costoGasoil)}
              detalle={`${cantidad(galonesGasoil)} galones`}
            />
            <Tarjeta
              titulo="Total galones"
              valor={cantidad(galonesGasolina + galonesGasoil)}
              detalle="Gasolina + Gasoil"
            />
            <Tarjeta
              titulo="Costo total"
              valor={dinero(totalCombustible)}
              detalle="Combustible suministrado"
            />
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">Fecha</th>
                  <th className="p-3">Tipo</th>
                  <th className="p-3">Vehículo</th>
                  <th className="p-3">Conductor</th>
                  <th className="p-3 text-right">Galones</th>
                  <th className="p-3 text-right">Precio/galón</th>
                  <th className="p-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {combustiblePeriodo.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3">{c.fecha || "—"}</td>
                    <td className="p-3">{c.tipo || "—"}</td>
                    <td className="p-3">{c.vehiculo || "—"}</td>
                    <td className="p-3">{c.conductor || "—"}</td>
                    <td className="p-3 text-right">
                      {cantidad(numero(c.cantidadSuministrada))}
                    </td>
                    <td className="p-3 text-right">
                      {dinero(numero(c.precioGalon))}
                    </td>
                    <td className="p-3 text-right font-semibold">
                      {dinero(
                        numero(c.cantidadSuministrada) * numero(c.precioGalon)
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {combustiblePeriodo.length === 0 && (
              <SinRegistros mensaje="No hay compras de combustible en este período." />
            )}
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <TituloSeccion
            titulo="Viajes registrados"
            descripcion="Detalle de los servicios e ingresos registrados."
          />

          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Tarjeta titulo="Cantidad de viajes" valor={cantidad(totalViajes)} />
            <Tarjeta titulo="Ingresos" valor={dinero(ingresos)} />
            <Tarjeta titulo="Pago a conductores" valor={dinero(pagoConductores)} />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">Fecha</th>
                  <th className="p-3">Cliente</th>
                  <th className="p-3">Servicio</th>
                  <th className="p-3">Contenedor</th>
                  <th className="p-3">Origen</th>
                  <th className="p-3">Destino</th>
                  <th className="p-3">Camión</th>
                  <th className="p-3">Conductor</th>
                  <th className="p-3 text-right">Ingreso</th>
                  <th className="p-3 text-right">Pago conductor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {viajesPeriodo.map((v, i) => (
                  <tr key={v.id ?? i}>
                    <td className="p-3">{v.fecha || "—"}</td>
                    <td className="p-3">{v.cliente || "—"}</td>
                    <td className="p-3">{v.tipoServicio || "—"}</td>
                    <td className="p-3">{v.contenedor || "—"}</td>
                    <td className="p-3">{v.origen || "—"}</td>
                    <td className="p-3">{v.destino || "—"}</td>
                    <td className="p-3">{v.camion || "—"}</td>
                    <td className="p-3">{v.conductor || "—"}</td>
                    <td className="p-3 text-right">{dinero(numero(v.precioViaje))}</td>
                    <td className="p-3 text-right">{dinero(numero(v.pagoConductor))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {viajesPeriodo.length === 0 && <SinRegistros />}
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <TituloSeccion
            titulo="Resumen por conductor"
            descripcion="Viajes, ingresos generados y pagos registrados por conductor."
          />

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">Conductor</th>
                  <th className="p-3 text-right">Viajes</th>
                  <th className="p-3 text-right">Ingresos generados</th>
                  <th className="p-3 text-right">Pago registrado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {conductores.map((c) => (
                  <tr key={c.nombre}>
                    <td className="p-3 font-medium">{c.nombre}</td>
                    <td className="p-3 text-right">{c.viajes}</td>
                    <td className="p-3 text-right">{dinero(c.ingresos)}</td>
                    <td className="p-3 text-right font-semibold">{dinero(c.pago)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {conductores.length === 0 && <SinRegistros />}
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <TituloSeccion
            titulo="Nómina"
            descripcion="Pagos de empleados registrados en Nómina, filtrados por fecha efectiva de pago."
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Tarjeta
              titulo="Pagos a empleados fijos"
              valor={dinero(pagosFijos)}
            />
            <Tarjeta
              titulo="Pagos a Cavala"
              valor={dinero(pagosCavala)}
              detalle="Se muestra separado de Gastos"
            />
            <Tarjeta
              titulo="Total pagos registrados"
              valor={dinero(pagosFijos + pagosCavala)}
            />
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">Empleado</th>
                  <th className="p-3">Tipo</th>
                  <th className="p-3">Salario acordado</th>
                  <th className="p-3 text-right">Pagos realizados</th>
                  <th className="p-3 text-right">Cantidad de pagos</th>
                  <th className="p-3">Pendiente</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {empleadosResumen.map((e) => (
                  <tr key={e.id}>
                    <td className="p-3 font-medium">{e.nombre}</td>
                    <td className="p-3">{e.tipoSalario}</td>
                    <td className="p-3">
                      {e.salario ? dinero(numero(e.salario)) : "No indicado"}
                    </td>
                    <td className="p-3 text-right font-semibold">
                      {dinero(e.totalPagado)}
                    </td>
                    <td className="p-3 text-right">{e.cantidadPagos}</td>
                    <td className="p-3 text-gray-500">No calculable</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {empleados.length === 0 && (
              <SinRegistros mensaje="No hay empleados registrados en Nómina." />
            )}
          </div>

          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
            El sistema registra salarios acordados y pagos realizados, pero no guarda un estado de deuda o períodos pendientes para cada empleado. Por eso el reporte no inventa saldos pendientes.
          </p>

          <div className="mt-5">
            <h3 className="mb-3 font-semibold text-gray-800">
              Historial de pagos
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-3">Fecha de pago</th>
                    <th className="p-3">Empleado</th>
                    <th className="p-3">Tipo</th>
                    <th className="p-3">Período pagado</th>
                    <th className="p-3 text-right">Monto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pagosPeriodo.map((p) => {
                    const empleado = empleados.find(
                      (e) => Number(e.id) === Number(p.empleadoId)
                    );

                    return (
                      <tr key={p.id}>
                        <td className="p-3">{p.fechaPago || "—"}</td>
                        <td className="p-3">{empleado?.nombre || "Empleado no encontrado"}</td>
                        <td className="p-3">{p.tipo || "—"}</td>
                        <td className="p-3">
                          {p.fechaDesde || "—"} al {p.fechaHasta || "—"}
                        </td>
                        <td className="p-3 text-right font-semibold">
                          {dinero(numero(p.monto))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {pagosPeriodo.length === 0 && <SinRegistros />}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <TituloSeccion
            titulo="Resumen por camión"
            descripcion="Actividad, ingresos, gastos y combustible asociados a cada vehículo."
          />

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">Vehículo</th>
                  <th className="p-3 text-right">Viajes</th>
                  <th className="p-3 text-right">Ingresos</th>
                  <th className="p-3 text-right">Gastos</th>
                  <th className="p-3 text-right">Gasolina (gal)</th>
                  <th className="p-3 text-right">Gasoil (gal)</th>
                  <th className="p-3 text-right">Costo combustible</th>
                  <th className="p-3 text-right">Gastos + combustible</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {resumenVehiculos.map((v) => (
                  <tr key={v.nombre}>
                    <td className="p-3 font-medium">{v.nombre}</td>
                    <td className="p-3 text-right">{v.viajes}</td>
                    <td className="p-3 text-right">{dinero(v.ingresos)}</td>
                    <td className="p-3 text-right">{dinero(v.gastos)}</td>
                    <td className="p-3 text-right">{cantidad(v.galonesGasolina)}</td>
                    <td className="p-3 text-right">{cantidad(v.galonesGasoil)}</td>
                    <td className="p-3 text-right">{dinero(v.costoCombustible)}</td>
                    <td className="p-3 text-right font-semibold">
                      {dinero(v.gastos + v.costoCombustible)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {resumenVehiculos.length === 0 && <SinRegistros />}
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <TituloSeccion
            titulo="Resultado del período"
            descripcion="Cálculo separado para que puedas identificar cada costo sin mezclar las categorías."
          />

          <div className="space-y-3">
            <div className="flex justify-between gap-4 border-b border-gray-100 pb-3">
              <span className="text-gray-600">Ingresos por viajes</span>
              <strong>{dinero(ingresos)}</strong>
            </div>
            <div className="flex justify-between gap-4 border-b border-gray-100 pb-3">
              <span className="text-gray-600">Menos: Gastos registrados</span>
              <strong className="text-red-700">- {dinero(totalGastos)}</strong>
            </div>
            <div className="flex justify-between gap-4 border-b border-gray-100 pb-3">
              <span className="text-gray-600">Menos: Combustible</span>
              <strong className="text-red-700">- {dinero(totalCombustible)}</strong>
            </div>
            <div className="flex justify-between gap-4 border-b border-gray-100 pb-3">
              <span className="text-gray-600">Menos: Pagos a conductores</span>
              <strong className="text-red-700">- {dinero(pagoConductores)}</strong>
            </div>
            <div className="flex justify-between gap-4 border-b border-gray-100 pb-3">
              <span className="text-gray-600">Menos: Nómina fija pagada</span>
              <strong className="text-red-700">- {dinero(pagosFijos)}</strong>
            </div>
            <div className="flex justify-between gap-4 rounded-lg bg-blue-50 p-4">
              <span className="font-semibold text-blue-900">
                Resultado antes de pagos a Cavala
              </span>
              <strong className="text-xl text-blue-900">
                {dinero(resultadoAntesCavala)}
              </strong>
            </div>
            <div className="flex justify-between gap-4 border-b border-gray-100 pb-3">
              <span className="text-gray-600">
                Pagos a Cavala (separados de Gastos)
              </span>
              <strong className="text-red-700">- {dinero(pagosCavala)}</strong>
            </div>
            <div className="flex justify-between gap-4 rounded-lg bg-gray-900 p-4 text-white">
              <span className="font-semibold">
                Resultado después de todos los pagos registrados
              </span>
              <strong className="text-xl">{dinero(resultadoDespuesCavala)}</strong>
            </div>
          </div>

          <p className="mt-4 text-xs text-gray-500">
            Este resultado utiliza los pagos registrados en el período. No incluye compromisos salariales futuros ni saldos pendientes de nómina que el sistema no registra. Los gastos y combustible se muestran por separado en sus respectivas secciones.
          </p>
        </section>

        <div className="border-t border-gray-200 pt-4 text-center text-xs text-gray-400">
          Reporte generado desde los registros existentes de Transporte.
        </div>
      </div>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          main {
            background: white !important;
            padding: 0 !important;
          }

          .print\\:hidden {
            display: none !important;
          }

          section,
          table {
            break-inside: avoid;
          }

          button {
            display: none !important;
          }
        }
      `}</style>
    </main>
  );
}

