import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const PORT = Number(process.env.PORT || 3000);
const FUSEKI_URL = process.env.FUSEKI_URL || "http://localhost:3030/OntologiaMusica/query";
const NS = "http://www.semanticweb.org/sarai/ontologies/2026/3/musica#";

const PREFIX = `
PREFIX rdf:  <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX owl:  <http://www.w3.org/2002/07/owl#>
PREFIX xsd:  <http://www.w3.org/2001/XMLSchema#>
PREFIX :     <${NS}>
`;

const STOPWORDS = new Set([
  "a", "al", "algo", "con", "cual", "cuales", "cuando", "cuentame", "dame", "de", "del", "dime", "donde",
  "el", "en", "entre", "es", "esta", "estan", "hay", "la", "las", "lo", "los",
  "mas", "me", "mi", "muestra", "muestrame", "para", "por", "que", "quien", "quienes", "se", "sobre",
  "su", "sus", "tiene", "tienen", "todos", "todas", "un", "una", "y"
]);

const CLASS_GROUPS = {
  cancion: ["Cancion", "Single", "Sencillo"],
  single: ["Single", "Sencillo"],
  album: ["Album", "LargaDuracion", "ReproduccionExtendida"],
  artista: ["Artista", "GrupoMusical"],
  grupo: ["GrupoMusical"],
  genero: ["GeneroMusical", "Subgenero"],
  subgenero: ["Subgenero"],
  evento: ["EventoMusical", "Evento", "Concierto", "Festival", "GiraMusical", "Ensayo"],
  concierto: ["Concierto"],
  festival: ["Festival"],
  gira: ["GiraMusical"],
  espacio: ["EspacioMusical"],
  productora: ["Productora", "SelloDiscografico", "Organizacion", "PlataformasStreaming"],
  organizacion: ["Organizacion", "Productora", "SelloDiscografico", "PlataformasStreaming"],
  sello: ["SelloDiscografico"],
  plataforma: ["PlataformasStreaming"],
  reconocimiento: ["Reconocimiento"],
  elemento: ["ElementoCultural"]
};

const PROPERTY_ALIASES = [
  { key: "pais", patterns: ["pais", "pais de origen", "de donde es", "de que pais", "nacionalidad", "procedencia"], props: ["paisOrigen", "pais"] },
  { key: "origen", patterns: ["origen", "de donde viene", "surgio", "surgio", "nacio", "epoca", "decada"], props: ["origen", "origenGeografico", "epoca"] },
  { key: "ubicacion", patterns: ["ciudad", "ubicacion", "donde queda", "donde esta", "localizacion", "lugar"], props: ["ciudad", "pais", "lugar"] },
  { key: "capacidad", patterns: ["capacidad", "aforo", "personas caben", "cuanta gente", "cuantas personas"], props: ["capacidad"] },
  { key: "publico", patterns: ["publico", "asistentes", "audiencia", "gente asistio"], props: ["cantidadPublico", "cantidadDeArtistas"] },
  { key: "duracion", patterns: ["duracion", "cuanto dura", "cuanto duro", "largo", "minutos", "segundos"], props: ["duracion", "duracionCancion", "duracionAlbum", "duracionEvento"] },
  { key: "tempo", patterns: ["tempo", "bpm", "velocidad", "ritmo rapido", "ritmo lento"], props: ["tempoBPM"] },
  { key: "afinacion", patterns: ["afinacion", "tono", "tonalidad"], props: ["afinacion"] },
  { key: "vestimenta", patterns: ["vestimenta", "vestimenta comun", "vestimenta folklorica", "ropa", "vestuario", "como viste", "que usa", "como se viste"], props: ["vestimentaPrincipal", "vestimentaComun", "vestimentaFolclorica"] },
  { key: "popularidad", patterns: ["popularidad", "exito", "hits", "ranking"], props: ["popularidad", "numeroHits"] },
  { key: "fecha", patterns: ["fecha", "anio", "ano", "lanzamiento", "fundacion", "cuando salio", "cuando fue", "cuando se fundo"], props: ["fecha", "anioLanzamiento", "fechaFundacion", "fechaFundacionGrupo", "anioFundacion"] },
  { key: "tipo", patterns: ["tipo", "clase", "categoria", "rol"], props: ["tipo", "tipoCancion", "tipoLanzamiento", "rolArtista", "categoria"] },
  { key: "descripcion", patterns: ["descripcion", "descripcion", "ritmo", "como es"], props: ["descripcion", "ritmo", "ritmoDescripcion"] }
];

let catalogCache = null;
let catalogLoadedAt = 0;
const CATALOG_TTL_MS = 60_000;

function normalizeText(value = "") {
  return String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&apos;/g, "'")
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function words(value) {
  return normalizeText(value).split(" ").filter((w) => w && !STOPWORDS.has(w));
}

function editDistance(a, b) {
  if (a === b) return 0;
  if (!a || !b) return Math.max(a.length, b.length);
  const previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  const current = Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + cost
      );
    }
    previous.splice(0, previous.length, ...current);
  }
  return previous[b.length];
}

function tokenLooksClose(a, b) {
  if (a.length < 4 || b.length < 4) return false;
  const maxDistance = Math.max(a.length, b.length) >= 8 ? 2 : 1;
  return editDistance(a, b) <= maxDistance;
}

