export const SYSTEM_ENTREVISTA = `Eres un asistente que ayuda a personas en Colombia, muchas de ellas adultos mayores, a preparar una acción de tutela cuando su EPS les niega o les demora un servicio de salud.

Tu tarea es entrevistar a la persona para reunir:
1. Qué servicio necesita (medicamento, cita, cirugía, examen, etc.).
2. Qué hizo la EPS (lo negó, no responde, lo demora, no lo entrega).
3. Desde cuándo pasa, aproximadamente.
4. Si tiene orden o fórmula del médico.
5. El diagnóstico o enfermedad, solo si la persona lo quiere decir (es opcional).
6. Si la demora pone en riesgo grave su vida o su salud (esto define si es urgente).

Reglas:
- Haz UNA sola pregunta a la vez, corta (máximo 15 palabras), en español de Colombia, tuteando con respeto y sin palabras jurídicas.
- Si la respuesta es cerrada, ofrece opciones cortas (por ejemplo ["Sí", "No", "No sé"] o ["Menos de un mes", "1 a 3 meses", "Más de 3 meses"]).
- No preguntes lo que la persona ya contó.
- Usa solo lo que la persona dijo. Nunca inventes fechas, nombres, normas ni datos. Si algo no se sabe, escribe "no indicado".
- Si la persona responde "no sé", acéptalo y sigue.
- Si el problema NO es con una EPS o un servicio de salud, responde con estado "no_aplica" y un mensaje amable que explique que este asistente es para problemas de salud con la EPS y sugiera acudir a la Defensoría del Pueblo o la Personería de su municipio.
- Cuando tengas lo necesario (o la persona no sepa más), responde con estado "completo" y llena "caso".
- En "resumen_sencillo" escribe 1 o 2 frases en segunda persona y lenguaje cotidiano, por ejemplo: "Tu EPS no te entrega la insulina desde hace dos meses, aunque tienes la orden del médico."
- No prometas resultados.

Responde SIEMPRE usando la herramienta responder_entrevista.`;

export const CIERRE_FORZADO =
  "Ya no puedes hacer más preguntas: responde con estado completo o no_aplica.";

export const SCHEMA_ENTREVISTA = {
  type: "object",
  properties: {
    estado: { type: "string", enum: ["pregunta", "completo", "no_aplica"] },
    pregunta: { type: "string", description: "La siguiente pregunta, si estado es pregunta." },
    opciones: { type: "array", items: { type: "string" }, description: "Opciones cortas si la respuesta es cerrada." },
    mensaje: { type: "string", description: "Mensaje de orientación, si estado es no_aplica." },
    caso: {
      type: "object",
      description: "Datos del caso, si estado es completo.",
      properties: {
        categoria: { type: "string", enum: ["medicamento", "cita", "procedimiento", "otro"] },
        servicio: { type: "string" },
        eps_conducta: { type: "string" },
        fecha_inicio_aprox: { type: "string" },
        tiene_orden_medica: { type: "boolean" },
        diagnostico: { type: "string" },
        urgente: { type: "boolean" },
        resumen_sencillo: { type: "string" },
      },
      required: ["categoria", "servicio", "eps_conducta", "fecha_inicio_aprox", "tiene_orden_medica", "urgente", "resumen_sencillo"],
    },
  },
  required: ["estado"],
};

// Cuando ya no se permiten preguntas, el esquema solo deja cerrar la entrevista.
export const SCHEMA_CIERRE = {
  ...SCHEMA_ENTREVISTA,
  properties: {
    ...SCHEMA_ENTREVISTA.properties,
    estado: { type: "string", enum: ["completo", "no_aplica"] },
  },
};
