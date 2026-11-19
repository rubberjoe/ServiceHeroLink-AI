/**
 * Spanish for the skill-growth features (Skill Growth page, skill tags, avoid rules, career
 * planner, flyer reader, safety review). Merged into ES in es-dict.ts; entries there win.
 * Keys with {0}, {1}… are templates, same as es-dict.ts.
 */
export const ES_GROWTH: Record<string, string> = {
  // ══════════════════════════════════════════════════════════════════════════
  // ── AI features: ServiceHero AI, Matches, AI Insights, Impact, How our AI works ──
  // (Generated templates for ServiceHero AI's basic-mode answers are spread in from heroBasicAnswers().)
  // ══════════════════════════════════════════════════════════════════════════

  // Navigation
  "ServiceHero AI": "ServiceHero AI", "Matches": "Opciones", "AI Insights": "Análisis de IA", "Our AI": "Nuestra IA",
  "Community impact": "Impacto comunitario", "How our AI works": "Cómo funciona nuestra IA",
  "How our AI works · ServiceHeroLink": "Cómo funciona nuestra IA · ServiceHeroLink",

  // ServiceHero AI chat
  "Find me STEM volunteering this weekend": "Búscame voluntariado de STEM este fin de semana",
  "I want to volunteer with animals but have no experience": "Quiero ser voluntario con animales pero no tengo experiencia",
  "Find opportunities that help me build leadership skills": "Busca oportunidades que me ayuden a desarrollar liderazgo",
  "What fits my career interests?": "¿Qué encaja con mis intereses profesionales?",
  "Help me reach my volunteer-hour goal": "Ayúdame a llegar a mi meta de horas de voluntariado",
  "Find opportunities my friends and I can do together": "Busca oportunidades que mis amigos y yo podamos hacer juntos",
  "Tell me about this opportunity. Is it a good fit for me?": "Cuéntame sobre esta oportunidad. ¿Es buena para mí?",
  "What fits me best overall?": "¿Qué me conviene más en general?", "Help me reach my hour goal": "Ayúdame a llegar a mi meta de horas",
  "Find opportunities this weekend": "Busca oportunidades este fin de semana", "Which ones build leadership?": "¿Cuáles desarrollan liderazgo?",
  "Your volunteering assistant. It searches real opportunities and your own records.": "Tu asistente de voluntariado. Busca oportunidades reales y revisa tus propios registros.",
  "Your volunteering assistant (basic mode: answers by rules until the AI is turned on).": "Tu asistente de voluntariado (modo básico: responde con reglas hasta que se active la IA).",
  "Hi {0}! What can I help you find?": "¡Hola, {0}! ¿Qué te puedo ayudar a encontrar?",
  "Hi! What can I help you find?": "¡Hola! ¿Qué te puedo ayudar a encontrar?",
  "I only use real listings and your own records. I'll never apply or change anything without asking you first.": "Solo uso oportunidades reales y tus propios registros. Nunca postularé ni cambiaré nada sin preguntarte primero.",
  "ServiceHero AI is looking that up...": "ServiceHero AI está buscando eso...", "Ask ServiceHero AI": "Pregúntale a ServiceHero AI",
  "Ask about opportunities, your hours, or a career...": "Pregunta sobre oportunidades, tus horas o una carrera...", "Send": "Enviar",
  "Something went wrong.": "Algo salió mal.", "Couldn't reach ServiceHero AI. Check your connection.": "No pudimos conectar con ServiceHero AI. Revisa tu conexión.",
  "ServiceHero AI suggestion": "Sugerencia de ServiceHero AI", "Quick answer from your data": "Respuesta rápida con tus datos",
  "From ServiceHeroLink (real, open listings you're eligible for)": "De ServiceHeroLink (oportunidades reales y abiertas para las que calificas)",
  "Match score {0} out of 100": "Puntaje de compatibilidad {0} de 100", "Match score {0}": "Puntaje de compatibilidad {0}",
  "Answered by {0} (backup AI). AI can make mistakes; listing details come from the cards above.": "Respondido por {0} (IA de respaldo). La IA puede cometer errores; los detalles de las oportunidades vienen de las tarjetas de arriba.",
  "Answered by {0}. AI can make mistakes; listing details come from the cards above.": "Respondido por {0}. La IA puede cometer errores; los detalles de las oportunidades vienen de las tarjetas de arriba.",
  "Basic mode: answered by rules, without an AI model.": "Modo básico: respondido con reglas, sin un modelo de IA.",
  "Application sent": "Solicitud enviada", "Goal set": "Meta establecida", "That didn't work. Try again.": "No funcionó. Inténtalo de nuevo.",
  "Message to the organization (ServiceHero AI drafted it, so check and edit it):": "Mensaje para la organización (ServiceHero AI lo redactó, así que revísalo y edítalo):",
  "Working...": "Trabajando...", "Yes, do it": "Sí, hazlo",
  "Apply to {0}?": "¿Postular a {0}?",
  "Set a {0}-hour goal ({1}) by {2}?": "¿Establecer una meta de {0} horas ({1}) para el {2}?",
  "Set a {0}-hour goal by {1}?": "¿Establecer una meta de {0} horas para el {1}?",
  "Set a {0}-hour goal ({1})?": "¿Establecer una meta de {0} horas ({1})?", "Set a {0}-hour goal?": "¿Establecer una meta de {0} horas?",
  "Apply to {0}": "Postular a {0}",
  "Set a {0}-hour goal ({1}) by {2}": "Establecer una meta de {0} horas ({1}) para el {2}",
  "Set a {0}-hour goal by {1}": "Establecer una meta de {0} horas para el {1}",
  "Set a {0}-hour goal ({1})": "Establecer una meta de {0} horas ({1})", "Set a {0}-hour goal": "Establecer una meta de {0} horas",
  // ServiceHero AI step labels and tool errors
  "Searched opportunities": "Buscó oportunidades", "Checked your top matches": "Revisó tus mejores opciones", "Read the listing": "Leyó la oportunidad",
  "Looked up the organization": "Buscó la organización", "Checked your hours": "Revisó tus horas", "Read your history": "Leyó tu historial",
  "Checked your schedule": "Revisó tu horario", "Planned a career path": "Planeó un camino profesional", "Checked Squad Match": "Revisó Squad Match",
  "Gathered what you need to apply": "Reunió lo que necesitas para postular", "Tried an unknown tool": "Probó una herramienta desconocida",
  "No open opportunity with that id.": "No hay una oportunidad abierta con ese id.", "No organization found matching \"{0}\".": "No se encontró ninguna organización que coincida con \"{0}\".",
  "Arguments weren't valid JSON.": "Los argumentos no eran JSON válido.", "Invalid arguments ({0}).": "Argumentos no válidos ({0}).",
  "That lookup failed. Try again.": "Esa búsqueda falló. Inténtalo de nuevo.", "Unknown tool \"{0}\".": "Herramienta desconocida \"{0}\".",
  "meaning of your request + your match score": "el significado de tu solicitud + tu puntaje de compatibilidad", "your match score": "tu puntaje de compatibilidad",
  // ServiceHero AI basic-mode answers (fixed sentences; the ones with numbers come from heroBasicAnswers below)
  "I couldn't look that up. Try asking another way.": "No pude buscar eso. Intenta preguntarlo de otra forma.",
  "I couldn't find an open opportunity that matches all of that. Try fewer filters, like a different day or a wider distance.": "No encontré una oportunidad abierta que cumpla con todo eso. Prueba con menos filtros, como otro día o una distancia mayor.",
  "I don't have matches for you yet. Add your interests and free days on your profile.": "Todavía no tengo opciones para ti. Agrega tus intereses y días libres en tu perfil.",
  "Set an hour goal on My Hours and I can track your pace.": "Establece una meta de horas en Mis horas y puedo seguir tu ritmo.",
  "Nothing scheduled yet. You told us you're free on no days yet.": "Todavía no hay nada programado. Aún no nos has dicho qué días estás libre.",
  "Add your friends' squad codes on the Squad page first, then ask me again.": "Primero agrega los códigos de equipo de tus amigos en la página Equipo y luego vuelve a preguntarme.",
  "Nothing fits everyone in your squad right now.": "Por ahora nada les queda bien a todos en tu equipo.",
  "These work for everyone in your squad ({0}).": "Estas les sirven a todos en tu equipo ({0}).",
  "Here are your top {0} matches, with why each one fits.": "Aquí están tus {0} mejores opciones, con la razón por la que encaja cada una.",
  "For {0}, the skills that matter most are {1}. Here's a {2} step path using real opportunities.": "Para {0}, las habilidades que más importan son {1}. Aquí tienes un camino de {2} pasos con oportunidades reales.",
  "no description yet.": "aún no hay descripción.",
  "{0} (verified) in {1}: no description yet.": "{0} (verificada) en {1}: aún no hay descripción.",
  "{0} in {1}: no description yet.": "{0} en {1}: aún no hay descripción.",
  "{0} (verified): no description yet.": "{0} (verificada): aún no hay descripción.",
  "{0}: no description yet.": "{0}: aún no hay descripción.",
  ...heroBasicAnswers(), ...aiChains(),

  // Voice button
  "Stop recording": "Detener grabación", "Speak instead of typing": "Habla en vez de escribir", "Stop": "Detener",
  "Allow the microphone to use voice input.": "Permite el micrófono para usar la entrada de voz.", "Didn't catch that. Try again.": "No te entendí. Inténtalo de nuevo.",
  "Couldn't turn that into text.": "No pudimos convertir eso en texto.", "Didn't hear any words. Try again, a little closer to the mic.": "No se escuchó ninguna palabra. Inténtalo de nuevo, un poco más cerca del micrófono.",
  "Couldn't read that recording. Try again.": "No pudimos leer esa grabación. Inténtalo de nuevo.",

  // Matches page
  "Your matches": "Tus opciones", "Ranked for you by meaning, your schedule and the skills you want to build. Every score shows its math.": "Ordenadas para ti según el significado, tu horario y las habilidades que quieres desarrollar. Cada puntaje muestra sus cuentas.",
  "Learning from {0} opportunities you applied to, saved or finished and {1} you skipped.": "Aprendiendo de {0} oportunidades a las que postulaste, guardaste o terminaste y {1} que omitiste.",
  "Learning from {0} opportunity you applied to, saved or finished and {1} you skipped.": "Aprendiendo de {0} oportunidad a la que postulaste, guardaste o terminaste y {1} que omitiste.",
  "Learning from {0} opportunities you applied to, saved or finished.": "Aprendiendo de {0} oportunidades a las que postulaste, guardaste o terminaste.",
  "Learning from {0} opportunity you applied to, saved or finished.": "Aprendiendo de {0} oportunidad a la que postulaste, guardaste o terminaste.",
  "Based on your profile. Apply to, save or skip opportunities and your matches will learn from it.": "Basado en tu perfil. Postula, guarda u omite oportunidades y tus opciones aprenderán de eso.",
  "Tell us about yourself on your profile to get matches by meaning, not just by category.": "Cuéntanos sobre ti en tu perfil para recibir opciones por significado, no solo por categoría.",
  "Couldn't load your matches.": "No pudimos cargar tus opciones.", "Loading your matches": "Cargando tus opciones",
  "No open opportunities fit you right now.": "Ahora no hay oportunidades abiertas que te queden bien.", "Update your profile": "Actualiza tu perfil", "browse everything": "explora todo",
  "Beyond your keywords": "Más allá de tus palabras clave",
  "These are close in meaning to what you like, but none of your interest words appear in them, so a keyword search would have missed them.": "Se parecen en significado a lo que te gusta, pero ninguna de tus palabras de interés aparece en ellas, así que una búsqueda por palabras clave las habría pasado por alto.",
  "{0} open opportunities fit your age and avoid list. Opportunities you can't do (wrong age, ended, full, or on your avoid list) are never shown as matches.": "{0} oportunidades abiertas encajan con tu edad y tu lista de exclusión. Las oportunidades que no puedes hacer (edad no permitida, terminadas, llenas o en tu lista de exclusión) nunca se muestran como opciones.",
  "Hidden gem": "Joya escondida", "View and apply": "Ver y postular", "How this score works": "Cómo funciona este puntaje", "Score": "Puntaje",
  "{0} = {1} × fit {2} + {3} × growth {4}": "{0} = {1} × ajuste {2} + {3} × crecimiento {4}", "{0} = your fit score": "{0} = tu puntaje de ajuste",
  "These weights were learned from what students applied to.": "Estos pesos se aprendieron de lo que los estudiantes solicitaron.",
  "Fit counts {0}%, growth toward your goal skills {1}%.": "El ajuste cuenta {0}%, el crecimiento hacia tus habilidades meta {1}%.",
  "Pick goal skills on": "Elige habilidades meta en", "and growth toward them will count too.": "y el crecimiento hacia ellas también contará.",
  "Can you do it?": "¿Puedes hacerlo?", "Skills you bring": "Habilidades que aportas", "Skills you'd build": "Habilidades que desarrollarías",
  "Next steps": "Próximos pasos", "({0} h so far)": "({0} h hasta ahora)",
  "Fit": "Ajuste", "Growth": "Crecimiento",
  // Eligibility checks (match-explain.ts)
  "Age:": "Edad:", "Date:": "Fecha:", "Spots:": "Lugares:", "Your avoid list:": "Tu lista de exclusión:", "Schedule:": "Horario:", "Distance:": "Distancia:", "Requirements:": "Requisitos:",
  "No age limit": "Sin límite de edad",
  "Ages {0}–{1}. Add your age to your profile to check.": "Edades {0}–{1}. Agrega tu edad a tu perfil para verificar.",
  "Ages {0}+. Add your age to your profile to check.": "Edades {0}+. Agrega tu edad a tu perfil para verificar.",
  "For ages {0}–{1}; you're {2}": "Para edades {0}–{1}; tú tienes {2}", "For ages {0}+; you're {1}": "Para edades {0}+; tú tienes {1}",
  "You're {0}; ages {1}–{2} welcome": "Tienes {0}; edades {1}–{2} son bienvenidas", "You're {0}; ages {1}+ welcome": "Tienes {0}; edades {1}+ son bienvenidas",
  "{0} open": "{0} disponibles", "Full right now": "Lleno por ahora",
  "You asked to avoid {0}": "Pediste evitar {0}", "Starts before {0}": "Empieza antes de las {0}", "Ends after {0}": "Termina después de las {0}",
  "Only on days you asked to avoid": "Solo en días que pediste evitar", "Outdoor work": "Trabajo al aire libre", "Indoor work": "Trabajo en interiores",
  "You're free on {0}": "Estás libre el {0}", "Happens on {0}, which isn't in your free days": "Es el {0}, que no está entre tus días libres",
  "Happens on {0}. Add your free days to check.": "Es el {0}. Agrega tus días libres para verificar.",
  "Remote, no travel": "Remoto, sin viajar", "Less than 1 mile away (your range: {0} mi)": "A menos de 1 milla (tu rango: {0} mi)",
  "{0} miles away (your range: {1} mi)": "A {0} millas (tu rango: {1} mi)", "{0} mile away (your range: {1} mi)": "A {0} milla (tu rango: {1} mi)",
  "Under 1 mi, outside your {0}-mile range": "Menos de 1 mi, fuera de tu rango de {0} millas", "{0} mi, outside your {1}-mile range": "{0} mi, fuera de tu rango de {1} millas",
  "Add your ZIP code to check": "Agrega tu código postal para verificar", "Read before applying: {0}": "Lee antes de postular: {0}",
  "Look at the opportunities below that fit you instead": "Mejor mira las oportunidades de abajo que sí te quedan bien",
  "Read the requirements": "Lee los requisitos", "Apply. The organization reviews every application.": "Postula. La organización revisa cada solicitud.",
  "Save it and check back when a spot opens": "Guárdala y vuelve a revisar cuando se abra un lugar",
  "Log a reflection afterward to show your {0} growth": "Escribe una reflexión después para mostrar tu crecimiento en {0}",
  "Ask ServiceHero AI to help you write your application": "Pídele a ServiceHero AI que te ayude a escribir tu solicitud",

  // Org AI Insights
  "Forecasts of how many volunteers will sign up, early warnings for understaffed events, and help recruiting.": "Pronósticos de cuántos voluntarios se inscribirán, alertas tempranas para eventos con poco personal y ayuda para reclutar.",
  "Your listing is posted. Here's its forecast, and the students who match it are ready to invite below.": "Tu oportunidad ya está publicada. Aquí está su pronóstico, y los estudiantes compatibles están listos para invitar abajo.",
  "Your listing is posted. Add a date or weekly days to it to see a forecast here.": "Tu oportunidad ya está publicada. Agrégale una fecha o días semanales para ver un pronóstico aquí.",
  "Forecasts come from a model trained on SYNTHETIC (made-up but realistic) events, because ServiceHeroLink has {0} real past events so far. Treat them as estimates until real history builds up; the model retrains weekly and switches to real data automatically.": "Los pronósticos vienen de un modelo entrenado con eventos SINTÉTICOS (inventados pero realistas), porque ServiceHeroLink tiene {0} eventos reales pasados hasta ahora. Tómalos como estimaciones hasta que se acumule historial real; el modelo se reentrena cada semana y cambia a datos reales automáticamente.",
  "Forecasts come from a model trained on real ServiceHeroLink events.": "Los pronósticos vienen de un modelo entrenado con eventos reales de ServiceHeroLink.",
  "{0} events look understaffed": "{0} eventos parecen tener poco personal", "1 event looks understaffed": "1 evento parece tener poco personal",
  "{0} ({1}): expect about {2} of {3} spots filled, about {4} short.": "{0} ({1}): se esperan unos {2} de {3} lugares ocupados, faltarían unos {4}.",
  "Upcoming events": "Próximos eventos",
  "No upcoming events to forecast. Add a date or a weekly schedule to a listing, or add shifts on your": "No hay próximos eventos para pronosticar. Agrega una fecha o un horario semanal a una oportunidad, o agrega turnos en tu",
  "High risk": "Riesgo alto", "Watch": "Atención", "On track": "Va bien",
  "{0} (next weekly date) · {1} spots · {2} signed up so far": "{0} (próxima fecha semanal) · {1} lugares · {2} inscritos hasta ahora",
  "{0} (next weekly date) · {1} spots": "{0} (próxima fecha semanal) · {1} lugares",
  "{0} · {1} spots · {2} signed up so far": "{0} · {1} lugares · {2} inscritos hasta ahora",
  "{0} · {1} spots": "{0} · {1} lugares",
  "Expected sign-ups: {0} (likely {1}–{2})": "Inscripciones esperadas: {0} (probablemente {1}–{2})", "{0}% of spots": "{0}% de los lugares",
  "Start recruiting by {0} ({1}+ days ahead works best for events like this).": "Empieza a reclutar para el {0} (con {1}+ días de anticipación funciona mejor para eventos como este).",
  "Invite matched students": "Invitar a estudiantes compatibles",
  "AI recruiting (inviting matched students) unlocks when your organization is verified.": "El reclutamiento con IA (invitar a estudiantes compatibles) se desbloquea cuando tu organización esté verificada.",
  "Last 12 months": "Últimos 12 meses", "Verified counts from ServiceHeroLink records.": "Conteos verificados de los registros de ServiceHeroLink.",
  "Show charts": "Mostrar gráficas", "Show as table": "Mostrar como tabla", "Month": "Mes", "Shift sign-ups": "Inscripciones a turnos",
  "Recruitment by listing": "Reclutamiento por oportunidad", "Listing": "Oportunidad", "Days to first": "Días al primero",
  "Spots filled": "Lugares ocupados", "Invited": "Invitados",
  "{0} → {1} applied within 7 days": "{0} → {1} postularon en 7 días",
  "Applications after an invitation show timing, not proof the invitation caused them.": "Las solicitudes después de una invitación muestran el momento, no prueban que la invitación las causó.",
  "How the forecast works": "Cómo funciona el pronóstico",
  "We tested {0} models on events they had never seen (the newest {1}), after choosing on {2} validation events and training on {3}. The winner was {4} ({5}). Lower error is better.": "Probamos {0} modelos con eventos que nunca habían visto (los {1} más recientes), después de elegir con {2} eventos de validación y entrenar con {3}. El ganador fue {4} ({5}). Menos error es mejor.",
  "Model": "Modelo", "Avg. error (MAE)": "Error prom. (MAE)", "{0} sign-ups": "{0} inscripciones",
  "Average (baseline)": "Promedio (referencia)", "Fill rate × spots (baseline)": "Tasa de ocupación × lugares (referencia)", "Ridge regression": "Regresión Ridge",
  "Random forest": "Bosque aleatorio", "Gradient boosting": "Potenciación del gradiente",
  "average (baseline)": "promedio (referencia)", "fill rate × spots (baseline)": "tasa de ocupación × lugares (referencia)", "ridge regression": "regresión Ridge",
  "random forest": "bosque aleatorio", "gradient boosting": "potenciación del gradiente",
  "The \"likely\" range held the real number for {0}% of test events (it aims for 80%).": "El rango \"probable\" contuvo el número real en {0}% de los eventos de prueba (apunta a 80%).",
  "Checked against {0} real ServiceHeroLink events: average error {1} sign-ups.": "Comparado con {0} eventos reales de ServiceHeroLink: error promedio de {1} inscripciones.",
  "What matters most to the forecast": "Lo que más importa para el pronóstico",
  "Weekend": "Fin de semana", "Month (sin)": "Mes (sen)", "Month (cos)": "Mes (cos)", "School break": "Vacaciones escolares",
  "Holiday season": "Temporada navideña", "Start hour": "Hora de inicio", "Length (hours)": "Duración (horas)", "Days of notice (log)": "Días de anticipación (log)",
  "Spots needed (log)": "Lugares necesarios (log)", "Minimum age": "Edad mínima", "Org's past fill rate": "Tasa de ocupación pasada de la org.",
  "Org has history": "La org. tiene historial", "Students nearby (log)": "Estudiantes cerca (log)", "Cause: {0}": "Causa: {0}",
  "Education & Youth": "Educación y juventud", "Health & Seniors": "Salud y personas mayores", "Arts & History": "Arte e historia", "Food": "Alimentos", "Community": "Comunidad",
  "How much worse the average error gets when that factor is scrambled. It never uses anything about individual volunteers.": "Cuánto empeora el error promedio cuando ese factor se desordena. Nunca usa nada sobre voluntarios individuales.",
  // Model limitations (train.ts) and recruiting strategies (recruit.ts)
  "Trained on SYNTHETIC events: ServiceHeroLink has {0} real past events, and it needs {1} to train on real data. The test scores show the method works on data with known patterns, not how accurate it is for real organizations yet.": "Entrenado con eventos SINTÉTICOS: ServiceHeroLink tiene {0} eventos reales pasados y necesita {1} para entrenar con datos reales. Los puntajes de prueba muestran que el método funciona con datos de patrones conocidos, no qué tan preciso es todavía para organizaciones reales.",
  "Trained on real ServiceHeroLink events. Accuracy can change as the site grows and seasons change.": "Entrenado con eventos reales de ServiceHeroLink. La precisión puede cambiar a medida que el sitio crece y cambian las temporadas.",
  "Predicts sign-ups, not attendance. No-shows aren't modeled yet.": "Predice inscripciones, no asistencia. Las ausencias todavía no se modelan.",
  "Uses only facts about the event and the organization's past events, never anything about individual volunteers.": "Usa solo datos del evento y de los eventos pasados de la organización, nunca nada sobre voluntarios individuales.",
  "Post or share it {0}+ days ahead: the model expects about {1} sign-ups with a month's notice versus {2} now.": "Publícalo o compártelo con {0}+ días de anticipación: el modelo espera unas {1} inscripciones con un mes de aviso, frente a {2} ahora.",
  "Invite the {0} students who are strong matches and haven't applied (one message a week).": "Invita a los {0} estudiantes que son muy compatibles y no han postulado (un mensaje por semana).",
  "Most ServiceHeroLink volunteers are 13-17. If teens can safely do part of this, a 16+ role would reach far more of them.": "La mayoría de los voluntarios de ServiceHeroLink tienen 13-17 años. Si los adolescentes pueden hacer parte de esto de forma segura, un puesto para 16+ llegaría a muchos más.",
  "Weekend shifts draw the most students; consider adding a Saturday option.": "Los turnos de fin de semana atraen a más estudiantes; considera agregar una opción en sábado.",
  "Very early or late start times draw fewer volunteers; a mid-morning or after-school time may fill faster.": "Los horarios muy temprano o muy tarde atraen a menos voluntarios; media mañana o después de la escuela puede llenarse más rápido.",
  "Your description is short. Listings that say exactly what volunteers will do and why it matters are easier to say yes to (try 'Improve with AI').": "Tu descripción es corta. Es más fácil decir que sí a las oportunidades que dicen exactamente qué harán los voluntarios y por qué importa (prueba 'Mejorar con IA').",
  "Mention the skills volunteers will build (teamwork, leadership…): students can filter by skills they want to grow.": "Menciona las habilidades que desarrollarán los voluntarios (trabajo en equipo, liderazgo…): los estudiantes pueden filtrar por las habilidades que quieren desarrollar.",
  // Recruit panel
  "Couldn't load.": "No se pudo cargar.", "Couldn't send.": "No se pudo enviar.",
  "Sent to {0} matched students. You won't see who; they'll see it in their notifications.": "Enviado a {0} estudiantes compatibles. No verás quiénes; lo verán en sus notificaciones.",
  "Sent to {0} matched student. You won't see who; they'll see it in their notifications.": "Enviado a {0} estudiante compatible. No verás quién; lo verá en sus notificaciones.",
  "Finding matched students and drafting an invitation...": "Buscando estudiantes compatibles y redactando una invitación...",
  "{0} students are eligible (age, avoid lists); {1} are strong matches (score 60+) and haven't applied.": "{0} estudiantes califican (edad, listas de exclusión); {1} son muy compatibles (puntaje 60+) y no han postulado.",
  "You only see counts. Students' names and profiles are never shared with you.": "Solo ves conteos. Los nombres y perfiles de los estudiantes nunca se comparten contigo.",
  "Last invitation: {0} to {1} students.": "Última invitación: {0} a {1} estudiantes.",
  "Invitation (drafted by AI; edit it, it's yours)": "Invitación (redactada por IA; edítala, es tuya)", "Invitation (template; edit it)": "Invitación (plantilla; edítala)",
  "Review and send": "Revisar y enviar", "Send this to {0} students? You can send one invitation per listing each week.": "¿Enviar esto a {0} estudiantes? Puedes enviar una invitación por oportunidad cada semana.",
  "Yes, send": "Sí, enviar", "Not yet": "Todavía no", "Sending...": "Enviando...", "Write a little more (at least 20 characters).": "Escribe un poco más (al menos 20 caracteres).",
  // Charts
  "{0} {1} in 12 months": "{0} {1} en 12 meses", "volunteers": "voluntarios", "applications": "solicitudes", "sign-ups": "inscripciones",
  "{0}: {1} hours": "{0}: {1} horas", "{0}: {1} volunteers": "{0}: {1} voluntarios", "{0}: {1} applications": "{0}: {1} solicitudes", "{0}: {1} sign-ups": "{0}: {1} inscripciones",
  "Jan": "ene", "Feb": "feb", "Mar": "mar", "Apr": "abr", "May": "may", "Jun": "jun", "Jul": "jul", "Aug": "ago", "Sep": "sep", "Oct": "oct", "Nov": "nov", "Dec": "dic",

  // Listing AI tools and applicant check
  "Describe it, and AI writes the listing": "Descríbela y la IA escribe la oportunidad",
  "One or two sentences, like “We need teens to sort donated food on Saturday mornings at our pantry in Wheaton.”": "Una o dos oraciones, como “Necesitamos adolescentes para clasificar alimentos donados los sábados por la mañana en nuestra despensa en Wheaton.”",
  "Short description": "Descripción corta", "Writing...": "Escribiendo...", "Write my listing": "Escribir mi oportunidad",
  "Couldn't write a draft.": "No pudimos escribir un borrador.", "Couldn't reach the AI. Try again.": "No pudimos conectar con la IA. Inténtalo de nuevo.",
  "Drafted by AI below. Check every field: it only used what you wrote. Heads up: {0} would send it to a safety review.": "Borrador de la IA abajo. Revisa cada campo: solo usó lo que escribiste. Ojo: {0} la enviaría a una revisión de seguridad.",
  "Drafted by AI below. Check every field: it only used what you wrote.": "Borrador de la IA abajo. Revisa cada campo: solo usó lo que escribiste.",
  "Filled in what we could pick out (the AI isn't on). Finish the rest below. Heads up: {0} would send it to a safety review.": "Llenamos lo que pudimos identificar (la IA no está activada). Termina el resto abajo. Ojo: {0} la enviaría a una revisión de seguridad.",
  "Filled in what we could pick out (the AI isn't on). Finish the rest below.": "Llenamos lo que pudimos identificar (la IA no está activada). Termina el resto abajo.",
  "Couldn't improve it.": "No pudimos mejorarla.", "Couldn't reach the AI.": "No pudimos conectar con la IA.", "Improving...": "Mejorando...", "Improve with AI": "Mejorar con IA",
  "Suggested rewrite (same facts):": "Reescritura sugerida (mismos datos):", "Changes: {0}": "Cambios: {0}", "Use this": "Usar esta", "Keep mine": "Conservar la mía",
  "Reading...": "Leyendo...", "Check against your requirements": "Comparar con tus requisitos", "Couldn't check this application.": "No pudimos revisar esta solicitud.",
  "Couldn't reach the server.": "No pudimos conectar con el servidor.", "Your listing's requirements": "Los requisitos de tu oportunidad",
  "Within your age limits (checked by the system)": "Dentro de tus límites de edad (verificado por el sistema)", "Outside your age limits (checked by the system)": "Fuera de tus límites de edad (verificado por el sistema)",
  "mentioned": "mencionado", "not mentioned": "no mencionado",
  "Checks only the requirements your listing states, using the applicant's own words. Names, school and contact details are never sent to the AI. You decide. “Not mentioned” only means they didn't write about it. You can always ask them.": "Solo revisa los requisitos que indica tu oportunidad, usando las propias palabras del solicitante. Los nombres, la escuela y los datos de contacto nunca se envían a la IA. Tú decides. “No mencionado” solo significa que no escribieron sobre eso. Siempre puedes preguntarles.",
  "{0} “Not mentioned” only means they didn't write about it. You can always ask them.": "{0} “No mencionado” solo significa que no escribieron sobre eso. Siempre puedes preguntarles.",
  "Checks only the requirements your listing states, using the applicant's own words. Names, school and contact details are never sent to the AI. You decide.": "Solo revisa los requisitos que indica tu oportunidad, usando las propias palabras del solicitante. Los nombres, la escuela y los datos de contacto nunca se envían a la IA. Tú decides.",
  "Your listing doesn't state specific requirements, so there's nothing to check.": "Tu oportunidad no indica requisitos específicos, así que no hay nada que revisar.",
  "Keyword check (the AI isn't on): a requirement counts as shown when its key words appear in the application.": "Revisión por palabras clave (la IA no está activada): un requisito cuenta como demostrado cuando sus palabras clave aparecen en la solicitud.",

  // Impact (community + organization)
  "Couldn't load the impact report.": "No pudimos cargar el reporte de impacto.",
  "What students and organizations on ServiceHeroLink have done together. Every number is counted from real records, and each one says how sure it is.": "Lo que estudiantes y organizaciones en ServiceHeroLink han hecho juntos. Cada número se cuenta a partir de registros reales y cada uno indica qué tan seguro es.",
  "How these numbers work": "Cómo funcionan estos números", "Self-reported": "Autorreportado",
  "hours come from shifts an organization marked completed, or hours an organization logged. Students can't add verified hours themselves.": "— las horas vienen de turnos que una organización marcó como completados, o de horas que una organización registró. Los estudiantes no pueden agregar horas verificadas por sí mismos.",
  "hours (from students' own plans) are shown separately and never added to verified totals.": "— las horas (de los planes propios de los estudiantes) se muestran por separado y nunca se suman a los totales verificados.",
  "Practice accounts from the demo are left out.": "Las cuentas de práctica de la demostración se excluyen.",
  "Patterns here show what happened together, not what caused what.": "Los patrones aquí muestran qué ocurrió junto, no qué causó qué.",
  "Updated": "Actualizado", ". Read": ". Lee",
  "Counted": "Contado", "Volunteers with verified hours": "Voluntarios con horas verificadas", 
  "Accepted volunteers who completed": "Voluntarios aceptados que completaron", "Open opportunities": "Oportunidades abiertas",
  "Plus {0} self-reported hours from students' own plans (not verified, not included above).": "Más {0} horas autorreportadas de los planes propios de los estudiantes (sin verificar, no incluidas arriba).",
  "AI summary": "Resumen de IA", "Summary": "Resumen", "Ideas": "Ideas",
  "Written by AI from the counts on this page. Every number in it is checked against those counts; {0} sentences were removed because a number didn't match. It describes patterns, not causes.": "Escrito por IA a partir de los conteos de esta página. Cada número se compara con esos conteos; se eliminaron {0} oraciones porque un número no coincidía. Describe patrones, no causas.",
  "Written by AI from the counts on this page. Every number in it is checked against those counts; 1 sentence was removed because a number didn't match. It describes patterns, not causes.": "Escrito por IA a partir de los conteos de esta página. Cada número se compara con esos conteos; se eliminó 1 oración porque un número no coincidía. Describe patrones, no causas.",
  "Written by AI from the counts on this page. Every number in it is checked against those counts. It describes patterns, not causes.": "Escrito por IA a partir de los conteos de esta página. Cada número se compara con esos conteos. Describe patrones, no causas.",
  "Written by rules from the counts on this page.": "Escrito con reglas a partir de los conteos de esta página.",
  "{0} verified volunteer hours from {1} students so far.": "{0} horas de voluntariado verificadas de {1} estudiantes hasta ahora.",
  "{0} applications so far; verified hours appear once shifts are completed.": "{0} solicitudes hasta ahora; las horas verificadas aparecen cuando se completan los turnos.",
  "{0} is the most active cause ({1} verified hours, {2} applications).": "{0} es la causa más activa ({1} horas verificadas, {2} solicitudes).",
  "Not enough activity yet to compare causes.": "Todavía no hay suficiente actividad para comparar causas.",
  "{0} open opportunities across {1} organizations.": "{0} oportunidades abiertas en {1} organizaciones.",
  "More students are interested in {0} than there are listings.": "Hay más estudiantes interesados en {0} que oportunidades.",
  "Interest and listings are fairly balanced across causes.": "El interés y las oportunidades están bastante equilibrados entre las causas.",
  "Recruit organizations working on {0}.": "Recluta organizaciones que trabajen en {0}.",
  "Keep inviting matched students to listings that are filling slowly.": "Sigue invitando a estudiantes compatibles a las oportunidades que se llenan despacio.",
  "By cause": "Por causa", "Cause": "Causa", "Open listings": "Oportunidades abiertas", "Interested students": "Estudiantes interesados",
  "Interest vs. listings": "Interés vs. oportunidades", "More interest than listings": "Más interés que oportunidades", "More listings than interest": "Más oportunidades que interés",
  "Balanced": "Equilibrado",
  "“More interest than listings” means at least twice as many students chose that cause as there are open listings for it: a place more organizations could help.": "“Más interés que oportunidades” significa que al menos el doble de estudiantes eligió esa causa que oportunidades abiertas hay para ella: un lugar donde más organizaciones podrían ayudar.",
  "Where opportunities are": "Dónde hay oportunidades", "Town": "Pueblo", "Students": "Estudiantes",
  "Student counts are by town only, and shown only when there are at least 5, so no one can be picked out.": "Los conteos de estudiantes son solo por pueblo y se muestran solo cuando hay al menos 5, para que nadie pueda ser identificado.",

  // How our AI works
  "AI that helps students find where they can help, and shows its work": "IA que ayuda a los estudiantes a encontrar dónde pueden ayudar, y que muestra cómo lo hace",
  "ServiceHeroLink uses AI in five ways. Each one has a plain-language explanation, a safeguard, and a test result you can check.": "ServiceHeroLink usa IA de cinco maneras. Cada una tiene una explicación en lenguaje sencillo, una protección y un resultado de prueba que puedes revisar.",
  "Perception: it reads and listens": "Percepción: lee y escucha",
  "Snap a photo of a paper flyer and the AI reads the details off it. Tap the mic and it turns your voice into text, in English or Spanish.": "Toma una foto de un volante de papel y la IA lee los detalles. Toca el micrófono y convierte tu voz en texto, en inglés o español.",
  "Vision and speech models ({0}). Our code checks what comes back: no dates in the past, real ZIP codes, sensible times.": "Modelos de visión y voz ({0}). Nuestro código revisa lo que regresa: sin fechas pasadas, códigos postales reales, horarios razonables.",
  "your browser's speech recognition": "el reconocimiento de voz de tu navegador",
  "Reasoning: it matches by meaning": "Razonamiento: empareja por significado",
  "Every listing and every profile becomes a list of 384 numbers that captures its meaning, so \"I take care of my neighbor's puppy\" lands near animal shelters even without the word \"animal.\" Postgres searches those vectors (pgvector). Then a transparent formula adds your schedule, distance, age rules and the skills you want to grow.": "Cada oportunidad y cada perfil se convierte en una lista de 384 números que captura su significado, así que \"cuido al cachorro de mi vecino\" queda cerca de los refugios de animales aunque no diga la palabra \"animal\". Postgres busca en esos vectores (pgvector). Luego una fórmula transparente suma tu horario, distancia, reglas de edad y las habilidades que quieres desarrollar.",
  "In testing, matching by meaning found a relevant opportunity in the top 5 {0}% of the time, versus {1}% for keyword matching and {2}% by chance.": "En las pruebas, emparejar por significado encontró una oportunidad relevante entre las 5 primeras el {0}% de las veces, frente a {1}% con palabras clave y {2}% por azar.",
  "Every match shows its math: score parts, eligibility checks and skills.": "Cada opción muestra sus cuentas: partes del puntaje, verificaciones de elegibilidad y habilidades.",
  "See your matches": "Ver tus opciones", "Learning: it improves from data": "Aprendizaje: mejora con los datos",
  "Your matches learn from what you apply to, save and skip (relevance feedback). Organizations get a forecast of how many volunteers will sign up, from a gradient-boosted tree model we built and tested against a random forest, ridge regression and simple baselines.": "Tus opciones aprenden de a qué postulas, qué guardas y qué omites (retroalimentación de relevancia). Las organizaciones reciben un pronóstico de cuántos voluntarios se inscribirán, con un modelo de árboles de potenciación del gradiente que construimos y probamos contra un bosque aleatorio, regresión Ridge y referencias simples.",
  "The forecast's average error on events it never saw: {0} sign-ups, versus {1} for the \"average fill rate × spots\" rule of thumb. It is trained on {2}.": "El error promedio del pronóstico en eventos que nunca vio: {0} inscripciones, frente a {1} con la regla práctica \"tasa de ocupación promedio × lugares\". Está entrenado con {2}.",
  "clearly labeled synthetic data until there's enough real history": "datos sintéticos claramente identificados hasta que haya suficiente historial real", "real ServiceHeroLink events": "eventos reales de ServiceHeroLink",
  "The forecast model reports its test error and its confidence range.": "El modelo de pronóstico informa su error de prueba y su rango de confianza.",
  "Natural interaction: ServiceHero AI": "Interacción natural: ServiceHero AI",
  "Ask ServiceHero AI things like \"find me STEM volunteering this weekend\" or \"help me reach my hour goal.\" It's an agent: it decides which of 10 tools to use (search, your hours, your schedule, career paths…), our code runs each tool with your permissions only, and it answers from the results.": "Pregúntale a ServiceHero AI cosas como \"búscame voluntariado de STEM este fin de semana\" o \"ayúdame a llegar a mi meta de horas\". Es un agente: decide cuál de 10 herramientas usar (búsqueda, tus horas, tu horario, caminos profesionales…), nuestro código ejecuta cada herramienta solo con tus permisos y responde con los resultados.",
  "ServiceHero AI never applies or changes anything without your OK. In testing it passed {0} of {1} permission and safety checks.": "ServiceHero AI nunca postula ni cambia nada sin tu visto bueno. En las pruebas pasó {0} de {1} verificaciones de permisos y seguridad.",
  "ServiceHero AI never applies or changes anything without your OK.": "ServiceHero AI nunca postula ni cambia nada sin tu visto bueno.", "It never applies or changes anything without your OK.": "Nunca postula ni cambia nada sin tu visto bueno.",
  "Talk to ServiceHero AI": "Hablar con ServiceHero AI", "Societal impact: it measures what matters": "Impacto social: mide lo que importa",
  "Impact reports count verified volunteer hours and show where more opportunities are needed, like causes where many students are interested but few organizations post. Organizations get help writing listings and inviting matched students.": "Los reportes de impacto cuentan las horas de voluntariado verificadas y muestran dónde se necesitan más oportunidades, como las causas en las que muchos estudiantes están interesados pero pocas organizaciones publican. Las organizaciones reciben ayuda para escribir oportunidades e invitar a estudiantes compatibles.",
  "Every number is counted from records and labeled verified or self-reported. AI-written summaries can't include a number our code didn't count.": "Cada número se cuenta a partir de registros y se etiqueta como verificado o autorreportado. Los resúmenes escritos por IA no pueden incluir un número que nuestro código no contó.",
  "See community impact": "Ver el impacto comunitario", "Safeguards": "Protecciones",
  "People decide": "Las personas deciden", "Fairness": "Equidad", "Checks on the AI": "Controles sobre la IA", "Safe for teens": "Seguro para adolescentes", "Honest about data": "Honestos con los datos",
  "We never send names, emails, phone numbers or ZIP codes to an AI. ServiceHero AI conversations and voice recordings aren't stored. Organizations only see how many students they invite, never who. Town-level counts under 5 students are hidden.": "Nunca enviamos nombres, correos, teléfonos ni códigos postales a una IA. Las conversaciones con ServiceHero AI y las grabaciones de voz no se guardan. Las organizaciones solo ven cuántos estudiantes invitan, nunca quiénes. Los conteos por pueblo de menos de 5 estudiantes se ocultan.",
  "The AI suggests; people decide. Students confirm every application. Organizations approve every message, and the AI never ranks, scores or rejects applicants: it only checks an application against the listing's own stated requirements, with quotes.": "La IA sugiere; las personas deciden. Los estudiantes confirman cada solicitud. Las organizaciones aprueban cada mensaje, y la IA nunca clasifica, puntúa ni rechaza solicitantes: solo compara una solicitud con los requisitos que indica la propia oportunidad, con citas.",
  "We test whether changing only a person's name changes their matches. After we found the meaning model reacted to names, we started removing names before matching; the latest test shows an average change of {0} points and {1}% identical top 5 lists. Applicant checks are name- and school-blind.": "Probamos si cambiar solo el nombre de una persona cambia sus opciones. Después de descubrir que el modelo de significado reaccionaba a los nombres, empezamos a quitar los nombres antes de emparejar; la última prueba muestra un cambio promedio de {0} puntos y {1}% de listas de las 5 primeras idénticas. Las revisiones de solicitantes no consideran nombres ni escuelas.",
  "Matching and applicant checks remove names and schools first, and the forecast never uses anything about individual volunteers.": "El emparejamiento y las revisiones de solicitantes quitan primero los nombres y las escuelas, y el pronóstico nunca usa nada sobre voluntarios individuales.",
  "Answers are structured data our code validates. Quotes must really appear in the source, numbers must match our counts, and ServiceHero AI can only show listings our database returned. Text from users or listings is treated as data, never as instructions (protection against prompt injection).": "Las respuestas son datos estructurados que nuestro código valida. Las citas deben aparecer realmente en la fuente, los números deben coincidir con nuestros conteos y ServiceHero AI solo puede mostrar oportunidades que devolvió nuestra base de datos. El texto de usuarios o de oportunidades se trata como datos, nunca como instrucciones (protección contra la inyección de prompts).",
  "New listings are screened for requests for money, personal contact or private meeting places before going live. Age limits are hard rules. ServiceHero AI points anyone in crisis to a trusted adult or 988.": "Las oportunidades nuevas se revisan para detectar pedidos de dinero, contacto personal o lugares de reunión privados antes de publicarse. Los límites de edad son reglas estrictas. ServiceHero AI dirige a cualquier persona en crisis hacia un adulto de confianza o al 988.",
  "Where we don't have enough real data yet (volunteer demand), the model is trained on synthetic data and every forecast says so. If every AI provider is down, features keep working with simpler rules and tell you.": "Donde todavía no tenemos suficientes datos reales (demanda de voluntarios), el modelo se entrena con datos sintéticos y cada pronóstico lo indica. Si todos los proveedores de IA fallan, las funciones siguen trabajando con reglas más simples y te lo avisan.",
  "Which AI models we use": "Qué modelos de IA usamos",
  "Language and vision: {0}. If one is busy or down, the next one answers; if all are down, the site uses rules. Meaning vectors: all-MiniLM-L6-v2, which runs on our own server, so profile text never leaves it for matching. Demand forecasting: our own gradient-boosted trees, checked against scikit-learn's.": "Lenguaje y visión: {0}. Si uno está ocupado o caído, responde el siguiente; si todos están caídos, el sitio usa reglas. Vectores de significado: all-MiniLM-L6-v2, que corre en nuestro propio servidor, así que el texto del perfil nunca sale de él para emparejar. Pronóstico de demanda: nuestros propios árboles de potenciación del gradiente, comparados con los de scikit-learn.",
  "The AI providers are switched off right now, so every feature is running on its rule-based version. Meaning vectors: all-MiniLM-L6-v2, which runs on our own server, so profile text never leaves it for matching. Demand forecasting: our own gradient-boosted trees, checked against scikit-learn's.": "Los proveedores de IA están apagados ahora, así que cada función corre con su versión basada en reglas. Vectores de significado: all-MiniLM-L6-v2, que corre en nuestro propio servidor, así que el texto del perfil nunca sale de él para emparejar. Pronóstico de demanda: nuestros propios árboles de potenciación del gradiente, comparados con los de scikit-learn.",
  "Test results from {0}. The test sets were written by our team, so they're a check, not an independent benchmark.": "Resultados de las pruebas del {0}. Los conjuntos de prueba los escribió nuestro equipo, así que son una verificación, no una evaluación independiente.",
  "Limitations": "Limitaciones",
  "AI can make mistakes. Listing details always come from the listing itself; check them before you go.": "La IA puede cometer errores. Los detalles de las oportunidades siempre vienen de la propia oportunidad; revísalos antes de ir.",
  "We have little real history yet, so the demand forecast is an estimate until more events happen.": "Todavía tenemos poco historial real, así que el pronóstico de demanda es una estimación hasta que ocurran más eventos.",
  "Matching by meaning is only as good as what you write about yourself. A few sentences on your profile help a lot.": "Emparejar por significado es tan bueno como lo que escribes sobre ti. Unas cuantas oraciones en tu perfil ayudan mucho.",
  "Voice input sends your recording to a speech service to turn it into text (it isn't stored).": "La entrada de voz envía tu grabación a un servicio de voz para convertirla en texto (no se guarda).",

  // Privacy: AI features
  "AI features": "Funciones de IA",
  "Some features send text or images to an AI service (Anthropic Claude, Google Gemini or OpenAI) to be read: listing text, what you type to ServiceHero AI, reflections, and flyer photos. We remove names, emails, phone numbers and ZIP codes first where we can. Voice input sends your recording to Google Gemini or OpenAI to be turned into text (or uses your browser's speech recognition). We don't store ServiceHero AI conversations or voice recordings. We log only which feature used the AI and whether it worked. Matching by meaning runs on our own server. More in": "Algunas funciones envían texto o imágenes a un servicio de IA (Anthropic Claude, Google Gemini u OpenAI) para que los lea: el texto de las oportunidades, lo que le escribes a ServiceHero AI, reflexiones y fotos de volantes. Primero quitamos nombres, correos, teléfonos y códigos postales donde podemos. La entrada de voz envía tu grabación a Google Gemini u OpenAI para convertirla en texto (o usa el reconocimiento de voz de tu navegador). No guardamos las conversaciones con ServiceHero AI ni las grabaciones de voz. Solo registramos qué función usó la IA y si funcionó. El emparejamiento por significado corre en nuestro propio servidor. Más en",

  // ── The 8 career skills ──
  "Career & self-development": "Carrera y desarrollo personal", "Communication": "Comunicación", "Critical thinking": "Pensamiento crítico",
  "Equity & inclusion": "Equidad e inclusión", "Leadership": "Liderazgo", "Professionalism": "Profesionalismo", "Teamwork": "Trabajo en equipo",
  "Technology": "Tecnología", "Self-dev.": "Desarrollo", "Inclusion": "Inclusión", "★ Builds {0}": "★ Desarrolla {0}", "★ {0}": "★ {0}",
  "Learning about yourself, setting goals, and growing on purpose": "Conocerte, ponerte metas y crecer a propósito",
  "Talking, listening, and writing clearly with all kinds of people": "Hablar, escuchar y escribir con claridad con todo tipo de personas",
  "Spotting problems, weighing options, and making good calls": "Detectar problemas, comparar opciones y tomar buenas decisiones",
  "Working respectfully with people of every background and ability": "Trabajar con respeto con personas de todos los orígenes y capacidades",
  "Guiding, teaching, or organizing others toward a goal": "Guiar, enseñar u organizar a otros hacia una meta",
  "Being on time, dependable, and responsible": "Ser puntual, confiable y responsable",
  "Working well with others to get the job done": "Trabajar bien con otros para lograr el objetivo",
  "Using computers, apps, and tools to get work done": "Usar computadoras, apps y herramientas para hacer el trabajo",

  // ── Causes added when duplicate names were merged ──
  "Sports & Recreation": "Deportes y recreación", "Senior Assistance": "Ayuda a personas mayores", "Housing": "Vivienda",

  // ── Skill Growth page ──
  "Skill Growth": "Crecimiento de habilidades",
  "Other apps track your hours. ServiceHeroLink plans what you learn next.": "Otras apps registran tus horas. ServiceHeroLink planea lo que aprendes después.",
  "Skill balance": "Equilibrio de habilidades", "Verified hours": "Horas verificadas", "Goal skills reached": "Habilidades meta logradas",
  "Skill evidence": "Evidencia de habilidades", "Skills I want to build": "Habilidades que quiero desarrollar",
  "Pick 2 or 3. Your matches will favor opportunities that grow these, with less credit for skills you already have lots of hours in.":
    "Elige 2 o 3. Tus opciones darán prioridad a oportunidades que las desarrollen, con menos peso para habilidades en las que ya tienes muchas horas.",
  "Save my goal skills": "Guardar mis habilidades meta", "Saving…": "Guardando…", "Reading…": "Leyendo…",
  "Where your hours went": "En qué se fueron tus horas",
  "Verified hours, split across the skills each listing builds.": "Horas verificadas, repartidas entre las habilidades que desarrolla cada oportunidad.",
  "Log some hours to see your balance.": "Registra algunas horas para ver tu equilibrio.",
  "So far all your hours build one skill. Try something different next.": "Hasta ahora todas tus horas desarrollan una sola habilidad. Prueba algo diferente.",
  "Most of your hours build one or two skills. Try something different next.": "La mayoría de tus horas desarrollan una o dos habilidades. Prueba algo diferente.",
  "You're building a few different skills. Nice variety.": "Estás desarrollando varias habilidades. ¡Buena variedad!",
  "Your hours are spread across many skills. Great balance!": "Tus horas están repartidas entre muchas habilidades. ¡Gran equilibrio!",
  "{0} / {1} h · {2} evidence": "{0} / {1} h · evidencias: {2}",
  "No verified hours yet.": "Todavía no tienes horas verificadas.", "Find an opportunity": "Busca una oportunidad",
  "that builds your goal skills.": "que desarrolle tus habilidades meta.",
  "Reflect on a shift": "Reflexiona sobre un turno",
  "Write 2-3 sentences about what you actually did. We pick out the skills you used and quote the sentence that proves it.":
    "Escribe 2 o 3 oraciones sobre lo que hiciste. Identificamos las habilidades que usaste y citamos la oración que lo demuestra.",
  "Which opportunity?": "¿Qué oportunidad?", "Not linked to a listing": "Sin vincular a una oportunidad", "What did you do?": "¿Qué hiciste?",
  "e.g. I showed two new volunteers how to sort cans. A lady only spoke Spanish, so I helped her find what she needed.":
    "p. ej. Les enseñé a dos voluntarios nuevos a clasificar latas. Una señora solo hablaba español, así que la ayudé a encontrar lo que necesitaba.",
  "Save reflection": "Guardar reflexión", "Delete reflection": "Eliminar reflexión",
  "Found {0} skills you practiced. They're saved below.": "Encontramos {0} habilidades que practicaste. Están guardadas abajo.",
  "Found 1 skill you practiced. They're saved below.": "Encontramos 1 habilidad que practicaste. Está guardada abajo.",
  "We couldn't spot a specific skill in that one. Try describing one thing you did and how.":
    "No encontramos una habilidad específica. Intenta describir una cosa que hiciste y cómo la hiciste.",
  "Practiced {0}:": "Practicaste {0}:",
  "Career path planner": "Planificador de carrera",
  "Type a career you're curious about. We pick the 3 skills it needs and build a plan from real listings near you.":
    "Escribe una carrera que te interese. Elegimos las 3 habilidades que necesita y armamos un plan con oportunidades reales cerca de ti.",
  "e.g. I want to be a nurse": "p. ej. Quiero ser enfermera", "Build my plan": "Armar mi plan", "Planning…": "Planeando…",
  "Skills for this path:": "Habilidades para este camino:",
  "No open listings build these skills right now. Check back soon.": "Ahora no hay oportunidades abiertas que desarrollen estas habilidades. Vuelve pronto.",
  "Make these my goal skills": "Hacer de estas mis habilidades meta",
  "Written by AI using only listings our code found and checked.": "Escrito por IA usando solo oportunidades que nuestro código encontró y revisó.",
  "The AI's plan mentioned a listing we didn't give it, so we threw it out and built this one from your top matches.":
    "El plan de la IA mencionó una oportunidad que no le dimos, así que lo descartamos y armamos este con tus mejores opciones.",
  "Built from the listings that grow these skills the most for you.": "Armado con las oportunidades que más desarrollan estas habilidades para ti.",
  "Step {0}: {1}": "Paso {0}: {1}",
  "Résumé bullets": "Puntos para tu currículum",
  "Drafts from your verified hours and your own reflections. Edit them so they sound like you.":
    "Borradores a partir de tus horas verificadas y tus propias reflexiones. Edítalos para que suenen como tú.",
  "Draft my bullets": "Crear mis borradores", "Draft again": "Crear otra vez", "Drafting…": "Creando…",
  "You need some verified hours first. Once an organization confirms your hours, come back here.":
    "Primero necesitas horas verificadas. Cuando una organización confirme tus horas, vuelve aquí.",
  "Copy all": "Copiar todo", "Copied": "Copiado",
  "Hours are added by our code from your verified record, never by the AI.": "Las horas las agrega nuestro código desde tu registro verificado, nunca la IA.",
  "(Basic drafts: AI isn't turned on.)": "(Borradores básicos: la IA no está activada.)",
  "AI features are running in basic mode on this site. Everything still works with simpler rules.":
    "Las funciones de IA están en modo básico en este sitio. Todo sigue funcionando con reglas más simples.",
  "Sign in with a student account to see your skill growth.": "Inicia sesión con una cuenta de estudiante para ver el crecimiento de tus habilidades.",
  "Couldn't save that reflection.": "No se pudo guardar esa reflexión.", "Couldn't build a plan.": "No se pudo armar un plan.",
  "Write at least a sentence or two about what you did.": "Escribe al menos una o dos oraciones sobre lo que hiciste.",
  "Tell us a career you're curious about.": "Dinos una carrera que te interese.",

  // ── Reasons on cards ──
  "Builds {0}, one of your goal skills ({1} hours so far)": "Desarrolla {0}, una de tus habilidades meta ({1} horas hasta ahora)",
  "Builds {0}, one of your goal skills ({1} hour so far)": "Desarrolla {0}, una de tus habilidades meta ({1} hora hasta ahora)",
  "Uses what you're good at: {0}": "Usa lo que se te da bien: {0}",
  "Close to what you wrote about yourself": "Parecido a lo que escribiste sobre ti",
  // More specific "Builds …" templates must come before "Builds {0}"
  "Builds {0} at {1}, close to the work you want to do.": "Desarrolla {0} en {1}, cerca del trabajo que quieres hacer.",
  "Builds {0} at {1}.": "Desarrolla {0} en {1}.",
  "Builds {0}": "Desarrolla {0}",

  // ── My Hours ──
  "Skills your hours built": "Habilidades que desarrollaron tus horas",
  "Each shift's hours are split across the career skills that listing builds.": "Las horas de cada turno se reparten entre las habilidades que desarrolla esa oportunidad.",
  "Pick 2–3 skills you want to build": "Elige 2 o 3 habilidades que quieras desarrollar", "and we'll track them here.": "y las seguiremos aquí.",
  "Balance is 0 when every hour builds one skill and 100 when hours are spread evenly across all 8.":
    "El equilibrio es 0 cuando todas las horas desarrollan una sola habilidad y 100 cuando se reparten por igual entre las 8.",
  "Hours your organizations confirmed: completed shifts and hours they logged for you.":
    "Horas que confirmaron tus organizaciones: turnos completados y horas que registraron para ti.",
  "Track the skills you're building": "Sigue las habilidades que estás desarrollando",
  "Hours logged by the organization": "Horas registradas por la organización",

  // ── Profile: skills to build and avoid ──
  "Pick 2 or 3. Your matches will favor opportunities that grow these skills, and you can track them on":
    "Elige 2 o 3. Tus opciones darán prioridad a oportunidades que desarrollen estas habilidades, y puedes seguirlas en",
  "Anything you want to avoid?": "¿Algo que quieras evitar?",
  "Say it in your own words, like \"allergic to cats, nothing before 9, not on Sundays\". Listings that break these rules are never shown to you.":
    "Dilo con tus propias palabras, como \"alergia a los gatos, nada antes de las 9, los domingos no\". Nunca verás oportunidades que rompan estas reglas.",
  "e.g. I can't do mornings and I'm scared of dogs": "p. ej. No puedo en las mañanas y me dan miedo los perros",
  "We'll hide:": "Ocultaremos:", "Save to see the rules we understood.": "Guarda para ver las reglas que entendimos.",
  "No {0}": "Sin {0}", "Nothing before {0}": "Nada antes de las {0}", "Nothing after {0}": "Nada después de las {0}",
  "Not on Mondays": "Los lunes no", "Not on Tuesdays": "Los martes no", "Not on Wednesdays": "Los miércoles no",
  "Not on Thursdays": "Los jueves no", "Not on Fridays": "Los viernes no", "Not on Saturdays": "Los sábados no", "Not on Sundays": "Los domingos no",
  "Indoors only": "Solo bajo techo", "Outdoors only": "Solo al aire libre",

  // ── Find Opportunities ──
  "{0} listings are hidden because of what you asked to avoid.": "{0} oportunidades están ocultas por lo que pediste evitar.",
  "1 listing is hidden because of what you asked to avoid.": "1 oportunidad está oculta por lo que pediste evitar.",
  "Change that": "Cambiar eso",

  // ── Opportunity details ──
  "Skills this builds": "Habilidades que desarrolla", "Helpful skills to have": "Habilidades útiles",
  "Tagged by AI. Each quote was checked to really appear in this listing.": "Etiquetado por IA. Revisamos que cada cita aparezca de verdad en esta oportunidad.",
  "Tagged by keyword rules.": "Etiquetado con reglas de palabras clave.",
  "Fit {0}": "Ajuste {0}", "Growth {0}": "Crecimiento {0}",
  "(how well it suits you) and": "(qué tan bien te queda) y",
  "(how much it builds the skills you want) make {0}%.": "(cuánto desarrolla las habilidades que quieres) dan {0}%.",
  "(how much it builds the skills you want) make": "(cuánto desarrolla las habilidades que quieres) dan",
  "Each point on the chart is one part of the score. The further it reaches, the better that part fits.":
    "Cada punto del gráfico es una parte de la puntuación. Cuanto más lejos llega, mejor encaja esa parte.",
  "This listing is hidden from your recommendations because of your avoid rules:": "Esta oportunidad está oculta en tus recomendaciones por tus reglas para evitar:",
  "Change them": "Cambiarlas",

  // ── Create opportunity: flyer and safety review ──
  "Have a paper flyer? Snap it.": "¿Tienes un volante en papel? Tómale una foto.",
  "We'll read the photo and fill in the form below. Check everything before you post.": "Leeremos la foto y llenaremos el formulario. Revisa todo antes de publicar.",
  "Take or choose a photo": "Tomar o elegir una foto", "Reading flyer…": "Leyendo el volante…",
  "Filled in from your flyer. Please check every field.": "Llenado con tu volante. Revisa cada campo.",
  "Couldn't read that flyer.": "No se pudo leer ese volante.",
  "Street address (a public place)": "Dirección (un lugar público)",
  "Your listing was saved and is waiting for a quick safety review.": "Tu oportunidad se guardó y espera una revisión de seguridad rápida.",
  "Because students as young as 13 use ServiceHeroLink, listings that might ask for money or personal details, or that may not be safe for minors, are checked by a person before they go live. We noticed:":
    "Como estudiantes desde los 13 años usan ServiceHeroLink, una persona revisa antes de publicarlas las oportunidades que podrían pedir dinero o datos personales, o que podrían no ser seguras para menores. Notamos:",
  "Back to dashboard": "Volver al panel",
  "Asks volunteers for money": "Pide dinero a los voluntarios", "Asks for personal information": "Pide información personal",
  "May not be safe for minors": "Puede no ser seguro para menores", "Meeting place isn't public": "El lugar de encuentro no es público",

  // ── Organization: Your opportunities page ──
  "Your opportunities": "Tus oportunidades",
  "Open, close and check on every listing your organization has posted.": "Abre, cierra y revisa cada oportunidad que tu organización ha publicado.",
  "New opportunity": "Nueva oportunidad", "All ({0})": "Todas ({0})", "Open ({0})": "Abiertas ({0})", "In review ({0})": "En revisión ({0})",
  "Drafts ({0})": "Borradores ({0})", "Closed ({0})": "Cerradas ({0})", "Filled": "Completa", "Waiting for safety review": "Esperando revisión de seguridad",
  "Removed by an admin": "Eliminada por un administrador", "No opportunities yet.": "Todavía no hay oportunidades.", "Post your first one": "Publica la primera",
  "Nothing here with this status.": "No hay nada con este estado.", "No date set": "Sin fecha", "{0}/{1} spots filled": "{0}/{1} lugares ocupados",
  "{0} applications": "{0} solicitudes", "{0} application": "{0} solicitud", "{0} waiting for your review": "{0} esperando tu revisión",
  "An admin will look at this before students can see it.": "Un administrador la revisará antes de que los estudiantes puedan verla.",
  "Publish": "Publicar", "Reopen": "Reabrir", "Saving...": "Guardando...",

  // ── Editing listings, dates, ended events, age limits (retest fixes) ──
  "Open (demo)": "Abierta (demo)", "Edit opportunity": "Editar oportunidad", "Save changes": "Guardar cambios",
  "Back to your opportunities": "Volver a tus oportunidades", "Couldn't save your changes.": "No se pudieron guardar tus cambios.",
  "Next shift {0}": "Próximo turno: {0}", "Every {0}": "Cada {0}",
  "Every Monday": "Cada lunes", "Every Tuesday": "Cada martes", "Every Wednesday": "Cada miércoles", "Every Thursday": "Cada jueves",
  "Every Friday": "Cada viernes", "Every Saturday": "Cada sábado", "Every Sunday": "Cada domingo",
  "This event has ended.": "Este evento ya terminó.", "It's no longer taking applications.": "Ya no acepta solicitudes.",
  "Find upcoming opportunities": "Buscar próximas oportunidades", "Ended": "Terminado",
  "This opportunity is for ages {0}.": "Esta oportunidad es para edades de {0}.",
  "Your age is outside that range, so you can't apply.": "Tu edad está fuera de ese rango, así que no puedes postularte.",
  "See opportunities that fit": "Ver oportunidades que te quedan",
  "Under 1 mi": "A menos de 1 mi", "Less than 1 mile away": "A menos de 1 milla", "{0} open spot": "{0} lugar disponible",
  "{0} open spot (accepted volunteers)": "{0} lugar disponible (voluntarios aceptados)",
  "Mark reviewing": "Marcar en revisión", "Mark completed": "Marcar como completada",
  "How many hours did they volunteer?": "¿Cuántas horas fue voluntario/a?", "Save as completed": "Guardar como completada",
  "These hours are added to the student's verified hours.": "Estas horas se suman a las horas verificadas del estudiante.",
  "Hours should be more than 0 and at most 24.": "Las horas deben ser más de 0 y como máximo 24.",
  "This event has ended": "Este evento ya terminó", "You're outside the age range for this opportunity.": "Estás fuera del rango de edad de esta oportunidad.",
  "Hands-on experience at {0}, close to the work you want to do.": "Experiencia práctica en {0}, cerca del trabajo que quieres hacer.",

  // ── Student: scan a flyer + my own plans ──
  "Scan a flyer": "Escanear un volante", "Found a flyer?": "¿Encontraste un volante?",
  "Scan a volunteer flyer you saw at school, a store or a library. We'll check whether it's already on ServiceHeroLink. If it isn't, you can save it as your own plan. Only you will see it.":
    "Escanea un volante de voluntariado que viste en la escuela, una tienda o una biblioteca. Revisaremos si ya está en ServiceHeroLink. Si no está, puedes guardarlo como tu propio plan. Solo tú lo verás.",
  "Reading the flyer...": "Leyendo el volante...", "Take or upload a photo": "Toma o sube una foto",
  "Take a picture, or pick a saved image. We'll read the details off the flyer for you.": "Toma una foto o elige una imagen guardada. Leeremos los detalles del volante por ti.",
  "Photo reading isn't on yet": "La lectura de fotos aún no está activada",
  "It turns on when the site's AI is set up. You can type the details in for now.": "Se activa cuando la IA del sitio esté configurada. Por ahora puedes escribir los detalles.",
  "Type it in instead": "Escríbelo en su lugar", "Copy the name, date and place from the flyer.": "Copia el nombre, la fecha y el lugar del volante.",
  "Here's what we read from the flyer. Check it and fix anything that's wrong.": "Esto es lo que leímos del volante. Revísalo y corrige lo que esté mal.",
  "What is it? *": "¿Qué es? *", "e.g. Park cleanup": "p. ej. Limpieza del parque", "Who's running it?": "¿Quién lo organiza?",
  "e.g. Wheaton Park District": "p. ej. Distrito de Parques de Wheaton", "Starts": "Empieza", "Ends": "Termina", "Where?": "¿Dónde?",
  "Street address or place name": "Dirección o nombre del lugar", "Notes": "Notas", "What you'll do, what to bring...": "Qué harás, qué llevar...",
  "Looking...": "Buscando...", "Check if it's already on ServiceHeroLink": "Ver si ya está en ServiceHeroLink", "Start over": "Empezar de nuevo",
  "This looks like it's already here": "Parece que ya está aquí", "Similar opportunities on ServiceHeroLink": "Oportunidades parecidas en ServiceHeroLink",
  "Signing up through ServiceHeroLink means the organization can verify your hours.": "Si te inscribes por ServiceHeroLink, la organización puede verificar tus horas.",
  "Probably the same one": "Probablemente es la misma", "View and sign up": "Ver e inscribirme",
  "Same organization: {0}": "Misma organización: {0}", "Similar organization name: {0}": "Nombre de organización parecido: {0}",
  "Similar title": "Título parecido", "Same date": "Misma fecha", "Also in {0}": "También en {0}", "Same ZIP code": "Mismo código postal",
  "Same cause: {0}": "Misma causa: {0}", "Very similar description": "Descripción muy parecida",
  "Also happens on Mondays": "También los lunes", "Also happens on Tuesdays": "También los martes", "Also happens on Wednesdays": "También los miércoles",
  "Also happens on Thursdays": "También los jueves", "Also happens on Fridays": "También los viernes", "Also happens on Saturdays": "También los sábados",
  "Also happens on Sundays": "También los domingos",
  "None of these is it?": "¿No es ninguna de estas?",
  "Save “{0}” as your own plan instead. Only you will see it.": "Guarda “{0}” como tu propio plan. Solo tú lo verás.",
  "Save it to my plans": "Guardarlo en mis planes", "It's not on ServiceHeroLink yet": "Todavía no está en ServiceHeroLink",
  "You can still save “{0}” as your own plan. It won't be posted for anyone else. Only you will see it, on My Shifts and in your calendar.":
    "Aún puedes guardar “{0}” como tu propio plan. No se publicará para nadie más. Solo tú lo verás, en Mis turnos y en tu calendario.",
  "Back to the details": "Volver a los detalles", "Saved to your plans": "Guardado en tus planes",
  "“{0}” is on your My Shifts page. Only you can see it.": "“{0}” está en tu página Mis turnos. Solo tú puedes verlo.",
  "Hours from your own plans aren't verified by an organization, so they're shown apart from your verified hours.":
    "Las horas de tus propios planes no las verifica una organización, así que se muestran aparte de tus horas verificadas.",
  "Go to My Shifts": "Ir a Mis turnos", "Add to my calendar (.ics)": "Agregar a mi calendario (.ics)", "Scan another": "Escanear otro",
  "My own plans": "Mis propios planes",
  "Opportunities you found yourself. Only you can see these, and their hours aren't verified by an organization.":
    "Oportunidades que encontraste por tu cuenta. Solo tú las ves, y sus horas no las verifica una organización.",
  "No plans yet. Found a flyer? Scan it and we'll check if it's on ServiceHeroLink first.":
    "Aún no tienes planes. ¿Encontraste un volante? Escanéalo y primero revisaremos si está en ServiceHeroLink.",
  "No date yet": "Sin fecha todavía", "How many hours?": "¿Cuántas horas?", "I did it": "Lo hice", "Not going": "No voy", "Going after all": "Sí voy",
  "Done": "Hecho", "{0} hours (not verified)": "{0} horas (sin verificar)",
  "Plus {0} hours from your own plans (not verified)": "Más {0} horas de tus propios planes (sin verificar)",
  "Plus {0} hour from your own plans (not verified)": "Más {0} hora de tus propios planes (sin verificar)",
  "Saw a volunteer flyer somewhere?": "¿Viste un volante de voluntariado en algún lugar?", "Scan it": "Escanéalo", "to see if it's here.": "para ver si está aquí.",
  "Reading photos needs the AI, which isn't turned on yet. Type the details in instead.": "Leer fotos necesita la IA, que aún no está activada. Escribe los detalles en su lugar.",
  "Couldn't read that flyer. Try again, or type the details in.": "No pudimos leer ese volante. Inténtalo de nuevo o escribe los detalles.",
  "Something went wrong reading that flyer. Try again, or type the details in.": "Algo salió mal al leer ese volante. Inténtalo de nuevo o escribe los detalles.",
  "Something went wrong. Try again.": "Algo salió mal. Inténtalo de nuevo.", "Couldn't save it. Try again.": "No se pudo guardar. Inténtalo de nuevo.",
  "Give it a title, like \"Park cleanup\".": "Ponle un título, como \"Limpieza del parque\".", "That date doesn't look right.": "Esa fecha no parece correcta.",
  "The end time needs to be after the start time.": "La hora de fin debe ser después de la hora de inicio.",
  "You have a lot of saved plans. Delete some old ones first.": "Tienes muchos planes guardados. Primero elimina algunos viejos.",

  // Generic "Save …" templates go last so “Save “{0}” as your own plan instead…” above wins
  "Save {0}?": "¿Guardar {0}?", "Save {0}": "Guardar {0}",
};