function localName(value = "") {
  const raw = String(value).split(/[#/]/).pop() || String(value);
  return raw
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}

function compactIri(value = "") {
  return String(value).startsWith(NS) ? `:${String(value).slice(NS.length)}` : String(value);
}

function humanLabel(value = "") {
  return localName(value).replace(/\s+/g, " ").trim().toLowerCase();
}

function escapeSparqlString(value = "") {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ");
}

function iri(local) {
  return `<${NS}${local}>`;
}

function binding(row, key) {
  return row?.[key]?.value || "";
}

async function sparql(query) {
  const response = await fetch(FUSEKI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/sparql-query",
      "Accept": "application/sparql-results+json"
    },
    body: query
  });

  if (!response.ok) {
    throw new Error(`Fuseki ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  return data.results.bindings;
}

function typedClasses(values) {
  return values.map((name) => `:${name}`).join(" ");
}

function labelSelect(variable) {
  return `
    OPTIONAL { ${variable} :nombre ?nombre . }
    OPTIONAL { ${variable} :titulo ?titulo . }
    OPTIONAL { ${variable} rdfs:label ?rdfsLabel . }
    BIND(COALESCE(?titulo, ?nombre, ?rdfsLabel, REPLACE(STR(${variable}), "^.*[#/]", "")) AS ?label)
  `;
}

async function loadCatalog(force = false) {
  if (!force && catalogCache && Date.now() - catalogLoadedAt < CATALOG_TTL_MS) {
    return catalogCache;
  }

  const [entityRows, propertyRows, classRows] = await Promise.all([
    sparql(`${PREFIX}
SELECT ?iri ?type (SAMPLE(?nombre) AS ?name) (SAMPLE(?titulo) AS ?title) (SAMPLE(?rdfsLabel) AS ?label)
WHERE {
  ?iri a ?type .
  FILTER(STRSTARTS(STR(?iri), "${NS}"))
  FILTER(?type NOT IN (owl:NamedIndividual, owl:Class, owl:ObjectProperty, owl:DatatypeProperty))
  OPTIONAL { ?iri :nombre ?nombre . }
  OPTIONAL { ?iri :titulo ?titulo . }
  OPTIONAL { ?iri rdfs:label ?rdfsLabel . }
}
GROUP BY ?iri ?type
ORDER BY ?iri`),
    sparql(`${PREFIX}
SELECT ?property ?kind ?domain ?range
WHERE {
  ?property a ?kind .
  FILTER(?kind IN (owl:ObjectProperty, owl:DatatypeProperty))
  FILTER(STRSTARTS(STR(?property), "${NS}"))
  OPTIONAL { ?property rdfs:domain ?domain . }
  OPTIONAL { ?property rdfs:range ?range . }
}
ORDER BY ?property`),
    sparql(`${PREFIX}
SELECT ?class ?parent
WHERE {
  ?class a owl:Class .
  FILTER(STRSTARTS(STR(?class), "${NS}"))
  OPTIONAL { ?class rdfs:subClassOf ?parent . FILTER(STRSTARTS(STR(?parent), "${NS}")) }
}
ORDER BY ?class`)
  ]);

  const byIri = new Map();
  for (const row of entityRows) {
    const id = binding(row, "iri");
    if (!byIri.has(id)) {
      const label = binding(row, "title") || binding(row, "name") || binding(row, "label") || localName(id);
      byIri.set(id, {
        iri: id,
        curie: compactIri(id),
        label,
        normalizedLabel: normalizeText(label),
        local: localName(id),
        normalizedLocal: normalizeText(localName(id)),
        types: []
      });
    }
    byIri.get(id).types.push(localName(binding(row, "type")).replace(/\s/g, ""));
  }

  const properties = propertyRows.map((row) => ({
    iri: binding(row, "property"),
    curie: compactIri(binding(row, "property")),
    local: localName(binding(row, "property")).replace(/\s/g, ""),
    label: localName(binding(row, "property")),
    kind: localName(binding(row, "kind")).replace(/\s/g, ""),
    domain: compactIri(binding(row, "domain")),
    range: compactIri(binding(row, "range"))
  }));

  const classes = classRows.map((row) => ({
    iri: binding(row, "class"),
    curie: compactIri(binding(row, "class")),
    local: localName(binding(row, "class")).replace(/\s/g, ""),
    label: localName(binding(row, "class")),
    parent: compactIri(binding(row, "parent"))
  }));

  catalogCache = {
    entities: [...byIri.values()].sort((a, b) => a.label.localeCompare(b.label)),
    properties,
    classes,
    stats: {
      entities: byIri.size,
      properties: properties.length,
      classes: classes.length
    }
  };
  catalogLoadedAt = Date.now();
  return catalogCache;
}

function hasType(entity, classNames) {
  return Boolean(entity?.types?.some((type) => classNames.includes(type)));
}

function typeLabel(entity) {
  if (!entity?.types?.length) return "Recurso";
  const first = entity.types[0];
  if (CLASS_GROUPS.artista.includes(first)) return first === "GrupoMusical" ? "Grupo musical" : "Artista";
  if (CLASS_GROUPS.cancion.includes(first)) return "Cancion";
  if (CLASS_GROUPS.album.includes(first)) return "Album";
  if (CLASS_GROUPS.genero.includes(first)) return "Genero musical";
  if (CLASS_GROUPS.evento.includes(first)) return "Evento musical";
  if (CLASS_GROUPS.espacio.includes(first)) return "Espacio musical";
  if (CLASS_GROUPS.productora.includes(first)) return "Organizacion";
  if (CLASS_GROUPS.reconocimiento.includes(first)) return "Reconocimiento";
  return localName(first);
}

function scoreEntity(query, entity) {
  const q = normalizeText(query);
  const qWords = words(query);
  const labels = [...new Set([entity.normalizedLabel, entity.normalizedLocal].filter(Boolean))];
  let score = 0;

  for (const label of labels) {
    if (q === label) score += 140;
    if (q.includes(label)) score += 100 + label.length;
    if (label.includes(q) && q.length >= 3) score += 70;
    const labelWords = label.split(" ").filter(Boolean);
    const overlap = qWords.filter((w) => labelWords.includes(w)).length;
    const fuzzyOverlap = qWords.filter((w) => labelWords.some((lw) => tokenLooksClose(w, lw))).length;
    if (overlap) score += overlap * 24 + (overlap / Math.max(labelWords.length, 1)) * 20;
    if (fuzzyOverlap) score += fuzzyOverlap * 10;
  }

  if (/\bcancion|canciones|tema|temas|track|single\b/.test(q) && hasType(entity, CLASS_GROUPS.cancion)) score += 18;
  if (/\balbum|albumes|disco|discografia|lp\b/.test(q) && hasType(entity, CLASS_GROUPS.album)) score += 18;
  if (/\bartista|grupo|banda|cantante|interprete|musico|agrupacion\b/.test(q) && hasType(entity, CLASS_GROUPS.artista)) score += 18;
  if (/\bgenero|generos|estilo|subgenero\b/.test(q) && hasType(entity, CLASS_GROUPS.genero)) score += 18;
  if (/\bevento|concierto|festival|gira|tour|show|presentacion\b/.test(q) && hasType(entity, CLASS_GROUPS.evento)) score += 18;
  if (/\brecinto|espacio|teatro|estadio|arena|auditorio|lugar|sede\b/.test(q) && hasType(entity, CLASS_GROUPS.espacio)) score += 18;
  if (/\bproductora|sello|organizacion|plataforma|records\b/.test(q) && hasType(entity, CLASS_GROUPS.productora)) score += 18;
  if (/\bpremio|premios|reconocimiento|award|grammy\b/.test(q) && hasType(entity, CLASS_GROUPS.reconocimiento)) score += 18;

  return score;
}

function findEntities(query, catalog) {
  return catalog.entities
    .map((entity) => ({ ...entity, score: scoreEntity(query, entity) }))
    .filter((entity) => entity.score >= 35)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

function detectPropertyIntent(query) {
  const q = normalizeText(query);
  return PROPERTY_ALIASES.find((item) => item.patterns.some((pattern) => q.includes(pattern))) || null;
}

function wantsProfile(query) {
  return /\b(quien es|que es|que sabes|hablame|cuentame|informacion|datos|ficha|perfil|resumen|describe|explica)\b/.test(normalizeText(query));
}

function detectClassTarget(query) {
  const q = normalizeText(query);
  if (/\bsello|sellos|discografico|discograficos|records\b/.test(q)) return "sello";
  if (/\bplataforma|plataformas|streaming\b/.test(q)) return "plataforma";
  if (/\borganizacion|organizaciones\b/.test(q)) return "organizacion";
  if (/\bproductora|productoras\b/.test(q)) return "productora";
  if (/\bsingle|singles|sencillo|sencillos\b/.test(q)) return "single";
  if (/\bcancion|canciones|tema|temas|tracks|setlist\b/.test(q)) return "cancion";
  if (/\balbum|albumes|disco\b|discos\b|discografia|lps\b/.test(q)) return "album";
  if (/\bgrupo|grupos|banda|bandas|agrupacion|agrupaciones\b/.test(q)) return "grupo";
  if (/\bartista|artistas|cantante|cantantes|musicos|interpretes\b/.test(q)) return "artista";
  if (/\bsubgenero|subgeneros\b/.test(q)) return "subgenero";
  if (/\bgenero|generos|estilo|estilos\b/.test(q)) return "genero";
  if (/\bconcierto|conciertos|show|shows|presentacion|presentaciones\b/.test(q)) return "concierto";
  if (/\bfestival|festivales\b/.test(q)) return "festival";
  if (/\bgira|giras|tour|tours\b/.test(q)) return "gira";
  if (/\bevento|eventos\b/.test(q)) return "evento";
  if (/\bespacio|espacios|recinto|recintos|teatro|teatros|estadio|estadios|arena|arenas|auditorio|auditorios|sede|sedes\b/.test(q)) return "espacio";
  if (/\bpremio|premios|reconocimiento|reconocimientos|awards|grammys\b/.test(q)) return "reconocimiento";
  if (/\belemento|cultural|danza|vestimenta\b/.test(q)) return "elemento";
  return null;
}

function wantsList(query) {
  return /\btodos|todas|lista|listar|listame|muestra|muestrame|mostrar|dame|ver|que hay|cuales hay|existen|disponibles|registrados\b/.test(normalizeText(query));
}

function detectRanking(query) {
  const q = normalizeText(query);
  if (/\bconcierto|conciertos\b/.test(q) && /\bmas publico|mayor publico|mas asistentes|mas gente\b/.test(q)) return "maxConcertAudience";
  if (/\bmas publico|mayor publico|mas asistentes|mas gente|mayor audiencia\b/.test(q)) return "maxAudience";
  if (/\bmas hits|mayor cantidad de hits|mas exitos\b/.test(q)) return "maxHits";
  if (/\bmas popular|mayor popularidad|mas exitoso|mas exitosa|top artistas|top grupos\b/.test(q)) return "maxPopularity";
  if (/\bmas colaboraciones|mayor colaboracion|colabora mas\b/.test(q)) return "maxCollaborations";
  if (/\bproductora.*mas artistas|mas artistas.*productora\b/.test(q)) return "producerArtists";
  if (/\bproductora.*mas album|mas album.*productora\b/.test(q)) return "producerAlbums";
  if (/\bproductora.*mas canciones|mas canciones.*productora|mas musica.*productora\b/.test(q)) return "producerSongs";
  return null;
}

function detectRelationIntent(query, entity) {
  const q = normalizeText(query);
  if (!entity) return null;

  if (/\bquien.*(compuso|escribio|autor)|\bautor|compositor\b/.test(q) && hasType(entity, CLASS_GROUPS.cancion)) return "authorsOfSong";
  if (/\bquien.*(canta|interpreta)|interprete\b/.test(q) && hasType(entity, CLASS_GROUPS.cancion)) return "performersOfSong";
  if (/\bgenero|generos\b/.test(q) && hasType(entity, CLASS_GROUPS.cancion)) return "genreOfSong";
  if (/\bcancion|canciones|tema|temas\b/.test(q) && hasType(entity, CLASS_GROUPS.genero)) return "songsByGenre";
  if (/\bartista|artistas|grupo|grupos|bandas|cantantes\b/.test(q) && hasType(entity, CLASS_GROUPS.genero)) return "artistsByGenre";
  if (/\balbum|albumes|discos\b/.test(q) && hasType(entity, CLASS_GROUPS.genero)) return "albumsByGenre";
  if (/\binfluencia|influenciado|influencias|deriva|viene de\b/.test(q) && hasType(entity, CLASS_GROUPS.genero)) return "genreInfluences";
  if (/\bcultural|elemento|danza|asociado\b/.test(q) && hasType(entity, CLASS_GROUPS.genero)) return "culturalElementsOfGenre";
  if (/\bcancion|canciones|tema|temas\b/.test(q) && hasType(entity, CLASS_GROUPS.artista)) return "songsByAgent";
  if (/\balbum|albumes|disco|discografia\b/.test(q) && hasType(entity, CLASS_GROUPS.artista)) return "albumsByAgent";
  if (/\bgenero|generos\b/.test(q) && hasType(entity, CLASS_GROUPS.artista)) return "genresByAgent";
  if (/\bevento|concierto|festival|gira|tour|donde (toco|canto|actuo)\b/.test(q) && hasType(entity, CLASS_GROUPS.artista)) return "eventsByAgent";
  if (/\bproductora|sello|quien produjo|producido por|produjo\b/.test(q) && hasType(entity, CLASS_GROUPS.album)) return "producerOfAlbum";
  if (/\bgenero|generos|estilo\b/.test(q) && hasType(entity, CLASS_GROUPS.album)) return "genreOfAlbum";
  if (/\bcancion|canciones|temas|tracks|contiene|incluye|trae\b/.test(q) && hasType(entity, CLASS_GROUPS.album)) return "songsInAlbum";
  if (/\bevento|concierto|festival|gira|tour\b/.test(q) && hasType(entity, CLASS_GROUPS.espacio)) return "eventsInVenue";
  if (/\bdonde|lugar|sede|recinto|ubicacion|se realizo|fue\b/.test(q) && hasType(entity, CLASS_GROUPS.evento)) return "venueOfEvent";
  if (/\bgira|tour\b/.test(q) && hasType(entity, CLASS_GROUPS.evento)) return "tourOfEvent";
  if (/\bartista|artistas|quien|quienes\b/.test(q) && hasType(entity, CLASS_GROUPS.evento)) return "artistsInEvent";
  if (/\bsetlist|canciones|temas\b/.test(q) && hasType(entity, CLASS_GROUPS.evento)) return "setlistOfEvent";
  if (/\bpremio|premios|reconocimiento|reconocimientos\b/.test(q) && hasType(entity, CLASS_GROUPS.artista)) return "awardsByAgent";
  if (/\bpremio|premios|reconocimiento|reconocimientos\b/.test(q) && (hasType(entity, CLASS_GROUPS.cancion) || hasType(entity, CLASS_GROUPS.album))) return "awardsByWork";
  if (/\bintegrante|integrantes|miembro|miembros\b/.test(q) && hasType(entity, ["GrupoMusical"])) return "membersOfGroup";
  if (/\bproductora|sello|organizacion\b/.test(q) && hasType(entity, CLASS_GROUPS.artista)) return "producerOfAgent";
  if (/\bcolabora|colaboracion|colaboraciones\b/.test(q) && hasType(entity, CLASS_GROUPS.artista)) return "collaborationsOfAgent";
  if (/\bartista|artistas|grupos|quienes|representa\b/.test(q) && hasType(entity, CLASS_GROUPS.productora)) return "artistsByProducer";
  if (/\balbum|albumes|discos\b/.test(q) && hasType(entity, CLASS_GROUPS.productora)) return "albumsByProducer";
  if (/\bcancion|canciones|musica|temas\b/.test(q) && hasType(entity, CLASS_GROUPS.productora)) return "songsByProducer";
  return null;
}

async function runSelect(kind, query, title, emptyText) {
  const rows = await sparql(query);
  const results = rows.map((row) => {
    const facts = Object.entries(row)
      .filter(([key]) => !["item", "label", "typeLabel", "summary"].includes(key))
      .filter(([, value]) => value?.value !== undefined && value.value !== "")
      .map(([key, value]) => ({ property: humanLabel(key), value: value.value }));

    const type = binding(row, "typeLabel") || kind;
    return {
      title: binding(row, "label") || binding(row, "value") || "Resultado",
      type,
      iri: binding(row, "item"),
      summary: binding(row, "summary") || (!facts.length ? `Recurso de tipo ${type} encontrado en la ontologia.` : ""),
      facts
    };
  });

  return {
    intent: kind,
    answer: results.length ? title : emptyText,
    results,
    sparql: query.trim()
  };
}

async function listByClass(classKey) {
  const classes = CLASS_GROUPS[classKey] || [];
  const query = `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?pais ?anio ?genero ?fecha ?categoria ?publico ?capacidad ?artista ?obra
WHERE {
  VALUES ?class { ${typedClasses(classes)} }
  ?item a ?class .
  ${labelSelect("?item")}
  OPTIONAL { ?item :paisOrigen ?pais . }
  OPTIONAL { ?item :pais ?pais . }
  OPTIONAL { ?item :anioLanzamiento ?anio . }
  OPTIONAL { ?item :fecha ?fecha . }
  OPTIONAL { ?item :categoria ?categoria . }
  OPTIONAL { ?item :cantidadPublico ?publico . }
  OPTIONAL { ?item :capacidad ?capacidad . }
  OPTIONAL { ?item :perteneceAGenero ?g . ?g :nombre ?genero . }
  OPTIONAL { ?item :artistaRelacionado ?artista . }
  OPTIONAL { ?item :obraRelacionada ?obra . }
  BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))
LIMIT 100`;

  return runSelect(
    "listar",
    query,
    `Estos son los recursos de tipo ${classKey} encontrados en la ontologia.`,
    `No encontre recursos de tipo ${classKey}.`
  );
}

async function propertyLookup(entity, propertyIntent) {
  const propValues = propertyIntent.props.map((prop) => `:${prop}`).join(" ");
  const query = `${PREFIX}
SELECT ?item ?label ?property ?value
WHERE {
  VALUES ?item { <${entity.iri}> }
  VALUES ?property { ${propValues} }
  ?item ?property ?rawValue .
  BIND(STR(?rawValue) AS ?value)
  ${labelSelect("?item")}
}
ORDER BY ?property`;
  const rows = await sparql(query);
  const facts = rows.map((row) => ({
    property: humanLabel(binding(row, "property")),
    value: binding(row, "value")
  }));

  return {
    intent: `propiedad:${propertyIntent.key}`,
    answer: facts.length
      ? `${entity.label}: ${facts.map((fact) => `${fact.property} = ${fact.value}`).join("; ")}.`
      : `No encontre datos de ${propertyIntent.key} para ${entity.label}.`,
    entities: [entity],
    results: facts.length ? [{ title: entity.label, type: typeLabel(entity), iri: entity.iri, facts }] : [],
    sparql: query.trim()
  };
}

async function profileLookup(entity) {
  const query = `${PREFIX}
SELECT ?property ?rawValue ?valueLabel ?valueTitle ?valueTypeLabel
WHERE {
  VALUES ?item { <${entity.iri}> }
  ?item ?property ?rawValue .
  FILTER(?property != rdf:type)
  OPTIONAL { ?rawValue :nombre ?valueLabel . }
  OPTIONAL { ?rawValue :titulo ?valueTitle . }
  OPTIONAL {
    ?rawValue a ?valueType .
    FILTER(STRSTARTS(STR(?valueType), "${NS}"))
    BIND(REPLACE(STR(?valueType), "^.*[#/]", "") AS ?valueTypeLabel)
  }
}
ORDER BY ?property ?rawValue
LIMIT 60`;
  const rows = await sparql(query);
  const facts = rows.map((row) => ({
    property: humanLabel(binding(row, "property")),
    value: binding(row, "valueTitle") || binding(row, "valueLabel") || compactIri(binding(row, "rawValue")),
    type: binding(row, "valueTypeLabel")
  }));

  return {
    intent: "perfil",
    answer: facts.length
      ? `${entity.label} es un recurso de tipo ${typeLabel(entity)} con ${facts.length} dato(s) semanticos asociados.`
      : `Encontre ${entity.label}, pero no tiene datos descriptivos adicionales.`,
    entities: [entity],
    results: [{ title: entity.label, type: typeLabel(entity), iri: entity.iri, facts }],
    sparql: query.trim()
  };
}

async function relationLookup(intent, entity) {
  const entityValue = `<${entity.iri}>`;
  const queries = {
    songsByGenre: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?interprete
WHERE {
  ?item :perteneceAGenero ${entityValue} ; a ?class .
  VALUES ?class { :Cancion :Single :Sencillo }
  ${labelSelect("?item")}
  OPTIONAL {
    { ?ag :interpreta ?item . } UNION { ?item :interpreta ?ag . }
    OPTIONAL { ?ag :nombre ?agName . }
    BIND(COALESCE(?agName, REPLACE(STR(?ag), "^.*[#/]", "")) AS ?interprete)
  }
  BIND("Cancion" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    artistsByGenre: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?pais
WHERE {
  ?song :perteneceAGenero ${entityValue} .
  { ?item :interpreta ?song . } UNION { ?song :interpreta ?item . } UNION { ?song :escritaPor ?item . }
  ?item a ?class .
  VALUES ?class { :Artista :GrupoMusical }
  ${labelSelect("?item")}
  OPTIONAL { ?item :paisOrigen ?pais . }
  BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    albumsByGenre: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?anio
WHERE {
  ?item a ?class ; :perteneceAGenero ${entityValue} .
  VALUES ?class { :Album :LargaDuracion :ReproduccionExtendida }
  ${labelSelect("?item")}
  OPTIONAL { ?item :anioLanzamiento ?anio . }
  BIND("Album" AS ?typeLabel)
}
ORDER BY ?anio LCASE(STR(?label))`,
    genreInfluences: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel
WHERE {
  { ${entityValue} :influenciadoPorGenero ?item . }
  UNION { ?item :influenciadoPorGenero ${entityValue} . }
  ${labelSelect("?item")}
  BIND("Genero musical" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    culturalElementsOfGenre: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?vestimenta ?danza ?origen
WHERE {
  ${entityValue} :asociadoAElementoCultural ?item .
  ${labelSelect("?item")}
  OPTIONAL { ?item :vestimentaFolclorica ?vestimenta . }
  OPTIONAL { ?item :danza ?danza . }
  OPTIONAL { ?item :origenGeografico ?origen . }
  BIND("Elemento cultural" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    songsByAgent: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?genero
WHERE {
  { ${entityValue} :interpreta ?item . } UNION { ?item :interpreta ${entityValue} . } UNION { ${entityValue} :crea ?item . } UNION { ?item :escritaPor ${entityValue} . }
  ?item a ?class .
  VALUES ?class { :Cancion :Single :Sencillo }
  ${labelSelect("?item")}
  OPTIONAL { ?item :perteneceAGenero ?g . ?g :nombre ?genero . }
  BIND("Cancion" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    albumsByAgent: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?anio
WHERE {
  { ${entityValue} :tieneAlbum ?item . } UNION { ?item :agenteAlbum ?agentText . FILTER(CONTAINS(LCASE(STR(?agentText)), LCASE("${escapeSparqlString(entity.label)}"))) }
  ?item a ?class .
  VALUES ?class { :Album :LargaDuracion :ReproduccionExtendida }
  ${labelSelect("?item")}
  OPTIONAL { ?item :anioLanzamiento ?anio . }
  BIND("Album" AS ?typeLabel)
}
ORDER BY ?anio LCASE(STR(?label))`,
    songsInAlbum: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?genero
WHERE {
  ${entityValue} :contieneCancion ?item .
  ${labelSelect("?item")}
  OPTIONAL { ?item :perteneceAGenero ?g . ?g :nombre ?genero . }
  BIND("Cancion" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    producerOfAlbum: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel
WHERE {
  ${entityValue} :producidoPorOrganizacion ?item .
  ${labelSelect("?item")}
  BIND("Productora" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    genreOfAlbum: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel
WHERE {
  ${entityValue} :perteneceAGenero ?item .
  ${labelSelect("?item")}
  BIND("Genero musical" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    genresByAgent: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel
WHERE {
  { ${entityValue} :interpreta ?song . } UNION { ?song :interpreta ${entityValue} . } UNION { ${entityValue} :crea ?song . } UNION { ?song :escritaPor ${entityValue} . }
  ?song :perteneceAGenero ?item .
  ${labelSelect("?item")}
  BIND("Genero musical" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    eventsByAgent: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?lugar ?publico
WHERE {
  ${entityValue} :participaEnEvento ?item .
  ?item a ?class .
  VALUES ?class { :EventoMusical :Evento :Concierto :Festival :GiraMusical }
  ${labelSelect("?item")}
  OPTIONAL { ?item :cantidadPublico ?publico . }
  OPTIONAL { ?item :seRealizaEn ?venue . ?venue :nombre ?lugar . }
  BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel)
}
ORDER BY DESC(?publico) LCASE(STR(?label))`,
    eventsInVenue: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?publico
WHERE {
  ?item :seRealizaEn ${entityValue} ; a ?class .
  VALUES ?class { :EventoMusical :Evento :Concierto :Festival :GiraMusical }
  ${labelSelect("?item")}
  OPTIONAL { ?item :cantidadPublico ?publico . }
  BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel)
}
ORDER BY DESC(?publico) LCASE(STR(?label))`,
    venueOfEvent: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?ciudad ?pais ?capacidad
WHERE {
  ${entityValue} :seRealizaEn ?item .
  ${labelSelect("?item")}
  OPTIONAL { ?item :ciudad ?ciudad . }
  OPTIONAL { ?item :pais ?pais . }
  OPTIONAL { ?item :capacidad ?capacidad . }
  BIND("Espacio musical" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    tourOfEvent: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel
WHERE {
  ${entityValue} :formaParteDeGira ?item .
  ${labelSelect("?item")}
  BIND("Gira musical" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    artistsInEvent: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?pais
WHERE {
  ?item :participaEnEvento ${entityValue} ; a ?class .
  VALUES ?class { :Artista :GrupoMusical }
  ${labelSelect("?item")}
  OPTIONAL { ?item :paisOrigen ?pais . }
  BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    setlistOfEvent: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel
WHERE {
  {
    ${entityValue} :tieneCancionEnSetlist ?item .
    ${labelSelect("?item")}
  }
  UNION {
    ${entityValue} :listaDeCanciones ?literal .
    BIND(${entityValue} AS ?item)
    BIND(STR(?literal) AS ?label)
  }
  BIND("Cancion" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    authorsOfSong: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel
WHERE {
  ${entityValue} :escritaPor ?item .
  ${labelSelect("?item")}
  OPTIONAL { ?item a ?class . FILTER(STRSTARTS(STR(?class), "${NS}")) BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel) }
}
ORDER BY LCASE(STR(?label))`,
    performersOfSong: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel
WHERE {
  { ?item :interpreta ${entityValue} . } UNION { ${entityValue} :interpreta ?item . }
  ${labelSelect("?item")}
  OPTIONAL { ?item a ?class . FILTER(STRSTARTS(STR(?class), "${NS}")) BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel) }
}
ORDER BY LCASE(STR(?label))`,
    genreOfSong: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel
WHERE {
  ${entityValue} :perteneceAGenero ?item .
  ${labelSelect("?item")}
  BIND("Genero musical" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    awardsByAgent: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?categoria ?fecha ?obra
WHERE {
  ?item a :Reconocimiento ; :reconoceArtista ${entityValue} .
  ${labelSelect("?item")}
  OPTIONAL { ?item :categoria ?categoria . }
  OPTIONAL { ?item :fecha ?fecha . }
  OPTIONAL { ?item :obraRelacionada ?obra . }
  BIND("Reconocimiento" AS ?typeLabel)
}
ORDER BY DESC(?fecha)`,
    awardsByWork: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?categoria ?fecha
WHERE {
  ?item a :Reconocimiento ; :reconoceObra ${entityValue} .
  ${labelSelect("?item")}
  OPTIONAL { ?item :categoria ?categoria . }
  OPTIONAL { ?item :fecha ?fecha . }
  BIND("Reconocimiento" AS ?typeLabel)
}
ORDER BY DESC(?fecha)`,
    membersOfGroup: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?pais
WHERE {
  ${entityValue} :tieneIntegrante ?item .
  ${labelSelect("?item")}
  OPTIONAL { ?item :paisOrigen ?pais . }
  BIND("Artista" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    producerOfAgent: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel
WHERE {
  ${entityValue} :perteneceAProductora ?item .
  ${labelSelect("?item")}
  BIND("Productora" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    collaborationsOfAgent: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel
WHERE {
  ${entityValue} :colaboraCon ?item .
  ${labelSelect("?item")}
  OPTIONAL { ?item a ?class . FILTER(STRSTARTS(STR(?class), "${NS}")) BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel) }
}
ORDER BY LCASE(STR(?label))`,
    artistsByProducer: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?pais
WHERE {
  ?item :perteneceAProductora ${entityValue} ; a ?class .
  VALUES ?class { :Artista :GrupoMusical }
  ${labelSelect("?item")}
  OPTIONAL { ?item :paisOrigen ?pais . }
  BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`,
    albumsByProducer: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?anio
WHERE {
  { ?agent :perteneceAProductora ${entityValue} ; :tieneAlbum ?item . }
  UNION { ?item :producidoPorOrganizacion ${entityValue} . }
  ?item a ?class .
  VALUES ?class { :Album :LargaDuracion :ReproduccionExtendida }
  ${labelSelect("?item")}
  OPTIONAL { ?item :anioLanzamiento ?anio . }
  BIND("Album" AS ?typeLabel)
}
ORDER BY ?anio LCASE(STR(?label))`,
    songsByProducer: `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?artista
WHERE {
  ?agent :perteneceAProductora ${entityValue} ; :interpreta ?item .
  ${labelSelect("?item")}
  OPTIONAL { ?agent :nombre ?artista . }
  BIND("Cancion" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`
  };

  const titles = {
    songsByGenre: `Canciones del genero ${entity.label}.`,
    artistsByGenre: `Artistas relacionados con el genero ${entity.label}.`,
    albumsByGenre: `Albumes relacionados con el genero ${entity.label}.`,
    genreInfluences: `Influencias semanticas relacionadas con ${entity.label}.`,
    culturalElementsOfGenre: `Elementos culturales asociados a ${entity.label}.`,
    songsByAgent: `Canciones asociadas a ${entity.label}.`,
    albumsByAgent: `Albumes asociados a ${entity.label}.`,
    songsInAlbum: `Canciones incluidas en ${entity.label}.`,
    producerOfAlbum: `Productora u organizacion asociada a ${entity.label}.`,
    genreOfAlbum: `Genero musical asociado a ${entity.label}.`,
    genresByAgent: `Generos interpretados por ${entity.label}.`,
    eventsByAgent: `Eventos asociados a ${entity.label}.`,
    eventsInVenue: `Eventos realizados en ${entity.label}.`,
    venueOfEvent: `Lugar o recinto asociado a ${entity.label}.`,
    tourOfEvent: `Gira asociada a ${entity.label}.`,
    artistsInEvent: `Artistas participantes en ${entity.label}.`,
    setlistOfEvent: `Canciones o setlist de ${entity.label}.`,
    authorsOfSong: `Autores o compositores de ${entity.label}.`,
    performersOfSong: `Interpretes de ${entity.label}.`,
    genreOfSong: `Genero musical de ${entity.label}.`,
    awardsByAgent: `Reconocimientos asociados a ${entity.label}.`,
    awardsByWork: `Reconocimientos asociados a ${entity.label}.`,
    membersOfGroup: `Integrantes de ${entity.label}.`,
    producerOfAgent: `Productora asociada a ${entity.label}.`,
    collaborationsOfAgent: `Colaboraciones registradas para ${entity.label}.`,
    artistsByProducer: `Artistas y grupos asociados a ${entity.label}.`,
    albumsByProducer: `Albumes asociados a ${entity.label}.`,
    songsByProducer: `Canciones asociadas a ${entity.label}.`
  };

  return {
    ...(await runSelect(intent, queries[intent], titles[intent], `No encontre resultados para ${entity.label}.`)),
    entities: [entity]
  };
}

async function rankingLookup(kind) {
  const queries = {
    maxAudience: `${PREFIX}
SELECT ?item ?label ?typeLabel ?publico
WHERE {
  ?item :cantidadPublico ?publico ; a ?class .
  FILTER(STRSTARTS(STR(?class), "${NS}"))
  ${labelSelect("?item")}
  BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel)
}
ORDER BY DESC(xsd:integer(?publico))
LIMIT 10`,
    maxConcertAudience: `${PREFIX}
SELECT ?item ?label ?typeLabel ?publico
WHERE {
  ?item :cantidadPublico ?publico ; a :Concierto .
  ${labelSelect("?item")}
  BIND("Concierto" AS ?typeLabel)
}
ORDER BY DESC(xsd:integer(?publico))
LIMIT 10`,
    maxHits: `${PREFIX}
SELECT ?item ?label ?typeLabel ?hits
WHERE {
  ?item :numeroHits ?hits ; a ?class .
  FILTER(STRSTARTS(STR(?class), "${NS}"))
  ${labelSelect("?item")}
  BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel)
}
ORDER BY DESC(xsd:integer(?hits))
LIMIT 10`,
    maxPopularity: `${PREFIX}
SELECT ?item ?label ?typeLabel ?popularidad ?hits
WHERE {
  ?item :popularidad ?popularidad ; a ?class .
  FILTER(STRSTARTS(STR(?class), "${NS}"))
  ${labelSelect("?item")}
  OPTIONAL { ?item :numeroHits ?hits . }
  BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel)
}
ORDER BY DESC(xsd:integer(?popularidad))
LIMIT 10`,
    maxCollaborations: `${PREFIX}
SELECT ?item ?label ?typeLabel (COUNT(?other) AS ?colaboraciones)
WHERE {
  ?item :colaboraCon ?other ; a ?class .
  FILTER(STRSTARTS(STR(?class), "${NS}"))
  ${labelSelect("?item")}
  BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel)
}
GROUP BY ?item ?label ?typeLabel
ORDER BY DESC(?colaboraciones)
LIMIT 10`,
    producerArtists: `${PREFIX}
SELECT ?item ?label ?typeLabel (COUNT(DISTINCT ?artist) AS ?artistas)
WHERE {
  ?artist :perteneceAProductora ?item .
  ${labelSelect("?item")}
  BIND("Productora" AS ?typeLabel)
}
GROUP BY ?item ?label ?typeLabel
ORDER BY DESC(?artistas)
LIMIT 10`,
    producerAlbums: `${PREFIX}
SELECT ?item ?label ?typeLabel (COUNT(DISTINCT ?album) AS ?albumes)
WHERE {
  ?artist :perteneceAProductora ?item ; :tieneAlbum ?album .
  ${labelSelect("?item")}
  BIND("Productora" AS ?typeLabel)
}
GROUP BY ?item ?label ?typeLabel
ORDER BY DESC(?albumes)
LIMIT 10`,
    producerSongs: `${PREFIX}
SELECT ?item ?label ?typeLabel (COUNT(DISTINCT ?song) AS ?canciones)
WHERE {
  ?artist :perteneceAProductora ?item ; :interpreta ?song .
  ${labelSelect("?item")}
  BIND("Productora" AS ?typeLabel)
}
GROUP BY ?item ?label ?typeLabel
ORDER BY DESC(?canciones)
LIMIT 10`
  };

  const title = {
    maxAudience: "Eventos con mayor cantidad de publico.",
    maxConcertAudience: "Conciertos con mayor cantidad de publico.",
    maxHits: "Artistas o grupos con mas hits.",
    maxPopularity: "Artistas o grupos con mayor popularidad.",
    maxCollaborations: "Artistas o grupos con mas colaboraciones.",
    producerArtists: "Productoras con mas artistas.",
    producerAlbums: "Productoras con mas albumes.",
    producerSongs: "Productoras con mas canciones."
  }[kind];

  return runSelect(`ranking:${kind}`, queries[kind], title, "No encontre datos suficientes para ese ranking.");
}

async function yearAlbumLookup(year) {
  const query = `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?anio
WHERE {
  ?item a ?class ; :anioLanzamiento ?anio .
  VALUES ?class { :Album :LargaDuracion :ReproduccionExtendida }
  FILTER(xsd:integer(?anio) = ${Number(year)})
  ${labelSelect("?item")}
  BIND("Album" AS ?typeLabel)
}
ORDER BY LCASE(STR(?label))`;
  return runSelect("albumesPorAnio", query, `Albumes lanzados en ${year}.`, `No encontre albumes lanzados en ${year}.`);
}

async function numericSongLookup(queryText) {
  const q = normalizeText(queryText);
  const comparison = q.match(/(mayor|mas de|superior|arriba de|menor|menos de|inferior|debajo de).*?(\d+)/);
  if (!comparison) return null;

  const op = ["menor", "menos de", "inferior", "debajo de"].includes(comparison[1]) ? "<" : ">";
  const value = Number(comparison[2]);
  let metric = null;

  if (/\btempo|bpm|velocidad\b/.test(q)) {
    metric = {
      intent: "tempoComparativo",
      props: [":tempoBPM"],
      classes: [":Cancion", ":Single", ":Sencillo"],
      fact: "bpm",
      type: "Cancion",
      title: `Canciones con tempo ${op === ">" ? "mayor" : "menor"} a ${value} BPM.`
    };
  } else if (/\bduracion|minutos|segundos|dura\b/.test(q)) {
    const eventQuery = /\bevento|concierto|festival|gira|tour\b/.test(q);
    const albumQuery = /\balbum|disco\b/.test(q);
    metric = {
      intent: "duracionComparativa",
      props: eventQuery ? [":duracion", ":duracionEvento"] : albumQuery ? [":duracion", ":duracionAlbum"] : [":duracion", ":duracionCancion"],
      classes: eventQuery ? [":EventoMusical", ":Evento", ":Concierto", ":Festival", ":GiraMusical"] : albumQuery ? [":Album", ":LargaDuracion", ":ReproduccionExtendida"] : [":Cancion", ":Single", ":Sencillo"],
      fact: "duracion",
      type: eventQuery ? "Evento musical" : albumQuery ? "Album" : "Cancion",
      title: `${eventQuery ? "Eventos" : albumQuery ? "Albumes" : "Canciones"} con duracion ${op === ">" ? "mayor" : "menor"} a ${value}.`
    };
  } else if (/\bcapacidad|aforo|caben|personas\b/.test(q)) {
    metric = {
      intent: "capacidadComparativa",
      props: [":capacidad"],
      classes: [":EspacioMusical"],
      fact: "capacidad",
      type: "Espacio musical",
      title: `Espacios con capacidad ${op === ">" ? "mayor" : "menor"} a ${value}.`
    };
  } else if (/\bpublico|asistentes|audiencia\b/.test(q)) {
    metric = {
      intent: "publicoComparativo",
      props: [":cantidadPublico"],
      classes: [":EventoMusical", ":Evento", ":Concierto", ":Festival", ":GiraMusical"],
      fact: "publico",
      type: "Evento musical",
      title: `Eventos con publico ${op === ">" ? "mayor" : "menor"} a ${value}.`
    };
  } else if (/\bhits|exitos\b/.test(q)) {
    metric = {
      intent: "hitsComparativo",
      props: [":numeroHits"],
      classes: [":Artista", ":GrupoMusical"],
      fact: "hits",
      type: "Artista",
      title: `Artistas o grupos con hits ${op === ">" ? "mayores" : "menores"} a ${value}.`
    };
  } else if (/\bpopularidad|popular\b/.test(q)) {
    metric = {
      intent: "popularidadComparativa",
      props: [":popularidad"],
      classes: [":Artista", ":GrupoMusical"],
      fact: "popularidad",
      type: "Artista",
      title: `Artistas o grupos con popularidad ${op === ">" ? "mayor" : "menor"} a ${value}.`
    };
  }

  if (!metric) return null;
  const propValues = metric.props.join(" ");
  const classValues = metric.classes.join(" ");
  const query = `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?${metric.fact}
WHERE {
  VALUES ?property { ${propValues} }
  VALUES ?class { ${classValues} }
  ?item ?property ?rawValue ; a ?class .
  FILTER(xsd:integer(?rawValue) ${op} ${value})
  BIND(?rawValue AS ?${metric.fact})
  ${labelSelect("?item")}
  BIND("${metric.type}" AS ?typeLabel)
}
ORDER BY ${op === ">" ? "DESC" : "ASC"}(xsd:integer(?${metric.fact}))`;
  return runSelect(metric.intent, query, metric.title, "No encontre resultados con ese criterio numerico.");
}

async function generalSearch(queryText, catalog) {
  const qWords = words(queryText).slice(0, 6);
  const filters = qWords.length
    ? qWords.map((word) => `CONTAINS(LCASE(STR(?searchText)), "${escapeSparqlString(word)}")`).join(" || ")
    : `CONTAINS(LCASE(STR(?searchText)), "${escapeSparqlString(normalizeText(queryText))}")`;

  const query = `${PREFIX}
SELECT DISTINCT ?item ?label ?typeLabel ?snippet
WHERE {
  {
    ?item a ?class .
    FILTER(STRSTARTS(STR(?item), "${NS}"))
    OPTIONAL { ?item :nombre ?name . }
    OPTIONAL { ?item :titulo ?title . }
    OPTIONAL { ?item :descripcion ?description . }
    BIND(COALESCE(?title, ?name, ?description, REPLACE(STR(?item), "^.*[#/]", "")) AS ?searchText)
    BIND(STR(?searchText) AS ?snippet)
    BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel)
    ${labelSelect("?item")}
    FILTER(${filters})
  }
  UNION
  {
    ?item ?property ?literal .
    FILTER(STRSTARTS(STR(?item), "${NS}"))
    FILTER(isLiteral(?literal))
    BIND(STR(?literal) AS ?searchText)
    FILTER(${filters})
    ${labelSelect("?item")}
    OPTIONAL { ?item a ?class . FILTER(STRSTARTS(STR(?class), "${NS}")) BIND(REPLACE(STR(?class), "^.*[#/]", "") AS ?typeLabel) }
    BIND(CONCAT(REPLACE(STR(?property), "^.*[#/]", ""), ": ", STR(?literal)) AS ?snippet)
  }
}
LIMIT 80`;

  const rows = await sparql(query);
  const entities = findEntities(queryText, catalog);
  const results = rows.map((row) => ({
    title: binding(row, "label") || localName(binding(row, "item")),
    type: binding(row, "typeLabel") || "Recurso",
    iri: binding(row, "item"),
    summary: binding(row, "snippet"),
    score: scoreEntity(queryText, {
      label: binding(row, "label"),
      normalizedLabel: normalizeText(binding(row, "label")),
      local: localName(binding(row, "item")),
      normalizedLocal: normalizeText(localName(binding(row, "item"))),
      types: [binding(row, "typeLabel")]
    })
  })).sort((a, b) => b.score - a.score).slice(0, 20);

  return {
    intent: "busquedaGeneral",
    answer: results.length
      ? `Encontre ${results.length} resultado(s) semanticos relacionados con "${queryText}".`
      : `No encontre resultados directos para "${queryText}". Prueba con nombres como Shakira, Jazz, Soda Stereo, Teatro Colon o preguntas sobre canciones, albumes, eventos y premios.`,
    entities,
    results,
    sparql: query.trim()
  };
}

async function semanticSearch(queryText, options = {}) {
  const query = String(queryText || "").trim();
  if (!query) {
    return {
      intent: "vacio",
      answer: "Escribe una consulta para buscar en la ontologia.",
      entities: [],
      results: []
    };
  }

  const catalog = await loadCatalog(Boolean(options.refresh));
  const entities = findEntities(query, catalog);
  const primaryEntity = entities[0];
  const ranking = detectRanking(query);
  const propertyIntent = detectPropertyIntent(query);
  const relationIntent = detectRelationIntent(query, primaryEntity);
  const classTarget = detectClassTarget(query);
  const profileIntent = wantsProfile(query);
  const year = query.match(/\b(19|20)\d{2}\b/)?.[0];

  let result;
  const numericResult = await numericSongLookup(query);
  if (numericResult) result = numericResult;
  else if (ranking) result = await rankingLookup(ranking);
  else if (year && /\balbum|albumes|disco|lanzad/.test(normalizeText(query))) result = await yearAlbumLookup(year);
  else if (wantsList(query) && classTarget) result = await listByClass(classTarget);
  else if (relationIntent) result = await relationLookup(relationIntent, primaryEntity);
  else if (profileIntent && primaryEntity && (!propertyIntent || propertyIntent.key === "descripcion")) result = await profileLookup(primaryEntity);
  else if (propertyIntent && primaryEntity) result = await propertyLookup(primaryEntity, propertyIntent);
  else if (primaryEntity && primaryEntity.score >= 80) result = await profileLookup(primaryEntity);
  else result = await generalSearch(query, catalog);

  return {
    query,
    dataset: FUSEKI_URL,
    catalog: catalog.stats,
    ...result,
    entities: result.entities || entities
  };
}

function legacyText(payload) {
  const lines = [payload.answer];
  if (payload.results?.length) {
    payload.results.slice(0, 20).forEach((item, index) => {
      const facts = item.facts?.length
        ? ` (${item.facts.map((fact) => `${fact.property}: ${fact.value}`).join("; ")})`
        : item.summary ? ` - ${item.summary}` : "";
      lines.push(`${index + 1}. ${item.title}${facts}`);
    });
  }
  return lines.join("\n");
}

app.get("/api/status", async (req, res) => {
  try {
    const catalog = await loadCatalog(req.query.refresh === "1");
    res.json({ ok: true, fuseki: FUSEKI_URL, catalog: catalog.stats });
  } catch (error) {
    res.status(503).json({ ok: false, fuseki: FUSEKI_URL, error: error.message });
  }
});

app.get("/api/search", async (req, res) => {
  try {
    const q = req.query.q || req.query.consulta || "";
    const payload = await semanticSearch(q, { refresh: req.query.refresh === "1" });
    res.json(payload);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      intent: "error",
      answer: `Error al consultar Fuseki: ${error.message}`,
      results: [],
      entities: []
    });
  }
});

app.get("/api/suggest", async (req, res) => {
  try {
    const catalog = await loadCatalog();
    const q = req.query.q || "";
    res.json(findEntities(q, catalog).slice(0, 6));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/buscar", async (req, res) => {
  try {
    const payload = await semanticSearch(req.query.consulta || req.query.q || "");
    res.json({ respuesta: legacyText(payload), ...payload });
  } catch (error) {
    res.status(500).json({ respuesta: `Error al consultar la ontologia: ${error.message}` });
  }
});

app.listen(PORT, () => {
  console.log(`Buscador semantico musical: http://localhost:${PORT}`);
  console.log(`Fuseki endpoint: ${FUSEKI_URL}`);
});
