# Gemini Prompt Lab

App para experimentar, iterar y documentar prompts contra la API de Gemini.
Web + Android (APK) con un mismo código. Ver `CLAUDE.md` para la especificación,
el stack y las decisiones de arquitectura.

## Requisitos

- Node.js 22+ y npm
- Para Android: Android Studio (SDK 36) y JDK 21

## Uso en web

```bash
npm install
npm start          # http://localhost:4200
```

Cargá tu API key de Gemini desde **Configuración / API Keys** (abajo a la izquierda).
Se consigue gratis en https://aistudio.google.com/apikey.

## Android (APK)

```bash
npm run cap:sync           # build web + copia a android/
npx cap open android       # abre Android Studio → Run o Build > Build APK(s)
# o por consola (con ANDROID_HOME configurado):
npm run android:apk        # genera android/app/build/outputs/apk/debug/app-debug.apk
```

También hay un workflow de GitHub Actions (`.github/workflows/android-apk.yml`) que
genera el APK de debug y lo deja como artefacto descargable.

## Tests

```bash
npm test -- --watch=false
```

## Licencias

PrimeNG está fijado en **21.1.10**, la última versión publicada con licencia MIT.
Desde PrimeNG 22 el paquete usa la licencia comercial "PrimeUI". No actualizar a 22+.
`primeicons` está fijado en 7.0.0 por el mismo motivo (8.x ya es PrimeUI).
