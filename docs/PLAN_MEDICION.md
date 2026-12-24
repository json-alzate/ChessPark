# Plan de medición y primeros usuarios (90 días)

> Objetivo: saber, con datos y no con intuición, si ChessColate **sirve** (la gente vuelve y mejora) antes de decidir
> modelo de negocio (donaciones, Plus) o invertir en iOS. Revisado el 2026-12-23.

## 1. Las preguntas que hay que responder

| # | Pregunta | Cómo se responde |
|---|---|---|
| 1 | ¿Quien llega resuelve su primer ejercicio? (activación) | `puzzle_completed` el día de `first_open` / `first_visit` |
| 2 | ¿Vuelve? | Retención D1 / D7 / D30 (informe de cohortes de GA4) |
| 3 | ¿Qué usa quien vuelve? | Eventos por función (`routine_started`, `chess_runner_*`, `woodpecker_*`, `streak_*`, `game_*`…) segmentados por usuarios retenidos |
| 4 | ¿Mejora? | `user_elo` del parámetro de `puzzle_completed` a lo largo del tiempo, por usuario |
| 5 | ¿Pagaría? | `donation_completed` (+ embudo de donación, ver §3) y, más adelante, interés en Plus |
| 6 | ¿De dónde viene y cuánto cuesta? | Fuente/campaña (UTM en web, *install referrer* en Android) y costo por usuario activado |

## 2. Lo que ya existe (bien hecho)

- Fachada única [`AnalyticsService`](../apps/chessColate/src/app/core/analytics/analytics.service.ts) con catálogo cerrado de ~70 eventos.
- `screen_view` en cada cambio de ruta (`app.component.ts`).
- `setUserId` con el UID de Firebase al iniciar sesión (sin PII).
- `puzzle_completed` lleva `result`, `puzzle_elo`, `user_elo`, `resolved_time`, `first_theme`, `routine_kind`: con esto se puede medir la mejora real.
- Android enlaza el plugin de Analytics y Crashlytics; prod tiene `analyticsEnabled: true`.
- Firebase registra solo `first_open`, `session_start`, `user_engagement` y, en Android, la fuente de instalación de Play.

## 3. Huecos que hay que cerrar

| Hueco | Por qué importa | Arreglo |
|---|---|---|
| **Play Store está en 2.2.0** (`versionCode 24`, 13-oct). Todo lo de «Sin publicar» del CHANGELOG solo existe en web | Las ads a Android llevarían a una app de hace 2 meses | ✅ `versionCode` subido a **25**. Falta compilar y publicar |
| **`chesscolate.com` no está registrado** (DNS NXDOMAIN, registro .com 404) y la página de privacidad enlaza a él | Enlace roto en la política de privacidad; cualquiera puede comprar el nombre | Comprarlo ya y apuntarlo a Firebase Hosting |
| **Ninguna `user property`** | No se puede segmentar | ✅ `signed_in` (`yes`/`no`), `app_lang`, `elo_bucket` (`lt800`, `800-1199`, `1200-1599`, `1600-1999`, `2000plus`). Falta registrarlas como dimensiones en GA4 |
| **Sin evento de inicio de sesión** | No se sabe si el login frena o ayuda | ✅ `login` / `sign_up` con `method` (`google` / `password`) en `AuthService` |
| **Embudo de donación incompleto**: solo `donation_completed` | No se sabe cuántos ven la pantalla vs. cuántos donan | ✅ `donation_viewed` (`platform`, `signed_in`) y `donation_started` en la página de donación. (`DonationModalComponent` no se usa en ninguna parte: no se instrumentó) |
| **Sin señal de interés en Plus** | Decidir qué es premium | En el día 60, una «puerta falsa»: botón «Plus (próximamente)» → `plus_interest` con la función que lo disparó |
| **Key events de GA4 sin definir** | Google Ads optimiza hacia lo que se le marca como conversión | Marcar `puzzle_completed` (activación) y `routine_started` como *key events* |
| **Ads ↔ Firebase sin enlazar** (por comprobar en consola) | Sin enlace no se cruza la campaña con el comportamiento | Enlazar Google Ads con la propiedad GA4 del proyecto `chesspark-53bce` |
| **Sin consentimiento** (ver PENDIENTES) | Obligatorio para ads en UE/Reino Unido | Si las ads son solo Latinoamérica: actualizar la política de privacidad (analítica + publicidad). Si se apunta a UE/UK: Consent Mode v2 |
| **iOS sin Analytics** | — | No aplica hasta decidir iOS |

## 4. Configuración en consola (sin código)

1. GA4 → *Admin* → enlazar Google Ads y Google Play.
2. Marcar *key events*: `puzzle_completed`, `routine_started`, `donation_completed`.
3. Activar la exportación a **BigQuery** (gratis en *sandbox*) para consultas de retención por función.
4. Registrar como dimensiones personalizadas: `routine_kind`, `result`, `user_elo`, `first_theme` y las *user properties* nuevas.
5. Enlaces de campaña siempre con UTM: `https://chesscolate.com/?utm_source=google&utm_medium=cpc&utm_campaign=<nombre>`.

## 5. Tablero semanal (5 números)

| Métrica | Fuente | Referencia orientativa |
|---|---|---|
| Usuarios nuevos por canal | GA4 → Adquisición | — |
| Activación (resuelven ≥ 1 ejercicio el día 1) | `puzzle_completed` / nuevos | > 60 % |
| Retención D1 / D7 / D30 | GA4 → Retención | ~25 % / ~10 % / ~4 % es lo típico de una app |
| Función #1 entre retenidos | Eventos por usuario retenido | — |
| Costo por usuario activado | Gasto de Ads / activados | Comparar canales |

## 6. Experimento de ads (presupuesto pequeño)

- **Presupuesto:** 50–100 USD en 3–4 semanas, un solo país primero (Colombia o México; Android ≈ 75 %).
- **Una sola campaña al principio:** campaña de App (instalación en Play, Android). Con este presupuesto, dividirlo deja dos muestras
  demasiado pequeñas. La campaña hacia la web (`chesscolate.com` con UTM) va después, si la primera da datos legibles.
- **El anuncio vende una sola cosa** (p. ej. el Runner o la Racha), no el catálogo completo.
- **Comparar contra usuarios orgánicos** (directo de YouTube, comunidades): los usuarios de ads suelen retener peor.
- **Objetivo del experimento:** no es crecer, es obtener ~200–400 usuarios nuevos para que la retención por canal sea legible.
- **Antes de encender:** app publicada (§3), `chesscolate.com` activo, *key events* y enlace Ads ↔ GA4 listos.

## 7. Decisión en el día 90

- **D30 < 5 % y sin crecimiento semanal:** se queda como pasatiempo; ni iOS ni Plus.
- **D7 ≥ 10–15 %, usuarios activos por semana subiendo:** diseñar **ChessColate Plus** alrededor de la función #1 entre retenidos y de lo que más pida `plus_interest`; después, pagar Apple.
- En cualquier caso, las donaciones se mantienen como «apoyar», no como modelo principal.
