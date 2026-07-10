import React, { useState } from "react";
import { EstadoItem, InspeccionExterior, DañoExterior } from "../types";
import { CheckCircle2, AlertTriangle, XCircle, Info, HelpCircle } from "lucide-react";

interface InspectionDiagramProps {
  data: { [key: string]: InspeccionExterior };
  onChange: (key: string, value: InspeccionExterior) => void;
}

interface ParteVehiculo {
  id: string;
  nombre: string;
  seccion: "Delantero" | "Medio" | "Trasero" | "Lateral" | "Otros";
  // SVG coordinates/path parameters for rendering
  path?: string;
  rect?: { x: number; y: number; w: number; h: number; rx?: number };
  circ?: { cx: number; cy: number; r: number };
}

const PARTES_ORGANIZADAS: ParteVehiculo[] = [
  // Delante
  { id: "parachoquesDelantero", nombre: "Parachoques Delantero", seccion: "Delantero", path: "M 90 20 L 210 20 C 230 20, 240 30, 240 40 L 240 50 L 60 50 L 60 40 C 60 30, 70 20, 90 20 Z" },
  { id: "capo", nombre: "Capó", seccion: "Delantero", path: "M 75 55 L 225 55 L 215 120 L 85 120 Z" },
  { id: "lucesDelanteras", nombre: "Luces Delanteras", seccion: "Delantero", path: "M 62 30 L 75 30 L 75 45 L 62 45 Z M 225 30 L 238 30 L 238 45 L 225 45 Z" },
  
  // Laterales y Vidrios
  { id: "guardafangoDelanteroIzquierdo", nombre: "Guardafango Del. Izquierdo", seccion: "Lateral", path: "M 55 50 L 70 50 L 80 115 L 55 115 Z" },
  { id: "guardafangoDelanteroDerecho", nombre: "Guardafango Del. Derecho", seccion: "Lateral", path: "M 230 50 L 245 50 L 245 115 L 220 115 Z" },
  { id: "puertaDelanteraIzquierda", nombre: "Puerta Delantera Izquierda", seccion: "Lateral", path: "M 55 120 L 80 120 L 80 190 L 55 190 Z" },
  { id: "puertaDelanteraDerecha", nombre: "Puerta Delantera Derecha", seccion: "Lateral", path: "M 220 120 L 245 120 L 245 190 L 220 190 Z" },
  { id: "puertaTraseraIzquierda", nombre: "Puerta Trasera Izquierda", seccion: "Lateral", path: "M 55 195 L 80 195 L 80 260 L 55 260 Z" },
  { id: "puertaTraseraDerecha", nombre: "Puerta Trasera Derecha", seccion: "Lateral", path: "M 220 195 L 245 195 L 245 260 L 220 260 Z" },
  
  // Techo y Vidrios
  { id: "techo", nombre: "Techo", seccion: "Medio", rect: { x: 90, y: 155, w: 120, h: 100, rx: 8 } },
  { id: "vidrios", nombre: "Vidrios / Parabrisas", seccion: "Medio", path: "M 85 125 L 215 125 L 205 150 L 95 150 Z M 95 260 L 205 260 L 215 285 L 85 285 Z" },
  { id: "espejos", nombre: "Espejos Retrovisores", seccion: "Medio", path: "M 40 120 L 55 125 L 55 135 L 40 130 Z M 260 120 L 245 125 L 245 135 L 260 130 Z" },
  
  // Ruedas
  { id: "neumaticos", nombre: "Neumáticos (Goma)", seccion: "Otros", path: "M 32 60 L 48 60 L 48 100 L 32 100 Z M 252 60 L 268 60 L 268 100 L 252 100 Z M 32 240 L 48 240 L 48 280 L 32 280 Z M 252 240 L 268 240 L 268 280 L 252 280 Z" },
  { id: "llantas", nombre: "Llantas (Aros)", seccion: "Otros", path: "M 36 65 L 44 65 L 44 95 L 36 95 Z M 256 65 L 264 65 L 264 95 L 256 95 Z M 36 245 L 44 245 L 44 275 L 36 275 Z M 256 245 L 264 245 L 264 275 L 256 275 Z" },

  // Detrás
  { id: "maletero", nombre: "Maletero / Puerta Trasera", seccion: "Trasero", path: "M 85 290 L 215 290 L 225 340 L 75 340 Z" },
  { id: "lucesTraseras", nombre: "Luces Traseras", seccion: "Trasero", path: "M 65 345 L 78 345 L 78 355 L 65 355 Z M 222 345 L 235 345 L 235 355 L 222 355 Z" },
  { id: "parachoquesTrasero", nombre: "Parachoques Trasero", seccion: "Trasero", path: "M 70 360 L 230 360 C 240 360, 245 352, 245 345 L 245 342 L 55 342 L 55 345 C 55 352, 60 360, 70 360 Z" }
];

