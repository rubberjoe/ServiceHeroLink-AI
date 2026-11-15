import { ES_GROWTH } from "./es-dict-growth";

/**
 * English → Spanish for every piece of fixed text on the site.
 * The DOM translator in i18n.tsx looks text up here (whitespace-trimmed) when Español is picked.
 * Keys with {0}, {1}… are templates: the parts in braces are copied over (and translated too if they are in this list).
 */
export const ES: Record<string, string> = {
  // ── Navigation & global ──
  "About": "Acerca de", "About ServiceHeroLink": "Acerca de ServiceHeroLink", "Admin": "Administración",
  "Applicants": "Solicitantes", "Applications": "Solicitudes", "Audit log": "Registro de auditoría",
  "Browse Opportunities": "Explorar oportunidades", "Browse opportunities": "Explorar oportunidades", "Browse": "Explorar",
  "Certificates": "Certificados", "Check-in": "Registro", "Dashboard": "Panel", "Day-of": "Día del evento",
  "Discover": "Descubrir", "Find Opportunities": "Buscar oportunidades", "Find opportunities": "Buscar oportunidades", "Find": "Buscar",
  "Home": "Inicio", "Hours": "Horas", "Impact": "Impacto", "Log in": "Iniciar sesión", "Map": "Mapa",
  "My Applications": "Mis solicitudes", "My Hours": "Mis horas", "My Shifts": "Mis turnos",
  "Opportunities": "Oportunidades", "Organizations": "Organizaciones", "Profile": "Perfil", "Quick start": "Inicio rápido",
  "Repeat shifts": "Turnos repetidos", "Reports": "Reportes", "Schedule": "Horario", "Shifts": "Turnos", "Sign up": "Registrarse",
  "Squad": "Equipo", "Stories": "Historias", "Student stories": "Historias de estudiantes", "Users": "Usuarios",
  "More": "Más", "Open menu": "Abrir menú", "Close menu": "Cerrar menú", "Close": "Cerrar", "Main": "Principal",
  "Sign in": "Iniciar sesión", "Sign out": "Cerrar sesión", "Help": "Ayuda", "Privacy": "Privacidad",
  "Not affiliated with VolunteerMatch.org": "Sin afiliación con VolunteerMatch.org",
  "· Not affiliated with VolunteerMatch.org": "· Sin afiliación con VolunteerMatch.org",
  "ServiceHeroLink home": "Inicio de ServiceHeroLink", "Skip to main content": "Saltar al contenido principal",
  "Accessibility options": "Opciones de accesibilidad",
  "ServiceHeroLink — Find Volunteer Opportunities That Fit You": "ServiceHeroLink — Encuentra oportunidades de voluntariado para ti",
  "ServiceHeroLink — Find volunteer opportunities that fit you": "ServiceHeroLink — Encuentra oportunidades de voluntariado para ti",
  "{0} — ServiceHeroLink": "{0} — ServiceHeroLink",
  "Connect with volunteer opportunities that match your interests, skills, schedule, and location. Real match scores explained.": "Conéctate con oportunidades de voluntariado que encajan con tus intereses, habilidades, horario y ubicación. Puntuaciones de compatibilidad reales y explicadas.",
  "Install app": "Instalar app", "Install now": "Instalar ahora", "Installed": "Instalada", "Install ServiceHeroLink": "Instalar ServiceHeroLink",
  "Install on Windows": "Instalar en Windows", "How to install": "Cómo instalar", "Open this site in": "Abre este sitio en", "or": "o",
  "Google Chrome": "Google Chrome", "Microsoft Edge": "Microsoft Edge",
  "Click the install icon at the right end of the address bar, or open the": "Haz clic en el icono de instalar al final de la barra de direcciones, o abre el",
  "menu and choose": "menú y elige", "Apps → Install this site as an app": "Aplicaciones → Instalar este sitio como aplicación",
  "It opens in its own window and is added to your Start menu.": "Se abre en su propia ventana y se agrega a tu menú Inicio.",
  "(Edge:": "(Edge:",

  // ── Common words & buttons ──
  "Save": "Guardar", "Saved": "Guardado", "Cancel": "Cancelar", "Confirm": "Confirmar", "Add": "Agregar", "Remove": "Quitar",
  "Removed": "Quitado", "Edit": "Editar", "Delete": "Eliminar", "Next": "Siguiente", "Previous": "Anterior", "Back": "Atrás",
  "Search": "Buscar", "Search...": "Buscar...", "Filters": "Filtros", "Refresh": "Actualizar", "Print": "Imprimir", "Share": "Compartir",
  "Open": "Abierto", "Closed": "Cerrado", "Draft": "Borrador", "Archived": "Archivado", "Archive": "Archivar", "Active": "Activo",
  "Pending": "Pendiente", "Completed": "Completado", "completed": "completado", "Accepted": "Aceptado", "Rejected": "Rechazado",
  "Withdrawn": "Retirada", "Cancelled": "Cancelado", "Assigned": "Asignado", "Confirmed": "Confirmado", "Checked in": "Registrado",
  "Suspended": "Suspendido", "Verified": "Verificado", "Unverified": "Sin verificar", "Registered": "Registrado", "Joined": "Se unió",
  "Approve": "Aprobar", "Reject": "Rechazar", "Suspend": "Suspender", "Restore": "Restaurar", "Activate": "Activar",
  "Request info": "Pedir información", "Review": "Revisar", "Assign": "Asignar", "Mark": "Marcar", "Withdraw": "Retirar",
  "Select all": "Seleccionar todo", "Select...": "Seleccionar...", "Choose…": "Elegir…", "Actions": "Acciones", "Details": "Detalles",
  "Page": "Página", "of": "de", "and": "y", "by": "por", "with": "con", "de": "de", "View all": "Ver todo",
  "Loading...": "Cargando...", "Loading…": "Cargando…", "Try again": "Intentar de nuevo", "Try it": "Pruébalo",
  "Something went wrong": "Algo salió mal", "Copied to clipboard!": "¡Copiado al portapapeles!",
  "Yes": "Sí", "No": "No", "OK": "Aceptar", "All": "Todos", "None": "Ninguno", "Other": "Otro",
  "PENDING": "PENDIENTE", "ACCEPTED": "ACEPTADA", "REJECTED": "RECHAZADA", "WITHDRAWN": "RETIRADA", "COMPLETED": "COMPLETADO",
  "ACTIVE": "ACTIVO", "DRAFT": "BORRADOR", "CLOSED": "CERRADO", "ARCHIVED": "ARCHIVADO", "CANCELLED": "CANCELADO",
  "ASSIGNED": "ASIGNADO", "CONFIRMED": "CONFIRMADO", "CHECKED_IN": "REGISTRADO", "NO_SHOW": "NO ASISTIÓ",
  "STUDENT": "ESTUDIANTE", "ORGANIZATION": "ORGANIZACIÓN", "ADMIN": "ADMINISTRADOR", "SUSPENDED": "SUSPENDIDO",
  "DEACTIVATED": "DESACTIVADO", "VERIFIED": "VERIFICADA", "UNVERIFIED": "SIN VERIFICAR", "OPEN": "ABIERTO",
  "RESOLVED": "RESUELTO", "DISMISSED": "DESCARTADO", "APPROVE": "APROBAR", "REJECT": "RECHAZAR", "SUSPEND": "SUSPENDER",
  "RESTORE": "RESTAURAR", "REQUEST_INFO": "PEDIR INFORMACIÓN", "Withdraw this application?": "¿Retirar esta solicitud?",

  // ── Causes, days, times, skills ──
  "Animals": "Animales", "Environment": "Medio ambiente", "Education": "Educación", "Youth": "Juventud",
  "Food Assistance": "Ayuda alimentaria", "Community Service": "Servicio comunitario", "Healthcare": "Salud",
  "Family Support": "Apoyo a familias", "Disability Services": "Servicios para discapacidad", "History": "Historia",
  "Arts & Culture": "Arte y cultura", "Recreation": "Recreación", "Veterans": "Veteranos", "STEM": "STEM",
  "🐾 Animals": "🐾 Animales", "🌳 Environment": "🌳 Medio ambiente", "📚 Education": "📚 Educación", "🧒 Youth": "🧒 Juventud",
  "🥫 Food assistance": "🥫 Ayuda alimentaria", "🤝 Community service": "🤝 Servicio comunitario", "🩺 Healthcare": "🩺 Salud",
  "👨‍👩‍👧 Family support": "👨‍👩‍👧 Apoyo a familias", "🏛️ History": "🏛️ Historia", "🎨 Arts & culture": "🎨 Arte y cultura",
  "🏀 Recreation": "🏀 Recreación", "🎖️ Veterans": "🎖️ Veteranos",
  "Monday": "Lunes", "Tuesday": "Martes", "Wednesday": "Miércoles", "Thursday": "Jueves", "Friday": "Viernes", "Saturday": "Sábado", "Sunday": "Domingo",
  "Mondays": "lunes", "Tuesdays": "martes", "Wednesdays": "miércoles", "Thursdays": "jueves", "Fridays": "viernes", "Saturdays": "sábados", "Sundays": "domingos",
  "Mon": "Lun", "Tue": "Mar", "Wed": "Mié", "Thu": "Jue", "Fri": "Vie", "Sat": "Sáb", "Sun": "Dom",
  "morning": "mañana", "afternoon": "tarde", "evening": "noche", "Morning": "Mañana", "Afternoon": "Tarde", "Evening": "Noche",
  "Mornings": "Mañanas", "Afternoons": "Tardes", "Evenings": "Noches", "Any day": "Cualquier día", "Weekends": "Fines de semana", "Weekdays": "Entre semana",
  "Communication": "Comunicación", "Teamwork": "Trabajo en equipo", "Tutoring": "Tutoría", "Leadership": "Liderazgo",
  "Organization": "Organización", "organization": "organización", "Teaching": "Enseñanza", "Cooking": "Cocina",
  "First Aid": "Primeros auxilios", "Writing": "Redacción", "Photography": "Fotografía", "Social Media": "Redes sociales",
  "Customer Service": "Atención al cliente", "Event Planning": "Planificación de eventos", "Computer Skills": "Informática",
  "Bilingual": "Bilingüe", "Spanish": "Español", "Art": "Arte", "Music": "Música", "Sports": "Deportes", "Gardening": "Jardinería",
  "Physical Labor": "Trabajo físico", "Childcare": "Cuidado de niños", "Animal Care": "Cuidado de animales", "Mentoring": "Mentoría",
  "Fundraising": "Recaudación de fondos", "Data Entry": "Captura de datos", "Public Speaking": "Hablar en público", "Design": "Diseño",
  "Classic": "Clásico", "Modern": "Moderno", "Midnight": "Medianoche",

  // ── Accessibility menu ──
  "Make it easier to read": "Hazlo más fácil de leer", "Larger text": "Texto más grande", "High contrast": "Alto contraste",
  "Reduce motion": "Menos movimiento", "Language": "Idioma",

  // ── Home page ──
  "Find volunteer opportunities that actually": "Encuentra oportunidades de voluntariado que de verdad",
  "Find volunteer opportunities that fit you": "Encuentra oportunidades de voluntariado para ti",
  "Find volunteer opportunities that actually fit you": "Encuentra oportunidades de voluntariado que de verdad encajan contigo",
  "Every student's path looks different.": "El camino de cada estudiante es diferente.",
  "fit you": "encajan contigo",
  "towns": "pueblos", "open spots": "lugares disponibles", "opportunities": "oportunidades", "Full": "Lleno",
  "Read all {0} stories": "Leer las {0} historias", "Read all": "Leer las", "stories": "historias",
  "example journeys": "recorridos de ejemplo", "hours of service": "horas de servicio", "Full name": "Nombre completo", "Your name": "Tu nombre",
  "That page doesn't exist or may have been moved. Head back home to find volunteer opportunities.": "Esa página no existe o se movió. Vuelve al inicio para encontrar oportunidades de voluntariado.",
  "Accessibility": "Accesibilidad",
  "ServiceHeroLink connects students with opportunities based on your interests, skills, schedule, age, and location — with real match scores so you know why each one is a good fit.": "ServiceHeroLink conecta a estudiantes con oportunidades según sus intereses, habilidades, horario, edad y ubicación, con puntuaciones de compatibilidad reales para que sepas por qué cada una te queda bien.",
  "ServiceHeroLink connects volunteers with opportunities that actually fit — based on interests, skills, schedule, age requirements, and location.": "ServiceHeroLink conecta a voluntarios con oportunidades que de verdad encajan, según intereses, habilidades, horario, requisitos de edad y ubicación.",
  "ServiceHeroLink scores every opportunity against your profile — interests, skills, schedule, age, and distance — then explains why it matched.": "ServiceHeroLink compara cada oportunidad con tu perfil (intereses, habilidades, horario, edad y distancia) y luego explica por qué coincide.",
  "Get started free": "Empieza gratis", "See how it works": "Mira cómo funciona", "Create account": "Crear cuenta",
  "Smart Matching": "Compatibilidad inteligente", "Smart matching": "Compatibilidad inteligente", "Smart matching for students": "Compatibilidad inteligente para estudiantes",
  "Every opportunity gets a real match percentage based on your profile — interests, skills, days, distance, and more.": "Cada oportunidad recibe un porcentaje de compatibilidad real según tu perfil: intereses, habilidades, días, distancia y más.",
  "Location Aware": "Según tu ubicación",
  "Enter your ZIP code and travel range. See approximate distances without sharing your exact address.": "Ingresa tu código postal y qué tan lejos puedes ir. Ve distancias aproximadas sin compartir tu dirección exacta.",
  "Fits Your Schedule": "Se adapta a tu horario",
  "Tell us your available days and times. We only recommend opportunities that work with your life.": "Dinos qué días y horarios tienes libres. Solo recomendamos oportunidades que se adapten a tu vida.",
  "Track Your Impact": "Sigue tu impacto",
  "Apply, get accepted, log hours, and keep a history of everything you’ve contributed.": "Postúlate, sé aceptado, registra horas y guarda un historial de todo lo que has aportado.",
  "Built for how students actually decide": "Hecho para cómo deciden de verdad los estudiantes",
  "Built for people who want to make a difference": "Hecho para personas que quieren hacer la diferencia",
  "No more endless scrolling through listings that don’t match your life.": "Se acabó desplazarte sin fin por anuncios que no encajan con tu vida.",
  "Real match scores, not random numbers": "Puntuaciones reales, no números al azar",
  "Example match": "Ejemplo de coincidencia", "92% Match": "92% de compatibilidad", "% Match": "% de compatibilidad", "% match": "% de compatibilidad",
  "Match": "Compatibilidad", "match": "compatibilidad", "% squad fit": "% de encaje del equipo",
  "STEM Tutoring for Middle Schoolers": "Tutoría de STEM para estudiantes de secundaria", "TechBridge Youth · New York, NY": "TechBridge Youth · Nueva York, NY",
  "Saturday Pantry Sorting": "Clasificación en la despensa del sábado", "Example Food Pantry · 4.2 mi away": "Despensa de ejemplo · a 4.2 mi",
  "Matches your interest in STEM": "Coincide con tu interés en STEM", "You have the required Tutoring skill": "Tienes la habilidad requerida de Tutoría",
  "You meet the age requirement": "Cumples el requisito de edad", "Available on Saturday": "Disponible el sábado",
  "✓ Matches your interest in food assistance": "✓ Coincide con tu interés en ayuda alimentaria", "✓ Within your travel distance": "✓ Dentro de tu distancia de viaje",
  "✓ Free on Saturday mornings": "✓ Libre los sábados por la mañana", "✓ You meet the age requirement": "✓ Cumples el requisito de edad",
  "Example for a volunteer with STEM interests, tutoring skill, and Saturday availability near ZIP 10001.": "Ejemplo para un voluntario con interés en STEM, habilidad de tutoría y disponibilidad los sábados cerca del código postal 10001.",
  "Ready to start volunteering?": "¿Listo para empezar a ser voluntario?",
  "Create a free student account in under two minutes. Organizations can post opportunities and manage applications right away.": "Crea una cuenta gratuita de estudiante en menos de dos minutos. Las organizaciones pueden publicar oportunidades y gestionar solicitudes de inmediato.",
  "Recommended for You": "Recomendado para ti", "Best Match": "Mejor coincidencia", "Live right now": "En vivo ahora",
  "Your county, lit up by people who help": "Tu condado, iluminado por quienes ayudan", "Our impact": "Nuestro impacto",
  "Volunteer hours": "Horas de voluntariado", "Volunteers": "Voluntarios", "Volunteer": "Voluntario", "Active opportunities": "Oportunidades activas",
  "Verified orgs": "Organizaciones verificadas", "Shifts completed": "Turnos completados", "Feature spotlight": "Función destacada",
  "New ways to volunteer": "Nuevas formas de ser voluntario", "Why volunteer with us": "Por qué ser voluntario con nosotros",
  "Causes you can volunteer for": "Causas en las que puedes ayudar", "See what students can do here": "Mira lo que los estudiantes pueden hacer aquí",
  "Browse them all →": "Verlas todas →", "For students": "Para estudiantes", "For organizations": "Para organizaciones",
  "For parents and teachers": "Para padres y maestros", "Describe yourself, done": "Descríbete y listo", "Swipe to match": "Desliza para elegir",
  "Squad match": "Coincidencia de equipo", "Certificates you can prove": "Certificados que puedes comprobar",
  "Every student's path looks": "El camino de cada estudiante es", "different.": "diferente.",
  "Your story starts with one shift": "Tu historia empieza con un turno",
  "Tell us what you care about and when you're free. We'll find the fit.": "Dinos qué te importa y cuándo estás libre. Nosotros encontramos lo que encaja.",
  "Join ServiceHeroLink in under a minute": "Únete a ServiceHeroLink en menos de un minuto",
  "ServiceHeroLink. Built to connect people with meaningful service.": "ServiceHeroLink. Hecho para conectar a las personas con un servicio significativo.",

  // ── Auth ──
  "Welcome back": "Bienvenido de nuevo", "Welcome back,": "Bienvenido de nuevo,", "Log in to your ServiceHeroLink account": "Inicia sesión en tu cuenta de ServiceHeroLink",
  "Email": "Correo electrónico", "Password": "Contraseña", "Password (min 6 characters)": "Contraseña (mínimo 6 caracteres)",
  "Signing in...": "Iniciando sesión...", "Don't have an account?": "¿No tienes cuenta?", "Create one": "Crea una",
  "Already have an account?": "¿Ya tienes cuenta?", "Create your account": "Crea tu cuenta", "Creating account...": "Creando cuenta...",
  "I am a...": "Soy...", "I’m a volunteer": "Soy voluntario", "I’m an organization": "Soy una organización",
  "Student": "Estudiante", "Name": "Nombre", "Organization name": "Nombre de la organización", "Registration failed": "No se pudo completar el registro",
  "Invalid email or password": "Correo o contraseña incorrectos",
  "I confirm a parent or guardian is aware that I am creating this account and may volunteer through ServiceHeroLink.": "Confirmo que mi padre, madre o tutor sabe que estoy creando esta cuenta y que puedo hacer voluntariado a través de ServiceHeroLink.",
  "After signing up you can add interests, skills, and availability on your profile to improve match scores.": "Después de registrarte puedes agregar intereses, habilidades y disponibilidad a tu perfil para mejorar tus puntuaciones.",
  "Demo accounts": "Cuentas de demostración", "Student: alex@student.edu / CHANGE_ME_student": "Estudiante: alex@student.edu / CHANGE_ME_student",
  "Organization: contact@techbridge.org / CHANGE_ME_org": "Organización: contact@techbridge.org / CHANGE_ME_org",

  // ── Student dashboard / discover / quickstart ──
  "Here’s what’s happening with your volunteering.": "Esto es lo que pasa con tu voluntariado.",
  "Upcoming shifts": "Próximos turnos", "Upcoming": "Próximos", "Recent Applications": "Solicitudes recientes", "View applications": "Ver solicitudes",
  "Saved Opportunities": "Oportunidades guardadas", "Saved opportunities": "Oportunidades guardadas", "No saved opportunities yet.": "Aún no tienes oportunidades guardadas.",
  "No applications yet.": "Aún no hay solicitudes.", "No upcoming shifts assigned yet.": "Aún no tienes turnos asignados.",
  "Your next step": "Tu siguiente paso", "View my hours": "Ver mis horas", "View profile": "Ver perfil", "Find something to do": "Encuentra algo que hacer",
  "Swipe right on opportunities you like. Each card shows a chart of why it fits you.": "Desliza a la derecha en las oportunidades que te gusten. Cada tarjeta muestra un gráfico de por qué encaja contigo.",
  "Type one sentence about what you like and when you're free. AI fills in your profile.": "Escribe una frase sobre lo que te gusta y cuándo estás libre. La IA completa tu perfil.",
  "Each point on the chart is one part of your profile. The further it reaches, the better that part fits.": "Cada punto del gráfico es una parte de tu perfil. Cuanto más lejos llega, mejor encaja esa parte.",
  "Match breakdown: {0}": "Desglose de compatibilidad: {0}", "Interests": "Intereses", "Skills": "Habilidades", "Age": "Edad",
  "Distance": "Distancia", "Days": "Días", "Times": "Horarios",

  // ── Opportunities list / detail ──
  "Search and filter by what matters to you. Match scores are calculated from your profile.": "Busca y filtra por lo que te importa. Las puntuaciones se calculan a partir de tu perfil.",
  "Search titles, organizations, locations...": "Buscar títulos, organizaciones, lugares...", "All categories": "Todas las categorías",
  "Category": "Categoría", "Categories": "Categorías", "Newest": "Más recientes", "Verified only": "Solo verificadas", "Within": "Dentro de",
  "Loading opportunities...": "Cargando oportunidades...", "No opportunities found": "No se encontraron oportunidades",
  "No opportunities match your filters. Try broadening your search.": "Ninguna oportunidad coincide con tus filtros. Prueba a ampliar tu búsqueda.",
  "opportunities shown": "oportunidades mostradas", "{0} opportunities shown": "{0} oportunidades mostradas",
  "Back to opportunities": "Volver a oportunidades", "Opportunity not found.": "Oportunidad no encontrada.",
  "Description": "Descripción", "Requirements": "Requisitos", "Required skills": "Habilidades requeridas", "Location": "Ubicación",
  "Ages": "Edades", "Ages 13 and up. Open to everyone.": "Mayores de 13 años. Abierto a todos.", "Spots available": "Lugares disponibles",
  "Filling fast": "Se llena rápido", "spots left": "lugares disponibles", "spots filled": "lugares ocupados",
  "{0} spots left": "{0} lugares disponibles", "{0} spots filled": "{0} lugares ocupados", "{0} open spots": "{0} lugares disponibles",
  "{0} open spots (accepted volunteers)": "{0} lugares disponibles (voluntarios aceptados)",
  "How this match was built": "Cómo se calculó esta compatibilidad", "Why you scored": "Por qué obtuviste", "Why it fits": "Por qué te queda bien",
  "Apply to this opportunity": "Postúlate a esta oportunidad", "Submit Application": "Enviar solicitud",
  "Message to organization (optional)": "Mensaje a la organización (opcional)", "Log in to apply or save": "Inicia sesión para postularte o guardar",
  "You have applied. Status:": "Ya te postulaste. Estado:", "Application failed": "No se pudo enviar la solicitud", "Report this listing": "Reportar este anuncio",
  "Organization not independently verified": "Organización no verificada de forma independiente", "Verification pending": "Verificación pendiente",
  "verification pending": "verificación pendiente", "Verified by ServiceHeroLink": "Verificada por ServiceHeroLink",
  "Contact:": "Contacto:", "Website": "Sitio web", "Mission": "Misión", "Type:": "Tipo:", "City": "Ciudad", "State": "Estado",
  "ZIP": "Código postal", "ZIP code": "Código postal", "ZIP {0}": "Código postal {0}", "Use my location": "Usar mi ubicación",
  "Discover nonprofits and community groups looking for volunteers.": "Descubre organizaciones sin fines de lucro y grupos comunitarios que buscan voluntarios.",
  "Search by name, city, or description...": "Buscar por nombre, ciudad o descripción...", "No organizations found": "No se encontraron organizaciones",
  "No organizations found.": "No se encontraron organizaciones.", "No opportunities listed yet.": "Aún no hay oportunidades publicadas.",
  "Map of open volunteer opportunities": "Mapa de oportunidades de voluntariado abiertas", "Opportunities map": "Mapa de oportunidades",
  "View opportunity →": "Ver oportunidad →", "See this opportunity →": "Ver esta oportunidad →",
  "Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors": "Mosaicos © Esri — Esri, HERE, Garmin, © colaboradores de OpenStreetMap",
  "{0} mi": "{0} mi", "{0} mi away": "a {0} mi", "{0} miles away": "a {0} millas", "mi": "mi", "miles": "millas",
  "Matches your interest in {0}": "Coincide con tu interés en {0}", "You have the required {0} skill": "Tienes la habilidad requerida: {0}",
  "You have the required {0} skills": "Tienes las habilidades requeridas: {0}", "You have preferred skills: {0}": "Tienes habilidades preferidas: {0}",
  "Age requirement may not match": "Puede que no cumplas el requisito de edad", "Remote opportunity — no travel needed": "Oportunidad remota: no necesitas desplazarte",
  "Slightly outside preferred range ({0} mi)": "Un poco fuera de tu rango preferido ({0} mi)", "Outside your travel range ({0} mi)": "Fuera de tu rango de viaje ({0} mi)",
  "Available on {0}": "Disponible: {0}", "Fits your available times": "Encaja con tus horarios disponibles", "General match based on your profile": "Coincidencia general según tu perfil",
  "Remote": "Remoto", "Remote opportunity": "Oportunidad remota", "Online": "En línea", "In person": "En persona",

  // ── Applications / shifts / hours ──
  "Review and manage student applications.": "Revisa y gestiona las solicitudes de los estudiantes.", "Applied to:": "Se postuló a:",
  "Could not withdraw": "No se pudo retirar", "Your assigned volunteer schedule": "Tu horario de voluntariado asignado",
  "Add upcoming shifts to my calendar (.ics)": "Agregar próximos turnos a mi calendario (.ics)", "Cancel shift": "Cancelar turno",
  "My Volunteer Hours": "Mis horas de voluntariado", "My volunteer hours": "Mis horas de voluntariado", "Total verified hours": "Total de horas verificadas",
  "Hours from shifts your organization marked completed.": "Horas de turnos que tu organización marcó como completados.",
  "No completed shifts yet. Scan a check-in code at your next shift to start earning hours.": "Aún no tienes turnos completados. Escanea un código de registro en tu próximo turno para empezar a sumar horas.",
  "Level": "Nivel", "Newcomer": "Principiante", "Helper": "Ayudante", "Contributor": "Colaborador", "Champion": "Campeón", "Community Hero": "Héroe comunitario",
  "First Shift": "Primer turno", "2 Hours": "2 horas", "5 Hours": "5 horas", "10 Hours": "10 horas", "20 Hours": "20 horas", "50 Hours": "50 horas",
  "3 Organizations": "3 organizaciones", "3-Week Streak": "Racha de 3 semanas", "🎉 New badge": "🎉 Nueva insignia", "Badges": "Insignias",
  "{0} more hours to {1}": "{0} horas más para llegar a {1}", "more hours to": "horas más para llegar a", "{0} hours to go.": "Faltan {0} horas.",
  "Your volunteer requirement": "Tu requisito de voluntariado", "-hour goal": " horas de meta", "{0}-hour goal": "Meta de {0} horas",
  "-week streak": " semanas seguidas", "{0}-week streak": "{0} semanas seguidas", "Due by": "Fecha límite", "Hours needed": "Horas necesarias",
  "You've hit your goal. Nice work! 🎉": "¡Alcanzaste tu meta! ¡Buen trabajo! 🎉",
  "{0} week{1} left: about {2} hour{3} a week gets you there.": "Quedan {0} semana(s): unas {2} hora(s) por semana te llevan a la meta.",
  "That date has passed. Pick a new one and keep going.": "Esa fecha ya pasó. Elige otra y sigue adelante.",
  "e.g. National Honor Society": "p. ej. National Honor Society", "e.g. 20": "p. ej. 20", "e.g. 10001": "p. ej. 10001",
  "See all my hours": "Ver todas mis horas", "Make a certificate": "Crear un certificado",
  "Make a certificate of your verified hours. Its QR code lets a school check it in seconds.": "Crea un certificado de tus horas verificadas. Su código QR permite que una escuela lo compruebe en segundos.",
  "I've volunteered {0} verified hours with ServiceHeroLink!": "¡He hecho {0} horas verificadas de voluntariado con ServiceHeroLink!",
  "hours": "horas", "hour": "hora", "hrs": "h", "hrs ·": "h ·", "shift": "turno", "shifts": "turnos", "week": "semana", "weeks": "semanas",
  "{0} hours": "{0} horas", "{0} hour": "{0} hora", "{0} hrs": "{0} h", "{0} shifts": "{0} turnos", "{0} shift": "{0} turno",
  "{0} verified hours": "{0} horas verificadas", "verified volunteer hours": "horas de voluntariado verificadas",
  "My month": "Mi mes", "This month": "Este mes", "Last month:": "El mes pasado:", "Close this month's summary": "Cerrar el resumen de este mes",
  "No completed shifts yet this month. Find one on the Map or Find Opportunities.": "Aún no tienes turnos completados este mes. Encuentra uno en el Mapa o en Buscar oportunidades.",

  // ── Check-in ──
  "Checked in to {0}. Scan again when you leave to check out.": "Registraste tu entrada en {0}. Vuelve a escanear al salir para registrar tu salida.",
  "Checked out of {0}. Your hours were recorded!": "Registraste tu salida de {0}. ¡Tus horas quedaron guardadas!",
  "Shift check-in codes": "Códigos de registro de turnos",
  "Volunteers scan a code to check in, then scan again to check out. Check-out records their hours.": "Los voluntarios escanean un código para registrar su entrada y otra vez para su salida. La salida guarda sus horas.",
  "(updates every 15 seconds)": "(se actualiza cada 15 segundos)", "Day-of roster": "Lista del día", "Print sign-in sheet": "Imprimir hoja de registro",
  "Print / Save as PDF": "Imprimir / Guardar como PDF",

  // ── Profile ──
  "Your Profile": "Tu perfil", "Loading profile...": "Cargando perfil...", "Save Profile": "Guardar perfil", "Profile saved successfully!": "¡Perfil guardado!",
  "The more complete your profile, the better your match scores will be.": "Cuanto más completo esté tu perfil, mejores serán tus puntuaciones.",
  "Basics": "Datos básicos", "Bio (optional)": "Biografía (opcional)", "Preferred Categories": "Categorías preferidas", "Available Days": "Días disponibles",
  "Available times": "Horarios disponibles", "Location & Schedule": "Ubicación y horario", "Travel distance (miles)": "Distancia de viaje (millas)",
  "Max distance (miles)": "Distancia máxima (millas)", "Enter a 5-digit ZIP code": "Ingresa un código postal de 5 dígitos",
  "We use ZIP codes for distance only — never your street address.": "Usamos el código postal solo para la distancia, nunca tu dirección.",
  "(optional)": "(opcional)",

  // ── Squad ──
  "Your squad": "Tu equipo", "1. Send friends your squad link": "1. Envía a tus amigos el enlace de tu equipo",
  "Friend's squad link or code": "Enlace o código del equipo de tu amigo", "Paste their squad link or code": "Pega su enlace o código de equipo",
  "Add friends and see opportunities that fit everyone's schedule, age and interests.": "Agrega amigos y ve oportunidades que encajan con el horario, la edad y los intereses de todos.",
  "Add at least one friend to see opportunities you can do together.": "Agrega al menos un amigo para ver oportunidades que pueden hacer juntos.",
  "Best picks for all": "Mejores opciones para todos", "Join my volunteer squad": "Únete a mi equipo de voluntariado",
  "Let's find somewhere to volunteer together!": "¡Busquemos un lugar para hacer voluntariado juntos!", "Start mine": "Crear el mío",
  "No opportunity has room for all": "Ninguna oportunidad tiene lugar para los", "of you right now. Try a smaller squad.": "de ustedes ahora mismo. Prueba con un equipo más pequeño.",
  "of you": "de ustedes", "Everyone's free:": "Todos están libres:",

  // ── Certificates ──
  "Certificate generator": "Generador de certificados", "Certificate of Service": "Certificado de servicio",
  "Certificate of Achievement": "Certificado de logro", "Certificate of Appreciation": "Certificado de reconocimiento",
  "Certificate preview": "Vista previa del certificado", "This certifies that": "Se certifica que", "Presented for": "Otorgado por",
  "Signature": "Firma", "Issued": "Emitido", "Generated": "Generado", "Scan to verify": "Escanea para verificar",
  "QR code linking to the verification page": "Código QR que enlaza a la página de verificación", "Time period": "Período",
  "All time": "Todo el tiempo", "This calendar year": "Este año calendario", "This school year": "Este año escolar", "Custom dates…": "Fechas personalizadas…",
  "From": "Desde", "To": "Hasta", "All organizations": "Todas las organizaciones", "All organizations ({0})": "Todas las organizaciones ({0})",
  "No verified hours yet": "Aún no tienes horas verificadas", "Hours certified": "Horas certificadas", "Hours confirmed by each organization": "Horas confirmadas por cada organización",
  "Hours count once an organization marks your shift completed. Then come back here to make your certificate.": "Las horas cuentan cuando una organización marca tu turno como completado. Luego vuelve aquí para crear tu certificado.",
  "· based on shifts marked completed": "· según los turnos marcados como completados",
  "Verify a certificate": "Verificar un certificado", "Genuine certificate": "Certificado auténtico", "Issued by ServiceHeroLink and not altered.": "Emitido por ServiceHeroLink y sin alteraciones.",
  "This certificate could not be verified": "No se pudo verificar este certificado", "Open the verification page": "Abrir la página de verificación",
  "for this period, which matches the certificate. Hours only count after the organization marks a shift completed.": "en este período, lo que coincide con el certificado. Las horas solo cuentan después de que la organización marca un turno como completado.",
  "hours for this period, fewer than the": "horas en este período, menos que las", "on the certificate. An organization may have corrected a shift since it was issued.": "del certificado. Puede que una organización haya corregido un turno después de emitirlo.",
  "Hours only count after the organization marks a shift completed, so the totals on a certificate come from the organization, not from the student.": "Las horas solo cuentan después de que la organización marca un turno como completado, así que los totales del certificado vienen de la organización, no del estudiante.",
  "Hero": "Hero",

  // ── Organization dashboard ──
  "Organization dashboard": "Panel de la organización", "Your Opportunities": "Tus oportunidades", "New Opportunity": "Nueva oportunidad",
  "Create Opportunity": "Crear oportunidad", "Title": "Título", "Title *": "Título *", "Description *": "Descripción *", "Min age": "Edad mínima",
  "Max age (optional)": "Edad máxima (opcional)", "Overall capacity (optional)": "Capacidad total (opcional)", "Capacity": "Capacidad",
  "Application questions (one per line)": "Preguntas de la solicitud (una por línea)", "Failed to create": "No se pudo crear",
  "What experience do you have?\nWhy do you want to volunteer?": "¿Qué experiencia tienes?\n¿Por qué quieres ser voluntario?",
  "New applicants": "Nuevos solicitantes", "Pending applications": "Solicitudes pendientes", "No new applications.": "No hay solicitudes nuevas.",
  "Select matches 70%+": "Seleccionar coincidencias de 70%+", "Accept ({0})": "Aceptar ({0})", "Decline ({0})": "Rechazar ({0})", "Accept (": "Aceptar (", "Decline (": "Rechazar (",
  "Accept": "Aceptar", "Decline": "Rechazar", "Message:": "Mensaje:", "applications accepted.": "solicitudes aceptadas.", "applications ·": "solicitudes ·",
  "Create shifts, roles, and assign accepted volunteers": "Crea turnos y roles, y asigna voluntarios aceptados", "Loading schedule...": "Cargando horario...",
  "Create shift": "Crear turno", "Create shifts": "Crear turnos", "Save shift": "Guardar turno", "Shift name": "Nombre del turno", "Morning shift": "Turno de mañana",
  "Saturday sorting shift": "Turno de clasificación del sábado", "Start": "Inicio", "End": "Fin", "Start date": "Fecha de inicio", "Start time": "Hora de inicio",
  "End time": "Hora de fin", "Date": "Fecha", "First date": "Primera fecha", "Day of week": "Día de la semana", "Days of week": "Días de la semana",
  "Weeks (1–26)": "Semanas (1–26)", "Volunteers needed": "Voluntarios necesarios", "Roles": "Roles", "Role": "Rol", "Role:": "Rol:", "Role name": "Nombre del rol",
  "+ Add role": "+ Agregar rol", "All roles": "Todos los roles", "Assign volunteer": "Asignar voluntario", "Assignment failed": "No se pudo asignar",
  "Failed to create shift": "No se pudo crear el turno", "No shifts yet. Create one above.": "Aún no hay turnos. Crea uno arriba.",
  "Cancel this shift and its assignments?": "¿Cancelar este turno y sus asignaciones?", "Remove this assignment?": "¿Quitar esta asignación?",
  "No accepted applicants yet. Accept applications first.": "Aún no hay solicitantes aceptados. Primero acepta solicitudes.",
  "Only volunteers with an accepted application are listed.": "Solo aparecen los voluntarios con una solicitud aceptada.",
  "Make the same shift every week in one step.": "Crea el mismo turno cada semana en un solo paso.",
  "Created {0} weekly shifts. Find them on the Schedule page.": "Se crearon {0} turnos semanales. Encuéntralos en la página Horario.",
  "No upcoming open shifts. Create a shift on the Schedule page first.": "No hay próximos turnos abiertos. Primero crea un turno en la página Horario.",
  "No completed shifts yet. Hours appear here after volunteers check out of a shift.": "Aún no hay turnos completados. Las horas aparecen aquí después de que los voluntarios registran su salida.",
  "Impact report": "Reporte de impacto", "Download CSV": "Descargar CSV", "By opportunity": "Por oportunidad", "Opportunity": "Oportunidad",
  "Opportunity:": "Oportunidad:", "Opp:": "Oport.:", "Opps": "Oport.", "Status": "Estado", "Status:": "Estado:", "Total applications": "Total de solicitudes",
  "Dollar value uses $": "El valor en dólares usa $", "per volunteer hour, the 2026 national estimate from Independent Sector.": "por hora de voluntariado, la estimación nacional de 2026 de Independent Sector.",
  "Signed up for": "Se inscribió en", "Signed up for {0}": "Se inscribió en {0}", "Applied": "Postulado", "· Applied": "· Postulado", "Project": "Proyecto",

  // ── Admin ──
  "Admin Control Center": "Centro de control de administración", "VOLUNTEERMATCH ADMIN": "ADMINISTRACIÓN VOLUNTEERMATCH",
  "Live platform metrics from the database": "Métricas de la plataforma en vivo desde la base de datos", "Loading admin dashboard...": "Cargando panel de administración...",
  "Total users": "Total de usuarios", "Org accounts": "Cuentas de organizaciones", "Pending review": "Pendiente de revisión", "Open reports": "Reportes abiertos",
  "Verification queue": "Cola de verificación", "No organizations pending verification.": "No hay organizaciones pendientes de verificación.",
  "No pending verifications": "No hay verificaciones pendientes", "Organizations awaiting review. Approve only after checking their profile details.": "Organizaciones en espera de revisión. Aprueba solo después de revisar los datos de su perfil.",
  "Review organizations ({0})": "Revisar organizaciones ({0})", "Review reports ({0})": "Revisar reportes ({0})", "Review organizations (": "Revisar organizaciones (", "Review reports (": "Revisar reportes (",
  "Opportunities ({0})": "Oportunidades ({0})", "Opportunities (": "Oportunidades (", "All organizations (": "Todas las organizaciones (",
  "Recent registrations": "Registros recientes", "No users found": "No se encontraron usuarios", "Search name or email...": "Buscar nombre o correo...",
  "All statuses": "Todos los estados", "User": "Usuario", "No reports yet.": "Aún no hay reportes.", "No audit entries yet.": "Aún no hay entradas de auditoría.",
  "Append-only record of sensitive admin and platform actions.": "Registro (solo de adición) de acciones sensibles de administración y de la plataforma.",
  "Set opportunity to {0}?": "¿Cambiar la oportunidad a {0}?", "Set status to {0}?": "¿Cambiar el estado a {0}?", "Demo data": "Datos de demostración",
  "Add demo students": "Agregar estudiantes de demostración", "Import DuPage organizations": "Importar organizaciones de DuPage", "Import failed": "No se pudo importar",
  "Add demo students (name@student.edu, password CHANGE_ME_student) and register them for matching opportunities?": "¿Agregar estudiantes de demostración (nombre@student.edu, contraseña CHANGE_ME_student) e inscribirlos en oportunidades compatibles?",
  "Add the DuPage County organizations? Existing data is not changed or deleted.": "¿Agregar las organizaciones del condado de DuPage? Los datos existentes no se cambian ni se eliminan.",
  "Created {0} students ({1} existed); {2} registrations added.": "Se crearon {0} estudiantes ({1} ya existían); se agregaron {2} inscripciones.",
  "Imported {0} organizations ({1} opportunities); {2} already existed.": "Se importaron {0} organizaciones ({1} oportunidades); {2} ya existían.",
  "If you expected demo data, run the seed script once against the database, then refresh this page.": "Si esperabas datos de demostración, ejecuta el script de semillas una vez en la base de datos y luego actualiza esta página.",
  "← Back to site": "← Volver al sitio", "← Dashboard": "← Panel", "← Back home": "← Volver al inicio", "Back to home": "Volver al inicio",

  // ── Help / About / Privacy / errors ──
  "How matching works": "Cómo funciona la compatibilidad", "Every opportunity gets a real match percentage calculated from your profile:": "Cada oportunidad recibe un porcentaje de compatibilidad real calculado a partir de tu perfil:",
  "Skills (20%)": "Habilidades (20%)", "Distance / travel range (20%)": "Distancia / rango de viaje (20%)", "Age requirements (15%)": "Requisitos de edad (15%)",
  "Available days (12%)": "Días disponibles (12%)", "Available times (8%)": "Horarios disponibles (8%)",
  "Distance is estimated from ZIP code centroids using the Haversine formula — we never store or share exact street addresses.": "La distancia se estima a partir del centro de cada código postal con la fórmula de Haversine; nunca guardamos ni compartimos direcciones exactas.",
  "ServiceHeroLink is an independent student project built to help people find meaningful local service opportunities. It is not affiliated with VolunteerMatch.org or any other commercial platform.": "ServiceHeroLink es un proyecto estudiantil independiente creado para ayudar a las personas a encontrar oportunidades de servicio significativas cerca de ellas. No está afiliado a VolunteerMatch.org ni a ninguna otra plataforma comercial.",
  "Start with Quick start: pick your causes, the days you're free, and how far you'll travel. Your matches appear right away, each with a percentage and the reasons behind it.": "Empieza con Inicio rápido: elige tus causas, los días que estás libre y qué tan lejos puedes ir. Tus coincidencias aparecen de inmediato, cada una con un porcentaje y sus motivos.",
  "Apply to an opportunity, then watch the status on My Applications. When an organization accepts you, shifts appear under My Shifts.": "Postúlate a una oportunidad y sigue su estado en Mis solicitudes. Cuando una organización te acepte, los turnos aparecerán en Mis turnos.",
  "At your shift, scan the organization's QR code to check in and scan again to check out. Checking out records your hours.": "En tu turno, escanea el código QR de la organización para registrar tu entrada y escanéalo otra vez para registrar tu salida. Al salir se guardan tus horas.",
  "My Hours shows your verified hours, level, and badges. You can print a service certificate or download your upcoming shifts to your calendar.": "Mis horas muestra tus horas verificadas, tu nivel y tus insignias. Puedes imprimir un certificado de servicio o descargar tus próximos turnos a tu calendario.",
  "List an opportunity, then create shifts. Use Repeat shifts to make the same shift every week.": "Publica una oportunidad y luego crea turnos. Usa Turnos repetidos para crear el mismo turno cada semana.",
  "Review new people on the Applicants page. You can accept or decline several at once.": "Revisa a las personas nuevas en la página Solicitantes. Puedes aceptar o rechazar a varias a la vez.",
  "On the day, open Check-in to show QR codes and Day-of to see who has arrived. Print the sign-in sheet as a backup.": "Ese día, abre Registro para mostrar los códigos QR y Día del evento para ver quién llegó. Imprime la hoja de registro como respaldo.",
  "Impact shows total hours, volunteers, and shifts, which you can print for donors or your board.": "Impacto muestra el total de horas, voluntarios y turnos, que puedes imprimir para donantes o tu junta directiva.",
  "Some organizations are listed from public information and show as verification pending until they are checked. Contact an organization directly to confirm details before a student attends.": "Algunas organizaciones aparecen a partir de información pública y figuran con verificación pendiente hasta que se revisan. Contacta directamente a la organización para confirmar los detalles antes de que asista un estudiante.",
  "Use the Aa button at the bottom of any page for larger text, higher contrast, or less motion. Keyboard users can press Tab at the top of a page for a skip link.": "Usa el botón Aa en la parte inferior de cualquier página para agrandar el texto, aumentar el contraste o reducir el movimiento. Quienes usan teclado pueden presionar Tab al inicio de una página para ver un enlace de salto.",
  "If something is hard to use, tell the site administrator so it can be fixed.": "Si algo es difícil de usar, avísale al administrador del sitio para que lo arregle.",
  "Some people and organizations on this site are fictional demo data, and some organizations are listed from public information and marked": "Algunas personas y organizaciones de este sitio son datos de demostración ficticios, y algunas organizaciones aparecen a partir de información pública y están marcadas como",
  "until they are checked.": "hasta que se revisan.",
  "Privacy Policy": "Política de privacidad", "ServiceHeroLink is built for students, so we keep what we collect to what matching needs.": "ServiceHeroLink está hecho para estudiantes, así que solo recopilamos lo que la compatibilidad necesita.",
  "What we store": "Qué guardamos", "How it is used": "Cómo se usa", "Who can see it": "Quién puede verlo", "Questions or removing your data": "Preguntas o eliminar tus datos",
  "Your name, email, and password (stored as a one-way hash, never in plain text). For students: age, ZIP code and city, interests, skills, availability, and travel distance. Also your applications, shifts, and verified volunteer hours.": "Tu nombre, correo y contraseña (guardada como un hash de un solo sentido, nunca en texto plano). Para estudiantes: edad, código postal y ciudad, intereses, habilidades, disponibilidad y distancia de viaje. También tus solicitudes, turnos y horas de voluntariado verificadas.",
  "To calculate match scores and to let organizations manage the applications and shifts you sign up for. We do not sell your data and we do not show ads.": "Para calcular las puntuaciones de compatibilidad y permitir que las organizaciones gestionen las solicitudes y los turnos en los que te inscribes. No vendemos tus datos ni mostramos anuncios.",
  "Organizations you apply to may see your application and the profile details tied to it. Site administrators can see accounts in order to run the service.": "Las organizaciones a las que te postulas pueden ver tu solicitud y los datos de perfil vinculados a ella. Los administradores del sitio pueden ver las cuentas para operar el servicio.",
  "Contact the site administrator to ask for your account and data to be deleted.": "Contacta al administrador del sitio para pedir que se eliminen tu cuenta y tus datos.",
  "Page not found": "Página no encontrada", "That page hit a problem. You can try again, or head back home.": "Esa página tuvo un problema. Puedes intentarlo de nuevo o volver al inicio.",

  // ── Stories ──
  "Example student journeys that show what you can do on ServiceHeroLink.": "Ejemplos de recorridos de estudiantes que muestran lo que puedes hacer en ServiceHeroLink.",
  "Six example journeys, each showing a different way ServiceHeroLink helps students find, join and prove their volunteer work.": "Seis recorridos de ejemplo, cada uno muestra una forma distinta en que ServiceHeroLink ayuda a los estudiantes a encontrar, unirse y comprobar su voluntariado.",
  "These are example journeys to show how ServiceHeroLink works. They are not real students or real organizations.": "Estos son recorridos de ejemplo para mostrar cómo funciona ServiceHeroLink. No son estudiantes ni organizaciones reales.",
  "What is ServiceHeroLink?": "¿Qué es ServiceHeroLink?", "How it worked": "Cómo funcionó", "The result": "El resultado",
  "The animal lover": "Amante de los animales", "The career explorer": "Explorador de carreras", "The first-timer": "Primera vez",
  "The future teacher": "Futuro maestro", "The local explorer": "Explorador local", "The team captain": "Capitán del equipo",
  "High school junior · free on weekends": "Estudiante de penúltimo año · libre los fines de semana", "High school senior · busy schedule": "Estudiante de último año · horario ocupado",
  "Never volunteered before · not sure where to start": "Nunca ha sido voluntario · no sabe por dónde empezar", "Thinking about healthcare · needs proof of hours": "Piensa en el área de salud · necesita comprobar horas",
  "Varsity athlete · volunteers with friends": "Atleta del equipo escolar · hace voluntariado con amigos", "Wants to help close to home": "Quiere ayudar cerca de casa",
  "Found two great fits in one evening, without scrolling endless listings": "Encontró dos opciones ideales en una tarde, sin desplazarse por listas interminables",
  "Found ways to help within a short bike ride": "Encontró formas de ayudar a un corto viaje en bici", "Got the whole team volunteering together": "Logró que todo el equipo hiciera voluntariado junto",
  "Tried out a career and had the hours to prove it": "Probó una carrera y tiene las horas para demostrarlo", "Volunteers at three places without double-booking": "Es voluntario en tres lugares sin choques de horario",
  "Went from no idea to a first shift in five minutes": "Pasó de no tener idea a su primer turno en cinco minutos",
  "Added interests (animals, outdoors), free days and how far they can travel.": "Agregó intereses (animales, aire libre), días libres y qué tan lejos puede ir.",
  "Swiped through Discover. Each card showed a match score and a chart of why it fit.": "Deslizó en Descubrir. Cada tarjeta mostraba una puntuación y un gráfico de por qué encajaba.",
  "Swiped right on a shelter dog-walking shift, then on a nature cleanup nearby that same morning.": "Deslizó a la derecha en un turno de paseo de perros del refugio y luego en una limpieza de la naturaleza cercana esa misma mañana.",
  "Two regular Saturday commitments that fit their schedule and interests.": "Dos compromisos fijos los sábados que encajan con su horario e intereses.",
  "Opened the map to see opportunities near home.": "Abrió el mapa para ver oportunidades cerca de casa.",
  "Set a distance limit and spotted a veterans event and a trail project close by.": "Fijó un límite de distancia y encontró un evento de veteranos y un proyecto de senderos cerca.",
  "A steady volunteering habit, close to home.": "Un hábito constante de voluntariado, cerca de casa.",
  "Shared their squad link and teammates joined.": "Compartió el enlace de su equipo y sus compañeros se unieron.",
  "Squad match listed opportunities that fit everyone's interests and ages, and showed which days everyone's free.": "Coincidencia de equipo mostró oportunidades que encajan con los intereses y edades de todos, y qué días están todos libres.",
  "Everyone signed up for the same Saturday food bank shift.": "Todos se inscribieron en el mismo turno del sábado en el banco de alimentos.",
  "A monthly team volunteer day, planned in minutes instead of a long group chat.": "Un día mensual de voluntariado en equipo, planeado en minutos en lugar de un largo chat grupal.",
  "Searched for healthcare and family-support opportunities.": "Buscó oportunidades de salud y apoyo a familias.",
  "Checked in to each shift with a QR code, so the organization verified the hours.": "Registró cada turno con un código QR, así la organización verificó las horas.",
  "Made a certificate of those hours. Its QR code lets a school check it in seconds.": "Creó un certificado de esas horas. Su código QR permite que una escuela lo compruebe en segundos.",
  "Real experience plus a verified record for college and scholarship applications.": "Experiencia real y un registro verificado para solicitudes de universidad y becas.",
  "Signed up for three education opportunities at different organizations.": "Se inscribió en tres oportunidades de educación en distintas organizaciones.",
  "Added their upcoming shifts to their phone calendar in one tap, so nothing clashes with exams.": "Agregó sus próximos turnos al calendario del teléfono con un toque, para que nada choque con los exámenes.",
  "Tracked their hours on the Hours page and watched their totals grow.": "Siguió sus horas en la página Horas y vio crecer sus totales.",
  "Three organizations, one schedule, zero conflicts.": "Tres organizaciones, un horario, cero conflictos.",
  "Typed one sentence: what they like, their age, and when they're free.": "Escribió una frase: lo que le gusta, su edad y cuándo está libre.",
  "AI quick start filled in their interests, days and travel distance automatically.": "El inicio rápido con IA completó sus intereses, días y distancia de viaje automáticamente.",
  "Matches showed up right away. They picked an adaptive sports program.": "Las coincidencias aparecieron de inmediato. Eligió un programa de deportes adaptados.",
  "A first volunteer experience they actually enjoyed, and a reason to keep going.": "Una primera experiencia de voluntariado que de verdad disfrutó, y un motivo para seguir.",
  "AI quick start": "Inicio rápido con IA", "My Shifts + calendar": "Mis turnos + calendario", "Opportunity map": "Mapa de oportunidades", "Verified certificates": "Certificados verificados",
  "Every opportunity gets a match score with the reasons it fits you.": "Cada oportunidad recibe una puntuación con los motivos por los que encaja contigo.",
  "See opportunities near you on a map, with pins that show which ones are filling up.": "Ve oportunidades cerca de ti en un mapa, con marcadores que muestran cuáles se están llenando.",
  "Turn your verified hours into a certificate with a QR code anyone can check.": "Convierte tus horas verificadas en un certificado con un código QR que cualquiera puede comprobar.",
  "All your shifts from every organization in one list you can add to your phone's calendar.": "Todos tus turnos de cada organización en una lista que puedes agregar al calendario de tu teléfono.",
  "Describe yourself in one sentence and your profile fills itself in.": "Descríbete en una frase y tu perfil se completa solo.",
  "My Shifts lists every shift in one place, whichever organization it's with.": "Mis turnos muestra todos tus turnos en un solo lugar, sea cual sea la organización.",
  "Animal shelter dog walking": "Paseo de perros del refugio", "Local animal shelter": "Refugio de animales local", "Walks and socializes dogs so they're ready for adoption": "Pasea y socializa a los perros para que estén listos para la adopción",
  "Nature preserve cleanup": "Limpieza de la reserva natural", "County nature preserve": "Reserva natural del condado", "Removes invasive plants and plants native seeds": "Quita plantas invasoras y siembra semillas nativas",
  "Trail maintenance": "Mantenimiento de senderos", "Local trail group": "Grupo local de senderos", "Clears brush and repairs trail signs": "Limpia maleza y repara señales de senderos",
  "Veterans event helper": "Ayudante en evento de veteranos", "Veterans support group": "Grupo de apoyo a veteranos", "Sets up community events and spends time with veterans": "Prepara eventos comunitarios y pasa tiempo con veteranos",
  "Food bank packing": "Empaque en el banco de alimentos", "Regional food bank": "Banco de alimentos regional", "Sorts donations and packs meal boxes with the team": "Clasifica donaciones y empaca cajas de comida con el equipo",
  "Hospital greeter": "Recepcionista en hospital", "Community hospital": "Hospital comunitario", "Welcomes visitors and delivers mail to patient rooms": "Da la bienvenida a visitantes y lleva correo a las habitaciones",
  "Early childhood program helper": "Ayudante en programa de primera infancia", "Family resource center": "Centro de recursos para familias", "Reads and plays with toddlers during parent classes": "Lee y juega con niños pequeños durante las clases para padres",
  "Library homework help": "Ayuda con tareas en la biblioteca", "Public library": "Biblioteca pública", "Helps younger students during homework hour": "Ayuda a estudiantes más pequeños durante la hora de tareas",
  "After-school program support": "Apoyo en programa extraescolar", "Youth center": "Centro juvenil", "Helps run activities for middle schoolers": "Ayuda a organizar actividades para estudiantes de secundaria",
  "Children's museum exhibit helper": "Ayudante de exhibición en museo infantil", "Children's museum": "Museo infantil", "Runs a hands-on exhibit for families": "Dirige una exhibición interactiva para familias",
  "Adaptive sports buddy": "Compañero de deportes adaptados", "Special recreation program": "Programa de recreación especial", "Helps athletes with disabilities on game day": "Ayuda a atletas con discapacidad el día del partido",
};

