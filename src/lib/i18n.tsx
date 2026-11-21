"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { toSpanish } from "./es-dict";

type Lang = "en" | "es";

const en = {
  ai_title: "Or just tell us about yourself", ai_ph: "e.g. I'm 16, I love animals and the outdoors, I'm free Saturday mornings and can bike about 5 miles from 60187.",
  ai_go: "Fill it in for me", ai_busy: "Reading…", ai_also: "We also picked up:", ai_age: "Age {n}", ai_zip: "ZIP {z}", ai_check: "Check the choices below, change anything, then save.",
  hello_m: "Good morning", hello_a: "Good afternoon", hello_e: "Good evening",
  discover_sub: "Here are a few things picked for you. No forms, just tap.",
  count: "{n} of {total}", not_for_me: "Not for me", save: "Save", im_in: "I'm in!",
  stamp_in: "I'M IN", stamp_out: "NOT FOR ME", swipe_hint: "Swipe right to join, left to skip, or use the buttons.",
  why_fits: "Why it fits", more_details: "More details",
  f_Interests: "Interests", f_Skills: "Skills", f_Age: "Age", f_Distance: "Distance", f_Days: "Days", f_Times: "Times", f_Growth: "Growth",
  qs_4: "4. Which skills do you want to build?", qs_4_sub: "Pick 2 or 3. We'll favor opportunities that help you grow in them.",
  "sk_Career & self-development": "Career & self-development", sk_Communication: "Communication", "sk_Critical thinking": "Critical thinking",
  "sk_Equity & inclusion": "Equity & inclusion", sk_Leadership: "Leadership", sk_Professionalism: "Professionalism", sk_Teamwork: "Teamwork", sk_Technology: "Technology",
  msg_joined: "You're in! {org} will take a look. 🎉", msg_already: "You've already applied to that one. Here's another!",
  msg_saved: "Saved for later. 💚", msg_skip: "No problem. Next one!", msg_err: "Something went wrong. Give it another try.",
  caught_up: "You're all caught up!", caught_sub: "Check back soon, or look at everything on the map.",
  joined_summary: "You joined {j} and saved {s}. ", open_map: "Open the map", see_all: "See all",
  qs_title: "Quick start", qs_sub: "Three taps and you will see matches picked for you.",
  qs_1: "1. What do you care about?", qs_2: "2. Which days are you free?", qs_3: "3. How far will you travel?",
  miles: "miles", show_matches: "Show my matches", saving: "Saving…",
  tab_Discover: "Discover", tab_Find: "Find", tab_Map: "Map", tab_Shifts: "Shifts", tab_Hours: "Hours", tab_Profile: "Profile",
  tab_Home: "Home", tab_Applicants: "Applicants", "tab_Check-in": "Check-in", tab_Impact: "Impact", tab_Matches: "Matches", "tab_ServiceHero AI": "ServiceHero AI", tab_Growth: "Growth", "tab_AI Insights": "AI Insights", tab_Schedule: "Schedule",
  a_title: "Make it easier to read", a_large: "Larger text", a_contrast: "High contrast", a_motion: "Reduce motion", a_lang: "Language",
  c_Animals: "Animals", c_Environment: "Environment", c_Education: "Education", c_Youth: "Youth", "c_Food Assistance": "Food Assistance",
  "c_Community Service": "Community Service", c_Healthcare: "Healthcare", "c_Family Support": "Family Support",
  "c_Disability Services": "Disability Services", c_History: "History", "c_Arts & Culture": "Arts & Culture", c_Recreation: "Recreation", c_Veterans: "Veterans",
  "c_Sports & Recreation": "Sports & Recreation", c_STEM: "STEM", c_Housing: "Housing", "c_Senior Assistance": "Senior Assistance",
  d_Monday: "Monday", d_Tuesday: "Tuesday", d_Wednesday: "Wednesday", d_Thursday: "Thursday", d_Friday: "Friday", d_Saturday: "Saturday", d_Sunday: "Sunday",
};

