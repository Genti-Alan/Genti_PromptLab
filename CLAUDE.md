# Skill / Especificación: Gemini Prompt Lab

## 1. Objetivo de la Aplicación

Construir una aplicación web/escritorio para realizar consultas eficientes a la API de Gemini, permitiendo experimentar, iterar y documentar *prompts* de manera profesional siguiendo las mejores prácticas de Prompt Engineering.

## 2. Persistencia de Datos

* **Almacenamiento actual:** Tanto el historial de charlas como la configuración única de cada una se guardarán localmente en **SQLite**.

* **Escalabilidad:** La capa de datos debe estar desacoplada para permitir migrar fácilmente a un motor de base de datos más robusto en el futuro.

## 3. Arquitectura de Interfaz (UI/UX)

Pantalla dividida (*Split View*) similar a la interfaz de Gemini:

* **Panel Izquierdo (Sidebar angosto, ~25%):**

  * Botón prominente `+ Nueva Charla`.

  * Lista vertical de charlas guardadas (mostrando nombre y modelo utilizado).

  * Acceso en la parte inferior a **Configuración Global / API Keys** (para que cualquier usuario cargue su propio token).

* **Panel Derecho (Principal, ~75%):**

  * **Estado Charla Nueva (sin mensajes):** Muestra el formulario completo de configuración inicial antes de enviar el primer prompt.

  * **Estado Charla Activa (ya iniciada):** Muestra el historial de mensajes y el cuadro de texto para continuar conversando. En la esquina superior derecha debe incluir un botón con ícono de engranaje y el texto **"Configuración"** para abrir y editar los parámetros de esa charla.

## 4. Gestión de API Keys / Tokens (Uso Multi-usuario)

Para que cualquier persona pueda utilizar la aplicación con sus propias credenciales:

* **Sección de Credenciales:** Un panel o modal accesible desde el sidebar (y como aviso si no hay token cargado al intentar enviar una consulta) donde el usuario pueda ingresar, editar y eliminar su **API Key / Token** correspondiente al modelo o proveedor seleccionado.

* **Seguridad y UX:**

  * El campo de entrada debe ser de tipo contraseña (oculto con opción de mostrar/ocultar).

  * Posibilidad de probar/validar la conexión con el token ingresado.

  * El token se guarda de forma local (ej. en SQLite o almacenamiento local seguro del entorno) y nunca se expone en los logs ni en el historial exportado.

## 5. Configuración Única por Charla

### A. Metadatos y Documentación

* **Nombre de la charla:** `string(64)` — Identificador de la prueba o charla.

* **Objetivo (Goal):** `string(128)` — Breve descripción en una oración de lo que se busca lograr.

* **Versión / Iteración:** `number` — Control de versión de la configuración.

* **Evaluación y Feedback:** Selector de estado (`OK`, `NOT_OK`, `SOMETIMES_OK`) y campo de notas libres para documentar si el prompt funcionó.

### B. Modelo y Parámetros de Sampling (API Gemini)

* **Modelo:** Desplegable con los modelos disponibles de Gemini.

* **Temperatura:** `float` de `0.0` a `1.0` (controla aleatoriedad; `0.0` para respuestas deterministas/lógicas).

* **Top-K:** `integer` de `1` a `40` (opcional / desactivable).

* **Top-P:** `float` de `0.0` a `1.0`.

* **Límite de tokens (Max Output Tokens):** `integer` (tope máximo de tokens de respuesta).

### C. Ingeniería de Prompt (System Instruction Modular)

Campos independientes que el usuario puede combinar libremente. La app los concatena en orden lógico para construir el `system_instruction` enviado a la API:

* **Propósito General:** Qué tarea fundamental debe hacer el modelo.

* **Rol / Identidad:** Personaje o perfil profesional que debe adoptar.

* **Tono y Estilo:** Selector múltiple (*Confrontativo, Descriptivo, Directo, Formal, Humorístico, Influyente, Informal, Inspirador, Persuasivo*).

* **Contexto:** Información de fondo específica de la situación.

* **Instrucciones Positivas (Qué SÍ hacer):** Acciones concretas usando verbos de acción.

