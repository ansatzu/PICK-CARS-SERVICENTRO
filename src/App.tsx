import React, { useState, useEffect, lazy, Suspense } from "react";
import { FichaInspeccion, EstadoItem, InspeccionExterior, DetalleInspeccion } from "./types";
import {
  createBlankFicha,
  PRELOADED_MOCKS,
  ITEMS_CHASIS,
  ITEMS_SUSPENSION_DIRECCION,
  ITEMS_FRENOS,
  ITEMS_MOTOR,
  ITEMS_TRANSMISION,
  ITEMS_ELECTRICO,
  CHECKBOX_MANTENCIONES,
} from "./data";
const InspectionDiagram = lazy(() => import("./components/InspectionDiagram"));
const SignaturePad = lazy(() => import("./components/SignaturePad"));
const PrintSheet = lazy(() => import("./components/PrintSheet"));
import {
  Wrench,
  Car,
  User,
  Plus,
  Search,
  Printer,
  Copy,
  Trash2,
  FileText,
  Save,
  CheckCircle,
  Eye,
  AlertTriangle,
  ChevronRight,
  Shield,
  Activity,
  Zap,
  DollarSign,
  Undo2,
  HelpCircle,
  Clock,
  Sparkles,
  Mail,
  Loader2
} from "lucide-react";
import { sendInspectionEmail } from "./utils/pdfSender";
import { collection, onSnapshot, doc, setDoc, deleteDoc, query, orderBy, limit } from "firebase/firestore";
import { db } from "./lib/firebase";

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

import PickCarsLogo from "./components/PickCarsLogo";

