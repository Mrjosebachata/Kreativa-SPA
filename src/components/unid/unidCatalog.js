export const UNID_CAREERS = [
  'Licenciatura en Administración de Empresas (Ejecutivo)',
  'Licenciatura en Administración Empresarial',
  'Licenciatura en Administración de Empresas Turísticas',
  'Licenciatura en Ciencias y Técnicas de la Comunicación',
  'Licenciatura en Diseño Gráfico Digital',
  'Licenciatura en Mercadotecnia Estratégica',
  'Licenciatura en Ingeniería de Software y Sistemas Computacionales',
  'Maestría en Administración de Negocios',
  'Maestría en Mercadotecnia y Medios Digitales',
  'Licenciatura en Contabilidad y Finanzas',
  'Licenciatura en Contabilidad Financiera (Ejecutivo)',
  'Licenciatura en Administración y Dirección Empresarial',
  'Licenciatura en Arquitectura',
  'Licenciatura en Recreación y Deporte',
  'Licenciatura en Derecho y Ciencias Jurídicas',
  'Licenciatura en Derecho (Ejecutivo)',
  'Licenciatura en Educación y Tecnologías para el Aprendizaje (Ejecutivo)',
  'Maestría en Educación',
  'Maestría en Derecho Constitucional y Amparo',
];

export const UNID_QUARTERS = Array.from({ length: 9 }, (_, index) => index + 1);

export const UNID_LEVELS = ['Licenciatura', 'Maestría'];

export const UNID_ACADEMIC_LEVELS = UNID_QUARTERS.map(String);

export const UNID_MASTERS_LABEL = 'Maestría';

export const formatCareerName = (career = '') => career.replace(/^Licenciatura en\s+/i, '').replace(/^Maestría en\s+/i, '');
