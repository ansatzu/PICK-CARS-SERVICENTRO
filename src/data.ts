import { FichaInspeccion, EstadoItem } from "./types";

// Lists of child items corresponding exactly to pages 2, 3, and 4 of the PDF
export const ITEMS_CHASIS = [
  { key: "larguerosDelanteros", label: "Largueros Delanteros" },
  { key: "larguerosTraseros", label: "Largueros Traseros" },
  { key: "travesanos", label: "Travesaños" },
  { key: "subchasis", label: "Subchasis" },
  { key: "torreAmortiguadores", label: "Torre de Amortiguadores" },
  { key: "pisoVehiculo", label: "Piso del Vehículo" },
  { key: "bastidor", label: "Bastidor" },
  { key: "soportesEstructurales", label: "Soportes Estructurales" },
  { key: "evidenciaChoquesAnteriores", label: "Evidencia de Choques Anteriores" },
  { key: "corrosion", label: "Corrosión" },
  { key: "reparacionesPrevias", label: "Reparaciones Previas" }
];

export const ITEMS_SUSPENSION_DIRECCION = [
  { key: "amortiguadoresDelanteros", label: "Amortiguadores Delanteros" },
  { key: "amortiguadoresTraseros", label: "Amortiguadores Traseros" },
  { key: "resortes", label: "Resortes" },
  { key: "rotulas", label: "Rótulas" },
  { key: "terminalesDireccion", label: "Terminales de Dirección" },
  { key: "bujes", label: "Bujes" },
  { key: "barraEstabilizadora", label: "Barra Estabilizadora" },
  { key: "cremalleraDireccion", label: "Cremallera de Dirección" },
  { key: "alineacion", label: "Alineación" },
  { key: "balanceo", label: "Balanceo" }
];

export const ITEMS_FRENOS = [
  { key: "pastillasDelanteras", label: "Pastillas Delanteras" },
  { key: "pastillasTraseras", label: "Pastillas Traseras" },
  { key: "discosDelanteros", label: "Discos Delanteros" },
  { key: "discosTraseros", label: "Discos Traseros" },
  { key: "tambores", label: "Tambores" },
  { key: "liquidoFrenos", label: "Líquido de Frenos" },
  { key: "mangueras", label: "Mangueras" },
  { key: "abs", label: "Sistema ABS" }
];

export const ITEMS_MOTOR = [
  { key: "nivelAceite", label: "Nivel de Aceite" },
  { key: "filtroAceite", label: "Filtro de Aceite" },
  { key: "filtroAire", label: "Filtro de Aire" },
  { key: "filtroCombustible", label: "Filtro de Combustible" },
  { key: "correas", label: "Correas" },
  { key: "bateria", label: "Batería / Voltaje" },
  { key: "alternador", label: "Alternador" },
  { key: "radiador", label: "Radiador" },
  { key: "sistemaRefrigeracion", label: "Sistema de Refrigeración" },
  { key: "bombaAgua", label: "Bomba de Agua" },
  { key: "fugas", label: "Fugas detectadas" },
  { key: "escanerElectronico", label: "Escáner Electrónico OBD" }
];

export const ITEMS_TRANSMISION = [
  { key: "cajaCambios", label: "Caja de Cambios" },
  { key: "embrague", label: "Embrague" },
  { key: "convertidorTorque", label: "Convertidor de Torque" },
  { key: "diferencial", label: "Diferencial / Puentes" },
  { key: "semiejes", label: "Semiejes / Palieres" },
  { key: "juntasHomocineticas", label: "Juntas Homocinéticas" }
];

export const ITEMS_ELECTRICO = [
  { key: "luces", label: "Luces Principales" },
  { key: "intermitentes", label: "Intermitentes / Emergencia" },
  { key: "bocina", label: "Bocina" },
  { key: "bateria", label: "Bornes e Instalación Batería" },
  { key: "motorArranque", label: "Motor de Arranque" },
  { key: "fusibles", label: "Caja de Fusibles" },
  { key: "sensores", label: "Sensores Activos" },
  { key: "computadoraEcu", label: "Computadora ECU / Módulos" }
];