export default function App() {
  // Core application state
  const [fichas, setFichas] = useState<FichaInspeccion[]>([]);
  const [selectedFicha, setSelectedFicha] = useState<FichaInspeccion | null>(null);
  const [activeTab, setActiveTab] = useState<"client-veh" | "exterior" | "systems-mecanicos" | "repairs" | "budget" | "handover">("client-veh");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"Todos" | "Bueno" | "Regular" | "Malo">("Todos");
  const [isPrintPreview, setIsPrintPreview] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "danger" } | null>(null);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [fichaToDelete, setFichaToDelete] = useState<string | null>(null);

  const handleSendEmail = () => {
    if (!selectedFicha) return;
    sendInspectionEmail(
      selectedFicha,
      () => {
        setIsSendingEmail(true);
        showToast("Generando reporte PDF y transmitiendo correo...", "info");
      },
      (msg) => {
        setIsSendingEmail(false);
        showToast(msg, "success");
      },
      (err) => {
        setIsSendingEmail(false);
        showToast(err, "danger");
      }
    );
  };

  // Auto-save logic
  useEffect(() => {
    if (!selectedFicha) return;
    
    // Ignore initial select (to avoid over-writing if no real changes, though safe anyway)
    const timeoutId = setTimeout(async () => {
      try {
        const toSave = { ...selectedFicha, fechaModificacion: new Date().toISOString() };
        await setDoc(doc(db, "fichas", toSave.id), toSave);
      } catch (error) {
        console.error("Auto-save failed", error);
        handleFirestoreError(error, OperationType.WRITE, "fichas");
      }
    }, 1500);

    return () => clearTimeout(timeoutId);
  }, [selectedFicha]);

  // Initialize and load from Firestore
  useEffect(() => {
    setIsLoading(true);
    const fichasRef = collection(db, "fichas");
    const unsubscribe = onSnapshot(fichasRef, (snapshot) => {
      const records = snapshot.docs.map((d) => d.data() as FichaInspeccion);
      
      // Sort by modified date descending
      records.sort((a, b) => new Date(b.fechaModificacion).getTime() - new Date(a.fechaModificacion).getTime());
      
      setFichas(records);
      setIsLoading(false);
    }, (error) => {
      console.error("Firestore onSnapshot error:", error);
      setIsLoading(false);
      handleFirestoreError(error, OperationType.GET, "fichas");
    });

    return () => unsubscribe();
  }, []); // Run only once on mount

  const showToast = (message: string, type: "success" | "info" | "danger" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Actions
  const handleAddNewFicha = async () => {
    const newFicha = createBlankFicha();
    newFicha.cliente.nombreCompleto = "Nuevo Registro"; // placeholder name so it doesn't fail client val later if necessary, but actually we can just save it.
    
    try {
      await setDoc(doc(db, "fichas", newFicha.id), newFicha);
      setSelectedFicha(newFicha);
      setActiveTab("client-veh");
      setIsPrintPreview(false);
      showToast("Nueva ficha de inspección iniciada.", "info");
    } catch (err) {
      console.error(err);
      showToast("Error al inicializar la ficha en la base de datos.", "danger");
    }
  };

  const handleSelectFicha = (ficha: FichaInspeccion) => {
    setSelectedFicha(JSON.parse(JSON.stringify(ficha))); // Deep copy
    setActiveTab("client-veh");
    setIsPrintPreview(false);
  };

  const handleSaveFicha = async () => {
    if (!selectedFicha) return;
    
    // Simple client side validation
    if (!selectedFicha.cliente.nombreCompleto) {
      showToast("Por favor escriba el nombre completo del cliente.", "danger");
      return;
    }
    if (!selectedFicha.vehiculo.patenteMatricula) {
      showToast("Por favor escriba la patente o matrícula del vehículo.", "danger");
      return;
    }

    selectedFicha.fechaModificacion = new Date().toISOString();
    
    try {
      showToast("Guardando ficha...", "info");
      const docRef = doc(db, "fichas", selectedFicha.id);
      await setDoc(docRef, selectedFicha);
      showToast("Inspección guardada en el historial con éxito.");
    } catch (err) {
      console.error(err);
      showToast("Error al guardar la inspección.", "danger");
    }
  };

  const handleDeleteFicha = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFichaToDelete(id);
  };

  const confirmDelete = async () => {
    if (!fichaToDelete) return;
    try {
      const docRef = doc(db, "fichas", fichaToDelete);
      await deleteDoc(docRef);
      showToast("Ficha eliminada del registro.", "danger");
      if (selectedFicha?.id === fichaToDelete) {
        setSelectedFicha(null);
      }
      setFichaToDelete(null);
    } catch (err) {
      console.error(err);
      showToast("Error al eliminar la ficha.", "danger");
      setFichaToDelete(null);
    }
  };

  const handleDuplicateFicha = async (ficha: FichaInspeccion, e: React.MouseEvent) => {
    e.stopPropagation();
    const duplicated: FichaInspeccion = JSON.parse(JSON.stringify(ficha));
    duplicated.id = `FICHA-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    duplicated.cliente.fechaIngreso = new Date().toISOString().slice(0, 10);
    duplicated.entrega.fechaEntrega = "";
    duplicated.fechaModificacion = new Date().toISOString();
    
    // Clear signatures or keep as needed. Usually clear for new inspection of same car
    duplicated.cliente.firmaCliente = undefined;
    duplicated.entrega.firmaTecnico = undefined;
    duplicated.entrega.firmaConformidadCliente = undefined;

    try {
      showToast("Creando nueva inspección...", "info");
      await setDoc(doc(db, "fichas", duplicated.id), duplicated);
      showToast("Inspección duplicada. Copia armada para nueva mantención.");
      handleSelectFicha(duplicated);
    } catch (err) {
      console.error(err);
      showToast("Error al duplicar la ficha.", "danger");
    }
  };

  // Form value updater helpers
  const updateCliente = (fields: Partial<typeof selectedFicha.cliente>) => {
    if (!selectedFicha) return;
    setSelectedFicha({
      ...selectedFicha,
      cliente: { ...selectedFicha.cliente, ...fields }
    });
  };

  const updateVehiculo = (fields: Partial<typeof selectedFicha.vehiculo>) => {
    if (!selectedFicha) return;
    setSelectedFicha({
      ...selectedFicha,
      vehiculo: { ...selectedFicha.vehiculo, ...fields }
    });
  };

  const updateInspeccionExterior = (partKey: string, val: InspeccionExterior) => {
    if (!selectedFicha) return;
    setSelectedFicha({
      ...selectedFicha,
      inspeccionExterior: {
        ...selectedFicha.inspeccionExterior,
        [partKey]: val
      }
    });
  };

  const updateDetalleSeccion = (
    section: "revisionChasis" | "suspensionDireccion" | "sistemaFrenos" | "motor" | "transmision" | "sistemaElectrico",
    itemKey: string,
    val: Partial<DetalleInspeccion>
  ) => {
    if (!selectedFicha) return;
    const currentSection = selectedFicha[section] as any;
    const currentItem = currentSection[itemKey] || { status: EstadoItem.Bueno, observaciones: "" };
    
    setSelectedFicha({
      ...selectedFicha,
      [section]: {
        ...currentSection,
        [itemKey]: { ...currentItem, ...val }
      }
    });
  };

  const updateEstadoGeneralSeccion = (
    section: "revisionChasis" | "suspensionDireccion" | "sistemaFrenos" | "motor" | "transmision" | "sistemaElectrico",
    status: EstadoItem
  ) => {
    if (!selectedFicha) return;
    const currentSection = selectedFicha[section] as any;
    setSelectedFicha({
      ...selectedFicha,
      [section]: {
        ...currentSection,
        estadoGeneral: status
      }
    });
  };

  const updateObservacionesGeneralesSeccion = (
    section: "revisionChasis" | "suspensionDireccion" | "sistemaFrenos" | "motor" | "transmision" | "sistemaElectrico",
    obs: string
  ) => {
    if (!selectedFicha) return;
    const currentSection = selectedFicha[section] as any;
    setSelectedFicha({
      ...selectedFicha,
      [section]: {
        ...currentSection,
        observacionesGenerales: obs
      }
    });
  };

  const toggleMantencionRealizada = (task: string) => {
    if (!selectedFicha) return;
    const isChecked = selectedFicha.mantencionesRealizadas.includes(task);
    const nextList = isChecked
      ? selectedFicha.mantencionesRealizadas.filter((t) => t !== task)
      : [...selectedFicha.mantencionesRealizadas, task];
    
    setSelectedFicha({
      ...selectedFicha,
      mantencionesRealizadas: nextList
    });
  };

  // Spare parts actions
  const handleAddRepuesto = () => {
    if (!selectedFicha) return;
    const newRep = {
      id: `REP-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`,
      codigo: "",
      descripcion: "",
      cantidad: 1,
      valorUnitario: 0
    };
    setSelectedFicha({
      ...selectedFicha,
      repuestos: [...selectedFicha.repuestos, newRep]
    });
  };

  const handleUpdateRepuesto = (id: string, fields: Partial<typeof selectedFicha.repuestos[0]>) => {
    if (!selectedFicha) return;
    setSelectedFicha({
      ...selectedFicha,
      repuestos: selectedFicha.repuestos.map((r) => (r.id === id ? { ...r, ...fields } : r))
    });
  };

  const handleRemoveRepuesto = (id: string) => {
    if (!selectedFicha) return;
    setSelectedFicha({
      ...selectedFicha,
      repuestos: selectedFicha.repuestos.filter((r) => r.id !== id)
    });
  };

  // Labor actions
  const handleAddManoObra = () => {
    if (!selectedFicha) return;
    const newMO = {
      id: `MO-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`,
      trabajoRealizado: "",
      horasEmpleadas: 1,
      valorPorHora: 20000
    };
    setSelectedFicha({
      ...selectedFicha,
      manoDeObra: [...selectedFicha.manoDeObra, newMO]
    });
  };

  const handleUpdateManoObra = (id: string, fields: Partial<typeof selectedFicha.manoDeObra[0]>) => {
    if (!selectedFicha) return;
    setSelectedFicha({
      ...selectedFicha,
      manoDeObra: selectedFicha.manoDeObra.map((m) => (m.id === id ? { ...m, ...fields } : m))
    });
  };

  const handleRemoveManoObra = (id: string) => {
    if (!selectedFicha) return;
    setSelectedFicha({
      ...selectedFicha,
      manoDeObra: selectedFicha.manoDeObra.filter((m) => m.id !== id)
    });
  };

  // Delivery details and Signatures
  const updateEntrega = (fields: Partial<typeof selectedFicha.entrega>) => {
    if (!selectedFicha) return;
    setSelectedFicha({
      ...selectedFicha,
      entrega: { ...selectedFicha.entrega, ...fields }
    });
  };

  // Filters calculation
  const filteredFichas = fichas.filter((f) => {
    const q = searchQuery.toLowerCase();
    const matchQuery =
      f.cliente.nombreCompleto.toLowerCase().includes(q) ||
      f.cliente.rutDni.toLowerCase().includes(q) ||
      f.vehiculo.patenteMatricula.toLowerCase().includes(q) ||
      f.vehiculo.marca.toLowerCase().includes(q) ||
      f.vehiculo.modelo.toLowerCase().includes(q) ||
      f.id.toLowerCase().includes(q);

    if (statusFilter === "Todos") return matchQuery;
    
    // Match based on any critical item status
    const hasMalo = 
      f.revisionChasis.estadoGeneral === EstadoItem.Malo ||
      f.suspensionDireccion.estadoGeneral === EstadoItem.Malo ||
      f.sistemaFrenos.estadoGeneral === EstadoItem.Malo ||
      f.motor.estadoGeneral === EstadoItem.Malo ||
      f.transmision.estadoGeneral === EstadoItem.Malo ||
      f.sistemaElectrico.estadoGeneral === EstadoItem.Malo;
    
    const hasRegular = 
      f.revisionChasis.estadoGeneral === EstadoItem.Regular ||
      f.suspensionDireccion.estadoGeneral === EstadoItem.Regular ||
      f.sistemaFrenos.estadoGeneral === EstadoItem.Regular ||
      f.motor.estadoGeneral === EstadoItem.Regular ||
      f.transmision.estadoGeneral === EstadoItem.Regular ||
      f.sistemaElectrico.estadoGeneral === EstadoItem.Regular;

    if (statusFilter === "Malo") return matchQuery && hasMalo;
    if (statusFilter === "Regular") return matchQuery && !hasMalo && hasRegular;
    return matchQuery && !hasMalo && !hasRegular;
  });

  // Calculate budget stats
  const totalRepuestos = selectedFicha?.repuestos.reduce((sum, r) => sum + r.cantidad * r.valorUnitario, 0) || 0;
  const totalManoObra = selectedFicha?.manoDeObra.reduce((sum, m) => sum + m.horasEmpleadas * m.valorPorHora, 0) || 0;
  const subtotal = totalRepuestos + totalManoObra;
  const iva = Math.round(subtotal * ((selectedFicha?.costos?.ivaPorcentaje || 19) / 100));
  const totalFinalValue = subtotal + iva;

  // Global Dashboard calculations
  const totalInvoiced = fichas.reduce((sum, f) => {
    const rSum = f.repuestos.reduce((s, r) => s + r.cantidad * r.valorUnitario, 0);
    const mSum = f.manoDeObra.reduce((s, m) => s + m.horasEmpleadas * m.valorPorHora, 0);
    const sub = rSum + mSum;
    return sum + sub + Math.round(sub * (f.costos?.ivaPorcentaje / 100));
  }, 0);

  const pendingFirmaCount = fichas.filter((f) => !f.entrega.firmaConformidadCliente || !f.cliente.firmaCliente).length;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col antialiased">
      
      {/* Toast Notifier */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[100] animate-bounce">
          <div className={`p-4 rounded-xl shadow-2xl flex items-center gap-3 border ${
            toast.type === "success" 
              ? "bg-slate-800 text-emerald-400 border-emerald-500/30" 
              : toast.type === "danger"
              ? "bg-slate-800 text-rose-400 border-rose-500/30"
              : "bg-slate-800 text-cyan-400 border-cyan-500/30"
          }`}>
            <span className="h-2 w-2 rounded-full bg-current animate-ping" />
            <span className="text-sm font-semibold">{toast.message}</span>
          </div>
        </div>
      )}

      {/* RENDER MODE 1: PRINT VIEW FULL SCREEN OVERLAY */}
      {isPrintPreview && selectedFicha ? (
        <div className="bg-slate-100 min-h-screen py-4 md:py-10 text-slate-900 flex flex-col">
          <div className="max-w-[800px] w-full mx-auto flex flex-col md:flex-row gap-4 justify-between items-center bg-slate-800 text-white p-4 md:rounded-xl shadow-md border-b md:border-b-0 border-slate-700 print:hidden shrink-0 z-10 sticky top-0 md:static">
            <div className="flex items-center gap-2 self-start md:self-auto">
              <Eye size={18} className="text-blue-400" />
              <span className="text-sm font-medium">Vista de impresión & PDF</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <button
                type="button"
                id="btn-send-email-pdf"
                disabled={isSendingEmail}
                onClick={handleSendEmail}
                className={`inline-flex items-center justify-center flex-1 md:flex-none gap-2 ${
                  isSendingEmail ? "bg-amber-600/85 cursor-not-allowed" : "bg-emerald-600 hover:bg-emerald-700"
                } text-white py-2 px-4 rounded-lg font-bold text-xs md:text-sm transition-all`}
              >
                {isSendingEmail ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
                Enviar PDF a pickcars2026@gmail.com
              </button>
              <button
                type="button"
                id="btn-trigger-print"
                onClick={() => window.print()}
                className="inline-flex flex-1 md:flex-none items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-bold text-xs md:text-sm transition-all"
              >
                <Printer size={16} />
                Imprimir Documento / Guardar PDF
              </button>
              <button
                type="button"
                id="btn-close-print-preview"
                onClick={() => setIsPrintPreview(false)}
                className="w-full md:w-auto mt-1 md:mt-0 bg-slate-700 hover:bg-slate-600 text-white py-2 px-3 rounded-lg text-sm transition-all font-semibold"
              >
                Volver al Formulario
              </button>
            </div>
          </div>
          
          {/* Printable container */}
          <div className="flex-1 w-full overflow-y-auto overflow-x-hidden pb-12 bg-[#525659] print:bg-white print:overflow-visible flex justify-center">
            <div className="w-[800px] h-max origin-top scale-[0.4] sm:scale-[0.6] md:scale-75 lg:scale-100 p-0 sm:p-4 print:scale-100 print:p-0 transition-transform">
               <Suspense fallback={<div className="p-8 text-center text-slate-400">Cargando vista de impresión...</div>}>
                 <PrintSheet ficha={selectedFicha} />
               </Suspense>
            </div>
          </div>
        </div>
      ) : (

        // RENDER MODE 2: DIGITAL APP WORKFLOW (MAIN INTERFACE)
        <div className="flex-1 flex flex-col">
          
          {/* Main Top Header */}
          <header className="bg-slate-950 border-b border-slate-800/100 py-4 px-6 sticky top-0 z-30 shadow-lg">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-3">
                <PickCarsLogo />
                <div className="hidden md:block ml-2 border-l border-slate-700 pl-4">
                  <h1 className="text-sm font-black tracking-tight flex items-center gap-2 text-slate-100">
                    PICK CARS SERVICENTRO
                    <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/20">V2.4 PRO</span>
                  </h1>
                  <p className="text-xs text-slate-400 mt-0.5">Recepción, Inspección Técnica Interactiva & Presupuestos</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="p-1.5 flex items-center bg-slate-900 border border-slate-800 rounded-full">
                  <button 
                    type="button" 
                    onClick={() => (window as any).switchLanguage('es')}
                    className="px-3 py-1 rounded-full text-xs font-bold transition-all focus:outline-none hover:bg-slate-800 text-slate-300"
                  >
                    ES
                  </button>
                  <button 
                    type="button" 
                    onClick={() => (window as any).switchLanguage('en')}
                    className="px-3 py-1 rounded-full text-xs font-bold transition-all focus:outline-none hover:bg-slate-800 text-slate-300"
                  >
                    EN
                  </button>
                </div>
              {!selectedFicha && (
                <button
                  type="button"
                  id="btn-top-add-ficha"
                  onClick={handleAddNewFicha}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm py-2 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg hover:shadow-blue-500/20 transition-all self-start md:self-auto"
                >
                  <Plus size={16} />
                  Ingresar Recepción Vehículo
                </button>
              )}
              </div>
            </div>
          </header>

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
            
            {/* VIEW SUBSTATE A: ALL INSPECTIONS DASHBOARD */}
            {!selectedFicha ? (
              <div className="space-y-6">
                
                {/* Visual Statistics Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">Total de Fichas</span>
                      <strong className="text-2xl font-black text-slate-100 mt-1 block">{fichas.length}</strong>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300">
                      <FileText size={20} />
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">Pendientes de Firma</span>
                      <strong className="text-2xl font-black text-amber-400 mt-1 block">{pendingFirmaCount}</strong>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400">
                      <Clock size={20} />
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">Flujo Total Estimado</span>
                      <strong className="text-2xl font-black text-emerald-400 mt-1 block">
                        {new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", minimumFractionDigits: 0 }).format(totalInvoiced)}
                      </strong>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                      <DollarSign size={20} />
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">Diagnóstico Crítico</span>
                      <strong className="text-2xl font-black text-rose-400 mt-1 block">
                        {fichas.filter((f) => 
                          f.revisionChasis.estadoGeneral === EstadoItem.Malo ||
                          f.suspensionDireccion.estadoGeneral === EstadoItem.Malo ||
                          f.sistemaFrenos.estadoGeneral === EstadoItem.Malo ||
                          f.motor.estadoGeneral === EstadoItem.Malo
                        ).length} Vehículos
                      </strong>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-400">
                      <AlertTriangle size={20} />
                    </div>
                  </div>
                </div>

                {/* Search & Filtering bar */}
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                    <input
                      type="text"
                      id="search-input-fichas"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar por cliente, DNI, patente, marca o ID de ficha..."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-bold uppercase text-slate-400 tracking-wider">Filtro Estado:</span>
                    <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                      {(["Todos", "Bueno", "Regular", "Malo"] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          id={`btn-filter-${opt}`}
                          onClick={() => setStatusFilter(opt)}
                          className={`text-xs font-semibold px-3 py-1.5 rounded-md transition-all ${
                            statusFilter === opt
                              ? "bg-slate-800 text-blue-400 shadow-sm"
                              : "text-slate-400 hover:text-slate-100"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Fichas Grid List */}
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                    <Loader2 size={32} className="animate-spin mb-4" />
                    <p className="text-sm">Cargando historial de inspecciones...</p>
                  </div>
                ) : filteredFichas.length === 0 ? (
                  <div className="bg-slate-950/50 border border-slate-800 p-12 rounded-3xl text-center space-y-4 max-w-xl mx-auto">
                    <div className="h-16 w-16 bg-slate-900 flex items-center justify-center rounded-2xl mx-auto text-slate-500">
                      <Car size={32} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-200">No se encontraron fichas de recepción</h3>
                      <p className="text-xs text-slate-400 mt-1">Intente cambiar la búsqueda o registrar una nueva recepción.</p>
                    </div>
                    <button
                      type="button"
                      id="btn-create-first-ficha"
                      onClick={handleAddNewFicha}
                      className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-md mt-2"
                    >
                      Registrar Primer Vehículo
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredFichas.map((ficha) => {
                      const sumParts = ficha.repuestos.reduce((s, r) => s + r.cantidad * r.valorUnitario, 0);
                      const sumLabor = ficha.manoDeObra.reduce((s, m) => s + m.horasEmpleadas * m.valorPorHora, 0);
                      const fullTotal = sumParts + sumLabor + Math.round((sumParts + sumLabor) * (ficha.costos?.ivaPorcentaje / 100));

                      // Determine overall color accent badge
                      const isCritical = 
                        ficha.revisionChasis.estadoGeneral === EstadoItem.Malo ||
                        ficha.suspensionDireccion.estadoGeneral === EstadoItem.Malo ||
                        ficha.sistemaFrenos.estadoGeneral === EstadoItem.Malo ||
                        ficha.motor.estadoGeneral === EstadoItem.Malo;

                      return (
                        <div
                          key={ficha.id}
                          className="bg-slate-950 border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700 transition-all cursor-pointer shadow-md flex flex-col justify-between group relative overflow-hidden"
                          onClick={() => handleSelectFicha(ficha)}
                        >
                          <div className={`absolute top-0 left-0 w-1 h-full ${isCritical ? 'bg-rose-500' : 'bg-amber-400'}`} />

                          <div>
                            {/* Card Header information */}
                            <div className="flex justify-between items-start gap-2 mb-3">
                              <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-900 border border-slate-800 p-1 px-2 rounded-md">
                                {ficha.id}
                              </span>
                              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                                <Clock size={12} />
                                {ficha.cliente.fechaIngreso}
                              </span>
                            </div>

                            {/* Main Subject */}
                            <div className="flex items-center gap-3 mb-4">
                              <div className="h-10 w-10 bg-slate-900 flex items-center justify-center rounded-xl text-blue-400 group-hover:scale-105 transition-all">
                                <Car size={20} />
                              </div>
                              <div>
                                <h4 className="text-sm font-black text-slate-100 uppercase tracking-tight">
                                  {ficha.vehiculo.marca} {ficha.vehiculo.modelo} {ficha.vehiculo.ano}
                                </h4>
                                <p className="text-xs font-mono font-bold text-blue-400 mt-0.5">{ficha.vehiculo.patenteMatricula || "SIN MATRÍCULA"}</p>
                              </div>
                            </div>

                            {/* Client Summary */}
                            <div className="space-y-1.5 border-t border-slate-900 pt-3 text-xs mb-4">
                              <div className="flex justify-between">
                                <span className="text-slate-400">Cliente:</span>
                                <span className="text-slate-200 font-bold">{ficha.cliente.nombreCompleto}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-400">Firma Ingreso:</span>
                                <span>
                                  {ficha.cliente.firmaCliente ? (
                                    <span className="text-emerald-400 font-bold text-[10px]">✓ Registrada</span>
                                  ) : (
                                    <span className="text-amber-500 font-bold text-[10px]">⚠ Pendiente</span>
                                  )}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-400">Frenos / Motor:</span>
                                <span className="flex gap-1.5 items-center font-bold text-[10px]">
                                  <span className={ficha.sistemaFrenos.estadoGeneral === EstadoItem.Malo ? 'text-rose-400' : 'text-slate-400'}>
                                    Frenos: {ficha.sistemaFrenos.estadoGeneral}
                                  </span>
                                  •
                                  <span className={ficha.motor.estadoGeneral === EstadoItem.Malo ? 'text-rose-400' : 'text-slate-400'}>
                                    Motor: {ficha.motor.estadoGeneral}
                                  </span>
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Sum Cost and actions */}
                          <div className="border-t border-slate-900 pt-3 flex justify-between items-center gap-2">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Presupuesto</span>
                              <strong className="text-sm text-slate-100 block font-black">
                                {new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", minimumFractionDigits: 0 }).format(fullTotal)}
                              </strong>
                            </div>

                            {/* Actions Buttons */}
                            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                id={`btn-card-dup-${ficha.id}`}
                                title="Duplicar / Nueva inspección"
                                onClick={(e) => handleDuplicateFicha(ficha, e)}
                                className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-900 rounded-lg transition-colors border border-transparent hover:border-slate-800"
                              >
                                <Copy size={14} />
                              </button>
                              <button
                                type="button"
                                id={`btn-card-del-${ficha.id}`}
                                title="Eliminar"
                                onClick={(e) => handleDeleteFicha(ficha.id, e)}
                                className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-900 rounded-lg transition-colors border border-transparent hover:border-slate-800"
                              >
                                <Trash2 size={14} />
                              </button>
                              <button
                                type="button"
                                id={`btn-card-edit-${ficha.id}`}
                                onClick={() => handleSelectFicha(ficha)}
                                className="inline-flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold py-1.5 px-3 rounded-lg border border-slate-800 transition-all"
                              >
                                {isCritical ? "Urgente" : "Editar"}
                                <ChevronRight size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (

              // VIEW SUBSTATE B: CREATION OR EDIT VIEW FOR AN ACTIVE SHEET
              <div className="space-y-6">
                
                {/* Fixed Top Controls Bar for Editing Sheet */}
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800/100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      id="btn-return-to-list"
                      onClick={() => {
                        setSelectedFicha(null);
                        setIsPrintPreview(false);
                      }}
                      className="p-2 bg-slate-900 hover:bg-slate-800 rounded-xl border border-slate-800 text-slate-300 hover:text-slate-100 transition-all flex items-center justify-center"
                    >
                      <Undo2 size={16} />
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-500">{selectedFicha.id}</span>
                        <span className="h-1 lg:h-1.5 w-1.5 rounded-full bg-slate-600" />
                        <span className="text-xs text-slate-400">Modificado: {new Date(selectedFicha.fechaModificacion).toLocaleDateString()}</span>
                      </div>
                      <h2 className="text-base font-black text-slate-100 uppercase tracking-tight">
                        {selectedFicha.vehiculo.marca || "Nuevo Vehículo"} {selectedFicha.vehiculo.modelo}
                        {selectedFicha.vehiculo.patenteMatricula ? ` (${selectedFicha.vehiculo.patenteMatricula})` : ""}
                      </h2>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:flex md:flex-wrap md:items-center gap-2 self-stretch sm:self-auto">
                    <button
                      type="button"
                      id="btn-detail-del"
                      onClick={() => handleDeleteFicha(selectedFicha.id)}
                      className="col-span-2 md:col-span-1 flex items-center justify-center p-2 bg-slate-900 hover:bg-rose-950 hover:text-rose-400 border border-slate-800 hover:border-rose-900 rounded-xl text-slate-400 transition-all font-semibold"
                      title="Eliminar esta ficha"
                    >
                      <Trash2 size={16} />
                      <span className="ml-2 md:hidden">Eliminar Ficha</span>
                    </button>
                    <button
                      type="button"
                      id="btn-detail-send-pdf"
                      disabled={isSendingEmail}
                      onClick={handleSendEmail}
                      className={`font-bold text-xs py-2.5 px-3 lg:px-4 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                        isSendingEmail 
                          ? "bg-slate-800 text-amber-500 border border-slate-705 cursor-not-allowed" 
                          : "bg-emerald-600 hover:bg-emerald-500 text-white"
                      }`}
                      title="Enviar toda la información detallada en PDF por correo"
                    >
                      {isSendingEmail ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
                      Enviar PDF
                    </button>
                    <button
                      type="button"
                      id="btn-detail-preview-print"
                      onClick={() => setIsPrintPreview(true)}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs py-2.5 px-3 lg:px-4 rounded-xl flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Printer size={15} />
                      Imprimir / PDF
                    </button>
                    <button
                      type="button"
                      id="btn-detail-save"
                      onClick={handleSaveFicha}
                      className="col-span-2 md:col-span-1 sm:flex-initial bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 shadow-md transition-all"
                    >
                      <Save size={15} />
                      Guardar Ficha
                    </button>
                  </div>
                </div>

                {/* Grid Structure: Right Tabs Side and Left form panels */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  
                  {/* Left panel: Sticky tabs navigator */}
                  <div className="lg:col-span-3 bg-slate-950 border border-slate-800/100 p-2.5 rounded-2xl flex flex-row lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible lg:sticky lg:top-24 custom-scrollbar" style={{ WebkitOverflowScrolling: 'touch' }}>
                    <span className="hidden lg:block text-[10px] font-black uppercase text-slate-500 tracking-wider px-3 pb-2 mb-1 border-b border-slate-900 shrink-0">Secciones del Formulario</span>
                    
                    {[
                      { key: "client-veh", label: "Cliente & Vehículo", icon: User },
                      { key: "exterior", label: "Inspección Exterior", icon: Car },
                      { key: "systems-mecanicos", label: "Sistemas Mecánicos", icon: Shield },
                      { key: "repairs", label: "Trabajos Realizados", icon: Wrench },
                      { key: "budget", label: "Presupuesto & Costos", icon: DollarSign },
                      { key: "handover", label: "Entrega & Firmas", icon: CheckCircle }
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const isAct = activeTab === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          id={`tab-btn-${tab.key}`}
                          onClick={() => setActiveTab(tab.key as any)}
                          className={`w-auto shrink-0 lg:w-full flex items-center justify-center lg:justify-start gap-2 lg:gap-3 px-4 lg:px-3 py-3 lg:py-2.5 rounded-xl text-xs font-bold tracking-tight text-left transition-all ${
                            isAct
                              ? "bg-blue-600 text-white shadow-md shadow-blue-500/10 font-black"
                              : "text-slate-400 bg-slate-900/50 hover:bg-slate-900 hover:text-slate-200 lg:bg-transparent"
                          }`}
                        >
                          <Icon size={16} className="shrink-0" />
                          <span className="whitespace-nowrap">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Panel: Content Form based on current tab state */}
                  <div className="lg:col-span-9 bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
                    
                    {/* ===== TAB 1: CLIENTE Y VEHÍCULO ===== */}
                    {activeTab === "client-veh" && (
                      <div className="space-y-6">
                        
                        {/* 1. Datos del Cliente */}
                        <div className="space-y-4">
                          <h3 className="text-sm font-black uppercase text-slate-300 pb-2 border-b border-slate-900 flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-blue-500" />
                            1. Información del Propietario / Cliente
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Nombre Completo *</label>
                              <input
                                type="text"
                                id="inp-cli-name"
                                value={selectedFicha.cliente.nombreCompleto}
                                onChange={(e) => updateCliente({ nombreCompleto: e.target.value })}
                                placeholder="Ej: Pedro Gómez Henríquez"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">ID / DNI *</label>
                              <input
                                type="text"
                                id="inp-cli-rut"
                                value={selectedFicha.cliente.rutDni}
                                onChange={(e) => updateCliente({ rutDni: e.target.value })}
                                placeholder="Ej: 12.345.678-9"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Teléfono Móvil</label>
                              <input
                                type="text"
                                id="inp-cli-tel"
                                value={selectedFicha.cliente.telefono}
                                onChange={(e) => updateCliente({ telefono: e.target.value })}
                                placeholder="Ej: +56 9 8765 4321"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Correo Electrónico</label>
                              <input
                                type="email"
                                id="inp-cli-mail"
                                value={selectedFicha.cliente.correoElectronico}
                                onChange={(e) => updateCliente({ correoElectronico: e.target.value })}
                                placeholder="Ej: pgomez@correo.com"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className="text-xs font-bold text-slate-400 block mb-1">Dirección Residencial</label>
                              <input
                                type="text"
                                id="inp-cli-address"
                                value={selectedFicha.cliente.direccion}
                                onChange={(e) => updateCliente({ direccion: e.target.value })}
                                placeholder="Ciudad, Calle, Comuna"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Fecha de Ingreso de Taller *</label>
                              <input
                                type="date"
                                id="inp-cli-entry"
                                value={selectedFicha.cliente.fechaIngreso}
                                onChange={(e) => updateCliente({ fechaIngreso: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-mono"
                              />
                            </div>
                          </div>
                        </div>

                        {/* 2. Datos del Vehículo */}
                        <div className="space-y-4 pt-4 border-t border-slate-900">
                          <h3 className="text-sm font-black uppercase text-slate-300 pb-2 border-b border-slate-900 flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-blue-500" />
                            2. Identificación del Vehículo
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Marca *</label>
                              <input
                                type="text"
                                id="inp-veh-brand"
                                value={selectedFicha.vehiculo.marca}
                                onChange={(e) => updateVehiculo({ marca: e.target.value })}
                                placeholder="Ej: Toyota, Suzuki"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-bold uppercase"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Modelo *</label>
                              <input
                                type="text"
                                id="inp-veh-model"
                                value={selectedFicha.vehiculo.modelo}
                                onChange={(e) => updateVehiculo({ modelo: e.target.value })}
                                placeholder="Ej: Hilux, Sail"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-bold uppercase"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Versión / Motorización</label>
                              <input
                                type="text"
                                id="inp-veh-version"
                                value={selectedFicha.vehiculo.version}
                                onChange={(e) => updateVehiculo({ version: e.target.value })}
                                placeholder="Ej: 1.5 LT, 4X4 2.4 TD"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Año de Fabricación</label>
                              <input
                                type="number"
                                id="inp-veh-year"
                                value={selectedFicha.vehiculo.ano}
                                onChange={(e) => updateVehiculo({ ano: e.target.value })}
                                placeholder="Ej: 2021"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Color Exterior</label>
                              <input
                                type="text"
                                id="inp-veh-color"
                                value={selectedFicha.vehiculo.color}
                                onChange={(e) => updateVehiculo({ color: e.target.value })}
                                placeholder="Ej: Gris Grafito"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-blue-400 block mb-1">Patente / Matrícula *</label>
                              <input
                                type="text"
                                id="inp-veh-plate"
                                value={selectedFicha.vehiculo.patenteMatricula}
                                onChange={(e) => updateVehiculo({ patenteMatricula: e.target.value })}
                                placeholder="Ej: GP-RT-42"
                                className="w-full bg-slate-900 border border-blue-900 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800 text-blue-300 font-mono font-black uppercase text-center"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Chasis / VIN (17 dígitos)</label>
                              <input
                                type="text"
                                id="inp-veh-vin"
                                value={selectedFicha.vehiculo.vinChasis}
                                onChange={(e) => updateVehiculo({ vinChasis: e.target.value })}
                                placeholder="Ej: 1G1JC5SH5LF03..."
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-mono uppercase"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Número de Motor</label>
                              <input
                                type="text"
                                id="inp-veh-motor"
                                value={selectedFicha.vehiculo.numeroMotor}
                                onChange={(e) => updateVehiculo({ numeroMotor: e.target.value })}
                                placeholder="Ej: N15A39014"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Millas de Ingreso *</label>
                              <input
                                type="number"
                                id="inp-veh-km"
                                value={selectedFicha.vehiculo.kilometrajeActual}
                                onChange={(e) => updateVehiculo({ kilometrajeActual: e.target.value })}
                                placeholder="Ej: 48200"
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-mono font-bold"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Combustible</label>
                              <select
                                id="sel-veh-fuel"
                                value={selectedFicha.vehiculo.tipoCombustible}
                                onChange={(e) => updateVehiculo({ tipoCombustible: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-bold"
                              >
                                <option value="Gasolina">Gasolina</option>
                                <option value="Diésel">Diésel</option>
                                <option value="Híbrido">Híbrido</option>
                                <option value="Eléctrico">Eléctrico</option>
                                <option value="GLP / Gas">GLP / Gas Natural</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Transmisión</label>
                              <select
                                id="sel-veh-trans"
                                value={selectedFicha.vehiculo.transmision}
                                onChange={(e) => updateVehiculo({ transmision: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-bold"
                              >
                                <option value="Manual">Manual (Mecánica)</option>
                                <option value="Automática">Automática (AT)</option>
                                <option value="CVT">Transmisión CVT</option>
                                <option value="Doble Embrague">Doble Embrague (DCT)</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 block mb-1">Fecha de Última Mantención</label>
                              <input
                                type="date"
                                id="inp-veh-last-maint"
                                value={selectedFicha.vehiculo.fechaUltimaMantencion}
                                onChange={(e) => updateVehiculo({ fechaUltimaMantencion: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-mono"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Signatures Client Phase 1 */}
                        <div className="pt-4 border-t border-slate-950">
                          <Suspense fallback={<div className="p-4 text-center text-slate-500 text-sm">Cargando panel de firma...</div>}>
                            <SignaturePad 
                              label="Firma de Autorización del Cliente (Ingreso)" 
                              subLabel="El firmante aprueba el ingreso, inventario inicial y autoriza las pruebas de ruta necesarias." 
                              value={selectedFicha.cliente.firmaCliente} 
                              onChange={(uri) => updateCliente({ firmaCliente: uri })} 
                            />
                          </Suspense>
                        </div>

                      </div>
                    )}

                    {/* ===== TAB 2: INSPECCIÓN EXTERIOR PARTE DIAGRAMA ===== */}
                    {activeTab === "exterior" && (
                      <div className="space-y-4">
                        <div className="border-b border-slate-900 pb-3">
                          <h3 className="text-base font-black uppercase text-slate-300 flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-blue-500" />
                            3. Inspección General Externa de Carrocería
                          </h3>
                          <p className="text-xs text-slate-400 mt-1">
                            Haga clic en los paneles del blueprint interactivo para registrar desgastes, deformaciones, u óxidos. El estado de la pieza seleccionada se guardará automáticamente.
                          </p>
                        </div>

                        <Suspense fallback={<div className="p-8 text-center text-slate-500 text-sm">Cargando diagrama interactivo...</div>}>
                          <InspectionDiagram 
                            data={selectedFicha.inspeccionExterior} 
                            onChange={updateInspeccionExterior} 
                          />
                        </Suspense>
                      </div>
                    )}

                    {/* ===== TAB 3: TRABAJOS DE SISTEMAS MECÁNICOS (CHASIS, DIRECCION, FRENOS) ===== */}
                    {activeTab === "systems-mecanicos" && (
                      <div className="space-y-8">
                        <div>
                          <h3 className="text-base font-black uppercase text-slate-300 pb-2 border-b border-slate-900 flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-blue-500" />
                            4. Checklist Técnico Detallado de Seguridad
                          </h3>
                          <p className="text-xs text-slate-400 mt-1">
                            Seleccione el estado (Bueno, Regular, Malo) para cada elemento estructural observado debajo de la carrocería.
                          </p>
                        </div>

                        {/* 4.1 REVISIÓN DE CHASIS Y ESTRUCTURA */}
                        <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-2 gap-2">
                            <h4 className="text-sm font-black uppercase text-slate-300 flex items-center gap-1.5">
                              <Shield size={16} className="text-blue-400" />
                              Revisión de Chasis y Estructura
                            </h4>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-400 font-bold">Estado Sección:</span>
                              <select
                                value={selectedFicha.revisionChasis.estadoGeneral}
                                onChange={(e) => updateEstadoGeneralSeccion("revisionChasis", e.target.value as EstadoItem)}
                                className="bg-slate-800 text-xs border border-slate-700 rounded p-1"
                              >
                                <option value={EstadoItem.Bueno}>Bueno</option>
                                <option value={EstadoItem.Regular}>Regular</option>
                                <option value={EstadoItem.Malo}>Malo</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {ITEMS_CHASIS.map((item) => {
                              const itData = selectedFicha.revisionChasis[item.key as keyof typeof selectedFicha.revisionChasis] as DetalleInspeccion;
                              return (
                                <div key={item.key} className="flex flex-col p-2.5 bg-slate-950 border border-slate-800/80 rounded-xl space-y-2">
                                  <div className="flex justify-between items-center gap-2">
                                    <span className="text-[11px] font-bold text-slate-300">{item.label}</span>
                                    <div className="flex bg-slate-900 p-0.5 rounded border border-slate-800 shrink-0">
                                      {([EstadoItem.Bueno, EstadoItem.Regular, EstadoItem.Malo] as const).map((st) => (
                                        <button
                                          key={st}
                                          type="button"
                                          onClick={() => updateDetalleSeccion("revisionChasis", item.key, { status: st })}
                                          className={`text-[10px] px-2 py-0.5 rounded font-black ${
                                            itData.status === st
                                              ? st === EstadoItem.Malo
                                                ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                                : st === EstadoItem.Regular
                                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                                : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                              : "text-slate-500"
                                          }`}
                                        >
                                          {st.charAt(0)}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <input
                                    type="text"
                                    value={itData.observaciones}
                                    onChange={(e) => updateDetalleSeccion("revisionChasis", item.key, { observaciones: e.target.value })}
                                    placeholder="Observación específica..."
                                    className="w-full bg-slate-900 border border-slate-800/50 rounded py-1 px-2 text-[10px] focus:outline-none focus:border-blue-500 text-slate-300 placeholder-slate-600"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* 4.2 SUSPENSIÓN Y DIRECCIÓN */}
                        <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-2 gap-2">
                            <h4 className="text-sm font-black uppercase text-slate-300 flex items-center gap-1.5">
                              <Activity size={16} className="text-amber-400" />
                              Suspensión y Dirección
                            </h4>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-400 font-bold">Estado Sección:</span>
                              <select
                                value={selectedFicha.suspensionDireccion.estadoGeneral}
                                onChange={(e) => updateEstadoGeneralSeccion("suspensionDireccion", e.target.value as EstadoItem)}
                                className="bg-slate-800 text-xs border border-slate-700 rounded p-1"
                              >
                                <option value={EstadoItem.Bueno}>Bueno</option>
                                <option value={EstadoItem.Regular}>Regular</option>
                                <option value={EstadoItem.Malo}>Malo</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {ITEMS_SUSPENSION_DIRECCION.map((item) => {
                              const itData = selectedFicha.suspensionDireccion[item.key as keyof typeof selectedFicha.suspensionDireccion] as DetalleInspeccion;
                              return (
                                <div key={item.key} className="flex flex-col p-2.5 bg-slate-950 border border-slate-800/80 rounded-xl space-y-2">
                                  <div className="flex justify-between items-center gap-2">
                                    <span className="text-[11px] font-bold text-slate-300">{item.label}</span>
                                    <div className="flex bg-slate-900 p-0.5 rounded border border-slate-800 shrink-0">
                                      {([EstadoItem.Bueno, EstadoItem.Regular, EstadoItem.Malo] as const).map((st) => (
                                        <button
                                          key={st}
                                          type="button"
                                          onClick={() => updateDetalleSeccion("suspensionDireccion", item.key, { status: st })}
                                          className={`text-[10px] px-2 py-0.5 rounded font-black ${
                                            itData.status === st
                                              ? st === EstadoItem.Malo
                                                ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                                : st === EstadoItem.Regular
                                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                                : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                              : "text-slate-500"
                                          }`}
                                        >
                                          {st.charAt(0)}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <input
                                    type="text"
                                    value={itData.observaciones}
                                    onChange={(e) => updateDetalleSeccion("suspensionDireccion", item.key, { observaciones: e.target.value })}
                                    placeholder="Observación específica..."
                                    className="w-full bg-slate-900 border border-slate-800/50 rounded py-1 px-2 text-[10px] focus:outline-none focus:border-blue-500 text-slate-300 placeholder-slate-600"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* 4.3 SISTEMA DE FRENOS */}
                        <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-2 gap-2">
                            <h4 className="text-sm font-black uppercase text-slate-300 flex items-center gap-1.5">
                              <Wrench size={16} className="text-red-400" />
                              Sistema de Frenos
                            </h4>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-400 font-bold">Estado Sección:</span>
                              <select
                                value={selectedFicha.sistemaFrenos.estadoGeneral}
                                onChange={(e) => updateEstadoGeneralSeccion("sistemaFrenos", e.target.value as EstadoItem)}
                                className="bg-slate-800 text-xs border border-slate-700 rounded p-1"
                              >
                                <option value={EstadoItem.Bueno}>Bueno</option>
                                <option value={EstadoItem.Regular}>Regular</option>
                                <option value={EstadoItem.Malo}>Malo</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {ITEMS_FRENOS.map((item) => {
                              const itData = selectedFicha.sistemaFrenos[item.key as keyof typeof selectedFicha.sistemaFrenos] as DetalleInspeccion;
                              return (
                                <div key={item.key} className="flex flex-col p-2.5 bg-slate-950 border border-slate-800/80 rounded-xl space-y-2">
                                  <div className="flex justify-between items-center gap-2">
                                    <span className="text-[11px] font-bold text-slate-300">{item.label}</span>
                                    <div className="flex bg-slate-900 p-0.5 rounded border border-slate-800 shrink-0">
                                      {([EstadoItem.Bueno, EstadoItem.Regular, EstadoItem.Malo] as const).map((st) => (
                                        <button
                                          key={st}
                                          type="button"
                                          onClick={() => updateDetalleSeccion("sistemaFrenos", item.key, { status: st })}
                                          className={`text-[10px] px-2 py-0.5 rounded font-black ${
                                            itData.status === st
                                              ? st === EstadoItem.Malo
                                                ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                                : st === EstadoItem.Regular
                                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                                : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                              : "text-slate-500"
                                          }`}
                                        >
                                          {st.charAt(0)}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <input
                                    type="text"
                                    value={itData.observaciones}
                                    onChange={(e) => updateDetalleSeccion("sistemaFrenos", item.key, { observaciones: e.target.value })}
                                    placeholder="Observación específica..."
                                    className="w-full bg-slate-900 border border-slate-800/50 rounded py-1 px-2 text-[10px] focus:outline-none focus:border-blue-500 text-slate-300 placeholder-slate-600"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>

                      </div>
                    )}

                    {/* ===== TAB 4: MOTOR & TRANSMISIÓN ===== */}
                    {activeTab === "systems-mecanicos" && (
                      <div className="space-y-8 pt-6 border-t border-slate-900">
                        
                        {/* 4.4 MOTOR */}
                        <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-2 gap-2">
                            <h4 className="text-sm font-black uppercase text-slate-300 flex items-center gap-1.5">
                              <Activity size={16} className="text-blue-400" />
                              Bloque Motor e Inyección
                            </h4>
                            <div className="flex items-center gap-3">
                              <label className="inline-flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={selectedFicha.motor.cambioAceiteRequerido}
                                  onChange={(e) => updateDetalleSeccion("motor", "cambioAceiteRequerido", { status: selectedFicha.motor.nivelAceite.status, observaciones: "" } as any)}
                                  className="w-4 h-4 rounded border-slate-800 bg-slate-950 text-blue-600 focus:ring-0 focus:ring-offset-0"
                                  style={{ contentVisibility: "auto" }}
                                />
                                <span className="font-bold text-blue-400">¿Cambio aceite requerido?</span>
                              </label>

                              <select
                                value={selectedFicha.motor.estadoGeneral}
                                onChange={(e) => updateEstadoGeneralSeccion("motor", e.target.value as EstadoItem)}
                                className="bg-slate-800 text-xs border border-slate-700 rounded p-1"
                              >
                                <option value={EstadoItem.Bueno}>Bueno</option>
                                <option value={EstadoItem.Regular}>Regular</option>
                                <option value={EstadoItem.Malo}>Malo</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {ITEMS_MOTOR.map((item) => {
                              const itData = selectedFicha.motor[item.key as keyof typeof selectedFicha.motor] as DetalleInspeccion;
                              return (
                                <div key={item.key} className="flex flex-col p-2.5 bg-slate-950 border border-slate-800/80 rounded-xl space-y-2">
                                  <div className="flex justify-between items-center gap-2">
                                    <span className="text-[11px] font-bold text-slate-300">{item.label}</span>
                                    <div className="flex bg-slate-900 p-0.5 rounded border border-slate-800 shrink-0">
                                      {([EstadoItem.Bueno, EstadoItem.Regular, EstadoItem.Malo] as const).map((st) => (
                                        <button
                                          key={st}
                                          type="button"
                                          onClick={() => updateDetalleSeccion("motor", item.key, { status: st })}
                                          className={`text-[10px] px-2 py-0.5 rounded font-black ${
                                            itData.status === st
                                              ? st === EstadoItem.Malo
                                                ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                                : st === EstadoItem.Regular
                                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                                : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                              : "text-slate-500"
                                          }`}
                                        >
                                          {st.charAt(0)}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <input
                                    type="text"
                                    value={itData.observaciones}
                                    onChange={(e) => updateDetalleSeccion("motor", item.key, { observaciones: e.target.value })}
                                    placeholder="Observación específica..."
                                    className="w-full bg-slate-900 border border-slate-800/50 rounded py-1 px-2 text-[10px] focus:outline-none focus:border-blue-500 text-slate-300 placeholder-slate-600"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* 4.5 TRANSMISIÓN */}
                        <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-2 gap-2">
                            <h4 className="text-sm font-black uppercase text-slate-300 flex items-center gap-1.5">
                              <Wrench size={16} className="text-emerald-400" />
                              Transmisión, Tracción y Diferenciales
                            </h4>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-400 font-bold">Estado Sección:</span>
                              <select
                                value={selectedFicha.transmision.estadoGeneral}
                                onChange={(e) => updateEstadoGeneralSeccion("transmision", e.target.value as EstadoItem)}
                                className="bg-slate-800 text-xs border border-slate-700 rounded p-1"
                              >
                                <option value={EstadoItem.Bueno}>Bueno</option>
                                <option value={EstadoItem.Regular}>Regular</option>
                                <option value={EstadoItem.Malo}>Malo</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {ITEMS_TRANSMISION.map((item) => {
                              const itData = selectedFicha.transmision[item.key as keyof typeof selectedFicha.transmision] as DetalleInspeccion;
                              return (
                                <div key={item.key} className="flex flex-col p-2.5 bg-slate-950 border border-slate-800/80 rounded-xl space-y-2">
                                  <div className="flex justify-between items-center gap-2">
                                    <span className="text-[11px] font-bold text-slate-300">{item.label}</span>
                                    <div className="flex bg-slate-900 p-0.5 rounded border border-slate-800 shrink-0">
                                      {([EstadoItem.Bueno, EstadoItem.Regular, EstadoItem.Malo] as const).map((st) => (
                                        <button
                                          key={st}
                                          type="button"
                                          onClick={() => updateDetalleSeccion("transmision", item.key, { status: st })}
                                          className={`text-[10px] px-2 py-0.5 rounded font-black ${
                                            itData.status === st
                                              ? st === EstadoItem.Malo
                                                ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                                : st === EstadoItem.Regular
                                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                                : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                              : "text-slate-500"
                                          }`}
                                        >
                                          {st.charAt(0)}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <input
                                    type="text"
                                    value={itData.observaciones}
                                    onChange={(e) => updateDetalleSeccion("transmision", item.key, { observaciones: e.target.value })}
                                    placeholder="Observación específica..."
                                    className="w-full bg-slate-900 border border-slate-800/50 rounded py-1 px-2 text-[10px] focus:outline-none focus:border-blue-500 text-slate-300 placeholder-slate-600"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>

                      </div>
                    )}

                    {/* ===== TAB 5: ELÉCTRICO & SERVICIOS REALIZADOS ===== */}
                    {activeTab === "repairs" && (
                      <div className="space-y-6">
                        
                        {/* 4.6 SISTEMA ELÉCTRICO */}
                        <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-2 gap-2">
                            <h4 className="text-sm font-black uppercase text-slate-300 flex items-center gap-1.5">
                              <Zap size={16} className="text-yellow-400" />
                              Sistema Eléctrico y Mediciones
                            </h4>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-400 font-bold">Estado Sección:</span>
                              <select
                                value={selectedFicha.sistemaElectrico.estadoGeneral}
                                onChange={(e) => updateEstadoGeneralSeccion("sistemaElectrico", e.target.value as EstadoItem)}
                                className="bg-slate-800 text-xs border border-slate-700 rounded p-1"
                              >
                                <option value={EstadoItem.Bueno}>Bueno</option>
                                <option value={EstadoItem.Regular}>Regular</option>
                                <option value={EstadoItem.Malo}>Malo</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {ITEMS_ELECTRICO.map((item) => {
                              const itData = selectedFicha.sistemaElectrico[item.key as keyof typeof selectedFicha.sistemaElectrico] as DetalleInspeccion;
                              return (
                                <div key={item.key} className="flex flex-col p-2.5 bg-slate-950 border border-slate-800/80 rounded-xl space-y-2">
                                  <div className="flex justify-between items-center gap-2">
                                    <span className="text-[11px] font-bold text-slate-300">{item.label}</span>
                                    <div className="flex bg-slate-900 p-0.5 rounded border border-slate-800 shrink-0">
                                      {([EstadoItem.Bueno, EstadoItem.Regular, EstadoItem.Malo] as const).map((st) => (
                                        <button
                                          key={st}
                                          type="button"
                                          onClick={() => updateDetalleSeccion("sistemaElectrico", item.key, { status: st })}
                                          className={`text-[10px] px-2 py-0.5 rounded font-black ${
                                            itData.status === st
                                              ? st === EstadoItem.Malo
                                                ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                                                : st === EstadoItem.Regular
                                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                                : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                              : "text-slate-500"
                                          }`}
                                        >
                                          {st.charAt(0)}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <input
                                    type="text"
                                    value={itData.observaciones}
                                    onChange={(e) => updateDetalleSeccion("sistemaElectrico", item.key, { observaciones: e.target.value })}
                                    placeholder="Observación específica..."
                                    className="w-full bg-slate-900 border border-slate-800/50 rounded py-1 px-2 text-[10px] focus:outline-none focus:border-blue-500 text-slate-300 placeholder-slate-600"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* MANTENCIONES REALIZADAS CHECKBOXES */}
                        <div className="bg-slate-900/50 p-5 rounded-2xl border border-slate-800 space-y-4 pt-4">
                          <h4 className="text-sm font-black uppercase text-slate-300 border-b border-slate-800 pb-2">
                            5. Mantenciones y Servicios Realizados (Marcar aprobados)
                          </h4>

                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                            {CHECKBOX_MANTENCIONES.map((task) => {
                              const isChecked = selectedFicha.mantencionesRealizadas.includes(task);
                              return (
                                <label
                                  key={task}
                                  className={`flex items-center gap-3 p-2 border rounded-xl text-xs font-bold cursor-pointer transition-all select-none ${
                                    isChecked
                                      ? "bg-slate-800 border-blue-500/30 text-blue-400 font-black"
                                      : "bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-900"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => toggleMantencionRealizada(task)}
                                    className="w-4 h-4 rounded border-slate-800 bg-slate-950 text-blue-600 focus:ring-0 focus:ring-offset-0 shrink-0"
                                  />
                                  <span>{task}</span>
                                </label>
                              );
                            })}
                          </div>

                          <div className="pt-2">
                            <label className="text-xs font-bold text-slate-400 block mb-1">Otro trabajo no especificado arriba:</label>
                            <input
                              type="text"
                              value={selectedFicha.otraMantencion}
                              id="inp-another-maint"
                              onChange={(e) => setSelectedFicha({ ...selectedFicha, otraMantencion: e.target.value })}
                              placeholder="Ej: Purga de líquido de frenos DOT 4 y rectificación menor de discos delanteros"
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200"
                            />
                          </div>
                        </div>

                      </div>
                    )}

                    {/* ===== TAB 6: PRESUPUESTO & COSTOS (SPARE PARTS + LABOR TABLES) ===== */}
                    {activeTab === "budget" && (
                      <div className="space-y-6">
                        
                        {/* 1. REPUESTOS UTILIZADOS TABLE */}
                        <div className="p-4 bg-slate-900/50 rounded-2xl border border-slate-800 space-y-4">
                          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                            <h4 className="text-sm font-black uppercase text-slate-300 flex items-center gap-1.5">
                              <DollarSign size={16} className="text-blue-400" />
                              Detalle de Repuestos y Refacciones Utilizadas
                            </h4>
                            <button
                              type="button"
                              id="btn-add-repuesto"
                              onClick={handleAddRepuesto}
                              className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-[10px] uppercase tracking-wider py-1.5 px-3 rounded-lg flex items-center gap-1 transition-all"
                            >
                              <Plus size={12} />
                              Añadir Repuesto
                            </button>
                          </div>

                          {selectedFicha.repuestos.length === 0 ? (
                            <p className="text-xs text-slate-500 italic p-4 text-center">No se han registrado repuestos utilizados aún. Añada uno para calcular el presupuesto.</p>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs space-y-1">
                                <thead>
                                  <tr className="text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-800">
                                    <th className="pb-2 font-bold p-1">Código</th>
                                    <th className="pb-2 font-bold p-2">Descripción del Repuesto</th>
                                    <th className="pb-2 font-bold p-2 text-right w-20">Cant</th>
                                    <th className="pb-2 font-bold p-2 text-right w-32">Precio Unit. (CLP)</th>
                                    <th className="pb-2 font-bold p-2 text-right w-32">Total</th>
                                    <th className="pb-2 font-bold p-2 text-center w-12"></th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {selectedFicha.repuestos.map((rep) => (
                                    <tr key={rep.id} className="border-b border-slate-800/50">
                                      <td className="p-1">
                                        <input
                                          type="text"
                                          value={rep.codigo}
                                          onChange={(e) => handleUpdateRepuesto(rep.id, { codigo: e.target.value })}
                                          placeholder="Ej: CHEV-012"
                                          className="bg-slate-950 border border-slate-850 p-1.5 rounded text-[11px] font-mono w-24 text-slate-200"
                                        />
                                      </td>
                                      <td className="p-2">
                                        <input
                                          type="text"
                                          value={rep.descripcion}
                                          onChange={(e) => handleUpdateRepuesto(rep.id, { descripcion: e.target.value })}
                                          placeholder="Ej: Filtro de Aceite Swift original"
                                          className="bg-slate-950 border border-slate-850 p-1.5 rounded text-xs w-full text-slate-200"
                                        />
                                      </td>
                                      <td className="p-2 text-right">
                                        <input
                                          type="number"
                                          value={rep.cantidad}
                                          onChange={(e) => handleUpdateRepuesto(rep.id, { cantidad: Math.max(1, parseInt(e.target.value) || 1) })}
                                          className="bg-slate-950 border border-slate-850 p-1.5 rounded text-xs text-right w-16 text-slate-200"
                                        />
                                      </td>
                                      <td className="p-2 text-right">
                                        <input
                                          type="number"
                                          value={rep.valorUnitario}
                                          onChange={(e) => handleUpdateRepuesto(rep.id, { valorUnitario: Math.max(0, parseInt(e.target.value) || 0) })}
                                          className="bg-slate-950 border border-slate-850 p-1.5 rounded text-xs text-right w-28 text-slate-200"
                                        />
                                      </td>
                                      <td className="p-2 text-right text-slate-300 font-semibold font-mono">
                                        {(rep.cantidad * rep.valorUnitario).toLocaleString()}
                                      </td>
                                      <td className="p-2 text-center">
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveRepuesto(rep.id)}
                                          className="text-slate-500 hover:text-rose-500 p-1"
                                        >
                                          <Trash2 size={14} />
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>

                        {/* 2. MANO DE OBRA TABLE */}
                        <div className="p-4 bg-slate-900/50 rounded-2xl border border-slate-800 space-y-4">
                          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                            <h4 className="text-sm font-black uppercase text-slate-300 flex items-center gap-1.5">
                              <Wrench size={16} className="text-amber-400" />
                              Mano de Obra y Servicios Técnicos
                            </h4>
                            <button
                              type="button"
                              id="btn-add-mano-obra"
                              onClick={handleAddManoObra}
                              className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-[10px] uppercase tracking-wider py-1.5 px-3 rounded-lg flex items-center gap-1 transition-all"
                            >
                              <Plus size={12} />
                              Añadir Labor
                            </button>
                          </div>

                          {selectedFicha.manoDeObra.length === 0 ? (
                            <p className="text-xs text-slate-500 italic p-4 text-center">No se han registrado cotizaciones de mano de obra aún. Añada una para estimar horas.</p>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs space-y-1">
                                <thead>
                                  <tr className="text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-800">
                                    <th className="pb-2 font-bold p-2">Descripción del Trabajo Especializado</th>
                                    <th className="pb-2 font-bold p-2 text-right w-24">Horas Empleadas</th>
                                    <th className="pb-2 font-bold p-2 text-right w-32">Valor por Hora (CLP)</th>
                                    <th className="pb-2 font-bold p-2 text-right w-32">Total</th>
                                    <th className="pb-2 font-bold p-2 text-center w-12"></th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {selectedFicha.manoDeObra.map((mo) => (
                                    <tr key={mo.id} className="border-b border-slate-800/50">
                                      <td className="p-2">
                                        <input
                                          type="text"
                                          value={mo.trabajoRealizado}
                                          onChange={(e) => handleUpdateManoObra(mo.id, { trabajoRealizado: e.target.value })}
                                          placeholder="Ej: Cambio de pastillas delanteras y rectificado"
                                          className="bg-slate-950 border border-slate-850 p-1.5 rounded text-xs w-full text-slate-200"
                                        />
                                      </td>
                                      <td className="p-2 text-right">
                                        <input
                                          type="number"
                                          step="0.1"
                                          value={mo.horasEmpleadas}
                                          onChange={(e) => handleUpdateManoObra(mo.id, { horasEmpleadas: Math.max(0.1, parseFloat(e.target.value) || 0.1) })}
                                          className="bg-slate-950 border border-slate-850 p-1.5 rounded text-xs text-right w-20 text-slate-200"
                                        />
                                      </td>
                                      <td className="p-2 text-right">
                                        <input
                                          type="number"
                                          value={mo.valorPorHora}
                                          onChange={(e) => handleUpdateManoObra(mo.id, { valorPorHora: Math.max(0, parseInt(e.target.value) || 0) })}
                                          className="bg-slate-950 border border-slate-850 p-1.5 rounded text-xs text-right w-28 text-slate-200"
                                        />
                                      </td>
                                      <td className="p-2 text-right text-slate-300 font-semibold font-mono">
                                        {(mo.horasEmpleadas * mo.valorPorHora).toLocaleString()}
                                      </td>
                                      <td className="p-2 text-center">
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveManoObra(mo.id)}
                                          className="text-slate-500 hover:text-rose-500 p-1"
                                        >
                                          <Trash2 size={14} />
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>

                        {/* 3. TECHNICAL NOTES AND SUMMARY CALCULATION */}
                        <div>
                          <label className="text-xs font-bold text-slate-400 block mb-1">Observaciones Generales del Técnico Responsable</label>
                          <textarea
                            value={selectedFicha.observacionesTecnico}
                            id="txt-budget-obs"
                            onChange={(e) => setSelectedFicha({ ...selectedFicha, observacionesTecnico: e.target.value })}
                            placeholder="Escriba recomendaciones comerciales, diagnósticos de fallas graves no cotizadas, o sugerencias para próximas visitas..."
                            className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700/80 rounded-xl p-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-300 min-h-[90px]"
                          />
                        </div>

                        {/* SUM TOTALS CARD */}
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-slate-50 text-slate-900 p-6 rounded-2xl gap-4">
                          <div>
                            <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">Valores Base</span>
                            <div className="flex flex-wrap gap-4 text-xs mt-1">
                              <span>Repuestos: <b className="text-slate-800">${totalRepuestos.toLocaleString()}</b></span>
                              <span>•</span>
                              <span>Mano de Obra: <b className="text-slate-800">${totalManoObra.toLocaleString()}</b></span>
                              <span>•</span>
                              <span>Subtotal Neto: <b className="text-slate-800">${subtotal.toLocaleString()}</b></span>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-500 uppercase shrink-0">IVA (%):</span>
                              <input
                                type="number"
                                value={selectedFicha.costos?.ivaPorcentaje ?? 19}
                                id="inp-iva-pc"
                                onChange={(e) => setSelectedFicha({
                                  ...selectedFicha,
                                  costos: { ...selectedFicha.costos, ivaPorcentaje: Math.max(0, parseInt(e.target.value) || 0) }
                                })}
                                className="bg-white border border-slate-300 rounded-lg p-1.5 w-14 text-center font-bold font-mono text-xs focus:ring-1 focus:ring-blue-500 text-slate-800"
                              />
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] font-black text-slate-400 uppercase block tracking-widest">Valor Final del Presupuesto</span>
                              <strong className="text-xl font-black text-blue-700 block tracking-tight">
                                {new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", minimumFractionDigits: 0 }).format(totalFinalValue)}
                              </strong>
                            </div>
                          </div>
                        </div>

                      </div>
                    )}

                    {/* ===== TAB 7: ENTREGA / CONFORMIDAD & DIGITAL SIGNATURE SIGNING ===== */}
                    {activeTab === "handover" && (
                      <div className="space-y-6">
                        
                        <div className="border-b border-slate-900 pb-3">
                          <h3 className="text-base font-black uppercase text-slate-300 flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-blue-500" />
                            6. Entrega y Cierre de Recepción Conforme
                          </h3>
                          <p className="text-xs text-slate-400 mt-1">
                            Indique las métricas finales al momento del retiro físico del vehículo. Registre las firmas de conformidad usando la pantalla táctil o el puntero.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                          <div>
                            <label className="text-xs font-bold text-slate-400 block mb-1">Fecha de Entrega Física</label>
                            <input
                              type="date"
                              id="inp-delivery-date"
                              value={selectedFicha.entrega.fechaEntrega}
                              onChange={(e) => updateEntrega({ fechaEntrega: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-mono"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-bold text-slate-400 block mb-1">Millas de Salida</label>
                            <input
                              type="number"
                              id="inp-delivery-km"
                              value={selectedFicha.entrega.kilometrajeSalida}
                              onChange={(e) => updateEntrega({ kilometrajeSalida: e.target.value })}
                              placeholder="Ej: 48210"
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-mono"
                            />
                          </div>
                          <div className="sm:col-span-2 md:col-span-1">
                            <label className="text-xs font-bold text-slate-400 block mb-1">Técnico / Mecánico Responsable</label>
                            <input
                              type="text"
                              id="inp-delivery-tech"
                              value={selectedFicha.entrega.nombreTecnicoResponsable}
                              onChange={(e) => updateEntrega({ nombreTecnicoResponsable: e.target.value })}
                              placeholder="Ej: Ing. Andrés Valdivia"
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-200 font-semibold"
                            />
                          </div>
                        </div>

                        {/* Signatures Columns */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-900">
                          <Suspense fallback={<div className="p-4 text-center text-slate-500 text-sm">Cargando panel de firma...</div>}>
                            <SignaturePad 
                              label="Firma del Técnico de Taller" 
                              subLabel="El mecánico firmante certifica la correcta ejecución del protocolo de mantención."
                              value={selectedFicha.entrega.firmaTecnico} 
                              onChange={(uri) => updateEntrega({ firmaTecnico: uri })} 
                            />
                          </Suspense>
                          <Suspense fallback={<div className="p-4 text-center text-slate-500 text-sm">Cargando panel de firma...</div>}>
                            <SignaturePad 
                              label="Firma de Conformidad del Cliente (Recepción)" 
                              subLabel="El propietario firma aceptando la entrega realizada y aprobando los costos finales."
                              value={selectedFicha.entrega.firmaConformidadCliente} 
                              onChange={(uri) => updateEntrega({ firmaConformidadCliente: uri })} 
                            />
                          </Suspense>
                        </div>

                      </div>
                    )}

                  </div>

                </div>

              </div>
            )}

          </main>

          {/* Core Footer */}
          <footer className="bg-slate-950 py-5 px-6 border-t border-slate-855 text-center text-xs text-slate-500 mt-auto">
            <p>SISTERM Recepción y Servicentro Pick Cars © {new Date().getFullYear()} • Certificado bajo normativas vigentes.</p>
          </footer>

        </div>
      )}

      {/* Hidden printable area for background PDF email generation */}
      <div style={{ position: "fixed", top: "0", left: "0", width: "800px", zIndex: -1000, opacity: 0, pointerEvents: "none" }} id="hidden-printable-parent">
        {selectedFicha && (
          <Suspense fallback={null}>
            <PrintSheet ficha={selectedFicha} id="printable-area-pdf" />
          </Suspense>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {fichaToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-xl font-bold text-slate-100 mb-2">¿Eliminar Ficha?</h3>
            <p className="text-slate-400 text-sm mb-6">
              Esta acción no se puede deshacer y eliminará permanentemente todos los registros asociados a esta inspección.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setFichaToDelete(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:text-slate-100 hover:bg-slate-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 transition-colors"
              >
                Eliminar Ficha
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