const MONTHS: Record<string, string> = {
  January: "enero", February: "febrero", March: "marzo", April: "abril", May: "mayo", June: "junio", July: "julio",
  August: "agosto", September: "septiembre", October: "octubre", November: "noviembre", December: "diciembre",
  Jan: "ene", Feb: "feb", Mar: "mar", Apr: "abr", Jun: "jun", Jul: "jul", Aug: "ago", Sep: "sep", Sept: "sep", Oct: "oct", Nov: "nov", Dec: "dic",
};
const WEEKDAYS: Record<string, string> = {
  Monday: "lunes", Tuesday: "martes", Wednesday: "miércoles", Thursday: "jueves", Friday: "viernes", Saturday: "sábado", Sunday: "domingo",
  Mon: "lun", Tue: "mar", Wed: "mié", Thu: "jue", Fri: "vie", Sat: "sáb", Sun: "dom",
};

const exact = new Map<string, string>();
const lower = new Map<string, string>();
const templates: { re: RegExp; out: string }[] = [];
// Skill-growth strings live in their own file; entries in ES win if both have one
for (const [k, v] of Object.entries({ ...ES_GROWTH, ...ES })) {
  const key = k.replace(/\s+/g, " ").trim();
  if (/\{\d\}/.test(key)) {
    const src = key.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{(\d)\}/g, "(?<g$1>.+?)");
    templates.push({ re: new RegExp("^" + src + "$"), out: v });
  } else {
    exact.set(key, v);
    if (!lower.has(key.toLowerCase())) lower.set(key.toLowerCase(), v);
  }
}