* **Restricciones (Qué NO hacer):** Límites estrictos de seguridad o exclusión.

* **Ejemplos Few-Shot (Opcional):** Lista dinámica de pares `{ input, output }` para guiar el patrón de respuesta (incluyendo casos borde).

* **Variables (Opcional):** Pares `{ clave, valor }` para reemplazar dinámicamente etiquetas `{clave}` dentro del prompt antes de enviarlo.

### D. Razonamiento y Control de Salida

* **Modo de Razonamiento:**

  * `Estándar`: Respuesta directa.

  * `Paso a paso (Chain of Thought - CoT)`: Instruye al modelo a pensar paso a paso antes de dar la respuesta final.

  * `Step-Back Prompting`: Flujo en 2 pasos (primero responde una pregunta general sobre principios del tema, luego usa esa respuesta como contexto para la tarea específica).

  * `Self-Consistency`: Envía el mismo prompt $N$ veces con temperatura alta y selecciona/muestra la respuesta más consistente.

* **Longitud Explícita de Salida:** Sugerencia de extensión independiente del límite de tokens (ej. *Formato tweet, 1 párrafo, 3 párrafos, Sin límite*).

* **Formato de Salida:** Selector mutuamente excluyente entre:

  * `Texto Plano`

  * `Markdown` (ideal para código fuente).

  * `XML`

  * `JSON`: Habilita un campo opcional para pegar un **JSON Schema** y un checkbox de **JSON Repair** (para reparar respuestas JSON truncadas por límite de tokens).

## 6. Reglas de Compatibilidad (Validaciones en UI)

La interfaz debe validar y restringir combinaciones incompatibles:

1. **CoT (Paso a paso) + Temperatura:** Al activar CoT, sugerir o fijar la `Temperatura` en `0.0`.

2. **Self-Consistency + Temperatura:** Incompatible con `Temperatura = 0.0`. Exigir temperatura alta (ej. `>= 0.7`).

3. **CoT + JSON:** Si se usan juntos, advertir o exigir que el JSON Schema incluya un campo de razonamiento *antes* del campo de respuesta final.

4. **CoT + Longitud muy corta:** Deshabilitar o advertir si se combina CoT con "Formato tweet" o un límite de tokens muy bajo (ej. `< 150`), ya que el razonamiento consumirá los tokens antes de llegar a la respuesta.

5. **Formatos de Salida:** Texto Plano, Markdown, XML y JSON son mutuamente excluyentes entre sí.

## 7. Stack Tecnológico

| Capa | Tecnología | Versión | Notas |
|---|---|---|---|
| Framework | Angular (standalone, signals, zoneless) | 21.2.x | PrimeNG 21 requiere Angular 21. |
| UI | **PrimeNG** | **21.1.10 (fijada, exacta)** | Última versión publicada con licencia **MIT**. Desde la 22.0.0 el paquete usa la licencia comercial "PrimeUI" (gratis solo bajo condiciones, requiere license key). **No actualizar a 22+.** |
| Tema | @primeuix/themes (preset Aura) | 2.0.x | MIT. Modo oscuro con la clase `.app-dark`. |
| Íconos | primeicons | **7.0.0 (fijada)** | MIT. La 8.x ya es PrimeUI. |
| Multiplataforma | Capacitor | 8.x | Web + Android (APK). |
| Base de datos | SQLite vía `@capacitor-community/sqlite` | 8.1.1 | Android: SQLite nativo. Web: `jeep-sqlite` (sql.js/WASM persistido en IndexedDB), cargado desde su build *custom elements* (`jeep-sqlite/dist/components/jeep-sqlite`), **no** desde `jeep-sqlite/loader` (el lazy loader duplica el runtime de Stencil en el dev server y la base no abre). |
| WASM web | `sql.js-wasm-for-jeep` (= sql.js 1.12.0) | 1.12.0 | jeep-sqlite 2.8 trae embebido el JS de sql.js 1.11/1.12: el `.wasm` debe ser de esa versión (si no, `LinkError`). Se copia a `public/assets` con `npm run copy:sqlwasm` (corre solo en `prestart`/`prebuild`). |
| Markdown | marked + DOMPurify | 15 / 3 | Las respuestas del modelo se sanitizan antes de renderizar. |
| API de IA | REST `generativelanguage.googleapis.com/v1beta` con `fetch` | — | Sin SDK. Key en header `x-goog-api-key`, nunca en la URL. |
| Tests | Vitest (builder de Angular) | 4.x | `npm test -- --watch=false`. |