// 20 pre-configured checkbox items for 'MANTENCIONES REALIZADAS'
export const CHECKBOX_MANTENCIONES = [
  "Cambio de aceite",
  "Cambio de filtro de aceite",
  "Cambio de filtro de aire",
  "Cambio de filtro de combustible",
  "Cambio de bujías",
  "Cambio de batería",
  "Cambio de amortiguadores",
  "Cambio de discos de freno",
  "Cambio de pastillas de freno",
  "Cambio de neumáticos",
  "Alineación",
  "Balanceo",
  "Reparación de suspensión",
  "Reparación de dirección",
  "Reparación de motor",
  "Reparación eléctrica",
  "Reparación de transmisión",
  "Reparación de carrocería",
  "Pintura",
  "Escaneo computacional"
];

// Helper to create a deep, pristine blank form template
export const createBlankFicha = (): FichaInspeccion => {
  const blankDetail = () => ({ status: EstadoItem.Bueno, observaciones: "" });
  
  return {
    id: `FICHA-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
    cliente: {
      nombreCompleto: "",
      rutDni: "",
      telefono: "",
      correoElectronico: "",
      direccion: "",
      fechaIngreso: new Date().toISOString().slice(0, 10),
    },
    vehiculo: {
      marca: "",
      modelo: "",
      version: "",
      ano: new Date().getFullYear().toString(),
      color: "",
      patenteMatricula: "",
      vinChasis: "",
      numeroMotor: "",
      kilometrajeActual: "",
      tipoCombustible: "Gasolina",
      transmision: "Manual",
      fechaUltimaMantencion: "",
    },
    inspeccionExterior: {},
    revisionChasis: {
      larguerosDelanteros: blankDetail(),
      larguerosTraseros: blankDetail(),
      travesanos: blankDetail(),
      subchasis: blankDetail(),
      torreAmortiguadores: blankDetail(),
      pisoVehiculo: blankDetail(),
      bastidor: blankDetail(),
      soportesEstructurales: blankDetail(),
      evidenciaChoquesAnteriores: blankDetail(),
      corrosion: blankDetail(),
      reparacionesPrevias: blankDetail(),
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "",
    },
    suspensionDireccion: {
      amortiguadoresDelanteros: blankDetail(),
      amortiguadoresTraseros: blankDetail(),
      resortes: blankDetail(),
      rotulas: blankDetail(),
      terminalesDireccion: blankDetail(),
      bujes: blankDetail(),
      barraEstabilizadora: blankDetail(),
      cremalleraDireccion: blankDetail(),
      alineacion: blankDetail(),
      balanceo: blankDetail(),
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "",
    },
    sistemaFrenos: {
      pastillasDelanteras: blankDetail(),
      pastillasTraseras: blankDetail(),
      discosDelanteros: blankDetail(),
      discosTraseros: blankDetail(),
      tambores: blankDetail(),
      liquidoFrenos: blankDetail(),
      mangueras: blankDetail(),
      abs: blankDetail(),
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "",
    },
    motor: {
      nivelAceite: blankDetail(),
      cambioAceiteRequerido: false,
      filtroAceite: blankDetail(),
      filtroAire: blankDetail(),
      filtroCombustible: blankDetail(),
      correas: blankDetail(),
      bateria: blankDetail(),
      alternador: blankDetail(),
      radiador: blankDetail(),
      sistemaRefrigeracion: blankDetail(),
      bombaAgua: blankDetail(),
      fugas: blankDetail(),
      escanerElectronico: blankDetail(),
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "",
    },
    transmision: {
      cajaCambios: blankDetail(),
      embrague: blankDetail(),
      convertidorTorque: blankDetail(),
      diferencial: blankDetail(),
      semiejes: blankDetail(),
      juntasHomocineticas: blankDetail(),
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "",
    },
    sistemaElectrico: {
      luces: blankDetail(),
      intermitentes: blankDetail(),
      bocina: blankDetail(),
      bateria: blankDetail(),
      motorArranque: blankDetail(),
      fusibles: blankDetail(),
      sensores: blankDetail(),
      computadoraEcu: blankDetail(),
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "",
    },
    mantencionesRealizadas: [],
    otraMantencion: "",
    repuestos: [],
    manoDeObra: [],
    observacionesTecnico: "",
    costos: {
      ivaPorcentaje: 19,
    },
    entrega: {
      fechaEntrega: "",
      kilometrajeSalida: "",
      nombreTecnicoResponsable: "",
    },
    fechaModificacion: new Date().toISOString(),
  };
};

// Generates incredibly realistic pre-filled mock entries to demonstrate PDF & digital features
export const PRELOADED_MOCKS: FichaInspeccion[] = [
  {
    id: "FICHA-2026-003",
    cliente: {
      nombreCompleto: "Pedro Gómez Henríquez",
      rutDni: "14.398.201-K",
      telefono: "+56 9 8452 1199",
      correoElectronico: "pgomez.ing@gmail.com",
      direccion: "Av. Vitacura 4580, Las Condes, Santiago",
      fechaIngreso: "2026-06-15"
    },
    vehiculo: {
      marca: "Chevrolet",
      modelo: "Sail",
      version: "1.5 LT Smart",
      ano: "2021",
      color: "Gris Grafito",
      patenteMatricula: "PT-GL-84",
      vinChasis: "1G1JC5SH5LF03921A",
      numeroMotor: "N15A390142",
      kilometrajeActual: "48231",
      tipoCombustible: "Gasolina",
      transmision: "Manual",
      fechaUltimaMantencion: "2025-10-12"
    },
    inspeccionExterior: {
      parachoquesDelantero: {
        status: EstadoItem.Malo,
        daños: ["Rayones", "Golpes"],
        observaciones: "Soporte lateral izquierdo trizado, requiere fijación nueva."
      },
      puertaDelanteraIzquierda: {
        status: EstadoItem.Regular,
        daños: ["Rayones"],
        observaciones: "Rayón superficial horizontal de 15cm."
      },
      capo: {
        status: EstadoItem.Regular,
        daños: ["Golpes"],
        observaciones: "Micro-golpe por impacto de piedra en carretera."
      },
      vidrios: {
        status: EstadoItem.Bueno,
        daños: [],
        observaciones: "Parabrisas en perfecto estado sin fisuras."
      }
    },
    revisionChasis: {
      larguerosDelanteros: { status: EstadoItem.Bueno, observaciones: "Estructura alineada" },
      larguerosTraseros: { status: EstadoItem.Bueno, observaciones: "" },
      travesanos: { status: EstadoItem.Bueno, observaciones: "" },
      subchasis: { status: EstadoItem.Regular, observaciones: "Sutil desgaste en bujes de sujeción" },
      torreAmortiguadores: { status: EstadoItem.Bueno, observaciones: "" },
      pisoVehiculo: { status: EstadoItem.Bueno, observaciones: "Limpio de fango" },
      bastidor: { status: EstadoItem.Bueno, observaciones: "" },
      soportesEstructurales: { status: EstadoItem.Bueno, observaciones: "" },
      evidenciaChoquesAnteriores: { status: EstadoItem.Bueno, observaciones: "No se identifican soldaduras no de fábrica" },
      corrosion: { status: EstadoItem.Bueno, observaciones: "Tratamiento anticorrosión aún vigente" },
      reparacionesPrevias: { status: EstadoItem.Bueno, observaciones: "" },
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "Chasis en condiciones estructurales seguras."
    },
    suspensionDireccion: {
      amortiguadoresDelanteros: { status: EstadoItem.Malo, observaciones: "Fuga de aceite hidráulico en amortiguador delantero izquierdo." },
      amortiguadoresTraseros: { status: EstadoItem.Bueno, observaciones: "" },
      resortes: { status: EstadoItem.Bueno, observaciones: "" },
      rotulas: { status: EstadoItem.Bueno, observaciones: "" },
      terminalesDireccion: { status: EstadoItem.Regular, observaciones: "Guardapolvos agrietado" },
      bujes: { status: EstadoItem.Regular, observaciones: "Bujes de bandeja delantera desgastados" },
      barraEstabilizadora: { status: EstadoItem.Bueno, observaciones: "" },
      cremalleraDireccion: { status: EstadoItem.Bueno, observaciones: "" },
      alineacion: { status: EstadoItem.Malo, observaciones: "Desviación marcada a la derecha. Requiere alineación" },
      balanceo: { status: EstadoItem.Malo, observaciones: "Vibraciones sobre los 90 km/h." },
      estadoGeneral: EstadoItem.Regular,
      observacionesGenerales: "Es prioritario cambiar el juego de amortiguadores delanteros y realizar alineación completa."
    },
    sistemaFrenos: {
      pastillasDelanteras: { status: EstadoItem.Malo, observaciones: "Espesor inferior a 2mm. Cambio inmediato requerido." },
      pastillasTraseras: { status: EstadoItem.Bueno, observaciones: "Espesor cómodo (6.5mm)" },
      discosDelanteros: { status: EstadoItem.Regular, observaciones: "Ligera pestaña de desgaste, admisible por una rectificación." },
      discosTraseros: { status: EstadoItem.Bueno, observaciones: "" },
      tambores: { status: EstadoItem.Bueno, observaciones: "Buen estado físico" },
      liquidoFrenos: { status: EstadoItem.Malo, observaciones: "Alto porcentaje de humedad. Requiere purgado y cambio." },
      mangueras: { status: EstadoItem.Bueno, observaciones: "Sin fisuras" },
      abs: { status: EstadoItem.Bueno, observaciones: "Escáner sin códigos de error de frenos" },
      estadoGeneral: EstadoItem.Malo,
      observacionesGenerales: "Pastillas delanteras al límite de seguridad. Líquido requiere cambio higroscópico."
    },
    motor: {
      nivelAceite: { status: EstadoItem.Regular, observaciones: "Nivel de aceite en el mínimo." },
      cambioAceiteRequerido: true,
      filtroAceite: { status: EstadoItem.Regular, observaciones: "Vencido por kilometraje" },
      filtroAire: { status: EstadoItem.Malo, observaciones: "Colmatado con exceso de hollín y polvo." },
      filtroCombustible: { status: EstadoItem.Regular, observaciones: "Requiere reemplazo preventivo." },
      correas: { status: EstadoItem.Bueno, observaciones: "Tensión ideal de correa auxiliar" },
      bateria: { status: EstadoItem.Bueno, observaciones: "Voltaje en bornes 12.6V en reposo, 14.1V cargando" },
      alternador: { status: EstadoItem.Bueno, observaciones: "" },
      radiador: { status: EstadoItem.Bueno, observaciones: "" },
      sistemaRefrigeracion: { status: EstadoItem.Bueno, observaciones: "Concentración anticongelante adecuada (50%)" },
      bombaAgua: { status: EstadoItem.Bueno, observaciones: "" },
      fugas: { status: EstadoItem.Bueno, observaciones: "Cárter seco y limpio" },
      escanerElectronico: { status: EstadoItem.Bueno, observaciones: "OBD II sin fallas activas de inyección" },
      estadoGeneral: EstadoItem.Regular,
      observacionesGenerales: "Requiere mantención periódica estándar (afinamiento mayor con filtros y aceite)."
    },
    transmision: {
      cajaCambios: { status: EstadoItem.Bueno, observaciones: "Nivel de valvulina correcto." },
      embrague: { status: EstadoItem.Bueno, observaciones: "Punto de acoplamiento a media altura" },
      convertidorTorque: { status: EstadoItem.Bueno, observaciones: "N/A" },
      diferencial: { status: EstadoItem.Bueno, observaciones: "" },
      semiejes: { status: EstadoItem.Bueno, observaciones: "" },
      juntasHomocineticas: { status: EstadoItem.Bueno, observaciones: "Fuelles sanos" },
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "Transmisión mecánica manual operando con normalidad."
    },
    sistemaElectrico: {
      luces: { status: EstadoItem.Bueno, observaciones: "Luces bajas y altas calibradas." },
      intermitentes: { status: EstadoItem.Bueno, observaciones: "" },
      bocina: { status: EstadoItem.Bueno, observaciones: "" },
      bateria: { status: EstadoItem.Bueno, observaciones: "" },
      motorArranque: { status: EstadoItem.Bueno, observaciones: "Partida en frío instantánea" },
      fusibles: { status: EstadoItem.Bueno, observaciones: "" },
      sensores: { status: EstadoItem.Bueno, observaciones: "" },
      computadoraEcu: { status: EstadoItem.Bueno, observaciones: "" },
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "Sistema eléctrico estable."
    },
    mantencionesRealizadas: [
      "Cambio de aceite",
      "Cambio de filtro de aceite",
      "Cambio de filtro de aire",
      "Cambio de pastillas de freno",
      "Alineación",
      "Balanceo"
    ],
    otraMantencion: "Purga de líquido de frenos DOT 4 y rectificación menor de discos delanteros.",
    repuestos: [
      { id: "R-1", codigo: "CHEV-0422", descripcion: "Pastillas Delanteras Chevrolet Sail original", cantidad: 1, valorUnitario: 38900 },
      { id: "R-2", codigo: "OIL-5W30-4L", descripcion: "Aceite Sintético Castrol Edge 5W30 4 litros", cantidad: 1, valorUnitario: 42000 },
      { id: "R-3", codigo: "FIL-OIL-02", descripcion: "Filtro de Aceite OEM General Motors", cantidad: 1, valorUnitario: 8900 },
      { id: "R-4", codigo: "FIL-AIR-03", descripcion: "Filtro de Aire Alto Flujo Sail", cantidad: 1, valorUnitario: 12500 },
      { id: "R-5", codigo: "LIQ-DOT4-1L", descripcion: "Líquido de Frenos Bosch DOT4 1L", cantidad: 1, valorUnitario: 11000 }
    ],
    manoDeObra: [
      { id: "M-1", trabajoRealizado: "Mano de Obra afinamiento motor y reemplazo filtros", horasEmpleadas: 2, valorPorHora: 22000 },
      { id: "M-2", trabajoRealizado: "Cambio de pastillas delanteras y purgado de líquido de freno", horasEmpleadas: 1.5, valorPorHora: 22000 },
      { id: "M-3", trabajoRealizado: "Alineamiento y balanceo computacional en banco 4D", horasEmpleadas: 1.2, valorPorHora: 25000 }
    ],
    observacionesTecnico: "Se le recomienda al dueño agendar un cambio de amortiguadores delanteros para el próximo mes. El vehículo quedó frenando de manera excelente y firme. Se configuraron kilometrajes para las próximas mantenciones preventivas.",
    costos: {
      ivaPorcentaje: 19
    },
    entrega: {
      fechaEntrega: "2026-06-17",
      kilometrajeSalida: "48235",
      nombreTecnicoResponsable: "Andrés Valdivia Pérez",
    },
    fechaModificacion: "2026-06-18T10:15:00-07:00"
  },
  {
    id: "FICHA-2026-004",
    cliente: {
      nombreCompleto: "Felipe Carrasco Muñoz",
      rutDni: "17.402.115-3",
      telefono: "+56 9 7711 0204",
      correoElectronico: "fcarrasco@transporte-patagonia.cl",
      direccion: "Camino Melipilla KM 15, Padre Hurtado, Santiago",
      fechaIngreso: "2026-06-18"
    },
    vehiculo: {
      marca: "Toyota",
      modelo: "Hilux",
      version: "2.4 TD DX Double Cab 4x4",
      ano: "2024",
      color: "Blanco Mineral",
      patenteMatricula: "WR-SH-91",
      vinChasis: "MR0HA3DG0R1029412",
      numeroMotor: "2GD-FTV-8319",
      kilometrajeActual: "24103",
      tipoCombustible: "Diésel",
      transmision: "Manual",
      fechaUltimaMantencion: "2026-01-10"
    },
    inspeccionExterior: {
      puertaTraseraDerecha: {
        status: EstadoItem.Regular,
        daños: ["Abolladuras"],
        observaciones: "Pequeño hundimiento por roce en faena, sin daño de pintura."
      },
      llantas: {
        status: EstadoItem.Bueno,
        daños: [],
        observaciones: "Llantas de acero estándar sin deformaciones."
      },
      neumaticos: {
        status: EstadoItem.Bueno,
        daños: [],
        observaciones: "Desgaste uniforme, profundidad de banda de rodado en 8mm."
      }
    },
    revisionChasis: {
      larguerosDelanteros: { status: EstadoItem.Bueno, observaciones: "" },
      larguerosTraseros: { status: EstadoItem.Bueno, observaciones: "" },
      travesanos: { status: EstadoItem.Bueno, observaciones: "" },
      subchasis: { status: EstadoItem.Bueno, observaciones: "" },
      torreAmortiguadores: { status: EstadoItem.Bueno, observaciones: "Perfectas soldaduras de refuerzo" },
      pisoVehiculo: { status: EstadoItem.Bueno, observaciones: "Cubre bajos metálico robusto instalado" },
      bastidor: { status: EstadoItem.Bueno, observaciones: "" },
      soportesEstructurales: { status: EstadoItem.Bueno, observaciones: "" },
      evidenciaChoquesAnteriores: { status: EstadoItem.Bueno, observaciones: "Sin vestigios de siniestralidad" },
      corrosion: { status: EstadoItem.Bueno, observaciones: "" },
      reparacionesPrevias: { status: EstadoItem.Bueno, observaciones: "" },
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "Estructura impecable, apta para faenas pesadas."
    },
    suspensionDireccion: {
      amortiguadoresDelanteros: { status: EstadoItem.Bueno, observaciones: "" },
      amortiguadoresTraseros: { status: EstadoItem.Bueno, observaciones: "Absorbentes traseros secos, buen rebote" },
      resortes: { status: EstadoItem.Bueno, observaciones: "Paquete de ballestas y elásticos alineado" },
      rotulas: { status: EstadoItem.Bueno, observaciones: "" },
      terminalesDireccion: { status: EstadoItem.Bueno, observaciones: "" },
      bujes: { status: EstadoItem.Bueno, observaciones: "" },
      barraEstabilizadora: { status: EstadoItem.Bueno, observaciones: "" },
      cremalleraDireccion: { status: EstadoItem.Bueno, observaciones: "" },
      alineacion: { status: EstadoItem.Bueno, observaciones: "" },
      balanceo: { status: EstadoItem.Bueno, observaciones: "Balanceo correcto de las 4 ruedas" },
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "Tren delantero y dirección robustos, operando de manera ejemplar."
    },
    sistemaFrenos: {
      pastillasDelanteras: { status: EstadoItem.Bueno, observaciones: "Pastillas en 70% de vida útil." },
      pastillasTraseras: { status: EstadoItem.Bueno, observaciones: "Zapatas traseras en buen estado" },
      discosDelanteros: { status: EstadoItem.Bueno, observaciones: "Superficie pulida sin surcos" },
      discosTraseros: { status: EstadoItem.Bueno, observaciones: "" },
      tambores: { status: EstadoItem.Bueno, observaciones: "" },
      liquidoFrenos: { status: EstadoItem.Bueno, observaciones: "Nivel óptimo, calidad del fluido en verde (<1.5% humedad)" },
      mangueras: { status: EstadoItem.Bueno, observaciones: "" },
      abs: { status: EstadoItem.Bueno, observaciones: "" },
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "Frenos sin observaciones, alta capacidad de frenado en terreno adverso."
    },
    motor: {
      nivelAceite: { status: EstadoItem.Bueno, observaciones: "Nivel máximo de aceite diésel sintético." },
      cambioAceiteRequerido: false,
      filtroAceite: { status: EstadoItem.Bueno, observaciones: "Reemplazado recientemente" },
      filtroAire: { status: EstadoItem.Bueno, observaciones: "Limpiado" },
      filtroCombustible: { status: EstadoItem.Bueno, observaciones: "Limpio de sedimentos" },
      correas: { status: EstadoItem.Bueno, observaciones: "" },
      bateria: { status: EstadoItem.Bueno, observaciones: "12.8V reposo, prueba de carga correcta" },
      alternador: { status: EstadoItem.Bueno, observaciones: "" },
      radiador: { status: EstadoItem.Bueno, observaciones: "" },
      sistemaRefrigeracion: { status: EstadoItem.Bueno, observaciones: "" },
      bombaAgua: { status: EstadoItem.Bueno, observaciones: "" },
      fugas: { status: EstadoItem.Bueno, observaciones: "Motor hermético" },
      escanerElectronico: { status: EstadoItem.Bueno, observaciones: "Sin códigos de falla guardados u OBD-II activos" },
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "Bloque motor 2.4 turbodiésel funcionando con el torque nominal del fabricante."
    },
    transmision: {
      cajaCambios: { status: EstadoItem.Bueno, observaciones: "Transmisión manual de 6 velocidades con engranes suaves." },
      embrague: { status: EstadoItem.Bueno, observaciones: "" },
      convertidorTorque: { status: EstadoItem.Bueno, observaciones: "N/A" },
      diferencial: { status: EstadoItem.Bueno, observaciones: "Cajas de diferencial delantero y trasero estancas." },
      semiejes: { status: EstadoItem.Bueno, observaciones: "" },
      juntasHomocineticas: { status: EstadoItem.Bueno, observaciones: "Fuelle sin fisuras" },
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "Selector de tracción 4H y 4L operando e ingresando correctamente."
    },
    sistemaElectrico: {
      luces: { status: EstadoItem.Bueno, observaciones: "" },
      intermitentes: { status: EstadoItem.Bueno, observaciones: "" },
      bocina: { status: EstadoItem.Bueno, observaciones: "" },
      bateria: { status: EstadoItem.Bueno, observaciones: "" },
      motorArranque: { status: EstadoItem.Bueno, observaciones: "" },
      fusibles: { status: EstadoItem.Bueno, observaciones: "" },
      sensores: { status: EstadoItem.Bueno, observaciones: "" },
      computadoraEcu: { status: EstadoItem.Bueno, observaciones: "" },
      estadoGeneral: EstadoItem.Bueno,
      observacionesGenerales: "Sistema eléctrico operativo."
    },
    mantencionesRealizadas: [
      "Escaneo computacional"
    ],
    otraMantencion: "Inspección exhaustiva de chasis, diferenciales y engrase de cardán por solicitud de faena minera.",
    repuestos: [],
    manoDeObra: [
      { id: "M-1", trabajoRealizado: "Mano de Obra Inspección técnica faena y lubricación cardanes", horasEmpleadas: 2.5, valorPorHora: 25000 }
    ],
    observacionesTecnico: "Se entrega certificado de aprobación estructural para faena minera. Todos los componentes mecánicos, sellos de cardán y caja de transferencia están impecables. Se engrasaron las crucetas de cardán.",
    costos: {
      ivaPorcentaje: 19
    },
    entrega: {
      fechaEntrega: "2026-06-18",
      kilometrajeSalida: "24105",
      nombreTecnicoResponsable: "Andrés Valdivia Pérez",
    },
    fechaModificacion: "2026-06-18T15:05:00-07:00"
  }
];
