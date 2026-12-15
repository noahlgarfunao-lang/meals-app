# Meals · Análisis CRO y SEO (15 dic 2026)

Análisis hecho sobre la app tal y como está (sin tráfico real todavía), así que las prioridades salen del recorrido del usuario y de buenas prácticas, no de datos. Desde hoy el embudo se mide solo (ver "Cómo medir").

## 1. Embudo de Meals

Visita → Explorar → Receta → **Registro** → Onboarding (calorías y macros) → **Primer registro en el diario** → Hábito (racha) → PRO.

Hay dos momentos críticos: **receta → registro** (el usuario ve valor pero no tiene motivo para dar el email) y **onboarding → primer registro en el diario** (aquí se crea el hábito, que es lo que retiene).

## 2. Cambios de CRO ya aplicados

| Cambio | Por qué |
|---|---|
| Banner "Calcula tus macros gratis" en Explorar para quien no tiene cuenta | Pone la propuesta de valor visible desde la primera pantalla |
| Bloque "Adapta esta receta a ti" en cada receta para invitados | Es el punto de máxima intención: ya ha visto una receta que le gusta |
| Registro sin la pregunta de objetivo (ya se pregunta en el onboarding) | Un campo menos en el formulario; la pregunta no se pierde |
| "Crea tu cuenta gratis · sin tarjeta · 2 minutos" y botón "Mostrar contraseña" | Reduce la fricción y la duda sobre el coste y el tiempo |
| Aviso legal visible en 4 viñetas en vez de solo un enlace | Genera confianza y cubre lo legal sin pantallas extra |
| Tutorial por pestaña con "Saltar" (y "No mostrar más") | Activación guiada sin bloquear a quien ya sabe usar la app |
| Páginas públicas de receta con botón "Crear cuenta gratis" arriba y al final | El tráfico de Google aterriza en una receta y no en la portada |

## 3. Siguientes mejoras, por impacto esperado

1. **Primer registro en el diario durante el onboarding (alto).** Al terminar el onboarding, lleva al usuario a "Añade tu primera comida" con 3 recetas que encajan con él ya propuestas. Hoy acaba en Explorar, que es un destino neutro.
2. **Que no se pierda la receta tras registrarse (alto).** Si alguien se registra desde una receta, devuélvelo a esa receta ya adaptada (el parámetro `next` existe; falta usarlo desde los CTA de receta).
3. **Prueba social real (medio).** Cuando haya usuarios: número de recetas cocinadas, valoraciones, fotos "así me ha quedado". No inventarlas antes.
4. **Recordatorio de racha (medio).** Una notificación o un email suave al final del día si no ha apuntado nada. Requiere SMTP o push (punto 14, que dejamos fuera).
5. **Verificación de email sin bloqueo (medio).** Hoy solo bloquea subir recetas; mantenlo así. No pidas verificación para usar el diario.
6. **PRO: mostrar el valor en el momento de necesidad (medio).** Enseñar PRO justo cuando el usuario toca un límite (3.ª receta subida, 2.º planing), no solo en la pestaña PRO.
7. **Precio y garantía visibles en PRO (medio).** Cuando se active el cobro: precio mensual y anual, "cancela cuando quieras", sin letra pequeña.
8. **Tutorial más corto para quien vuelve (bajo).** Si el porcentaje de salto es muy alto, reducir a 2 pasos.

## 4. Experimentos A/B sugeridos (cuando haya unas 500 visitas por semana)

- Banner de Explorar: "Calcula tus macros gratis" frente a "Recetas que encajan con tu dieta".
- Registro con email + contraseña frente a solo email (enlace mágico).
- CTA de receta arriba (junto a las macros) frente a abajo (tras los pasos).

## 5. Cómo medir

La app cuenta, de forma anónima y agregada (sin cookies ni identificadores, por eso no hace falta banner de cookies para esto), estas acciones: vistas de cada pestaña, `register_view`, `register_submit`, `register_ok`, `onboarding_ok`, `diary_add`, `cooked`, `plan_created`, `recipe_uploaded`, clics en los CTA y saltos o finales de tutorial.

Si inicias sesión con una cuenta de administrador (la que coincida con la variable `ADMIN_EMAIL`), `GET /api/admin/funnel?days=30` devuelve los totales y estas conversiones:

- visita a receta
- receta a registro
- formulario a cuenta creada
- cuenta a onboarding
- onboarding a primer registro en el diario
- porcentaje de tutorial saltado

Objetivos orientativos para una app como esta: formulario a cuenta creada por encima del 60 %, onboarding completado por encima del 70 % y primer registro en el diario por encima del 40 %.

## 6. SEO

### Hecho
- Portada con `<title>`, descripción, canonical, Open Graph, Twitter Card y datos estructurados (`WebSite`, `Organization`, `WebApplication`). La URL se inyecta desde el servidor.
- **Una página HTML real por receta** en `/receta/ID/nombre-de-la-receta`, que Google puede leer porque no depende de JavaScript:
  - `<h1>`, ingredientes, pasos, macros y foto con texto alternativo.
  - Datos estructurados `Recipe` (ingredientes, pasos, nutrición, tiempo, dieta), que habilitan los resultados enriquecidos de recetas.
  - Redirección 301 si el nombre en la URL no es el canónico, y 404 con `noindex` si la receta no existe.
- `/recetas`: listado público y rastreable con enlaces a todas las recetas.
- `robots.txt` y `sitemap.xml` generados con todas las recetas (hoy, 184).
- Enlaces internos entre portada, listado y recetas; migas de pan; imágenes con `width/height` y carga diferida.
- Caché de imágenes de 7 días; el service worker no intercepta las páginas públicas.
- Accesibilidad (que también cuenta para SEO): idioma `es`, contraste, objetivos táctiles de 44 px o más, foco visible, `aria` en diálogos.

### Antes de lanzar (en este orden)
1. **Dominio y HTTPS.** Define `SITE_URL=https://tu-dominio.com` para que canonical, sitemap y Open Graph usen siempre el dominio correcto.
2. Da de alta el sitio en Google Search Console y Bing Webmaster y envía `/sitemap.xml`.
3. **Compresión (gzip o brotli) en el proxy** (Caddy o Nginx). Ahorra cerca del 70 % del peso de JS y CSS.
4. **Imágenes en WebP o AVIF** con varios tamaños. Las fotos pesan mucho y ahora mismo son lo que más frena la carga móvil (LCP).
5. Auto-hospedar las fuentes (Anton y DM Sans). Mejora el rendimiento y evita enviar la IP del usuario a Google.
6. **Fotos y contenido propios.** Las fotos de Pixabay son aproximadas y muchas recetas vienen de vídeos de TikTok de otras personas: para posicionar y evitar problemas hace falta foto propia o licencia, y atribución o permiso de las recetas copiadas. Google penaliza el contenido duplicado y la propiedad intelectual ajena es un riesgo legal.
7. Añadir una descripción propia (2-3 frases) a cada receta: hoy muchas solo traen una frase corta.
8. Pasar Lighthouse (móvil) y corregir lo que salga. Objetivo: rendimiento y SEO por encima de 90.

### Límites actuales
- La app en sí (`/#/...`) sigue siendo una SPA con rutas con `#`: no se indexa, y es lo esperado. Lo indexable son la portada, `/recetas` y `/receta/...`.
- Los datos estructurados usan "Meals" como autor: cuando haya autores o recetas de usuarios, habrá que revisarlo.
- Las recetas con macros estimados lo indican en la página pero los datos estructurados incluyen igualmente la nutrición. Si prefieres no mostrarla en Google para las estimadas, es un cambio de una línea.