Licencias verificadas en el tarball de npm de cada versión (`LICENSE.md`): primeng 17–21 → "PRIMENG COMMUNITY VERSIONS LICENSE: The MIT License"; primeng 22.0.0+ → "PrimeUI License". Las versiones con sufijo `-lts` (ej. 20.5.1-lts) son comerciales aunque sean de majors MIT.

## 8. Arquitectura

### 8.1 Estructura

```
src/app/
├── core/                         ← lógica sin UI
│   ├── models/                   ← modelos de dominio (Chat, ChatConfig, Message, Credential)
│   ├── data/                     ← ACCESO A DATOS (patrón Repository)
│   │   ├── repositories.ts       ← contratos abstractos: ChatRepository, MessageRepository, CredentialRepository, DataStore
│   │   ├── data-access.providers.ts ← provideDataAccess({ backend: 'sqlite' | 'http' })
│   │   ├── sqlite/               ← implementación actual (SQLite local + migraciones)
│   │   └── http/                 ← implementación remota preparada (REST)
│   ├── gemini/                   ← cliente REST de Gemini + orquestador de modos de razonamiento
│   ├── prompt/                   ← funciones puras: system instruction, variables, Step-Back, Self-Consistency, JSON Repair
│   ├── validation/               ← reglas de compatibilidad (sección 6) como función pura
│   ├── state/                    ← servicios con signals (ChatStore, CredentialsService, UiService)
│   └── export/                   ← exportación Markdown / JSON
└── features/                     ← componentes de UI
    ├── sidebar/                  ← "+ Nueva Charla", lista de charlas, acceso a API Keys
    ├── chat/                     ← página de charla (estado nuevo/activo), formulario de config, mensajes, contador de tokens
    ├── settings/                 ← diálogo de credenciales
    └── shared/                   ← piezas reutilizables: pipe de Markdown, ícono de ayuda (i) y sus textos (field-help.ts)
```

### 8.2 Capa de datos desacoplada (SQLite hoy → API remota mañana)

- La UI y los servicios **solo** inyectan las clases abstractas de `core/data/repositories.ts`. Ninguno importa SQLite ni Capacitor.
- La implementación se elige en un único lugar, `app.config.ts`:
  ```ts
  provideDataAccess({ backend: 'sqlite' })                                   // hoy
  provideDataAccess({ backend: 'http', apiBaseUrl: 'https://api.midominio' }) // mañana
  ```
- Reglas para cualquier implementación: métodos `async`, reciben/devuelven modelos de dominio (no filas ni DTOs), los ids son UUID v4 generados en el cliente (funciona igual offline y online).
- **API keys:** aun en modo `http` se siguen guardando en el dispositivo (SQLite local), porque son secretos del usuario. Si el backend pasara a gestionarlas, se reemplaza solo `CredentialRepository`.

#### Contrato de la API remota (para el futuro backend)

| Método | Ruta | Body / Respuesta |
|---|---|---|
| GET | `/chats` | → `ChatSummary[]` (id, name, model, updatedAt), ordenado por `updatedAt` desc |
| GET | `/chats/:id` | → `Chat` (404 si no existe) |
| PUT | `/chats/:id` | `Chat` (upsert) |
| DELETE | `/chats/:id` | borra la charla y sus mensajes |
| GET | `/chats/:id/messages` | → `Message[]` ordenados por `createdAt` asc |
| POST | `/chats/:id/messages` | `Message` |
| DELETE | `/chats/:id/messages` | borra los mensajes de la charla |

### 8.3 Esquema SQLite

- `chats(id, name, goal, version, evaluation, evaluation_notes, model, config_json, created_at, updated_at)`
- `messages(id, chat_id → chats.id, role, content, config_version, meta_json, created_at)`
- `credentials(provider PK, api_key, updated_at)`