const es: Record<keyof typeof en, string> = {
  ai_title: "O simplemente cuéntanos sobre ti", ai_ph: "p. ej. Tengo 16 años, me encantan los animales y la naturaleza, estoy libre los sábados por la mañana y puedo ir en bici unas 5 millas desde 60187.",
  ai_go: "Rellénalo por mí", ai_busy: "Leyendo…", ai_also: "También entendimos:", ai_age: "{n} años", ai_zip: "Código postal {z}", ai_check: "Revisa las opciones de abajo, cambia lo que quieras y guarda.",
  hello_m: "Buenos días", hello_a: "Buenas tardes", hello_e: "Buenas noches",
  discover_sub: "Estas son algunas opciones elegidas para ti. Sin formularios, solo toca.",
  count: "{n} de {total}", not_for_me: "No es para mí", save: "Guardar", im_in: "¡Me apunto!",
  stamp_in: "¡ME APUNTO!", stamp_out: "NO ES PARA MÍ", swipe_hint: "Desliza a la derecha para unirte, a la izquierda para omitir, o usa los botones.",
  why_fits: "Por qué te queda bien", more_details: "Más detalles",
  f_Interests: "Intereses", f_Skills: "Habilidades", f_Age: "Edad", f_Distance: "Distancia", f_Days: "Días", f_Times: "Horarios", f_Growth: "Crecimiento",
  qs_4: "4. ¿Qué habilidades quieres desarrollar?", qs_4_sub: "Elige 2 o 3. Daremos prioridad a las oportunidades que te ayuden a crecer en ellas.",
  "sk_Career & self-development": "Carrera y desarrollo personal", sk_Communication: "Comunicación", "sk_Critical thinking": "Pensamiento crítico",
  "sk_Equity & inclusion": "Equidad e inclusión", sk_Leadership: "Liderazgo", sk_Professionalism: "Profesionalismo", sk_Teamwork: "Trabajo en equipo", sk_Technology: "Tecnología",
  msg_joined: "¡Listo! {org} revisará tu solicitud. 🎉", msg_already: "Ya te postulaste a esta. ¡Aquí tienes otra!",
  msg_saved: "Guardado para después. 💚", msg_skip: "Sin problema. ¡La siguiente!", msg_err: "Algo salió mal. Inténtalo de nuevo.",
  caught_up: "¡Estás al día!", caught_sub: "Vuelve pronto o mira todo en el mapa.",
  joined_summary: "Te uniste a {j} y guardaste {s}. ", open_map: "Abrir el mapa", see_all: "Ver todo",
  qs_title: "Inicio rápido", qs_sub: "Con tres toques verás opciones elegidas para ti.",
  qs_1: "1. ¿Qué te importa?", qs_2: "2. ¿Qué días estás libre?", qs_3: "3. ¿Qué tan lejos puedes ir?",
  miles: "millas", show_matches: "Mostrar mis opciones", saving: "Guardando…",
  tab_Discover: "Descubrir", tab_Find: "Buscar", tab_Map: "Mapa", tab_Shifts: "Turnos", tab_Hours: "Horas", tab_Profile: "Perfil",
  tab_Home: "Inicio", tab_Applicants: "Solicitantes", "tab_Check-in": "Registro", tab_Impact: "Impacto", tab_Matches: "Opciones", "tab_ServiceHero AI": "ServiceHero AI", tab_Growth: "Habilidades", "tab_AI Insights": "IA", tab_Schedule: "Horario",
  a_title: "Hazlo más fácil de leer", a_large: "Texto más grande", a_contrast: "Alto contraste", a_motion: "Menos movimiento", a_lang: "Idioma",
  c_Animals: "Animales", c_Environment: "Medio ambiente", c_Education: "Educación", c_Youth: "Juventud", "c_Food Assistance": "Ayuda alimentaria",
  "c_Community Service": "Servicio comunitario", c_Healthcare: "Salud", "c_Family Support": "Apoyo a familias",
  "c_Disability Services": "Servicios para discapacidad", c_History: "Historia", "c_Arts & Culture": "Arte y cultura", c_Recreation: "Recreación", c_Veterans: "Veteranos",
  "c_Sports & Recreation": "Deportes y recreación", c_STEM: "Ciencia y tecnología", c_Housing: "Vivienda", "c_Senior Assistance": "Ayuda a personas mayores",
  d_Monday: "Lunes", d_Tuesday: "Martes", d_Wednesday: "Miércoles", d_Thursday: "Jueves", d_Friday: "Viernes", d_Saturday: "Sábado", d_Sunday: "Domingo",
};

const DICT = { en, es };
type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (key: string, vars?: Record<string, string | number>) => string };
const C = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (k) => k });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    // English unless the person picked Spanish in the "Aa" menu. We used to follow the
    // browser language, which made labels (like the match chart) switch without warning.
    try {
      const saved = localStorage.getItem("vm_lang");
      if (saved === "en" || saved === "es") setLangState(saved);
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang !== "es") { restoreEnglish(); return; }
    const stop = translatePage();
    document.documentElement.classList.remove("i18n-pending");
    return stop;
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    try { localStorage.setItem("vm_lang", l); } catch {}
  };
  const t = (key: string, vars?: Record<string, string | number>) => {
    const raw = (DICT[lang] as Record<string, string>)[key] ?? (DICT.en as Record<string, string>)[key] ?? key;
    return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? "")) : raw;
  };
  return <C.Provider value={{ lang, setLang, t }}>{children}</C.Provider>;
}

export const useT = () => useContext(C);

// ── Whole-page translation ──
// Most pages write their English straight into JSX, so when Spanish is on we swap the text in the
// page itself: every text node and label-like attribute found in ES (es-dict.ts). We only ever change
// a text node's value (never add or remove nodes), so React keeps working, and we remember the
// English so switching back restores it exactly.

