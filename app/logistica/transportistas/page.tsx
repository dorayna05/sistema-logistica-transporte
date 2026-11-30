
'use client';

import { useEffect, useState, type FormEvent } from 'react';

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

const KEY_TRANSPORTISTAS = 'sistema-logistica-transportistas-v1';

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-100';

const labelClass =
  'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500';

const buttonClass =
  'rounded-lg bg-[#183451] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#244866]';

const secondaryButton =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50';

const cancelButton =
  'rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50';

export default function TransportistasPage() {
  const [transportistas, setTransportistas] = useState<Transportista[]>([]);
  const [nombre, setNombre] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [expandido, setExpandido] = useState<string | null>(null);

  const [mostrarTransportista, setMostrarTransportista] = useState(false);
  const [editandoTransportista, setEditandoTransportista] = useState<string | null>(null);

  const [formCamion, setFormCamion] = useState<{
    transportistaId: string;
    id: string | null;
    rotulo: string;
    placa: string;
  } | null>(null);

  const [formConductor, setFormConductor] = useState<{
    transportistaId: string;
    id: string | null;
    nombre: string;
    cedula: string;
    carnet: string;
    celular: string;
  } | null>(null);

  useEffect(() => {
    try {
      const guardados = localStorage.getItem(KEY_TRANSPORTISTAS);
      if (guardados) {
        const datos = JSON.parse(guardados);
        if (Array.isArray(datos)) setTransportistas(datos);
      }
    } catch {
      console.error('No se pudieron cargar los transportistas.');
    }
  }, []);

  function guardar(datos: Transportista[]) {
    setTransportistas(datos);
    localStorage.setItem(KEY_TRANSPORTISTAS, JSON.stringify(datos));
  }

  function registrarTransportista(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!nombre.trim()) return;

    if (editandoTransportista) {
      guardar(
        transportistas.map((t) =>
          t.id === editandoTransportista
            ? { ...t, nombre: nombre.trim() }
            : t
        )
      );
    } else {
      const nuevo: Transportista = {
        id: crypto.randomUUID(),
        nombre: nombre.trim(),
        camiones: [],
        conductores: [],
      };

      guardar([...transportistas, nuevo]);
      setExpandido(nuevo.id);
    }

    setNombre('');
    setMostrarTransportista(false);
    setEditandoTransportista(null);
  }

  function abrirEdicionTransportista(t: Transportista) {
    setNombre(t.nombre);
    setEditandoTransportista(t.id);
    setMostrarTransportista(true);
  }

  function eliminarTransportista(t: Transportista) {
    if (!window.confirm(`¿Eliminar a ${t.nombre} y sus camiones y conductores?`)) return;

    guardar(transportistas.filter((item) => item.id !== t.id));

    if (expandido === t.id) setExpandido(null);
    if (formCamion?.transportistaId === t.id) setFormCamion(null);
    if (formConductor?.transportistaId === t.id) setFormConductor(null);
  }

  function abrirNuevoCamion(transportistaId: string) {
    setExpandido(transportistaId);
    setFormConductor(null);
    setFormCamion({
      transportistaId,
      id: null,
      rotulo: '',
      placa: '',
    });
  }

  function abrirEdicionCamion(t: Transportista, c: Camion) {
    setFormConductor(null);
    setExpandido(t.id);
    setFormCamion({
      transportistaId: t.id,
      id: c.id,
      rotulo: c.rotulo,
      placa: c.placa,
    });
  }

  function guardarCamion(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formCamion) return;

    const { transportistaId, id, rotulo, placa } = formCamion;

    guardar(
      transportistas.map((t) => {
        if (t.id !== transportistaId) return t;

        if (id) {
          return {
            ...t,
            camiones: t.camiones.map((c) =>
              c.id === id ? { ...c, rotulo: rotulo.trim(), placa: placa.trim() } : c
            ),
          };
        }

        return {
          ...t,
          camiones: [
            ...t.camiones,
            {
              id: crypto.randomUUID(),
              rotulo: rotulo.trim(),
              placa: placa.trim(),
            },
          ],
        };
      })
    );

    setFormCamion(null);
  }

  function eliminarCamion(t: Transportista, camionId: string) {
    if (!window.confirm('¿Eliminar este camión?')) return;

    guardar(
      transportistas.map((item) =>
        item.id === t.id
          ? { ...item, camiones: item.camiones.filter((c) => c.id !== camionId) }
          : item
      )
    );

    if (formCamion?.id === camionId) setFormCamion(null);
  }

  function abrirNuevoConductor(transportistaId: string) {
    setExpandido(transportistaId);
    setFormCamion(null);
    setFormConductor({
      transportistaId,
      id: null,
      nombre: '',
      cedula: '',
      carnet: '',
      celular: '',
    });
  }

  function abrirEdicionConductor(t: Transportista, c: Conductor) {
    setFormCamion(null);
    setExpandido(t.id);
    setFormConductor({
      transportistaId: t.id,
      id: c.id,
      nombre: c.nombre,
      cedula: c.cedula,
      carnet: c.carnet,
      celular: c.celular,
    });
  }

  function guardarConductor(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formConductor) return;

    const { transportistaId, id, nombre, cedula, carnet, celular } = formConductor;

    guardar(
      transportistas.map((t) => {
        if (t.id !== transportistaId) return t;

        if (id) {
          return {
            ...t,
            conductores: t.conductores.map((c) =>
              c.id === id
                ? {
                    ...c,
                    nombre: nombre.trim(),
                    cedula: cedula.trim(),
                    carnet: carnet.trim(),
                    celular: celular.trim(),
                  }
                : c
            ),
          };
        }

        return {
          ...t,
          conductores: [
            ...t.conductores,
            {
              id: crypto.randomUUID(),
              nombre: nombre.trim(),
              cedula: cedula.trim(),
              carnet: carnet.trim(),
              celular: celular.trim(),
            },
          ],
        };
      })
    );

    setFormConductor(null);
  }

  function eliminarConductor(t: Transportista, conductorId: string) {
    if (!window.confirm('¿Eliminar este conductor?')) return;

    guardar(
      transportistas.map((item) =>
        item.id === t.id
          ? {
              ...item,
              conductores: item.conductores.filter((c) => c.id !== conductorId),
            }
          : item
      )
    );

    if (formConductor?.id === conductorId) setFormConductor(null);
  }

  function cancelarTransportista() {
    setNombre('');
    setMostrarTransportista(false);
    setEditandoTransportista(null);
  }

  const filtrados = transportistas.filter((t) =>
    t.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-[#f5f7fa] p-4 font-sans text-slate-800 md:p-7">
      <div className="mx-auto max-w-7xl space-y-6">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#183451]">
              Registro de transportistas
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Administra transportistas, camiones y conductores.
            </p>
          </div>

          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              setNombre('');
              setEditandoTransportista(null);
              setMostrarTransportista(!mostrarTransportista);
            }}
          >
            {mostrarTransportista ? 'Cerrar formulario' : '+ Registrar transportista'}
          </button>
        </div>

        {mostrarTransportista && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-[#183451]">
                {editandoTransportista ? 'Editar transportista' : 'Nuevo transportista'}
              </h2>
            </div>

            <form onSubmit={registrarTransportista} className="p-5">
              <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
                <div>
                  <label className={labelClass}>Nombre del transportista</label>
                  <input
                    className={inputClass}
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Nombre del transportista"
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button type="button" className={cancelButton} onClick={cancelarTransportista}>
                    Cancelar
                  </button>
                  <button type="submit" className={buttonClass}>
                    Guardar
                  </button>
                </div>
              </div>
            </form>
          </section>
        )}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-[#183451]">
                Transportistas registrados
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {transportistas.length} transportistas registrados
              </p>
            </div>
            <div className="w-full sm:w-72">
              <input
                className={inputClass}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar transportista"
              />
            </div>
          </div>

          {filtrados.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              No hay transportistas registrados.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtrados.map((t) => (
                <div key={t.id}>
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => {
                        setExpandido(expandido === t.id ? null : t.id);
                        setFormCamion(null);
                        setFormConductor(null);
                      }}
                    >
                      <p className="font-bold text-[#183451]">{t.nombre}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {t.camiones.length} camiones · {t.conductores.length} conductores
                      </p>
                    </button>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={secondaryButton}
                        onClick={() => {
                          setExpandido(expandido === t.id ? null : t.id);
                          setFormCamion(null);
                          setFormConductor(null);
                        }}
                      >
                        {expandido === t.id ? 'Cerrar' : 'Ver'}
                      </button>
                      <button
                        type="button"
                        className={secondaryButton}
                        onClick={() => abrirEdicionTransportista(t)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="rounded-lg border border-red-100 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                        onClick={() => eliminarTransportista(t)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>

                  {expandido === t.id && (
                    <div className="space-y-5 border-t border-slate-100 bg-[#f8fafc] px-5 py-5">

                      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
                          <h3 className="text-sm font-bold text-[#183451]">Camiones</h3>
                          <button
                            type="button"
                            className={buttonClass}
                            onClick={() => abrirNuevoCamion(t.id)}
                          >
                            + Agregar camión
                          </button>
                        </div>

                        {formCamion?.transportistaId === t.id && (
                          <form onSubmit={guardarCamion} className="space-y-4 border-b border-slate-100 bg-slate-50 p-4">
                            <h4 className="text-sm font-bold text-[#183451]">
                              {formCamion.id ? 'Editar camión' : 'Registrar camión'}
                            </h4>
                            <div className="grid gap-4 md:grid-cols-2">
                              <div>
                                <label className={labelClass}>Rótulo</label>
                                <input
                                  className={inputClass}
                                  value={formCamion.rotulo}
                                  onChange={(e) => setFormCamion({ ...formCamion, rotulo: e.target.value })}
                                  placeholder="Rótulo del camión"
                                  required
                                />
                              </div>
                              <div>
                                <label className={labelClass}>Placa</label>
                                <input
                                  className={inputClass}
                                  value={formCamion.placa}
                                  onChange={(e) => setFormCamion({ ...formCamion, placa: e.target.value })}
                                  placeholder="Placa del camión"
                                  required
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button type="button" className={cancelButton} onClick={() => setFormCamion(null)}>
                                Cancelar
                              </button>
                              <button type="submit" className={buttonClass}>Guardar camión</button>
                            </div>
                          </form>
                        )}

                        {t.camiones.length === 0 ? (
                          <p className="px-4 py-5 text-sm text-slate-500">
                            No hay camiones registrados para este transportista.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100">
                            {t.camiones.map((c) => (
                              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                                <div className="flex flex-wrap gap-x-8 gap-y-1">
                                  <p className="text-sm text-slate-700">
                                    <span className="text-slate-400">Rótulo: </span>
                                    <strong>{c.rotulo}</strong>
                                  </p>
                                  <p className="text-sm text-slate-700">
                                    <span className="text-slate-400">Placa: </span>
                                    <strong>{c.placa}</strong>
                                  </p>
                                </div>
                                <div className="flex gap-2">
                                  <button type="button" className={secondaryButton} onClick={() => abrirEdicionCamion(t, c)}>
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    className="text-xs font-semibold text-red-600 hover:underline"
                                    onClick={() => eliminarCamion(t, c.id)}
                                  >
                                    Eliminar
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>

                      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
                          <h3 className="text-sm font-bold text-[#183451]">Conductores</h3>
                          <button
                            type="button"
                            className={buttonClass}
                            onClick={() => abrirNuevoConductor(t.id)}
                          >
                            + Agregar conductor
                          </button>
                        </div>

                        {formConductor?.transportistaId === t.id && (
                          <form onSubmit={guardarConductor} className="space-y-4 border-b border-slate-100 bg-slate-50 p-4">
                            <h4 className="text-sm font-bold text-[#183451]">
                              {formConductor.id ? 'Editar conductor' : 'Registrar conductor'}
                            </h4>
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                              <div>
                                <label className={labelClass}>Nombre</label>
                                <input
                                  className={inputClass}
                                  value={formConductor.nombre}
                                  onChange={(e) => setFormConductor({ ...formConductor, nombre: e.target.value })}
                                  placeholder="Nombre completo"
                                  required
                                />
                              </div>
                              <div>
                                <label className={labelClass}>Cédula</label>
                                <input
                                  className={inputClass}
                                  value={formConductor.cedula}
                                  onChange={(e) => setFormConductor({ ...formConductor, cedula: e.target.value })}
                                  placeholder="Cédula"
                                  required
                                />
                              </div>
                              <div>
                                <label className={labelClass}>Carnet</label>
                                <input
                                  className={inputClass}
                                  value={formConductor.carnet}
                                  onChange={(e) => setFormConductor({ ...formConductor, carnet: e.target.value })}
                                  placeholder="Carnet"
                                  required
                                />
                              </div>
                              <div>
                                <label className={labelClass}>Celular</label>
                                <input
                                  className={inputClass}
                                  value={formConductor.celular}
                                  onChange={(e) => setFormConductor({ ...formConductor, celular: e.target.value })}
                                  placeholder="Número de celular"
                                  required
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button type="button" className={cancelButton} onClick={() => setFormConductor(null)}>
                                Cancelar
                              </button>
                              <button type="submit" className={buttonClass}>Guardar conductor</button>
                            </div>
                          </form>
                        )}

                        {t.conductores.length === 0 ? (
                          <p className="px-4 py-5 text-sm text-slate-500">
                            No hay conductores registrados para este transportista.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100">
                            {t.conductores.map((c) => (
                              <div key={c.id} className="px-4 py-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div className="grid flex-1 gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
                                    <div>
                                      <p className="text-xs text-slate-400">Nombre</p>
                                      <p className="text-sm font-semibold text-slate-700">{c.nombre}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-slate-400">Cédula</p>
                                      <p className="text-sm font-semibold text-slate-700">{c.cedula}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-slate-400">Carnet</p>
                                      <p className="text-sm font-semibold text-slate-700">{c.carnet}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-slate-400">Celular</p>
                                      <p className="text-sm font-semibold text-slate-700">{c.celular}</p>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <button type="button" className={secondaryButton} onClick={() => abrirEdicionConductor(t, c)}>
                                      Editar
                                    </button>
                                    <button
                                      type="button"
                                      className="text-xs font-semibold text-red-600 hover:underline"
                                      onClick={() => eliminarConductor(t, c.id)}
                                    >
                                      Eliminar
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
