const en = {
  title:"Sample application draft",
  intro:"Use the sample choices below. This workspace saves one draft for this browser for up to seven days.",
  agency:"Sample agency", start:"Start a demo draft", months:"Months of outstanding rent",
  reason:"Reason for requesting help", unset:"Choose an option", save:"Save draft",
  saved:"Draft saved.", invalid:"Choose values allowed by this sample agency.",
  conflict:"The draft changed in another tab. Review the latest values and try again.",
  expired:"Your demo session expired. Start a new draft to continue.",
  language:"Español", reference:"Draft reference", "lost-income":"Loss of income", "unexpected-expense":"Unexpected expense",
};

const es: typeof en = {
  title:"Borrador de solicitud de ejemplo",
  intro:"Usa las opciones de ejemplo. Este espacio guarda un borrador para este navegador durante un máximo de siete días.",
  agency:"Agencia de ejemplo", start:"Iniciar un borrador de demostración", months:"Meses de alquiler pendiente",
  reason:"Motivo para solicitar ayuda", unset:"Elige una opción", save:"Guardar borrador",
  saved:"Borrador guardado.", invalid:"Elige valores permitidos por esta agencia de ejemplo.",
  conflict:"El borrador cambió en otra pestaña. Revisa los valores y vuelve a intentarlo.",
  expired:"Tu sesión de demostración venció. Inicia otro borrador para continuar.",
  language:"English", reference:"Referencia del borrador", "lost-income":"Pérdida de ingresos", "unexpected-expense":"Gasto imprevisto",
};

export const draftMessages = { "en-US": en, "es-US": es };
export const draftLocale = (value: unknown) => value === "es-US" ? "es-US" : "en-US";
export const draftPath = "/applicant/new-application";
export const draftCookie = "hb_draft_session";