const ATTRS = ["placeholder", "title", "aria-label", "alt"];
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE"]);
const english = new WeakMap<Text, string>(); // what React last wrote
const written = new WeakMap<Text, string>(); // what we wrote over it
const attrEnglish = new WeakMap<Element, Record<string, string>>();
const attrWritten = new WeakMap<Element, Record<string, string>>();

function skipped(el: Element | null) {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP.has(e.tagName) || e.hasAttribute("data-no-translate") || (e as HTMLElement).isContentEditable) return true;
  }
  return false;
}

/** The English for a text node, picking up any change React made since we last translated it. */
function englishOf(n: Text) {
  const v = n.nodeValue ?? "";
  if (written.has(n) && written.get(n) === v) return english.get(n) ?? v;
  english.set(n, v);
  written.delete(n);
  return v;
}

function write(n: Text, es: string) {
  if (n.nodeValue !== es) n.nodeValue = es;
  written.set(n, es);
}

const keepSpaces = (en: string, es: string) => (en.match(/^\s*/)?.[0] ?? "") + es + (en.match(/\s*$/)?.[0] ?? "");

/** Translate the text directly inside one element. "You have {n} hours" renders as several
 *  text nodes side by side, so try the whole run first, then each piece. */
function translateChildren(el: Element) {
  if (skipped(el)) return;
  const whole = el.closest("[data-i18n-whole]");
  if (whole) return translateWhole(whole);
  const texts = Array.from(el.childNodes).filter((c): c is Text => c.nodeType === 3);
  if (!texts.length) return;
  if (texts.length > 1 && texts.length === el.childNodes.length) {
    const en = texts.map(englishOf);
    const es = toSpanish(en.join(""));
    if (es != null) {
      texts.forEach((t, i) => write(t, i === 0 ? keepSpaces(en.join(""), es) : ""));
      return;
    }
  }
  for (const t of texts) {
    const en = englishOf(t);
    const es = toSpanish(en);
    if (es != null) write(t, keepSpaces(en, es));
    else if (written.has(t)) write(t, en);
  }
}

/** Headlines split into one <span> per word (for the word-by-word animation) are translated as one
 *  sentence: the Spanish goes in the first word's slot and the other slots are emptied. */
function translateWhole(el: Element) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) texts.push(n);
  if (!texts.length) return;
  const en = texts.map(englishOf).join("");
  const es = toSpanish(en);
  if (es == null) return;
  texts.forEach((t, i) => write(t, i === 0 ? es : ""));
}

function translateAttrs(el: Element) {
  if (skipped(el)) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v == null) continue;
    const orig = attrEnglish.get(el) ?? {};
    const mine = attrWritten.get(el) ?? {};
    const en = mine[a] === v ? orig[a] : v;
    const es = toSpanish(en);
    if (es == null) continue;
    orig[a] = en; mine[a] = es;
    attrEnglish.set(el, orig); attrWritten.set(el, mine);
    if (v !== es) el.setAttribute(a, es);
  }
}

function translateTree(root: Element) {
  translateChildren(root);
  translateAttrs(root);
  root.querySelectorAll("*").forEach((el) => { translateChildren(el); translateAttrs(el); });
}

let nativeConfirm: typeof window.confirm | null = null;
let nativeAlert: typeof window.alert | null = null;

/** Translate the page now and keep translating whatever React renders next. Returns a stop function. */
function translatePage() {
  const root = document.documentElement;
  translateTree(root);
  const obs = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "characterData") { if (r.target.parentElement) translateChildren(r.target.parentElement); }
      else if (r.type === "attributes") translateAttrs(r.target as Element);
      else {
        if (r.target.nodeType === 1) translateChildren(r.target as Element);
        r.addedNodes.forEach((n) => { if (n.nodeType === 1) translateTree(n as Element); });
      }
    }
  });
  obs.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });

  // Pop-up messages (confirm/alert) don't live in the page, so translate them on the way out.
  nativeConfirm ??= window.confirm.bind(window);
  nativeAlert ??= window.alert.bind(window);
  window.confirm = (m?: string) => nativeConfirm!(m == null ? m : toSpanish(String(m)) ?? String(m));
  window.alert = (m?: unknown) => nativeAlert!(m == null ? m : toSpanish(String(m)) ?? String(m));

  return () => {
    obs.disconnect();
    if (nativeConfirm) window.confirm = nativeConfirm;
    if (nativeAlert) window.alert = nativeAlert;
  };
}

/** Put back every bit of English we replaced. */
function restoreEnglish() {
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    if (written.has(n) && written.get(n) === n.nodeValue) {
      n.nodeValue = english.get(n) ?? n.nodeValue;
      written.delete(n);
    }
  }
  document.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(",")).forEach((el) => {
    const orig = attrEnglish.get(el), mine = attrWritten.get(el);
    if (!orig || !mine) return;
    for (const a of Object.keys(mine)) if (el.getAttribute(a) === mine[a]) el.setAttribute(a, orig[a]);
    attrWritten.delete(el);
  });
}