function part(s: string): string {
  const hit = exact.get(s);
  if (hit != null) return hit;
  const joined = s.split(/( & |, | and )/).map((p, i) => (i % 2 ? ({ " and ": " y ", " & ": " y " } as Record<string, string>)[p] ?? p : exact.get(p) ?? p)).join("");
  return dates(joined);
}

const MONTH_RE = new RegExp(`\\b(${Object.keys(MONTHS).join("|")})\\b`, "g");
const DAY_RE = new RegExp(`\\b(${Object.keys(WEEKDAYS).join("|")})\\b`, "g");
/** Month and weekday names inside dates like "Sat, Oct 18 · 9:00 AM". */
function dates(s: string): string {
  if (!/\d/.test(s) || !MONTH_RE.test(s)) return s;
  MONTH_RE.lastIndex = 0;
  return s.replace(MONTH_RE, (m) => MONTHS[m]).replace(DAY_RE, (m) => WEEKDAYS[m]);
}

/** Spanish for one piece of English text, or null if we have nothing for it. */
export function toSpanish(text: string): string | null {
  const s = text.replace(/\s+/g, " ").trim();
  if (!s || !/[A-Za-z]/.test(s)) return null;
  const hit = exact.get(s);
  if (hit != null) return hit;
  const low = lower.get(s.toLowerCase());
  if (low != null) {
    if (s === s.toUpperCase()) return low.toUpperCase();
    if (s[0] === s[0].toLowerCase()) return low[0].toLowerCase() + low.slice(1);
    return low[0].toUpperCase() + low.slice(1);
  }
  for (const { re, out } of templates) {
    const m = re.exec(s);
    if (m) return out.replace(/\{(\d)\}/g, (_, i) => part(m.groups?.["g" + i] ?? ""));
  }
  const d = dates(s);
  return d !== s ? d : null;
}