const DAÑOS_POSIBLES: DañoExterior[] = ["Rayones", "Golpes", "Abolladuras", "Pintura dañada", "Óxido", "Fisuras"];

export default function InspectionDiagram({ data, onChange }: InspectionDiagramProps) {
  const [selectedPartId, setSelectedPartId] = useState<string>("parachoquesDelantero");

  const getPartStatusColor = (partId: string, isLight = false) => {
    const partData = data[partId];
    if (!partData) {
      return isLight ? "bg-slate-100 border-slate-300 text-slate-500" : "fill-slate-100 stroke-slate-400";
    }
    switch (partData.status) {
      case EstadoItem.Bueno:
        return isLight 
          ? "bg-emerald-50 border-emerald-300 text-emerald-700" 
          : "fill-emerald-100 hover:fill-emerald-200 stroke-emerald-600 stroke-2";
      case EstadoItem.Regular:
        return isLight 
          ? "bg-amber-50 border-amber-300 text-amber-700" 
          : "fill-amber-100 hover:fill-amber-200 stroke-amber-500 stroke-2";
      case EstadoItem.Malo:
        return isLight 
          ? "bg-rose-50 border-rose-300 text-rose-700" 
          : "fill-rose-100 hover:fill-rose-200 stroke-rose-500 stroke-2";
      default:
        return isLight ? "bg-slate-100 border-slate-300 text-slate-500" : "fill-slate-100 stroke-slate-400";
    }
  };

  const currentPart = PARTES_ORGANIZADAS.find((p) => p.id === selectedPartId) || PARTES_ORGANIZADAS[0];
  const currentPartData: InspeccionExterior = data[selectedPartId] || {
    status: EstadoItem.Bueno,
    daños: [],
    observaciones: ""
  };

  const updateCurrentPart = (updated: Partial<InspeccionExterior>) => {
    const nextData = {
      ...currentPartData,
      ...updated
    };
    onChange(selectedPartId, nextData);
  };

  const toggleDamage = (damage: DañoExterior) => {
    const isSelected = currentPartData.daños.includes(damage);
    const nextDaños = isSelected
      ? currentPartData.daños.filter((d) => d !== damage)
      : [...currentPartData.daños, damage];
    updateCurrentPart({ daños: nextDaños });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
      
      {/* Columna SVG: Diagrama Interactivo */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 bg-white rounded-xl shadow-sm border border-slate-100 h-full relative min-h-[420px]">
        <div className="w-full text-center mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Esquema Interactivo</span>
          <p className="text-xs text-slate-500">Selecciona una parte del vehículo para inspeccionarla</p>
        </div>

        {/* SVG del Carro */}
        <div className="relative w-full max-w-[280px] h-[380px] flex items-center justify-center">
          <svg
            viewBox="20 10 260 370"
            className="w-full h-full select-none"
            id="car-inspection-svg"
          >
            {/* Sombra base del vehículo */}
            <rect x="50" y="30" width="200" height="325" rx="40" className="fill-slate-100/60 blur-md pointer-events-none" />

            {/* Dibujar partes del vehículo */}
            {PARTES_ORGANIZADAS.map((parte) => {
              const isSelected = parte.id === selectedPartId;
              const statusColorClass = getPartStatusColor(parte.id);
              const customClass = `${statusColorClass} cursor-pointer transition-all duration-200 ${
                isSelected ? "stroke-blue-600 stroke-[3px] filter drop-shadow-[0_0_4px_rgba(37,99,235,0.4)] fill-blue-50" : "hover:stroke-slate-600"
              }`;

              if (parte.path) {
                return (
                  <path
                    key={parte.id}
                    id={`svg-part-${parte.id}`}
                    d={parte.path}
                    className={customClass}
                    onClick={() => setSelectedPartId(parte.id)}
                  />
                );
              } else if (parte.rect) {
                return (
                  <rect
                    key={parte.id}
                    id={`svg-part-${parte.id}`}
                    x={parte.rect.x}
                    y={parte.rect.y}
                    width={parte.rect.w}
                    height={parte.rect.h}
                    rx={parte.rect.rx || 0}
                    className={customClass}
                    onClick={() => setSelectedPartId(parte.id)}
                  />
                );
              }
              return null;
            })}

            {/* Silueta central divisoria exterior (no interactiva, puramente estética) */}
            <path
              d="M 90 120 L 210 120 M 90 288 L 210 288"
              className="stroke-slate-400 stroke-1 fill-none pointer-events-none"
            />
          </svg>

          {/* Estado flotante sobre rueda/luces indicativo de daños */}
          {PARTES_ORGANIZADAS.map((parte) => {
            const partData = data[parte.id];
            if (!partData || (partData.status === EstadoItem.Bueno && partData.daños.length === 0)) return null;
            
            // Calculamos un punto central aproximado y añadimos un pequeño badge
            let badgeX = "50%";
            let badgeY = "50%";
            if (parte.id === "parachoquesDelantero") { badgeX = "50%"; badgeY = "10%"; }
            else if (parte.id === "capo") { badgeX = "50%"; badgeY = "22%"; }
            else if (parte.id === "vidrios") { badgeX = "51%"; badgeY = "40%"; }
            else if (parte.id === "techo") { badgeX = "50%"; badgeY = "55%"; }
            else if (parte.id === "maletero") { badgeX = "50%"; badgeY = "85%"; }
            else if (parte.id === "parachoquesTrasero") { badgeX = "50%"; badgeY = "94%"; }
            else if (parte.id === "guardafangoDelanteroIzquierdo") { badgeX = "20%"; badgeY = "22%"; }
            else if (parte.id === "guardafangoDelanteroDerecho") { badgeX = "80%"; badgeY = "22%"; }
            else if (parte.id === "puertaDelanteraIzquierda") { badgeX = "20%"; badgeY = "42%"; }
            else if (parte.id === "puertaDelanteraDerecha") { badgeX = "80%"; badgeY = "42%"; }
            else if (parte.id === "puertaTraseraIzquierda") { badgeX = "20%"; badgeY = "62%"; }
            else if (parte.id === "puertaTraseraDerecha") { badgeX = "80%"; badgeY = "62%"; }
            else if (parte.id === "neumaticos") { badgeX = "82%"; badgeY = "73%"; }
            else if (parte.id === "llantas") { badgeX = "18%"; badgeY = "73%"; }
            else return null;

            return (
              <div 
                key={`badge-${parte.id}`} 
                className="absolute transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none"
                style={{ left: badgeX, top: badgeY }}
              >
                <span className={`flex h-4 min-w-4 px-1 rounded-full text-[10px] font-bold text-white items-center justify-center shadow-sm ${
                  partData.status === EstadoItem.Malo ? 'bg-rose-600' : 'bg-amber-500'
                }`}>
                  {partData.daños.length > 0 ? partData.daños.length : '!'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Columna Editar Detalle */}
      <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
        
        {/* Panel superior: selector rápido de dropdown más detalle interactivo */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100 mb-4 gap-2">
            <div>
              <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider block">Inspeccionando Sección</span>
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                {currentPart.nombre}
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${getPartStatusColor(currentPart.id, true)}`}>
                  {currentPartData.status}
                </span>
              </h3>
            </div>
            {/* Combobox de selección alternativa */}
            <select
              value={selectedPartId}
              onChange={(e) => setSelectedPartId(e.target.value)}
              className="text-sm border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-lg py-1 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 font-medium"
            >
              {PARTES_ORGANIZADAS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-5">
            {/* 1. Selección de Estado */}
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Estado General de la Pieza</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  id={`btn-state-bueno-${currentPart.id}`}
                  onClick={() => updateCurrentPart({ status: EstadoItem.Bueno })}
                  className={`flex items-center justify-center gap-2 py-2 px-3 border rounded-lg text-sm font-medium transition-all ${
                    currentPartData.status === EstadoItem.Bueno
                      ? "bg-emerald-50 border-emerald-500 text-emerald-700 shadow-sm ring-1 ring-emerald-500"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <CheckCircle2 size={16} className={currentPartData.status === EstadoItem.Bueno ? "text-emerald-600" : "text-slate-400"} />
                  Bueno
                </button>
                <button
                  type="button"
                  id={`btn-state-regular-${currentPart.id}`}
                  onClick={() => updateCurrentPart({ status: EstadoItem.Regular })}
                  className={`flex items-center justify-center gap-2 py-2 px-3 border rounded-lg text-sm font-medium transition-all ${
                    currentPartData.status === EstadoItem.Regular
                      ? "bg-amber-50 border-amber-500 text-amber-700 shadow-sm ring-1 ring-amber-500"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <AlertTriangle size={16} className={currentPartData.status === EstadoItem.Regular ? "text-amber-500" : "text-slate-400"} />
                  Regular
                </button>
                <button
                  type="button"
                  id={`btn-state-malo-${currentPart.id}`}
                  onClick={() => updateCurrentPart({ status: EstadoItem.Malo })}
                  className={`flex items-center justify-center gap-2 py-2 px-3 border rounded-lg text-sm font-medium transition-all ${
                    currentPartData.status === EstadoItem.Malo
                      ? "bg-rose-50 border-rose-500 text-rose-700 shadow-sm ring-1 ring-rose-500"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <XCircle size={16} className={currentPartData.status === EstadoItem.Malo ? "text-rose-600" : "text-slate-400"} />
                  Malo
                </button>
              </div>
            </div>

            {/* 2. Checklist de Daños Registrados */}
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Daños Registrados (Marcar todos los que apliquen)</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {DAÑOS_POSIBLES.map((damage) => {
                  const checked = currentPartData.daños.includes(damage);
                  return (
                    <label
                      key={damage}
                      id={`chk-lbl-${damage}-${currentPart.id}`}
                      className={`flex items-center gap-2 py-1.5 px-2 px-2.5 border rounded-lg text-xs font-medium cursor-pointer transition-all select-none ${
                        checked
                          ? "bg-slate-800 text-white border-slate-800"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDamage(damage)}
                        className="sr-only"
                      />
                      <span className={`w-2.5 h-2.5 rounded-full ${checked ? "bg-amber-400" : "bg-slate-300"}`} />
                      {damage}
                    </label>
                  );
                })}
              </div>
            </div>

            {/* 3. Observaciones de la pieza */}
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Detalles / Nota sobre {currentPart.nombre}</label>
              <textarea
                value={currentPartData.observaciones}
                id={`txt-obs-piezas-${currentPart.id}`}
                onChange={(e) => updateCurrentPart({ observaciones: e.target.value })}
                placeholder="Escribe observaciones específicas sobre fallas, estado de fijación, abolladuras particulares..."
                className="w-full text-sm border border-slate-200 hover:border-slate-300 focus:border-blue-500 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 min-h-[70px] resize-y"
              />
            </div>
          </div>
        </div>

        {/* Resumen compacto de partes con detalles o estados no ideales */}
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm max-h-[160px] overflow-y-auto">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
            <Info size={14} className="text-blue-500" />
            Resumen de Daños y Alertas de Carrocería
          </h4>
          
          {Object.keys(data).filter(k => data[k]?.status !== EstadoItem.Bueno || data[k]?.daños.length > 0).length === 0 ? (
            <p className="text-xs text-slate-400 italic">No se han registrado daños ni observaciones de desgaste.</p>
          ) : (
            <div className="space-y-1.5">
              {Object.keys(data).map((key) => {
                const partInfo = PARTES_ORGANIZADAS.find(p => p.id === key);
                const partData = data[key];
                if (!partInfo || !partData || (partData.status === EstadoItem.Bueno && partData.daños.length === 0)) return null;

                return (
                  <div 
                    key={key} 
                    onClick={() => setSelectedPartId(key)}
                    className="flex items-center justify-between p-1.5 px-2.5 rounded-lg text-xs border border-slate-100 hover:bg-slate-50 cursor-pointer"
                  >
                    <span className="font-semibold text-slate-700">{partInfo.nombre}</span>
                    <div className="flex items-center gap-2">
                      {partData.daños.length > 0 && (
                        <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-medium text-[10px]">
                          {partData.daños.join(", ")}
                        </span>
                      )}
                      <span className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                        partData.status === EstadoItem.Malo ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {partData.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
