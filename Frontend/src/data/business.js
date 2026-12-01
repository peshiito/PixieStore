// Datos del negocio que aparecen en las páginas legales y de ayuda.
// Los valores entre corchetes son PENDIENTES: los completa Ezequiel (se muestran resaltados en amarillo).
export const BUSINESS = {
  name: "Pixie y Eze Recargas",
  razonSocial: "[Razón social o nombre del titular]",
  cuit: "[CUIT]",
  domicilio: "[Domicilio legal]",
  email: "[email de contacto]",
  whatsapp: "[número de WhatsApp]",
  whatsappUrl: "https://wa.me/",
  horario: "[días y horario de atención]",
  plazoRespuesta: "[48 horas hábiles]",
  plazoReintegro: "[10 días hábiles]",
  plazoEntregaMax: "[24 horas]",
  plazoDatos: "[plazo de guardado de pedidos]",
  actualizado: "1 de diciembre de 2026",
};

export const isPending = (v) => typeof v === "string" && v.startsWith("[");
