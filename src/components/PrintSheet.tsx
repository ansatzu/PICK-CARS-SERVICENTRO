import React from "react";
import { FichaInspeccion, EstadoItem } from "../types";
import { ITEMS_CHASIS, ITEMS_SUSPENSION_DIRECCION, ITEMS_FRENOS, ITEMS_MOTOR, ITEMS_TRANSMISION, ITEMS_ELECTRICO } from "../data";
import { Wrench, Phone, MapPin, Mail, Calendar, Hash, ShieldAlert, DollarSign } from "lucide-react";

import PickCarsLogo from "./PickCarsLogo";

interface PrintSheetProps {
  ficha: FichaInspeccion;
  id?: string;
}

export default function PrintSheet({ ficha, id = "printable-area" }: PrintSheetProps) {
  // Format currency helper
  const fmt = (val: number) => {
    return new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", minimumFractionDigits: 0 }).format(val);
  };

  // Calculate totals
  const totalRepuestos = ficha.repuestos.reduce((sum, r) => sum + r.cantidad * r.valorUnitario, 0);
  const totalManoObra = ficha.manoDeObra.reduce((sum, m) => sum + m.horasEmpleadas * m.valorPorHora, 0);
  const subtotal = totalRepuestos + totalManoObra;
  const iva = Math.round(subtotal * (ficha.costos?.ivaPorcentaje / 100));
  const totalFinal = subtotal + iva;

  // Gather items that have notes or warnings/issues to print in a summary
  const getFallasSistemas = () => {
    const fallas: { sistema: string; item: string; status: EstadoItem; obs: string }[] = [];
    
    // Helper to push issues
    const checkSec = (secObj: any, list: { key: string; label: string }[], secName: string) => {
      list.forEach((item) => {
        const itemVal = secObj[item.key];
        if (itemVal && (itemVal.status !== EstadoItem.Bueno || (itemVal.observaciones && itemVal.observaciones.trim() !== ""))) {
          fallas.push({
            sistema: secName,
            item: item.label,
            status: itemVal.status,
            obs: itemVal.observaciones
          });
        }
      });
    };

    checkSec(ficha.revisionChasis, ITEMS_CHASIS, "Chasis y Estructura");
    checkSec(ficha.suspensionDireccion, ITEMS_SUSPENSION_DIRECCION, "Suspensión y Dirección");
    checkSec(ficha.sistemaFrenos, ITEMS_FRENOS, "Sistema de Frenos");
    checkSec(ficha.motor, ITEMS_MOTOR, "Motor y Diagnostic");
    checkSec(ficha.transmision, ITEMS_TRANSMISION, "Transmisión");
    checkSec(ficha.sistemaElectrico, ITEMS_ELECTRICO, "Sistema Eléctrico");

    return fallas;
  };

  const fallasSistemas = getFallasSistemas();

  return (
    <div className="bg-white text-slate-800 p-4 md:p-8 w-[800px] mx-auto border sm:border-slate-300 sm:rounded-lg sm:shadow-sm font-sans" id={id}>
      {/* Cabezal de Ficha */}
      <div className="flex justify-between items-start border-b-2 border-slate-900 pb-5 mb-6">
        <div>
          <PickCarsLogo className="mb-3 w-max" />
          <p className="text-xs text-slate-500 mt-1 uppercase font-semibold">Inspección certificada • Recepción y Entrega</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 mt-2 font-bold">
            <span className="flex items-center gap-1"><Phone size={12} /> +1 (407) 866-5737</span>
            <span className="flex items-center gap-1"><Mail size={12} /> pickcars2026@gmail.com</span>
          </div>
        </div>
        <div className="text-right">
          <div className="bg-slate-900 text-white p-2 rounded-lg text-center min-w-[150px]">
            <span className="text-[10px] font-bold uppercase tracking-widest block text-slate-400">FICHA DE TRABAJO</span>
            <span className="font-mono text-base font-bold">{ficha.id}</span>
          </div>
          <span className="text-[11px] text-slate-500 block mt-2">F. Ingreso: <b className="text-slate-700">{ficha.cliente.fechaIngreso}</b></span>
          {ficha.entrega.fechaEntrega && (
            <span className="text-[11px] text-slate-500 block">F. Entrega: <b className="text-slate-700">{ficha.entrega.fechaEntrega}</b></span>
          )}
        </div>
      </div>

      {/* 2 Columnas: Datos del Cliente y Datos del Vehículo */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Cliente */}
        <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/55">
          <h3 className="text-xs font-black uppercase text-slate-900 border-b border-slate-200 pb-1.5 mb-2 tracking-wider">
            1. Datos del Cliente
          </h3>
          <table className="w-full text-xs space-y-1">
            <tbody>
              <tr>
                <td className="font-semibold text-slate-500 w-24">Nombre:</td>
                <td className="text-slate-800 font-bold">{ficha.cliente.nombreCompleto || "-"}</td>
              </tr>
              <tr>
                <td className="font-semibold text-slate-500">ID / DNI:</td>
                <td className="text-slate-800 font-mono">{ficha.cliente.rutDni || "-"}</td>
              </tr>
              <tr>
                <td className="font-semibold text-slate-500">Teléfono:</td>
                <td className="text-slate-800">{ficha.cliente.telefono || "-"}</td>
              </tr>
              <tr>
                <td className="font-semibold text-slate-500">Correo:</td>
                <td className="text-slate-800">{ficha.cliente.correoElectronico || "-"}</td>
              </tr>
              <tr>
                <td className="font-semibold text-slate-500">Dirección:</td>
                <td className="text-slate-800 text-[11px]">{ficha.cliente.direccion || "-"}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Vehículo */}
        <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/55">
          <h3 className="text-xs font-black uppercase text-slate-900 border-b border-slate-200 pb-1.5 mb-2 tracking-wider">
            2. Datos del Vehículo
          </h3>
          <table className="w-full text-xs space-y-1">
            <tbody>
              <tr>
                <td className="font-semibold text-slate-500 w-24">Vehículo:</td>
                <td className="text-slate-800 font-bold">
                  {ficha.vehiculo.marca} {ficha.vehiculo.modelo} <span className="font-normal text-slate-500 text-[11px]">({ficha.vehiculo.ano})</span>
                </td>
              </tr>
              <tr>
                <td className="font-semibold text-slate-500">Versión/Color:</td>
                <td className="text-slate-800">{ficha.vehiculo.version || "-"} • {ficha.vehiculo.color || "-"}</td>
              </tr>
              <tr>
                <td className="font-semibold text-slate-500 font-bold text-blue-800">Patente/Matrícula:</td>
                <td className="text-blue-900 font-mono font-black text-xs">{ficha.vehiculo.patenteMatricula || "-"}</td>
              </tr>
              <tr>
                <td className="font-semibold text-slate-500">VIN / Motor:</td>
                <td className="text-slate-700 font-mono text-[10px]">{ficha.vehiculo.vinChasis || "-"} / {ficha.vehiculo.numeroMotor || "-"}</td>
              </tr>
              <tr>
                <td className="font-semibold text-slate-500">Millas:</td>
                <td className="text-slate-800 font-bold">
                  {ficha.vehiculo.kilometrajeActual ? Number(ficha.vehiculo.kilometrajeActual).toLocaleString() + " mi" : "-"}
                </td>
              </tr>
              <tr>
                <td className="font-semibold text-slate-500">Transmisión/Comb.:</td>
                <td className="text-slate-800">{ficha.vehiculo.transmision} / {ficha.vehiculo.tipoCombustible}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Inspección General de Carrocería */}
      <div className="mb-6 border border-slate-200 rounded-lg p-3">
        <h3 className="text-xs font-black uppercase text-slate-900 border-b border-slate-200 pb-1.5 mb-2 tracking-wider">
          3. Inspección de Carrocería & Daños Registrados
        </h3>
        
        {Object.keys(ficha.inspeccionExterior).length === 0 ? (
          <p className="text-xs text-slate-500 italic">No se registran daños exteriores ni observaciones en la carrocería en el ingreso.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 text-xs">
            {Object.keys(ficha.inspeccionExterior).map((key) => {
              const ext = ficha.inspeccionExterior[key];
              const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
              return (
                <div key={key} className="border-b border-slate-100 pb-1 flex justify-between items-start">
                  <div className="flex-1 pr-2">
                    <span className="font-semibold text-slate-800">{label}:</span>
                    {ext.daños.length > 0 && (
                      <span className="text-[10px] bg-red-50 text-red-700 ml-1.5 px-1 rounded font-bold border border-red-200 uppercase">
                        {ext.daños.join(", ")}
                      </span>
                    )}
                    {ext.observaciones && ext.observaciones.trim() !== "" && (
                      <span className="text-slate-500 font-normal italic block text-[10px] mt-1 pl-1">
                        • {ext.observaciones}
                      </span>
                    )}
                  </div>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap mt-0.5 ${
                    ext.status === EstadoItem.Malo ? 'bg-red-100 text-red-700' : 
                    ext.status === EstadoItem.Regular ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {ext.status}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Resumen de Desgaste Mecánico y Diagnósticos de Cabina */}
      {fallasSistemas.length > 0 && (
        <div className="mb-6 border border-amber-200 bg-amber-50/20 rounded-lg p-3">
          <h3 className="text-xs font-black uppercase text-amber-900 border-b border-amber-200 pb-1.5 mb-2 tracking-wider flex items-center gap-1">
            <Wrench size={14} className="text-amber-600" />
            4. Diagnóstico Mecánico & Observaciones
          </h3>
          <div className="space-y-1.5 text-xs">
            {fallasSistemas.map((fall, i) => (
              <div key={i} className="flex justify-between items-start border-b border-dashed border-slate-200 pb-1">
                <div className="flex-1 pr-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase mr-1.5">[{fall.sistema}]</span>
                  <span className="font-semibold text-slate-800">{fall.item}</span>
                  {fall.obs && fall.obs.trim() !== "" && (
                    <span className="text-slate-500 font-normal italic block text-[10px] mt-1 pl-1">
                      • {fall.obs}
                    </span>
                  )}
                </div>
                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded whitespace-nowrap mt-0.5 ${
                  fall.status === EstadoItem.Malo ? 'bg-red-100 text-red-700 font-bold' : 
                  fall.status === EstadoItem.Regular ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                }`}>
                  {fall.status}
                </span>
              </div>
            ))}
          </div>

          {/* Render general notes for each system if they exist */}
          <div className="mt-3 space-y-1">
            {[
              { label: "Chasis", val: ficha.revisionChasis?.observacionesGenerales },
              { label: "Suspensión/Dirección", val: ficha.suspensionDireccion?.observacionesGenerales },
              { label: "Frenos", val: ficha.sistemaFrenos?.observacionesGenerales },
              { label: "Motor", val: ficha.motor?.observacionesGenerales },
              { label: "Transmisión", val: ficha.transmision?.observacionesGenerales },
              { label: "Eléctrico", val: ficha.sistemaElectrico?.observacionesGenerales },
            ].map((sys, idx) => {
              if (sys.val && sys.val.trim() !== "") {
                return (
                  <div key={idx} className="bg-slate-50 p-2 rounded border border-slate-100 text-[10px] mb-1">
                    <span className="text-slate-500 uppercase tracking-wider font-normal">{sys.label}: </span>
                    <span className="text-slate-600 font-normal italic">{sys.val}</span>
                  </div>
                );
              }
              return null;
            })}
          </div>
        </div>
      )}

      {/* 5. Mantenciones & Trabajos Realizados */}
      <div className="mb-6 border border-slate-200 rounded-lg p-3">
        <h3 className="text-xs font-black uppercase text-slate-900 border-b border-slate-200 pb-1.5 mb-2 tracking-wider">
          5. Trabajos & Reparaciones Realizadas
        </h3>
        {ficha.mantencionesRealizadas.length === 0 && !ficha.otraMantencion ? (
          <p className="text-xs text-slate-500 italic">No se han marcado labores específicas para esta orden de servicio.</p>
        ) : (
          <div className="text-xs">
            {ficha.mantencionesRealizadas.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {ficha.mantencionesRealizadas.map((task) => (
                  <span key={task} className="bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-slate-700 text-[10px] font-semibold uppercase">
                    ✓ {task}
                  </span>
                ))}
              </div>
            )}
            {ficha.otraMantencion && (
              <div className="mt-1 bg-slate-50 p-2 rounded border border-slate-200 text-[11px]">
                <strong className="text-slate-500 block text-[9px] uppercase tracking-wider">Servicios Especiales / Trabajos Adicionales:</strong>
                <span className="text-slate-700 font-medium">{ficha.otraMantencion}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 6. Repuestos e Insumos Utilizados */}
      <div className="mb-6">
        <h3 className="text-xs font-black uppercase text-slate-900 border-b border-slate-200 pb-1.5 mb-2 tracking-wider">
          6. Detalle de Repuestos, Refacciones & Insumos Utilizados
        </h3>
        {ficha.repuestos.length === 0 ? (
          <p className="text-xs text-slate-500 italic p-1">No se utilizaron repuestos físicos.</p>
        ) : (
          <table className="w-full text-xs border border-slate-200 rounded text-left">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-[10px] text-slate-500 font-bold uppercase">
                <th className="p-2">Código</th>
                <th className="p-2">Descripción de la Refacción</th>
                <th className="p-2 text-right">Cant</th>
                <th className="p-2 text-right">P. Unitario</th>
                <th className="p-2 text-right">Sumatoria</th>
              </tr>
            </thead>
            <tbody>
              {ficha.repuestos.map((rep) => (
                <tr key={rep.id} className="border-b border-slate-200 hover:bg-slate-50">
                  <td className="p-2 font-mono text-[10px] text-slate-500">{rep.codigo || "C-N/A"}</td>
                  <td className="p-2 font-semibold text-slate-800">{rep.descripcion}</td>
                  <td className="p-2 text-right">{rep.cantidad}</td>
                  <td className="p-2 text-right">{fmt(rep.valorUnitario)}</td>
                  <td className="p-2 text-right font-semibold">{fmt(rep.cantidad * rep.valorUnitario)}</td>
                </tr>
              ))}
              <tr className="bg-slate-50/50 font-bold">
                <td colSpan={4} className="p-2 text-right text-slate-500 uppercase text-[9px]">Total Refacciones:</td>
                <td className="p-2 text-right text-slate-800 font-bold">{fmt(totalRepuestos)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* 7. Mano de Obra Realizada */}
      {ficha.manoDeObra.length > 0 && (
        <div className="mb-6">
          <h3 className="text-xs font-black uppercase text-slate-900 border-b border-slate-200 pb-1.5 mb-2 tracking-wider">
            7. Detalle de Mano de Obra & Horas Técnicas
          </h3>
          <table className="w-full text-xs border border-slate-200 rounded text-left">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-[10px] text-slate-500 font-bold uppercase">
                <th className="p-2">Descripción de la Labor Técnica</th>
                <th className="p-2 text-right">Horas</th>
                <th className="p-2 text-right">Valor Hora</th>
                <th className="p-2 text-right">Sumatoria</th>
              </tr>
            </thead>
            <tbody>
              {ficha.manoDeObra.map((mo) => (
                <tr key={mo.id} className="border-b border-slate-200 hover:bg-slate-50">
                  <td className="p-2 font-semibold text-slate-800">{mo.trabajoRealizado}</td>
                  <td className="p-2 text-right">{mo.horasEmpleadas} hs</td>
                  <td className="p-2 text-right">{fmt(mo.valorPorHora)}</td>
                  <td className="p-2 text-right font-semibold">{fmt(mo.horasEmpleadas * mo.valorPorHora)}</td>
                </tr>
              ))}
              <tr className="bg-slate-50/50 font-bold">
                <td colSpan={3} className="p-2 text-right text-slate-500 uppercase text-[9px]">Total Mano de Obra:</td>
                <td className="p-2 text-right text-slate-800 font-bold">{fmt(totalManoObra)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Resumen de Costos */}
      <div className="flex justify-end mb-6">
        <div className="w-64 border border-slate-200 rounded-lg p-3 bg-slate-50">
          <table className="w-full text-xs">
            <tbody>
              <tr className="border-b border-slate-200 pb-1">
                <td className="text-slate-500 pb-1">Subtotal Neto:</td>
                <td className="text-right font-medium pb-1">{fmt(subtotal)}</td>
              </tr>
              <tr className="border-b border-slate-200 py-1">
                <td className="text-slate-500 py-1">IVA ({ficha.costos?.ivaPorcentaje}%):</td>
                <td className="text-right font-medium py-1">{fmt(iva)}</td>
              </tr>
              <tr className="text-base font-black text-slate-900 pt-1.5">
                <td className="pt-2 text-slate-800">TOTAL FINAL:</td>
                <td className="text-right pt-2 text-blue-700 text-lg font-black">{fmt(totalFinal)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 8. Observaciones y Recomendaciones */}
      {ficha.observacionesTecnico && (
        <div className="mb-6 border border-slate-200 rounded-lg p-3 bg-slate-50/20">
          <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1">
            8. Observaciones Técnicas & Recomendaciones de Taller
          </h4>
          <p className="text-xs text-slate-600 leading-relaxed font-normal bg-slate-50 p-2.5 rounded border border-slate-150">
            {ficha.observacionesTecnico}
          </p>
        </div>
      )}

      {/* 9. Firmas de Conformidad */}
      <div className="mt-8 border-t border-slate-200 pt-6">
        <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-wider mb-6 text-center">
          9. Firmas de Conformidad de Recepción & Convenio
        </h4>
        <div className="grid grid-cols-3 gap-4">
          
          {/* Firma Cliente Ingreso */}
          <div className="flex flex-col items-center justify-between h-36 border border-slate-200 rounded p-2 text-center">
            <span className="text-[9px] font-bold uppercase text-slate-400">FASE 1: CLIENTE INGRESO</span>
            {ficha.cliente.firmaCliente ? (
              <img src={ficha.cliente.firmaCliente} alt="Firma Cliente" className="max-h-24 object-contain max-w-full" />
            ) : (
              <div className="h-16 flex items-center justify-center text-slate-300 italic text-[10px]">Sin firma registrada</div>
            )}
            <div className="border-t border-slate-300 w-full pt-1">
              <span className="text-[10px] font-bold text-slate-700 block-truncate max-w-full overflow-hidden block">
                {ficha.cliente.nombreCompleto || "Firma del Cliente"}
              </span>
              <span className="text-[8px] text-slate-400 block uppercase font-mono">DNI: {ficha.cliente.rutDni || "______"}</span>
            </div>
          </div>

          {/* Firma Técnico */}
          <div className="flex flex-col items-center justify-between h-36 border border-slate-200 rounded p-2 text-center">
            <span className="text-[9px] font-bold uppercase text-slate-400">FASE 2: TÉCNICO RESPONSABLE</span>
            {ficha.entrega.firmaTecnico ? (
              <img src={ficha.entrega.firmaTecnico} alt="Firma Técnico" className="max-h-24 object-contain max-w-full" />
            ) : (
              <div className="h-16 flex items-center justify-center text-slate-300 italic text-[10px]">Sin firma registrada</div>
            )}
            <div className="border-t border-slate-300 w-full pt-1">
              <span className="text-[10px] font-bold text-slate-700 block-truncate max-w-full overflow-hidden block">
                {ficha.entrega.nombreTecnicoResponsable || "Firma Técnico"}
              </span>
              <span className="text-[8px] text-slate-400 block uppercase">Ingeniero de Taller</span>
            </div>
          </div>

          {/* Firma Cliente Salida */}
          <div className="flex flex-col items-center justify-between h-36 border border-slate-200 rounded p-2 text-center">
            <span className="text-[9px] font-bold uppercase text-slate-400">FASE 3: CLIENTE ENTREGA</span>
            {ficha.entrega.firmaConformidadCliente ? (
              <img src={ficha.entrega.firmaConformidadCliente} alt="Firma Conformidad" className="max-h-24 object-contain max-w-full" />
            ) : (
              <div className="h-16 flex items-center justify-center text-slate-300 italic text-[10px]">Sin firma de conformidad</div>
            )}
            <div className="border-t border-slate-300 w-full pt-1">
              <span className="text-[10px] font-bold text-slate-700 block-truncate max-w-full overflow-hidden block">
                {ficha.cliente.nombreCompleto || "Firma de Conformidad"}
              </span>
              <span className="text-[8px] text-slate-400 block uppercase font-medium">Recepción Física Conforme</span>
            </div>
          </div>

        </div>
      </div>

      {/* Términos Legales de Recepción */}
      <div className="mt-8 text-[8px] text-slate-400 text-justify leading-snug border-t border-slate-100 pt-3">
        <p>
          <b>TÉRMINOS Y CONDICIONES DE SERVICIO:</b> El taller no se responsabiliza por objetos de valor dejados en el interior del vehículo, que no hayan sido declarados en este formulario al momento del ingreso. El cliente autoriza expresamente el uso del vehículo para pruebas de ruta necesarias para el diagnóstico o comprobación de reparaciones efectuadas. Toda cotización de repuestos puede sufrir variaciones debido al mercado de importación de repuestos. Las firmas estampadas en este documento validan digitalmente la recepción conforme de la unidad vehicular descrita en su entrega física.
        </p>
      </div>
    </div>
  );
}