Decisiones:
- Lo que se lista o filtra (nombre, modelo, evaluación) va en columnas; la configuración detallada del prompt va en `config_json`, así puede crecer sin migraciones (`normalizeChatConfig()` completa campos nuevos con defaults).
- Cada mensaje guarda `config_version` (la versión de la config con que se generó) y `meta_json` (modo de razonamiento, modelo, temperatura, tokens, latencia, finishReason, respuesta Step-Back, candidatos de Self-Consistency, estado del JSON Repair, error). Esto documenta cada experimento.
- Migraciones versionadas con `PRAGMA user_version` en `sqlite/migrations.ts`. **Solo se agregan entradas nuevas; nunca se editan las existentes.**
- En web, tras cada escritura se llama `saveToStore()` para persistir en IndexedDB.

### 8.4 Flujo de una consulta

1. `ChatPageComponent.send()` valida la config con `validateConfig()`; si hay errores bloqueantes no envía. Si falta API key abre el diálogo de credenciales con un aviso.
2. `ChatStore.send()` persiste la charla (recién con el primer prompt) y el mensaje del usuario.
3. `PromptRunnerService.run()` arma el `system_instruction` (`buildSystemInstruction`), reemplaza variables `{clave}` y ejecuta según el modo:
   - **Estándar / CoT:** 1 llamada (CoT agrega la instrucción "paso a paso… Respuesta final:").
   - **Step-Back:** 2 llamadas (principios generales → tarea con esos principios como contexto). Se guardan ambas.
   - **Self-Consistency:** N llamadas en paralelo; se elige por mayoría sobre la "respuesta final" normalizada o, sin mayoría, por mayor similitud promedio (Jaccard). Se guardan todas las muestras.
   - **JSON:** `responseMimeType: application/json` + `responseJsonSchema` si hay schema; JSON Repair opcional al recibir.
4. La respuesta (o el error, con la key redactada) se guarda como mensaje del modelo.

Orden del system instruction: Rol → Propósito → Contexto → Tono → Qué hacer → Qué NO hacer → Ejemplos few-shot → Razonamiento → Longitud → Formato.

### 8.5 Reglas de compatibilidad (implementación de la sección 6)

| Regla | Comportamiento |
|---|---|
| CoT + Temperatura | Al elegir CoT se fija Temperatura 0.0 (aviso). Si luego se sube, advertencia con botón "Fijar 0.0". |
| Self-Consistency + Temperatura | Al elegirlo se sube a 0.7 si estaba más baja. Temperatura < 0.7 = **error** (bloquea el envío). N entre 2 y 10. |
| CoT + JSON | Advertencia si no hay schema (botón para usar uno de ejemplo con `razonamiento` antes de `respuesta`) o si el schema no tiene un campo de razonamiento antes del de respuesta. |
| CoT + longitud corta | "Formato tweet" deshabilitado con CoT (error si quedó seleccionado). Max tokens < 150 = advertencia. |
| Formatos | Selector único (SelectButton): Texto plano / Markdown / XML / JSON. |

### 8.6 Versionado de iteraciones

- Al editar la Configuración de una charla activa, si cambian parámetros del prompt/modelo y el usuario no tocó la versión, se incrementa automáticamente.
- "Nueva iteración (duplicar)" crea una copia con versión + 1 y evaluación limpia.
- Exportación a Markdown (documentación legible con parámetros, system instruction y conversación) y a JSON. Las credenciales no forman parte de `Chat` ni de `Message`, así que nunca se exportan.

### 8.7 Comandos

```bash
npm start                  # web en http://localhost:4200
npm run build              # build de producción → dist/gemini-prompt-lab/browser
npm test -- --watch=false  # tests unitarios (lógica de core/)
npm run cap:sync           # build + sincroniza con android/
npx cap open android       # abrir en Android Studio
npm run android:apk        # APK debug por consola (requiere Android SDK + JDK 21)
```

GitHub Actions: `.github/workflows/android-apk.yml` genera el APK de debug como artefacto.

