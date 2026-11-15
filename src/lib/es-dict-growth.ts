/**
 * Spanish for the skill-growth features (Skill Growth page, skill tags, avoid rules, career
 * planner, flyer reader, safety review). Merged into ES in es-dict.ts; entries there win.
 * Keys with {0}, {1}… are templates, same as es-dict.ts.
 */
export const ES_GROWTH: Record<string, string> = {
  // ── The 8 career skills ──
  "Career & self-development": "Carrera y desarrollo personal", "Communication": "Comunicación", "Critical thinking": "Pensamiento crítico",
  "Equity & inclusion": "Equidad e inclusión", "Leadership": "Liderazgo", "Professionalism": "Profesionalismo", "Teamwork": "Trabajo en equipo",
  "Technology": "Tecnología", "Self-dev.": "Desarrollo", "Inclusion": "Inclusión", "★ {0}": "★ {0}",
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
};
