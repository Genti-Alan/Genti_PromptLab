/**
 * Textos de ayuda que se muestran en el ícono (i) al lado de cada campo.
 * Escritos para cualquier persona, sin jerga técnica: qué es, qué poner y cómo afecta.
 */
export const FIELD_HELP = {
  // Documentación
  name: 'Un nombre corto para reconocer esta charla en la lista de la izquierda. Ej: "Resumen de contratos".',
  version:
    'Un número para llevar la cuenta de tus intentos. Cada vez que cambiás algo importante de la configuración, sube solo, así podés comparar qué versión funcionó mejor.',
  goal: 'En una frase, qué querés conseguir con esta charla. Te sirve para recordar después para qué la armaste. Ej: "Explicar contratos en palabras simples".',
  evaluation:
    'Tu opinión sobre si las respuestas salieron como querías: OK (sí), A veces (depende del caso) o No OK (no). Te ayuda a saber qué configuración conviene repetir.',
  notes: 'Anotaciones libres: qué funcionó, qué no y qué probarías la próxima vez.',

  // Modelo
  model:
    'Cuál "cerebro" de Gemini responde. Los "Pro" piensan mejor pero son más lentos; los "Flash" son más rápidos y baratos; los "Lite", los más livianos.',
  temperature:
    'Qué tan creativo o predecible es el modelo. Cerca de 0: responde casi siempre lo mismo, ideal para datos, cálculos o instrucciones precisas. Cerca de 1: varía más y se anima a ideas nuevas, ideal para textos creativos.',
  topP:
    'Qué tan amplio es el abanico de palabras que el modelo considera. Más bajo = respuestas más seguras y comunes; más alto = más variedad. Si no sabés, dejalo como está.',
  topK:
    'Limita cuántas opciones de palabras mira el modelo en cada paso. Un número chico lo hace más predecible. Es opcional: si no lo activás, el modelo decide solo.',
  maxTokens:
    'El largo máximo de la respuesta (un "token" es más o menos una palabra corta o parte de una). Si la respuesta se corta a la mitad, subí este número.',

  // Prompt
  purpose: 'La tarea principal que tiene que hacer el modelo, dicha de forma simple. Ej: "Resumir correos largos en 3 puntos".',
  role: 'Quién querés que "sea" el modelo al responder. Cambia el vocabulario y el punto de vista. Ej: "Sos un profesor de secundaria paciente".',
  tones: 'Cómo querés que suene la respuesta: formal, divertida, directa, etc. Podés elegir varios.',
  context:
    'La información de fondo que el modelo necesita saber para responder bien: para quién es, en qué situación, datos importantes. Cuanto más claro, mejor.',
  positive: 'Lo que SÍ tiene que hacer, en forma de órdenes claras. Ej: "Usá ejemplos cotidianos", "Terminá con una conclusión".',
  restrictions: 'Lo que NO tiene que hacer bajo ningún motivo. Ej: "No uses palabras en inglés", "No des consejos médicos".',
  fewShot:
    'Ejemplos de "pregunta → respuesta ideal" para que el modelo copie el estilo. Mostrarle 2 o 3 ejemplos suele funcionar mejor que explicarle con palabras.',
  variables:
    'Palabras que querés cambiar fácilmente sin reescribir todo. Escribí {nombre} en cualquier campo o en tu mensaje y acá definí su valor; se reemplaza antes de enviar.',
  preview: 'Así queda el texto de instrucciones que la app arma con todo lo que completaste y le manda al modelo antes de tu mensaje.',

  // Razonamiento y salida
  reasoning:
    'Cómo piensa el modelo antes de responder. Estándar: responde directo. Paso a paso: razona en voz alta (mejor para problemas difíciles). Step-Back: primero repasa las ideas generales del tema y después responde. Self-Consistency: responde varias veces y te muestra la respuesta en la que más coincide.',
  samples:
    'Cuántas veces responde el modelo la misma pregunta para elegir la respuesta más repetida. Más veces = resultado más confiable, pero tarda y gasta más.',
  length: 'Qué tan larga querés la respuesta: cortita como un tweet, un párrafo, tres párrafos o sin límite.',
  format:
    'Cómo se presenta la respuesta. Texto plano: texto simple. Markdown: con títulos, listas y negritas (ideal para leer o para código). XML y JSON: formatos ordenados para que otro programa los pueda leer.',
  jsonSchema:
    'Opcional. Un "molde" que indica exactamente qué datos y con qué nombres debe devolver el modelo. Si no sabés qué es, dejalo vacío.',
  jsonRepair:
    'Si la respuesta se corta antes de terminar, la app intenta completarla para que siga siendo un JSON válido y se pueda usar.',

  // Tokens
  tokenEstimate:
    'Los "tokens" son los pedacitos de texto que lee el modelo (más o menos una palabra corta cada uno). Este número es una estimación de cuánto texto va a leer Gemini con todo lo que configuraste más tu mensaje. Más tokens = respuesta un poco más lenta y más uso de tu cuota. En una charla ya iniciada también se cuenta la conversación anterior, porque Gemini la vuelve a leer en cada mensaje. Con "Calcular exacto" Gemini te dice el número real.',

  // Credenciales
  provider: 'La empresa dueña del modelo de inteligencia artificial que vas a usar. Por ahora, Google Gemini.',
  apiKey:
    'Tu "llave" personal para usar Gemini. La conseguís gratis en Google AI Studio. Queda guardada solo en este dispositivo y nunca se comparte ni se exporta.',
} as const;

export type FieldHelpKey = keyof typeof FIELD_HELP;
