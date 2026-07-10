export enum EstadoItem {
  Bueno = "Bueno",
  Regular = "Regular",
  Malo = "Malo"
}

export interface DetalleInspeccion {
  status: EstadoItem;
  observaciones: string;
}

export type DañoExterior = "Rayones" | "Golpes" | "Abolladuras" | "Pintura dañada" | "Óxido" | "Fisuras";

export interface InspeccionExterior {
  status: EstadoItem;
  daños: DañoExterior[];
  observaciones: string;
}

export interface DatosCliente {
  nombreCompleto: string;
  rutDni: string;
  telefono: string;
  correoElectronico: string;
  direccion: string;
  fechaIngreso: string;
  firmaCliente?: string; // Base64 signature image
}

export interface DatosVehiculo {
  marca: string;
  modelo: string;
  version: string;
  ano: string;
  color: string;
  patenteMatricula: string;
  vinChasis: string;
  numeroMotor: string;
  kilometrajeActual: string;
  tipoCombustible: string;
  transmision: string;
  fechaUltimaMantencion: string;
}

export interface RepuestoUtilizado {
  id: string;
  codigo: string;
  descripcion: string;
  cantidad: number;
  valorUnitario: number;
}

export interface ManoDeObra {
  id: string;
  trabajoRealizado: string;
  horasEmpleadas: number;
  valorPorHora: number;
}

export interface EntregaVehiculo {
  fechaEntrega: string;
  kilometrajeSalida: string;
  nombreTecnicoResponsable: string;
  firmaTecnico?: string; // Base64 signature image
  firmaConformidadCliente?: string; // Base64 signature image
}

export interface FichaInspeccion {
  id: string;
  cliente: DatosCliente;
  vehiculo: DatosVehiculo;
  
  // Inspección Exterior
  inspeccionExterior: {
    [key: string]: InspeccionExterior;
  };

  // Secciones Estructurales y Mecánicas
  revisionChasis: {
    larguerosDelanteros: DetalleInspeccion;
    larguerosTraseros: DetalleInspeccion;
    travesanos: DetalleInspeccion;
    subchasis: DetalleInspeccion;
    torreAmortiguadores: DetalleInspeccion;
    pisoVehiculo: DetalleInspeccion;
    bastidor: DetalleInspeccion;
    soportesEstructurales: DetalleInspeccion;
    evidenciaChoquesAnteriores: DetalleInspeccion;
    corrosion: DetalleInspeccion;
    reparacionesPrevias: DetalleInspeccion;
    estadoGeneral: EstadoItem;
    observacionesGenerales: string;
  };

  suspensionDireccion: {
    amortiguadoresDelanteros: DetalleInspeccion;
    amortiguadoresTraseros: DetalleInspeccion;
    resortes: DetalleInspeccion;
    rotulas: DetalleInspeccion;
    terminalesDireccion: DetalleInspeccion;
    bujes: DetalleInspeccion;
    barraEstabilizadora: DetalleInspeccion;
    cremalleraDireccion: DetalleInspeccion;
    alineacion: DetalleInspeccion;
    balanceo: DetalleInspeccion;
    estadoGeneral: EstadoItem;
    observacionesGenerales: string;
  };

  sistemaFrenos: {
    pastillasDelanteras: DetalleInspeccion;
    pastillasTraseras: DetalleInspeccion;
    discosDelanteros: DetalleInspeccion;
    discosTraseros: DetalleInspeccion;
    tambores: DetalleInspeccion;
    liquidoFrenos: DetalleInspeccion;
    mangueras: DetalleInspeccion;
    abs: DetalleInspeccion;
    estadoGeneral: EstadoItem;
    observacionesGenerales: string;
  };

  motor: {
    nivelAceite: DetalleInspeccion;
    cambioAceiteRequerido: boolean;
    filtroAceite: DetalleInspeccion;
    filtroAire: DetalleInspeccion;
    filtroCombustible: DetalleInspeccion;
    correas: DetalleInspeccion;
    bateria: DetalleInspeccion;
    alternador: DetalleInspeccion;
    radiador: DetalleInspeccion;
    sistemaRefrigeracion: DetalleInspeccion;
    bombaAgua: DetalleInspeccion;
    fugas: DetalleInspeccion;
    escanerElectronico: DetalleInspeccion;
    estadoGeneral: EstadoItem;
    observacionesGenerales: string;
  };

  transmision: {
    cajaCambios: DetalleInspeccion;
    embrague: DetalleInspeccion;
    convertidorTorque: DetalleInspeccion;
    diferencial: DetalleInspeccion;
    semiejes: DetalleInspeccion;
    juntasHomocineticas: DetalleInspeccion;
    estadoGeneral: EstadoItem;
    observacionesGenerales: string;
  };

  sistemaElectrico: {
    luces: DetalleInspeccion;
    intermitentes: DetalleInspeccion;
    bocina: DetalleInspeccion;
    bateria: DetalleInspeccion;
    motorArranque: DetalleInspeccion;
    fusibles: DetalleInspeccion;
    sensores: DetalleInspeccion;
    computadoraEcu: DetalleInspeccion;
    estadoGeneral: EstadoItem;
    observacionesGenerales: string;
  };

  // Mantenciones Realizadas
  mantencionesRealizadas: string[]; // List of checklist items selected
  otraMantencion: string;

  // Repuestos y Mano de Obra
  repuestos: RepuestoUtilizado[];
  manoDeObra: ManoDeObra[];
  
  // Observaciones del Técnico
  observacionesTecnico: string;

  // Costos
  costos: {
    ivaPorcentaje: number; // Default 19%
  };

  // Entrega
  entrega: EntregaVehiculo;

  // Metadata
  fechaModificacion: string;
}