### 8.8 Convenciones

- Componentes standalone, signals y control flow nuevo (`@if`, `@for`). App zoneless: el estado que se muestra en plantillas debe estar en signals (o en objetos editados vía `ngModel`, que disparan detección de cambios).
- Lógica de negocio en funciones puras dentro de `core/` (testeables y reutilizables en un backend).
- Textos de UI en español rioplatense.

## 9. Cómo trabajar con la estructura del proyecto

Guía práctica para agregar o cambiar cosas sin romper la arquitectura. Regla general: **la lógica va en `core/` (funciones puras o servicios sin UI), la UI en `features/`, y lo que se repite entre pantallas se reutiliza desde `features/shared/` o como componente propio** para mantener la consistencia visual.

### 9.1 Mapa rápido: ¿dónde va cada cosa?

| Quiero… | Archivo(s) |
|---|---|
| Cambiar o agregar un dato de la charla | `core/models/chat.model.ts` (tipo + `defaultChatConfig()`) |
| Cambiar cómo se arma el texto que recibe Gemini | `core/prompt/prompt-builder.ts` |
| Agregar/cambiar una regla de compatibilidad | `core/validation/compat-rules.ts` (+ su `.spec.ts`) |
| Cambiar cómo se llama a la API de Gemini | `core/gemini/gemini-api.service.ts` |
| Cambiar un modo de razonamiento (CoT, Step-Back…) | `core/gemini/prompt-runner.service.ts` |
| Cambiar la estimación de tokens | `core/prompt/token-estimate.ts` (lógica) y `features/chat/token-estimate.component.ts` (vista) |
| Cambiar qué se guarda o cómo | `core/data/` (ver 9.4) |
| Cambiar un texto de ayuda del ícono (i) | `features/shared/field-help.ts` |
| Cambiar el formulario de configuración | `features/chat/chat-config-form.component.html/.ts` |
| Cambiar la pantalla de charla (nueva/activa, panel Configuración) | `features/chat/chat-page.component.*` |
| Cambiar el sidebar | `features/sidebar/sidebar.component.ts` |
| Cambiar el diálogo de API keys | `features/settings/credentials-dialog.component.ts` |
| Proveedores globales (tema, idioma, base de datos) | `app.config.ts` |

### 9.2 Receta: agregar un campo nuevo a la configuración

1. **Modelo:** agregarlo al tipo correspondiente (`SamplingConfig`, `PromptConfig` u `OutputConfig`) en `chat.model.ts` y darle un valor en `defaultChatConfig()`. No hace falta migración SQLite: la config vive en `config_json` y `normalizeChatConfig()` completa el campo en charlas viejas.
2. **Efecto:** usarlo donde corresponda: `prompt-builder.ts` (si cambia el texto), `prompt-runner.service.ts` → `generationConfig()` (si es un parámetro de la API) o `compat-rules.ts` (si tiene restricciones).
3. **Formulario:** agregar el control en `chat-config-form.component.html`, dentro de la pestaña que corresponda, con el patrón de siempre:
   ```html
   <div class="field">
     <span class="label-row"><label for="miCampo">Mi campo</label><app-info-hint key="miCampo" /></span>
     <input pInputText id="miCampo" [(ngModel)]="cfg.prompt.miCampo" (ngModelChange)="touch()" />
   </div>
   ```
   `(ngModelChange)="touch()"` es obligatorio: avisa que hay cambios (y en el panel de Configuración hace que la versión suba).
4. **Ayuda (i):** agregar la clave `miCampo` en `FIELD_HELP` (`field-help.ts`) con un texto **no técnico**: qué es, qué poner y cómo afecta la respuesta, con un ejemplo si ayuda. TypeScript marca error si la clave no existe.
5. **Exportación:** si el dato sirve para documentar, sumarlo a `exportChatMarkdown()` en `core/export/chat-export.ts`.
6. **Tests:** cubrir la lógica nueva en el `.spec.ts` del archivo de `core/` que tocaste.

### 9.3 Receta: agregar un modo de razonamiento o un formato de salida