// ── Generators for ServiceHero AI's basic-mode answers (hero/basic.ts) ──
// Each answer is built from optional / singular-or-plural pieces, so every combination becomes one template.
type Alt = [string, string];
function combos(parts: (Alt | Alt[])[]): Record<string, string> {
  let acc: Alt[] = [["", ""]];
  for (const p of parts) {
    const alts = (Array.isArray(p[0]) ? p : [p]) as Alt[];
    acc = acc.flatMap(([e, s]) => alts.map(([ae, as]): Alt => [e + ae, s + as]));
  }
  const num = (t: string) => { let i = 0; return t.replace(/\{\}/g, () => `{${i++}}`); };
  const out: Record<string, string> = {};
  for (const [e, s] of acc) out[num(e)] = num(s);
  return out;
}

function heroBasicAnswers(): Record<string, string> {
  const NONE: Alt = ["", ""];
  const hidden: Alt[] = [
    NONE,
    [" 1 listing was left out because of your age, your avoid list, or no open spots.", " 1 oportunidad se dejó fuera por tu edad, tu lista de exclusión o por no tener lugares disponibles."],
    [" {} listings were left out because of your age, your avoid list, or no open spots.", " {} oportunidades se dejaron fuera por tu edad, tu lista de exclusión o por no tener lugares disponibles."],
  ];
  const search = {
    ...combos([[["I found 1 opportunity that fit, ranked by {}.", "Encontré 1 oportunidad que encaja, ordenada por {}."]], hidden]),
    ...combos([
      [
        ["I found {} opportunities that fit; here are the top {}, ranked by {}.", "Encontré {} oportunidades que encajan; aquí están las {} mejores, ordenadas por {}."],
        ["I found {} opportunities that fit, ranked by {}.", "Encontré {} oportunidades que encajan, ordenadas por {}."],
      ],
      hidden,
    ]),
  };

  const have: Alt = ["You have {} verified hours.", "Tienes {} horas verificadas."];
  const goalOpts: Alt[] = [
    [" Your goal is {} hours, so {} to go.", " Tu meta es de {} horas, así que faltan {}."],
    [" Your {} goal is {} hours, so {} to go.", " Tu meta de {} es de {} horas, así que faltan {}."],
  ];
  const weekOpts: Alt[] = [
    [" With 1 week left, that's about {} hours a week", " Con 1 semana restante, son unas {} horas por semana"],
    [" With {} weeks left, that's about {} hours a week", " Con {} semanas restantes, son unas {} horas por semana"],
  ];
  const paceOpts: Alt[] = [
    [", more than your recent {} a week.", ", más que tus {} recientes por semana."],
    [", and you're on pace.", ", y vas a buen ritmo."],
    [".", "."],
  ];
  const progress: Record<string, string> = {
    ...combos([[have], [[" Set an hour goal on My Hours and I can track your pace.", " Establece una meta de horas en Mis horas y puedo seguir tu ritmo."]]]),
  };
  for (const g of goalOpts) {
    Object.assign(progress, combos([[have], [g]]));
    for (const w of weekOpts) for (const p of paceOpts) Object.assign(progress, combos([[have], [g], [w], [p]]));
  }

  const history = combos([
    [
      ["You've done 1 verified activity recently, most recently {} at {}. You also have ", "Has hecho 1 actividad verificada recientemente, la más reciente {} en {}. También tienes "],
      ["You've done {} verified activities recently, most recently {} at {}. You also have ", "Has hecho {} actividades verificadas recientemente, la más reciente {} en {}. También tienes "],
    ],
    [["1 application", "1 solicitud"], ["{} applications", "{} solicitudes"]],
    [[" and wrote ", " y escribiste "]],
    [["1 reflection.", "1 reflexión."], ["{} reflections.", "{} reflexiones."]],
  ]);
  const noHistory = combos([
    [["No verified volunteering yet. You have ", "Todavía no tienes voluntariado verificado. Tienes "]],
    [["1 application", "1 solicitud"], ["{} applications", "{} solicitudes"]],
    [[" so far.", " hasta ahora."]],
  ]);
  const schedule = combos([
    [["Your next shift is {} on {} ({}). You have ", "Tu próximo turno es {} el {} ({}). Tienes "]],
    [["1 upcoming shift", "1 turno próximo"], ["{} upcoming shifts", "{} turnos próximos"]],
    [[" and ", " y "]],
    [["1 own plan.", "1 plan propio."], ["{} own plans.", "{} planes propios."]],
  ]);
  const org = combos([
    [["{}", "{}"]],
    [NONE, [" (verified)", " (verificada)"]],
    [NONE, [" in {}", " en {}"]],
    [[": {}", ": {}"]],
    [[" They have 1 open opportunity.", " Tienen 1 oportunidad abierta."], [" They have {} open opportunities.", " Tienen {} oportunidades abiertas."]],
  ]);
  const details = combos([
    [["{} at {}.", "{} en {}."]],
    [NONE, [" When: {}.", " Cuándo: {}."]],
    [[" Ages {}. {} spots left. Requirements: {}.", " Edades {}. Quedan {} lugares. Requisitos: {}."]],
    [[" You're eligible.", " Calificas."], [" You're not eligible for this one.", " No calificas para esta."]],
  ]);
  const draft = combos([
    [["Draft for {} (edit it before you send): \"I'd like to volunteer with {}", "Borrador para {} (edítalo antes de enviar): \"Me gustaría hacer voluntariado con {}"]],
    [NONE, [" because I care about {}", " porque me importa {}"]],
    [[".", "."]],
    [NONE, [" I've volunteered at {}.", " He sido voluntario en {}."]],
    [NONE, [" I can bring {}.", " Puedo aportar {}."]],
    [["\"", "\""]],
    [NONE, [" They also ask: {}", " También preguntan: {}"]],
  ]);
  // Longest first: a shorter template with a lazy {} at the end would swallow the longer one's tail
  const all = {
    ...search, ...progress, ...history, ...noHistory, ...schedule, ...org, ...details, ...draft,
    "Nothing scheduled yet. You told us you're free on {0}.": "Todavía no hay nada programado. Dijiste que estás libre el {0}.",
  };
  return Object.fromEntries(Object.entries(all).sort((a, b) => b[0].length - a[0].length));
}

// The AI services' names in the order they were tried, e.g. "Google Gemini, then OpenAI"
function aiChains(): Record<string, string> {
  const AI_NAMES = ["Claude", "Google Gemini", "OpenAI"];
  const out: Record<string, string> = {};
  for (const a of AI_NAMES) for (const b of AI_NAMES) {
    if (a === b) continue;
    out[`${a}, then ${b}`] = `${a}, luego ${b}`;
    for (const c of AI_NAMES) if (c !== a && c !== b) out[`${a}, then ${b}, then ${c}`] = `${a}, luego ${b}, luego ${c}`;
  }
  return out;
}