- Agregar el valor al tipo `ReasoningMode` / `OutputFormat` en `chat.model.ts`.
- Opciones del selector: `reasoningOptions` / `formatOptions` en `chat-config-form.component.ts` (con `hint` corto).
- Comportamiento: un `case` nuevo en `PromptRunnerService.run()`; si hace más de una llamada, reflejarlo en `estimateRequest()` (`calls` y `totalInput`) para que el contador de tokens siga siendo correcto.
- Reglas: lo incompatible va a `compat-rules.ts`; lo que se corrige solo al elegir el modo va a `onReasoningChange()`.
- Texto de ayuda: actualizar `reasoning` / `format` en `field-help.ts`.
- Etiqueta en los mensajes: `MODE_LABEL` en `message-bubble.component.ts`.

### 9.4 Receta: cambiar la persistencia

- **Nueva columna o tabla SQLite:** agregar una entrada NUEVA al final de `MIGRATIONS` (`core/data/sqlite/migrations.ts`). Nunca editar las existentes: ya se corrieron en los dispositivos de los usuarios. Después ajustar el mapeo fila ↔ modelo en `sqlite.repositories.ts`.
- **Nueva entidad:** 1) modelo en `core/models/`, 2) clase abstracta en `core/data/repositories.ts`, 3) implementación SQLite (y HTTP si aplica), 4) registrarla en `provideDataAccess()`, 5) usarla desde un servicio de `core/state/`, nunca desde un componente.
- **Pasar a un backend remoto:** implementar el contrato de la sección 8.2 y cambiar a `provideDataAccess({ backend: 'http', apiBaseUrl })` en `app.config.ts`. Ningún componente cambia.
- Los componentes **nunca** importan nada de `core/data/sqlite` ni de `@capacitor-community/sqlite`.

### 9.5 Reglas de consistencia de UI

- **Mismo dato, mismo componente:** si algo se muestra en más de una pantalla, es un componente reutilizable con `input()`s, no HTML copiado. Ejemplos actuales:
  - `<app-info-hint key="…">`: el ícono (i) de ayuda, en todos los campos (formulario y diálogo de API key).
  - `<app-token-estimate [chat] [prompt] [history]>`: el contador de tokens, arriba del primer prompt (charla nueva) y en el panel de Configuración (charla iniciada, con el historial).
  - `<app-chat-config-form [chat]>`: el mismo formulario en la charla nueva y en el panel de Configuración.
- Todo campo nuevo lleva su ícono (i) con texto no técnico (9.2, paso 4).
- Componentes de PrimeNG 21.1.10 para todo (botones, inputs, diálogos, tooltips). No sumar otra librería de UI.
- Colores y espaciados con las variables del tema (`var(--p-…)`), así funciona el modo oscuro.
- Textos en español rioplatense ("cargá", "elegí"), con números en formato español (`LOCALE_ID = 'es'`: 2.048 / 0,7).
- Pantallas angostas: probar a 390 px de ancho; el sidebar pasa a un menú lateral (`p-drawer`).

### 9.6 Reglas técnicas

- **Zoneless:** no hay zone.js. El estado que se ve en pantalla va en `signal()` o en objetos editados con `ngModel` dentro del template (los eventos disparan la detección de cambios). Un valor cambiado desde un `setTimeout` o una promesa sin signal **no** se refresca.
- `inject()` solo en el constructor/campos, o antes del primer `await` en funciones de inicialización.
- La API key solo se lee desde `CredentialsService`; nunca se loguea, ni se guarda en `Chat`/`Message`, ni se exporta.
- Las respuestas del modelo se muestran con el pipe `markdown` (sanitiza con DOMPurify); nunca `innerHTML` con texto crudo.
- No actualizar `primeng` a 22+ ni `primeicons` a 8+ (licencia, ver sección 7). No usar `jeep-sqlite/loader` (ver sección 7).

### 9.7 Antes de dar por terminado un cambio

```bash
npm test -- --watch=false   # tests de core/
npm run build               # compila sin errores
npm start                   # probar a mano: charla nueva, enviar, abrir Configuración, recargar (persistencia), ancho de celular
```
Si se tocó algo de Android o de plugins: `npm run cap:sync`.

