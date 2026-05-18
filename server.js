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

const PORT = 3000;
const FUSEKI_URL = "http://localhost:3030/OntologiaMusica/query";

const PREFIX = `
PREFIX rdf:  <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX xsd:  <http://www.w3.org/2001/XMLSchema#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX :     <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>
`;

// ═══════════════════════════════════════════════════════════════
// MAPAS  nombre natural → IRI
// ═══════════════════════════════════════════════════════════════
const ARTISTAS_MAP = {
  "andrea echeverri": "AndreaEcheverri", "arturo marquez": "ArturoMarquez",
  "astor piazzolla": "AstorPiazzolla", "bad bunny": "BadBunny", "badbunny": "BadBunny",
  "bruce springsteen": "BruceSpringsteen", "carlos vives": "CarlosVives",
  "celia cruz": "CeliaCruz", "charly garcia": "CharlyGarcia",
  "chuck berry": "ChuckBerry", "chuckberry": "ChuckBerry", "david lebon": "DavidLebon",
  "gustavo cerati": "GustavoCerati", "hector lavoe": "HectorLavoe",
  "joao gilberto": "JoaoGilberto", "juan luis guerra": "JuanLuisGuerra",
  "juanes": "Juanes", "karol g": "KarolG", "karolg": "KarolG",
  "luis miguel": "LuisMiguel", "luismiguel": "LuisMiguel",
  "luzmila carpio": "LuzmilaCarpio", "marciano cantero": "MarcianoCantero",
  "mon laferte": "MonLaferte", "natalia lafourcade": "NataliaLafourcade",
  "pedro aznar": "PedroAznar", "ruben albarran": "RubenAlbarran",
  "selena": "Selena", "shakira": "Shakira", "taylor swift": "TaylorSwift",
  "taylorswift": "TaylorSwift", "the weeknd": "TheWeeknd", "theweeknd": "TheWeeknd",
  "weeknd": "TheWeeknd", "vicente fernandez": "VicenteFernandez",
  "john denver": "jhonnDenver", "johnny denver": "jhonnDenver",
  "aterciopelados": "Aterciopelados", "cafe tacvba": "CafeTacvba", "cafetacvba": "CafeTacvba",
  "enanitos verdes": "EnanitosVerdes", "imagine dragons": "ImagineDragons",
  "imaginedragons": "ImagineDragons", "los kjarkas": "LosKjarkas", "kjarkas": "LosKjarkas",
  "metallica": "Metallica", "nirvana": "Nirvana",
  "orquesta sinfonica latinoamericana": "OrquestaSinfonicaLatinoamericana",
  "seru giran": "SeruGiran", "serugiran": "SeruGiran",
  "soda stereo": "SodaStereo", "sodastereo": "SodaStereo",
};

const GENEROS_MAP = {
  "bachata": "Bachata", "bolero": "Bolero", "bossa nova": "BossaNova", "bossanova": "BossaNova",
  "country": "Country", "cumbia": "Cumbia", "folklore andino": "FolkloreAndino",
  "folkloreandino": "FolkloreAndino", "folklore": "FolkloreAndino", "grunge": "Grunge",
  "guaguanco": "Guaguanco", "heavy metal": "HeavyMetal", "heavymetal": "HeavyMetal",
  "metal": "HeavyMetal", "jazz": "Jazz", "pop": "Pop", "pop latino": "PopLatino",
  "poplatino": "PopLatino", "ranchera": "Ranchera", "reggaeton": "Reggaeton",
  "rock alternativo": "RockAlternativo", "rockalternativo": "RockAlternativo",
  "rock and roll": "RockAndRoll", "rockandroll": "RockAndRoll", "rock & roll": "RockAndRoll",
  "rock latino": "RockLatino", "rocklatino": "RockLatino",
  "rock progresivo": "RockProgresivo", "rockprogresivo": "RockProgresivo",
  "salsa": "Salsa", "sinfonico": "Sinfonico", "sinfónico": "Sinfonico", "tango": "Tango",
};

const CANCIONES_MAP = {
  "battery": "BatterySong", "blinding lights": "BlindingLights", "bolero falaz": "BoleroFalaz",
  "born in the usa": "BornInTheUSA", "burbujas de amor": "BurbujasDeAmor",
  "cancion para mi muerte": "CancionParaMiMuerte", "chilanga banda": "ChilangaBanda",
  "ciega sordomuda": "CiegaSordomuda", "come as you are": "ComeAsYouAre",
  "como la flor": "ComoLaFlor", "como te extrano mi amor": "ComoTeExtranoMiAmor",
  "cuando pase el temblor": "CuandoPaseElTemblor", "danzon no 2": "DanzonNo2",
  "de musica ligera": "DeMusicaLigera", "el cantante": "ElCantante", "el rey": "ElRey",
  "en la ciudad de la furia": "EnLaCiudadDeLaFuria", "eres": "Eres",
  "florecita rockera": "FlorecitaRockera", "garota de ipanema": "GarotaDeIpanema",
  "hasta la raiz": "HastaLaRaiz", "hips dont lie": "HipsDontLie", "hips don't lie": "HipsDontLie",
  "inevitable": "Inevitable", "johnny b goode": "JohnnyBGoode", "la barca": "LaBarca",
  "la bicicleta": "LaBicicleta", "la incondicional": "LaIncondicional",
  "la vida es un carnaval": "LaVidaEsUnCarnaval", "lamento boliviano": "LamentoBoliviano",
  "las flores": "LasFlores", "llorando se fue": "LlorandoSeFue",
  "master of puppets": "MasterOfPuppetsSong", "me enamora": "MeEnamora",
  "ofrenda de los pajaros": "OfrendaDeLosPajaros", "peperina": "PeperinaTema",
  "persiana americana": "PersianaAmericana", "quimbara": "Quimbara",
  "radioactive": "Radioactive", "rasguna las piedras": "RasgunaLasPiedras",
  "roll over beethoven": "RollOverBeethoven", "seminare": "Seminare",
  "shake it off": "ShakeItOff", "smells like teen spirit": "SmellsLikeTeenSpirit",
  "suite sinfonica del sur": "SuiteSinfonicaDelSur", "tqg": "TQG",
  "take me home country roads": "TakeMeHomeCountryRoads", "titi me pregunto": "TitiMePregunto",
  "toccata andina": "ToccataAndina", "tratame suavemente": "TratameSuavemente",
  "tu falta de querer": "TuFaltaDeQuerer", "waka waka": "WakaWaka",
};

const ALBUMES_MAP = {
  "after hours": "AfterHoursAlbum", "1989": "Album1989", "cancion animal": "CancionAnimal",
  "chuck berry gold": "ChuckBerryGold", "el dorado": "ElDoradoAlbum",
  "entre a mi mundo": "EntreAMiMundo", "evolve": "EvolveAlbum",
  "la vida es un ratico": "LaVidaEsUnRatico", "master of puppets": "MasterOfPuppetsAlbum",
  "nevermind": "NevermindAlbum", "obras sinfonicas latinas": "ObrasSinfonicasLatinas",
  "oral fixation": "OralFixationVol2", "peperina": "PeperinaAlbum",
  "re": "ReAlbum", "sol de los andes": "SolDeLosAndes", "un verano sin ti": "UnVeranoSinTi",
};

// IRI de espacios (nombre natural → IRI)
const ESPACIOS_MAP = {
  "auditorio nacional": "AuditorioNacional",
  "estadio monumental": "EstadioMonumentalBuenosAires",
  "estadio monumental buenos aires": "EstadioMonumentalBuenosAires",
  "foro sol": "ForoSol",
  "madison square garden": "MadisonSquareGarden",
  "msg": "MadisonSquareGarden",
  "metlife stadium": "MetLifeStadium",
  "metlife": "MetLifeStadium",
  "scotiabank arena": "ScotiabankArena",
  "seattle center arena": "SeattleCenterArena",
  "teatro al aire libre": "TeatroAlAireLibre",
  "teatro colon": "TeatroColon",
};

// IRI de eventos (nombre natural → IRI)
const EVENTOS_MAP = {
  "vive latino": "ViveLatino",
  "festival andino": "FestivalAndino",
  "noche latina ny": "NocheLatinaNY",
  "noche latina": "NocheLatinaNY",
  "north america music fest": "NorthAmericaMusicFest",
  "concierto soda monumental": "ConciertoSodaMonumental",
  "concierto nirvana seattle": "ConciertoNirvanaSeattle",
  "concierto shakira metlife": "ConciertoShakiraMetLife",
  "concierto sinfonico colon": "ConciertoSinfonicoColon",
  "concierto cafe tacvba": "ConciertoCafeTacvbaCDMX",
  "concierto folklorico la paz": "ConciertoFolkloricoLaPaz",
};

// Giras
const GIRAS_MAP = {
  "las mujeres ya no lloran": "LasMujeresYaNoLloranWorldTour",
  "tour de la furia": "TourDeLaFuria",
  "nevermind tour": "NevermindTour",
  "re tour": "ReTour",
  "gira sinfonica latina": "GiraSinfonicaLatina",
};

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════
function norm(txt) {
  return txt.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function buscarEnMapa(texto, mapa) {
  const t = norm(texto);
  if (mapa[t]) return mapa[t];
  for (const [clave, iri] of Object.entries(mapa)) {
    if (t.includes(clave) || clave.includes(t)) return iri;
  }
  return null;
}

function extraerEntidad(consulta, tipo) {
  const c = norm(consulta);
  const eliminadores = [
    "canciones de", "canciones del", "albumes de", "albumes del", "generos de",
    "temas de", "discografia de", "que canciones interpreta", "que canciones canta",
    "que canciones tiene", "conciertos de", "autor de", "compositor de", "quien canto",
    "quien escribio", "quien compuso", "informacion sobre", "datos de", "de donde es",
    "pais de origen de", "origen de", "colaboraciones de", "integrantes de", "miembros de",
    "que genero canta", "que genero interpreta", "productora de", "vestimenta de",
    "en que genero esta", "de que genero es", "a que genero pertenece", "tempo de",
    "bpm de", "afinacion de", "capacidad de", "donde esta", "donde queda",
    "eventos en", "conciertos en", "artistas de", "artistas en", "quienes participaron en",
    "quienes participan en", "quien toco en", "donde toco", "donde canto",
    "informacion del espacio", "datos del espacio", "que tipo de espacio",
    "conciertos del", "conciertos en el", "de donde es", "cual es el pais de",
    "que premios gano", "que reconocimientos tiene", "premios de", "reconocimientos de",
  ];
  let texto = c;
  for (const e of eliminadores) texto = texto.replace(e, "").trim();
  texto = texto.replace(/^(la |el |los |las |un |una )/g, "").replace(/\?$/, "").trim();

  if (tipo === "artista") return buscarEnMapa(texto, ARTISTAS_MAP);
  if (tipo === "genero") return buscarEnMapa(texto, GENEROS_MAP);
  if (tipo === "cancion") return buscarEnMapa(texto, CANCIONES_MAP);
  if (tipo === "album") return buscarEnMapa(texto, ALBUMES_MAP);
  if (tipo === "espacio") return buscarEnMapa(texto, ESPACIOS_MAP);
  if (tipo === "evento") return buscarEnMapa(texto, EVENTOS_MAP);
  if (tipo === "gira") return buscarEnMapa(texto, GIRAS_MAP);
  return texto;
}

async function sparql(query) {
  console.log("\n─── SPARQL ───\n", query.trim().substring(0, 300));
  const r = await fetch(FUSEKI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/sparql-query", "Accept": "application/sparql-results+json" },
    body: query,
  });
  if (!r.ok) throw new Error(`Fuseki ${r.status}: ${await r.text()}`);
  const d = await r.json();
  return d.results.bindings;
}

function iri2label(val) {
  return val.includes("#") ? val.split("#").pop() : val;
}

// ═══════════════════════════════════════════════════════════════
// DETECCIÓN DE INTENCIÓN
// ═══════════════════════════════════════════════════════════════
function detectarIntencion(consulta) {
  const c = norm(consulta);

  // Géneros
  if (/canciones (del? |del? genero |de genero |son del? )?genero|que canciones (son de|pertenecen al?|tiene el?)|temas del? genero/.test(c)) return "CANCIONES_POR_GENERO";
  if (/origen del? genero|de donde (viene|surgio|nacio) (el? )?genero|cuando (surgio|nacio) (el? )?genero|epoca del? genero/.test(c)) return "INFO_GENERO";
  if (/que generos? (hay|existen|tienes?)|lista (de )?generos?|todos los generos/.test(c)) return "LISTAR_GENEROS";
  if (/generos? (de|que canta|que interpreta)|que genero (canta|interpreta|hace)/.test(c)) return "GENEROS_DE_ARTISTA";

  // Canciones
  if (/canciones? (de|que (canta|interpreta|tiene|hizo))|que canciones? (canta|interpreta|tiene|hizo)|temas (de|que)/.test(c)) return "CANCIONES_DE_ARTISTA";
  if (/quien (canto|interpreta|es el (autor|compositor)|escribio|compuso)|autor (de|del?)|compositor (de|del?)/.test(c)) return "AUTOR_CANCION";
  if (/informacion (de|sobre) la cancion|datos (de|sobre) la cancion|de que genero es/.test(c)) return "INFO_CANCION";

  // Álbumes
  if (/album(es)? (de|del?)|que album(es)?/.test(c)) return "ALBUMES_DE_ARTISTA";
  if (/album(es)? (del? )?(ano|anio|year)|lanzados? en \d/.test(c)) return "ALBUMES_POR_ANIO";

  // Conciertos / Eventos
  if (/concierto (con )?mas (publico|asistentes|gente)|mayor (cantidad de )?publico|evento con mas publico/.test(c)) return "CONCIERTO_MAS_PUBLICO";
  if (/conciertos? (de|donde)|donde (toco|canto|actuo)/.test(c)) return "CONCIERTOS_DE_ARTISTA";
  if (/que eventos? (hay|existen|tienes?)|lista (de )?eventos?|todos los eventos?|que conciertos? (hay|existen)/.test(c)) return "LISTAR_EVENTOS";
  if (/setlist|canciones del concierto|canciones (que toco|del evento)|que canciones toco en/.test(c)) return "SETLIST_CONCIERTO";
  if (/conciertos? en |eventos? en |que pasa en |que (hay|hubo) en /.test(c)) return "EVENTOS_EN_ESPACIO";
  if (/quien(es)? (toco|participa|actuaron?) en|artistas (del|en el|que estuvieron en) (concierto|evento|festival)/.test(c)) return "ARTISTAS_EN_EVENTO";

  // Propiedades específicas de un evento (lugar, gira, canciones)
  if (/^lugar (de|del?)|lugar (del? )?(concierto|festival|gira|tour|evento)|donde (fue|se realizo|ocurrio) (el|la)|en que lugar/.test(c)) return "PROP_EVENTO";
  if (/^gira (de|del?)|gira (del? )?(concierto|festival|evento)|a que gira (pertenece|pertenecia)|de que (gira|tour) (es|fue)/.test(c)) return "PROP_EVENTO";
  if (/^canciones? (de|del?)|canciones? (del? )?(concierto|festival|gira|tour|evento)|lista de canciones? (de|del?)|setlist (de|del?)/.test(c)) return "PROP_EVENTO";
  if (/^(lugar|gira|canciones?|setlist|listado) /.test(c)) return "PROP_EVENTO";

  if (/informacion (del|sobre el|de la|sobre la) (concierto|festival|gira|tour|evento)|datos (del|sobre el|de la) (concierto|festival|gira|tour|evento)/.test(c)) return "INFO_EVENTO";

  // Espacios
  if (/espacios? (musicales?|culturales?)|recintos? musicales?|teatros?|estadios?|arenas?/.test(c)) return "LISTAR_ESPACIOS";
  if (/capacidad (de|del?)|cuantas? personas (caben|tiene|entra)|aforo/.test(c)) return "CAPACIDAD_ESPACIO";
  if (/donde (esta|queda|se ubica)|ciudad (de|del?)|pais (de|del?)|ubicacion/.test(c)) return "UBICACION_ESPACIO";
  if (/informacion (del? espacio|del? recinto|del? teatro|del? estadio|del? arena)|datos del? espacio/.test(c)) return "INFO_ESPACIO";

  // Giras
  if (/giras? (de|del?)|que giras? (tiene|hizo|tiene)|tournee/.test(c)) return "GIRAS_DE_ARTISTA";
  if (/conciertos? (de la gira|en la gira|del? tour)|gira (de|llamada)/.test(c)) return "CONCIERTOS_DE_GIRA";

  // Artistas
  if (/artistas? (de|del?)|quienes? (cantan|interpretan|son de) (el? )?genero/.test(c)) return "ARTISTAS_POR_GENERO";
  if (/artista (con )?mas hits?|quien tiene mas hits?/.test(c)) return "ARTISTA_MAS_HITS";
  if (/artista (con )?mas colaboraciones?|quien (mas|tiene mas) colabora/.test(c)) return "ARTISTA_MAS_COLABORACIONES";
  if (/de donde (es|viene|proviene)|pais (de origen|natal)|cual es el pais de/.test(c)) return "PAIS_ORIGEN";
  if (/colaboraciones? (de|con)|con quien colabora/.test(c)) return "COLABORACIONES";
  if (/integrantes?|miembros? (de|del?)|quienes? (forman|integran)/.test(c)) return "INTEGRANTES_GRUPO";
  if (/grupo (con )?mas (hits?|exito|popularidad)/.test(c)) return "GRUPO_MAS_EXITOSO";
  if (/lista (de )?artistas?|todos los artistas?|que artistas? (hay|tienes?)/.test(c)) return "LISTAR_ARTISTAS";

  // Productoras
  if (/productora (con )?mas artistas?/.test(c)) return "PRODUCTORA_MAS_ARTISTAS";
  if (/productora (con )?mas (musica|canciones?)/.test(c)) return "PRODUCTORA_MAS_MUSICA";
  if (/productora (con )?mas albums?/.test(c)) return "PRODUCTORA_MAS_ALBUMES";
  if (/a que productora (pertenece|esta)|productora de/.test(c)) return "PRODUCTORA_DE_ARTISTA";

  // Premios
  if (/que premios? gano|que reconocimientos? tiene|premios? de|reconocimientos? de/.test(c)) return "PREMIOS";
  if (/lista (de )?premios?|todos los premios?|que premios? (hay|existen)/.test(c)) return "LISTAR_PREMIOS";

  // Específicos
  if (/origen del? jazz|de donde (viene|surgio) el jazz/.test(c)) return "INFO_GENERO_JAZZ";
  if (/vestimenta (de|del?)|que (ropa|vestuario) usa/.test(c)) return "VESTIMENTA";
  if (/tempo|bpm|velocidad/.test(c)) return "TEMPO_CANCION";
  if (/afinacion|en que tono/.test(c)) return "AFINACION_CANCION";
  if (/duracion (de|del?)|cuanto dura/.test(c)) return "DURACION";
  if (/lista (de )?canciones?|todas las canciones?|que canciones? (hay|tienes?)/.test(c)) return "LISTAR_CANCIONES";

  return "BUSQUEDA_GENERAL";
}

// ═══════════════════════════════════════════════════════════════
// RUTA PRINCIPAL
// ═══════════════════════════════════════════════════════════════
app.get("/buscar", async (req, res) => {
  const consultaOriginal = (req.query.consulta || "").trim();
  if (!consultaOriginal) return res.status(400).json({ respuesta: "Escribe una consulta." });

  const intencion = detectarIntencion(consultaOriginal);
  console.log(`\n[${intencion}] "${consultaOriginal}"`);

  // Helper: busca un evento por texto libre en su nombre
  // Extrae el nombre del evento de la consulta eliminando las palabras clave
  const buscarEventoPorNombre = async (consulta) => {
    const termino = norm(consulta)
      .replace(/lugar|ciudad|donde|fue|es|se realizo|se hizo|en que|cuantos?|artistas?|cantidad|numero|publico|personas?|asistentes?|aforo|duracion|cuanto dura|minutos?|gira|tour|pertenece|forma parte|canciones?|setlist|lista de|tiene|tuvo|toca|tocaron|del|de la|del concierto|del festival|del evento|de la gira|del tour|informacion|datos|sobre|el|la|[?¿]/g, " ")
      .replace(/\s+/g, " ").trim();
    if (!termino || termino.length < 3) return null;
    const r = await sparql(`${PREFIX}
SELECT ?e ?nombre ?lugar ?publico ?duracion ?artistas ?gira ?lista ?espacioNombre
WHERE {
  { ?e a :Concierto . } UNION { ?e a :Festival . } UNION { ?e a :GiraMusical . }
  ?e :nombre ?nombre .
  FILTER(CONTAINS(LCASE(STR(?nombre)), "${termino}"))
  OPTIONAL { ?e :lugar               ?lugar . }
  OPTIONAL { ?e :cantidadPublico     ?publico . }
  OPTIONAL { ?e :duracion            ?duracion . }
  OPTIONAL { ?e :cantidadDeArtistas  ?artistas . }
  OPTIONAL { ?e :gira                ?gira . }
  OPTIONAL { ?e :listaDeCanciones    ?lista . }
  OPTIONAL { ?e :seRealizaEn ?esp . ?esp :nombre ?espacioNombre . }
} LIMIT 1`);
    return r.length ? r[0] : null;
  };

  try {
    switch (intencion) {

      // ── CANCIONES POR GÉNERO ─────────────────────────────────
      case "CANCIONES_POR_GENERO": {
        const gIRI = extraerEntidad(consultaOriginal, "genero");
        if (!gIRI) return res.json({ respuesta: "No reconocí el género. Prueba: pop, salsa, grunge, jazz, rock latino..." });
        const r = await sparql(`${PREFIX}
SELECT ?titulo ?nombreArtista
WHERE {
  ?c a :Cancion ; :perteneceAGenero :${gIRI} .
  OPTIONAL { ?c :titulo ?titulo . }
  OPTIONAL {
    { ?ag :interpreta ?c . } UNION { ?ag :crea ?c . } UNION { ?c :escritaPor ?ag . }
    ?ag :nombre ?nombreArtista .
  }
} ORDER BY ?titulo`);
        if (!r.length) return res.json({ respuesta: `No encontré canciones del género ${gIRI}.` });
        const lista = r.map((b, i) => {
          const t = b.titulo?.value || "?";
          const a = b.nombreArtista?.value || "(sin artista registrado)";
          return `${i + 1}. ${t} — ${a}`;
        }).join("\n");
        return res.json({ respuesta: `Canciones del género ${gIRI}:\n${lista}` });
      }

      // ── INFO GÉNERO ──────────────────────────────────────────
      case "INFO_GENERO":
      case "INFO_GENERO_JAZZ": {
        const gIRI = intencion === "INFO_GENERO_JAZZ" ? "Jazz" : extraerEntidad(consultaOriginal, "genero");
        if (!gIRI) return res.json({ respuesta: "No reconocí el género." });
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?origen ?epoca ?ritmo ?descripcion ?vestimenta
WHERE {
  :${gIRI} a :GeneroMusical .
  OPTIONAL { :${gIRI} :nombre ?nombre . }
  OPTIONAL { :${gIRI} :origen ?origen . }
  OPTIONAL { :${gIRI} :epoca  ?epoca . }
  OPTIONAL { :${gIRI} :ritmo  ?ritmo . }
  OPTIONAL { :${gIRI} :descripcion ?descripcion . }
  OPTIONAL { :${gIRI} :vestimentaComun ?vestimenta . }
}`);
        if (!r.length) return res.json({ respuesta: `No encontré información del género ${gIRI}.` });
        const b = r[0];
        const p = [];
        if (b.nombre?.value) p.push(`Nombre: ${b.nombre.value}`);
        if (b.origen?.value) p.push(`Origen: ${b.origen.value}`);
        if (b.epoca?.value) p.push(`Época: ${b.epoca.value}`);
        if (b.ritmo?.value) p.push(`Ritmo: ${b.ritmo.value}`);
        if (b.descripcion?.value) p.push(`Descripción: ${b.descripcion.value}`);
        if (b.vestimenta?.value) p.push(`Vestimenta típica: ${b.vestimenta.value}`);
        return res.json({ respuesta: p.join("\n") });
      }

      // ── LISTAR GÉNEROS ───────────────────────────────────────
      case "LISTAR_GENEROS": {
        const r = await sparql(`${PREFIX}
SELECT ?nombre WHERE { ?g a :GeneroMusical . OPTIONAL { ?g :nombre ?nombre . } } ORDER BY ?nombre`);
        const lista = r.map((b, i) => `${i + 1}. ${b.nombre?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Géneros en la ontología:\n${lista}` });
      }

      // ── GÉNEROS DE ARTISTA ───────────────────────────────────
      case "GENEROS_DE_ARTISTA": {
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        if (!aIRI) return res.json({ respuesta: "No reconocí el artista o grupo." });
        const r = await sparql(`${PREFIX}
SELECT DISTINCT ?nombreGenero
WHERE {
  { :${aIRI} :interpreta ?c . } UNION { :${aIRI} :crea ?c . }
  UNION { ?c :escritaPor :${aIRI} . } UNION { ?c :interpreta :${aIRI} . }
  ?c :perteneceAGenero ?g .
  OPTIONAL { ?g :nombre ?nombreGenero . }
} ORDER BY ?nombreGenero`);
        if (!r.length) return res.json({ respuesta: `No encontré géneros para ${aIRI}.` });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombreGenero?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Géneros de ${aIRI}:\n${lista}` });
      }

      // ── CANCIONES DE ARTISTA ─────────────────────────────────
      case "CANCIONES_DE_ARTISTA": {
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        if (!aIRI) return res.json({ respuesta: "No reconocí el artista o grupo." });
        const r = await sparql(`${PREFIX}
SELECT DISTINCT ?titulo ?nombreGenero
WHERE {
  { :${aIRI} :interpreta ?c . } UNION { :${aIRI} :crea ?c . }
  ?c a :Cancion .
  OPTIONAL { ?c :titulo ?titulo . }
  OPTIONAL { ?c :perteneceAGenero ?g . ?g :nombre ?nombreGenero . }
} ORDER BY ?titulo`);
        if (!r.length) return res.json({ respuesta: `No encontré canciones de ${aIRI}.` });
        const lista = r.map((b, i) => {
          const t = b.titulo?.value || "?";
          const g = b.nombreGenero?.value || "";
          return `${i + 1}. ${t}${g ? ` (${g})` : ""}`;
        }).join("\n");
        return res.json({ respuesta: `Canciones de ${aIRI}:\n${lista}` });
      }

      // ── AUTOR / COMPOSITOR ───────────────────────────────────
      case "AUTOR_CANCION": {
        const cIRI = extraerEntidad(consultaOriginal, "cancion");
        if (!cIRI) return res.json({ respuesta: "No reconocí la canción." });
        const r = await sparql(`${PREFIX}
SELECT ?nombreAutor ?titulo
WHERE {
  :${cIRI} :escritaPor ?autor .
  OPTIONAL { ?autor :nombre ?nombreAutor . }
  OPTIONAL { :${cIRI} :titulo ?titulo . }
}`);
        if (!r.length) return res.json({ respuesta: `No encontré el autor de ${cIRI}.` });
        const b = r[0];
        return res.json({ respuesta: `"${b.titulo?.value || cIRI}" fue compuesta por: ${b.nombreAutor?.value || iri2label(b.autor?.value || "")}` });
      }

      // ── INFO CANCIÓN ─────────────────────────────────────────
      case "INFO_CANCION": {
        const cIRI = extraerEntidad(consultaOriginal, "cancion");
        if (!cIRI) return res.json({ respuesta: "No reconocí la canción." });
        const r = await sparql(`${PREFIX}
SELECT ?titulo ?generoNombre ?autor ?anio ?tempo ?afinacion ?duracion ?colaboracion
WHERE {
  :${cIRI} a :Cancion .
  OPTIONAL { :${cIRI} :titulo ?titulo . }
  OPTIONAL { :${cIRI} :fecha ?anio . }
  OPTIONAL { :${cIRI} :tempoBPM ?tempo . }
  OPTIONAL { :${cIRI} :afinacion ?afinacion . }
  OPTIONAL { :${cIRI} :duracion ?duracion . }
  OPTIONAL { :${cIRI} :colaboracion ?colaboracion . }
  OPTIONAL { :${cIRI} :escritaPor ?aut . ?aut :nombre ?autor . }
  OPTIONAL { :${cIRI} :perteneceAGenero ?g . ?g :nombre ?generoNombre . }
}`);
        if (!r.length) return res.json({ respuesta: `No encontré información sobre ${cIRI}.` });
        const b = r[0]; const p = [];
        if (b.titulo?.value) p.push(`Título: ${b.titulo.value}`);
        if (b.generoNombre?.value) p.push(`Género: ${b.generoNombre.value}`);
        if (b.autor?.value) p.push(`Compositor: ${b.autor.value}`);
        if (b.anio?.value) p.push(`Año: ${b.anio.value}`);
        if (b.tempo?.value) p.push(`Tempo: ${b.tempo.value} BPM`);
        if (b.afinacion?.value) p.push(`Afinación: ${b.afinacion.value}`);
        if (b.duracion?.value) p.push(`Duración: ${b.duracion.value} seg`);
        if (b.colaboracion?.value && b.colaboracion.value.toLowerCase() !== "no")
          p.push(`Colaboración: ${b.colaboracion.value}`);
        return res.json({ respuesta: p.join("\n") });
      }

      // ── ÁLBUMES DE ARTISTA ───────────────────────────────────
      case "ALBUMES_DE_ARTISTA": {
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        if (!aIRI) return res.json({ respuesta: "No reconocí el artista o grupo." });
        const r = await sparql(`${PREFIX}
SELECT DISTINCT ?titulo ?anio ?generoNombre
WHERE {
  { :${aIRI} :tieneAlbum ?album . } UNION {
    ?album a :Album ; :agenteAlbum ?ag .
    FILTER(CONTAINS(LCASE(STR(?ag)), LCASE("${aIRI}")))
  }
  ?album a :Album .
  OPTIONAL { ?album :titulo ?titulo . }
  OPTIONAL { ?album :anioLanzamiento ?anio . }
  OPTIONAL { ?album :perteneceAGenero ?g . ?g :nombre ?generoNombre . }
} ORDER BY ?anio`);
        if (!r.length) return res.json({ respuesta: `No encontré álbumes de ${aIRI}.` });
        const lista = r.map((b, i) => {
          const t = b.titulo?.value || "?";
          const a = b.anio?.value || "?";
          const g = b.generoNombre?.value || "";
          return `${i + 1}. ${t} (${a})${g ? ` — ${g}` : ""}`;
        }).join("\n");
        return res.json({ respuesta: `Álbumes de ${aIRI}:\n${lista}` });
      }

      // ── ÁLBUMES POR AÑO ──────────────────────────────────────
      case "ALBUMES_POR_ANIO": {
        const match = consultaOriginal.match(/\b(19|20)\d{2}\b/);
        if (!match) return res.json({ respuesta: "No encontré un año en tu consulta (ej: 1991)." });
        const anio = parseInt(match[0]);
        const r = await sparql(`${PREFIX}
SELECT ?titulo ?agenteAlbum
WHERE {
  ?album a :Album ; :anioLanzamiento ${anio} .
  OPTIONAL { ?album :titulo ?titulo . }
  OPTIONAL { ?album :agenteAlbum ?agenteAlbum . }
}`);
        if (!r.length) return res.json({ respuesta: `No hay álbumes del año ${anio} en la ontología.` });
        const lista = r.map((b, i) => `${i + 1}. ${b.titulo?.value || "?"} — ${b.agenteAlbum?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Álbumes de ${anio}:\n${lista}` });
      }

      // ── CONCIERTO CON MÁS PÚBLICO ────────────────────────────
      // CORRECCIÓN: buscar a :Concierto y a :Festival por separado
      // (Fuseki sin razonador no infiere Concierto subClassOf Evento subClassOf EventoMusical)
      case "CONCIERTO_MAS_PUBLICO": {
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?publico ?lugar
WHERE {
  { ?e a :Concierto . } UNION { ?e a :Festival . } UNION { ?e a :GiraMusical . }
  ?e :cantidadPublico ?publico .
  OPTIONAL { ?e :nombre ?nombre . }
  OPTIONAL { ?e :lugar  ?lugar . }
} ORDER BY DESC(?publico) LIMIT 1`);
        if (!r.length) return res.json({ respuesta: "No encontré datos de público." });
        const b = r[0];
        return res.json({ respuesta: `El evento con más público fue "${b.nombre?.value || "?"}"${b.lugar?.value ? ` en ${b.lugar.value}` : ""} con ${parseInt(b.publico.value).toLocaleString()} asistentes.` });
      }

      // ── CONCIERTOS DE UN ARTISTA ─────────────────────────────
      // CORRECCIÓN: :participaEnEvento está en el artista, apunta al evento
      case "CONCIERTOS_DE_ARTISTA": {
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        if (!aIRI) return res.json({ respuesta: "No reconocí el artista." });
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?lugar ?publico ?gira ?duracion ?artistas ?lista ?espacioNombre
WHERE {
  :${aIRI} :participaEnEvento ?e .
  OPTIONAL { ?e :nombre              ?nombre . }
  OPTIONAL { ?e :lugar               ?lugar . }
  OPTIONAL { ?e :cantidadPublico     ?publico . }
  OPTIONAL { ?e :gira                ?gira . }
  OPTIONAL { ?e :duracion            ?duracion . }
  OPTIONAL { ?e :cantidadDeArtistas  ?artistas . }
  OPTIONAL { ?e :listaDeCanciones    ?lista . }
  OPTIONAL { ?e :seRealizaEn ?esp . ?esp :nombre ?espacioNombre . }
} ORDER BY ?nombre`);
        if (!r.length) return res.json({ respuesta: `No encontré eventos de ${aIRI}.` });
        const lista = r.map((b, i) => {
          const n = b.nombre?.value || "?";
          const l = b.espacioNombre?.value || b.lugar?.value || "";
          const p = b.publico?.value ? ` — ${parseInt(b.publico.value).toLocaleString()} asistentes` : "";
          const g = b.gira?.value && b.gira.value.toLowerCase() !== "no" ? ` | gira: ${b.gira.value}` : "";
          const d = b.duracion?.value ? ` | ${b.duracion.value} min` : "";
          const ar = b.artistas?.value ? ` | ${b.artistas.value} artistas` : "";
          return `${i + 1}. ${n}${l ? ` (${l})` : ""}${p}${g}${d}${ar}`;
        }).join("\n");
        return res.json({ respuesta: `Eventos de ${aIRI}:\n${lista}` });
      }

      // ── LISTAR TODOS LOS EVENTOS ─────────────────────────────
      case "LISTAR_EVENTOS": {
        const r = await sparql(`${PREFIX}
SELECT DISTINCT ?e ?nombre ?tipo ?publico ?lugar ?gira ?duracion ?artistas ?espacioNombre
WHERE {
  { ?e a :Concierto  . BIND("Concierto" AS ?tipo) }
  UNION
  { ?e a :Festival   . BIND("Festival"  AS ?tipo) }
  UNION
  { ?e a :GiraMusical . BIND("Gira"     AS ?tipo) }
  ?e :nombre ?nombre .
  OPTIONAL { ?e :cantidadPublico     ?publico . }
  OPTIONAL { ?e :lugar               ?lugar . }
  OPTIONAL { ?e :gira                ?gira . }
  OPTIONAL { ?e :duracion            ?duracion . }
  OPTIONAL { ?e :cantidadDeArtistas  ?artistas . }
  OPTIONAL { ?e :seRealizaEn ?esp . ?esp :nombre ?espacioNombre . }
} ORDER BY ?nombre`);
        if (!r.length) return res.json({ respuesta: "No encontré eventos." });
        const lista = r.map((b, i) => {
          const l = b.espacioNombre?.value || b.lugar?.value || "";
          const p = b.publico?.value ? ` — ${parseInt(b.publico.value).toLocaleString()} asistentes` : "";
          const g = b.gira?.value && b.gira.value.toLowerCase() !== "no" ? ` | gira: ${b.gira.value}` : "";
          const d = b.duracion?.value ? ` | ${b.duracion.value} min` : "";
          const ar = b.artistas?.value ? ` | ${b.artistas.value} art.` : "";
          return `${i + 1}. [${b.tipo?.value}] ${b.nombre?.value}${l ? ` (${l})` : ""}${p}${g}${d}${ar}`;
        }).join("\n");
        return res.json({ respuesta: `Eventos en la ontología:\n${lista}` });
      }

      // ── SETLIST DE UN CONCIERTO ──────────────────────────────
      case "SETLIST_CONCIERTO": {
        const eIRI = extraerEntidad(consultaOriginal, "evento");
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        // Si dieron nombre de artista, buscar su concierto
        if (!eIRI && aIRI) {
          const r = await sparql(`${PREFIX}
SELECT ?tituloCancion ?nombreConcierto
WHERE {
  :${aIRI} :participaEnEvento ?e .
  ?e :tieneCancionEnSetlist ?c .
  OPTIONAL { ?c :titulo ?tituloCancion . }
  OPTIONAL { ?e :nombre ?nombreConcierto . }
} ORDER BY ?tituloCancion`);
          if (!r.length) return res.json({ respuesta: `No encontré setlist de ${aIRI}.` });
          const lista = r.map((b, i) => `${i + 1}. ${b.tituloCancion?.value || "?"}`).join("\n");
          return res.json({ respuesta: `Setlist de ${aIRI}:\n${lista}` });
        }
        if (!eIRI) return res.json({ respuesta: "No reconocí el concierto. Prueba: 'setlist concierto Soda Stereo'" });
        const r = await sparql(`${PREFIX}
SELECT ?tituloCancion
WHERE {
  :${eIRI} :tieneCancionEnSetlist ?c .
  OPTIONAL { ?c :titulo ?tituloCancion . }
} ORDER BY ?tituloCancion`);
        if (!r.length) return res.json({ respuesta: `No encontré setlist de ${eIRI}.` });
        const lista = r.map((b, i) => `${i + 1}. ${b.tituloCancion?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Setlist de ${eIRI}:\n${lista}` });
      }

      // ── ARTISTAS EN UN EVENTO ────────────────────────────────
      case "ARTISTAS_EN_EVENTO": {
        const eIRI = extraerEntidad(consultaOriginal, "evento");
        if (!eIRI) return res.json({ respuesta: "No reconocí el evento. Ejemplos: Vive Latino, Festival Andino, Noche Latina NY." });
        const r = await sparql(`${PREFIX}
SELECT ?nombreArtista
WHERE {
  ?artista :participaEnEvento :${eIRI} .
  OPTIONAL { ?artista :nombre ?nombreArtista . }
} ORDER BY ?nombreArtista`);
        if (!r.length) return res.json({ respuesta: `No encontré artistas en ${eIRI}.` });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombreArtista?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Artistas en ${eIRI}:\n${lista}` });
      }

      // ── INFO DE UN EVENTO ────────────────────────────────────
      // ── PROPIEDAD ESPECÍFICA DE UN EVENTO ─────────────────────
      // Detecta qué propiedad pide el usuario y busca el evento por nombre
      case "PROP_EVENTO":
      case "INFO_EVENTO": {
        const c2 = norm(consultaOriginal);

        // 1. Detectar qué propiedad pide el usuario
        let propiedadPedida = "info"; // por defecto: todo
        if (/^lugar|lugar (de|del?|del? concierto)|donde (fue|se realizo|ocurrio)|en que lugar/.test(c2))
          propiedadPedida = "lugar";
        else if (/^gira|gira (de|del?)|a que gira|de que (gira|tour)/.test(c2))
          propiedadPedida = "gira";
        else if (/^canciones?|^setlist|canciones? (de|del?)|lista de canciones?|setlist (de|del?)/.test(c2))
          propiedadPedida = "canciones";

        // 2. Extraer nombre del evento eliminando la palabra clave
        const nombreEvento = c2
          .replace(/^lugar (de|del?)?|^gira (de|del?)?|^canciones? (de|del?)?|^setlist (de|del?)?|^lista de canciones? (de|del?)?/, "")
          .replace(/lugar (del? )?(concierto|festival|gira|tour|evento) (de|del?)?/, "")
          .replace(/gira (del? )?(concierto|festival|evento) (de|del?)?/, "")
          .replace(/canciones? (del? )?(concierto|festival|gira|tour|evento) (de|del?)?/, "")
          .replace(/informacion (del?|sobre el?|de la|sobre la) (concierto|festival|gira|tour|evento)?/, "")
          .replace(/datos (del?|sobre el?) (concierto|festival|gira|tour|evento)?/, "")
          .replace(/donde (fue|se realizo|ocurrio) (el|la)?/, "")
          .replace(/a que (gira|tour) (pertenece|pertenecia|es|fue)?/, "")
          .replace(/de que (gira|tour) (es|fue)?/, "")
          .replace(/[?¿]/g, "").trim();

        if (!nombreEvento || nombreEvento.length < 3) {
          return res.json({ respuesta: "No reconocí el evento. Ejemplos: 'lugar de Noche Latina NY', 'gira del Vive Latino', 'canciones del Festival Andino'." });
        }

        // 3. Buscar el evento por nombre en texto libre
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?lugar ?gira ?lista
WHERE {
  { ?e a :Concierto . } UNION { ?e a :Festival . } UNION { ?e a :GiraMusical . }
  ?e :nombre ?nombre .
  FILTER(CONTAINS(LCASE(STR(?nombre)), "${nombreEvento}"))
  OPTIONAL { ?e :lugar             ?lugar . }
  OPTIONAL { ?e :gira              ?gira . }
  OPTIONAL { ?e :listaDeCanciones  ?lista . }
} LIMIT 1`);

        if (!r.length) {
          return res.json({ respuesta: `No encontré ningún evento con el nombre "${nombreEvento}". Prueba con: Noche Latina NY, Vive Latino, Festival Andino, Concierto Soda Monumental, Shakira en MetLife, Tour de la Furia, Nevermind Tour.` });
        }

        const b = r[0];
        const evNombre = b.nombre?.value || nombreEvento;

        // 4. Devolver solo la propiedad pedida
        if (propiedadPedida === "lugar") {
          const val = b.lugar?.value;
          return res.json({ respuesta: val ? val : `No hay datos de lugar para ${evNombre}.` });
        }
        if (propiedadPedida === "gira") {
          const val = b.gira?.value;
          return res.json({ respuesta: (val && val.toLowerCase() !== "no") ? val : `${evNombre} no pertenece a ninguna gira.` });
        }
        if (propiedadPedida === "canciones") {
          const val = b.lista?.value;
          return res.json({ respuesta: val ? val : `No hay lista de canciones para ${evNombre}.` });
        }

        // info completa
        const p = [];
        if (b.lugar?.value) p.push(`Lugar: ${b.lugar.value}`);
        if (b.gira?.value && b.gira.value.toLowerCase() !== "no") p.push(`Gira: ${b.gira.value}`);
        if (b.lista?.value) p.push(`Canciones: ${b.lista.value}`);
        return res.json({
          respuesta: `${evNombre}
${p.join("\n")}`
        });
      }


      // ── EVENTOS EN UN ESPACIO ────────────────────────────────
      case "EVENTOS_EN_ESPACIO": {
        const espIRI = extraerEntidad(consultaOriginal, "espacio");
        if (!espIRI) return res.json({ respuesta: "No reconocí el espacio. Ejemplos: Foro Sol, Teatro Colón, MetLife Stadium." });
        const r = await sparql(`${PREFIX}
SELECT ?nombreEvento ?tipo
WHERE {
  { ?e a :Concierto . BIND("Concierto" AS ?tipo) }
  UNION
  { ?e a :Festival  . BIND("Festival" AS ?tipo) }
  ?e :seRealizaEn :${espIRI} .
  OPTIONAL { ?e :nombre ?nombreEvento . }
} ORDER BY ?nombreEvento`);
        if (!r.length) return res.json({ respuesta: `No encontré eventos en ${espIRI}.` });
        const lista = r.map((b, i) => `${i + 1}. [${b.tipo?.value || "?"}] ${b.nombreEvento?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Eventos en ${espIRI}:\n${lista}` });
      }

      // ── LISTAR ESPACIOS MUSICALES ────────────────────────────
      case "LISTAR_ESPACIOS": {
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?ciudad ?pais ?tipo ?capacidad
WHERE {
  ?e a :EspacioMusical .
  OPTIONAL { ?e :nombre ?nombre . }
  OPTIONAL { ?e :ciudad ?ciudad . }
  OPTIONAL { ?e :pais ?pais . }
  OPTIONAL { ?e :tipo ?tipo . }
  OPTIONAL { ?e :capacidad ?capacidad . }
} ORDER BY ?nombre`);
        if (!r.length) return res.json({ respuesta: "No encontré espacios musicales." });
        const lista = r.map((b, i) => {
          const n = b.nombre?.value || "?";
          const c = b.ciudad?.value || ""; const pa = b.pais?.value || "";
          const t = b.tipo?.value || ""; const cap = b.capacidad?.value || "";
          return `${i + 1}. ${n}${t ? ` [${t}]` : ""} — ${c}, ${pa}${cap ? ` — cap. ${parseInt(cap).toLocaleString()}` : ""}`;
        }).join("\n");
        return res.json({ respuesta: `Espacios musicales:\n${lista}` });
      }

      // ── CAPACIDAD DE UN ESPACIO ──────────────────────────────
      case "CAPACIDAD_ESPACIO": {
        const espIRI = extraerEntidad(consultaOriginal, "espacio");
        if (!espIRI) return res.json({ respuesta: "No reconocí el espacio. Ejemplos: Foro Sol, Teatro Colón, MetLife Stadium." });
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?capacidad ?tipo
WHERE {
  :${espIRI} a :EspacioMusical ; :capacidad ?capacidad .
  OPTIONAL { :${espIRI} :nombre ?nombre . }
  OPTIONAL { :${espIRI} :tipo   ?tipo . }
}`);
        if (!r.length) return res.json({ respuesta: `No encontré capacidad de ${espIRI}.` });
        const b = r[0];
        return res.json({ respuesta: `${b.nombre?.value || espIRI}${b.tipo?.value ? ` (${b.tipo.value})` : ""} tiene capacidad para ${parseInt(b.capacidad.value).toLocaleString()} personas.` });
      }

      // ── UBICACIÓN DE UN ESPACIO ──────────────────────────────
      case "UBICACION_ESPACIO": {
        const espIRI = extraerEntidad(consultaOriginal, "espacio");
        if (!espIRI) return res.json({ respuesta: "No reconocí el espacio. Ejemplos: Foro Sol, Teatro Colón, MetLife Stadium." });
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?ciudad ?pais
WHERE {
  :${espIRI} a :EspacioMusical .
  OPTIONAL { :${espIRI} :nombre ?nombre . }
  OPTIONAL { :${espIRI} :ciudad ?ciudad . }
  OPTIONAL { :${espIRI} :pais   ?pais . }
}`);
        if (!r.length) return res.json({ respuesta: `No encontré ubicación de ${espIRI}.` });
        const b = r[0];
        return res.json({ respuesta: `${b.nombre?.value || espIRI} está en ${b.ciudad?.value || "?"}, ${b.pais?.value || "?"}.` });
      }

      // ── INFO COMPLETA DE UN ESPACIO ──────────────────────────
      case "INFO_ESPACIO": {
        const espIRI = extraerEntidad(consultaOriginal, "espacio");
        if (!espIRI) return res.json({ respuesta: "No reconocí el espacio. Ejemplos: Foro Sol, Teatro Colón, MetLife Stadium." });
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?ciudad ?pais ?tipo ?capacidad
WHERE {
  :${espIRI} a :EspacioMusical .
  OPTIONAL { :${espIRI} :nombre ?nombre . }
  OPTIONAL { :${espIRI} :ciudad ?ciudad . }
  OPTIONAL { :${espIRI} :pais   ?pais . }
  OPTIONAL { :${espIRI} :tipo   ?tipo . }
  OPTIONAL { :${espIRI} :capacidad ?capacidad . }
}`);
        if (!r.length) return res.json({ respuesta: `No encontré información de ${espIRI}.` });
        const b = r[0]; const p = [];
        if (b.nombre?.value) p.push(`Nombre: ${b.nombre.value}`);
        if (b.tipo?.value) p.push(`Tipo: ${b.tipo.value}`);
        if (b.ciudad?.value) p.push(`Ciudad: ${b.ciudad.value}`);
        if (b.pais?.value) p.push(`País: ${b.pais.value}`);
        if (b.capacidad?.value) p.push(`Capacidad: ${parseInt(b.capacidad.value).toLocaleString()} personas`);
        return res.json({ respuesta: p.join("\n") });
      }

      // ── GIRAS DE UN ARTISTA ──────────────────────────────────
      case "GIRAS_DE_ARTISTA": {
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        if (!aIRI) return res.json({ respuesta: "No reconocí el artista." });
        const r = await sparql(`${PREFIX}
SELECT DISTINCT ?nombreGira
WHERE {
  :${aIRI} :participaEnEvento ?e .
  ?e :formaParteDeGira ?gira .
  OPTIONAL { ?gira :nombre ?nombreGira . }
  BIND(IF(BOUND(?nombreGira), ?nombreGira, STRAFTER(STR(?gira), "#")) AS ?nombreGira)
} ORDER BY ?nombreGira`);
        if (!r.length) return res.json({ respuesta: `No encontré giras de ${aIRI}.` });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombreGira?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Giras de ${aIRI}:\n${lista}` });
      }

      // ── CONCIERTOS DE UNA GIRA ───────────────────────────────
      case "CONCIERTOS_DE_GIRA": {
        const gIRI = extraerEntidad(consultaOriginal, "gira");
        if (!gIRI) return res.json({ respuesta: "No reconocí la gira. Ejemplos: Tour de la Furia, Nevermind Tour." });
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?lugar ?publico
WHERE {
  ?e :formaParteDeGira :${gIRI} .
  OPTIONAL { ?e :nombre ?nombre . }
  OPTIONAL { ?e :lugar  ?lugar . }
  OPTIONAL { ?e :cantidadPublico ?publico . }
} ORDER BY ?nombre`);
        if (!r.length) return res.json({ respuesta: `No encontré conciertos de la gira ${gIRI}.` });
        const lista = r.map((b, i) => {
          const l = b.lugar?.value || "";
          const p = b.publico?.value ? ` — ${parseInt(b.publico.value).toLocaleString()} asistentes` : "";
          return `${i + 1}. ${b.nombre?.value || "?"}${l ? ` (${l})` : ""}${p}`;
        }).join("\n");
        return res.json({ respuesta: `Conciertos de la gira ${gIRI}:\n${lista}` });
      }

      // ── ARTISTAS POR GÉNERO ──────────────────────────────────
      case "ARTISTAS_POR_GENERO": {
        const gIRI = extraerEntidad(consultaOriginal, "genero");
        if (!gIRI) return res.json({ respuesta: "No reconocí el género." });
        const r = await sparql(`${PREFIX}
SELECT DISTINCT ?nombre
WHERE {
  ?cancion :perteneceAGenero :${gIRI} .
  {
    { ?ag :interpreta ?cancion . } UNION { ?ag :crea ?cancion . }
    UNION { ?cancion :escritaPor ?ag . } UNION { ?cancion :interpreta ?ag . }
  }
  { ?ag a :Artista . } UNION { ?ag a :GrupoMusical . }
  OPTIONAL { ?ag :nombre ?nombre . }
} ORDER BY ?nombre`);
        if (!r.length) return res.json({ respuesta: `No encontré artistas del género ${gIRI}.` });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombre?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Artistas del género ${gIRI}:\n${lista}` });
      }

      // ── ARTISTA CON MÁS HITS ─────────────────────────────────
      // CORRECCIÓN: Fuseki no infiere subclases → buscar :Artista y :GrupoMusical explícitamente
      case "ARTISTA_MAS_HITS": {
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?hits
WHERE {
  { ?a a :Artista . } UNION { ?a a :GrupoMusical . }
  ?a :numeroHits ?hits .
  OPTIONAL { ?a :nombre ?nombre . }
} ORDER BY DESC(?hits) LIMIT 5`);
        if (!r.length) return res.json({ respuesta: "No encontré datos de hits." });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombre?.value || "?"} — ${b.hits.value} hits`).join("\n");
        return res.json({ respuesta: `Artistas y grupos con más hits:\n${lista}` });
      }

      // ── ARTISTA CON MÁS COLABORACIONES ──────────────────────
      case "ARTISTA_MAS_COLABORACIONES": {
        const r = await sparql(`${PREFIX}
SELECT ?nombre (COUNT(?otro) AS ?total)
WHERE {
  { ?a a :Artista . } UNION { ?a a :GrupoMusical . }
  ?a :colaboraCon ?otro .
  OPTIONAL { ?a :nombre ?nombre . }
} GROUP BY ?a ?nombre ORDER BY DESC(?total) LIMIT 5`);
        if (!r.length) return res.json({ respuesta: "No encontré datos de colaboraciones." });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombre?.value || "?"} — ${b.total.value} colaboraciones`).join("\n");
        return res.json({ respuesta: `Artistas con más colaboraciones:\n${lista}` });
      }

      // ── PAÍS DE ORIGEN ───────────────────────────────────────
      case "PAIS_ORIGEN": {
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        if (!aIRI) return res.json({ respuesta: "No reconocí el artista o grupo." });
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?pais WHERE {
  :${aIRI} :paisOrigen ?pais .
  OPTIONAL { :${aIRI} :nombre ?nombre . }
}`);
        if (!r.length) return res.json({ respuesta: `No encontré el país de origen de ${aIRI}.` });
        const b = r[0];
        return res.json({ respuesta: `${b.nombre?.value || aIRI} es de ${b.pais.value}.` });
      }

      // ── COLABORACIONES DE UN ARTISTA ─────────────────────────
      case "COLABORACIONES": {
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        if (!aIRI) return res.json({ respuesta: "No reconocí el artista." });
        const r = await sparql(`${PREFIX}
SELECT ?nombreColab WHERE {
  :${aIRI} :colaboraCon ?colab .
  OPTIONAL { ?colab :nombre ?nombreColab . }
}`);
        if (!r.length) return res.json({ respuesta: `No encontré colaboraciones de ${aIRI}.` });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombreColab?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Colaboraciones de ${aIRI}:\n${lista}` });
      }

      // ── INTEGRANTES DE UN GRUPO ──────────────────────────────
      case "INTEGRANTES_GRUPO": {
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        if (!aIRI) return res.json({ respuesta: "No reconocí el grupo." });
        const r = await sparql(`${PREFIX}
SELECT ?nombreIntegrante WHERE {
  :${aIRI} :tieneIntegrante ?i .
  OPTIONAL { ?i :nombre ?nombreIntegrante . }
}`);
        if (!r.length) return res.json({ respuesta: `No encontré integrantes de ${aIRI}.` });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombreIntegrante?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Integrantes de ${aIRI}:\n${lista}` });
      }

      // ── GRUPO MÁS EXITOSO ────────────────────────────────────
      case "GRUPO_MAS_EXITOSO": {
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?popularidad ?hits ?pais WHERE {
  ?g a :GrupoMusical ; :popularidad ?popularidad ; :numeroHits ?hits .
  OPTIONAL { ?g :nombre ?nombre . }
  OPTIONAL { ?g :paisOrigen ?pais . }
} ORDER BY DESC(?popularidad) DESC(?hits) LIMIT 3`);
        const lista = r.map((b, i) =>
          `${i + 1}. ${b.nombre?.value || "?"}${b.pais?.value ? ` (${b.pais.value})` : ""} — popularidad: ${b.popularidad?.value}, hits: ${b.hits?.value}`
        ).join("\n");
        return res.json({ respuesta: `Grupos más exitosos:\n${lista}` });
      }

      // ── PRODUCTORAS ──────────────────────────────────────────
      case "PRODUCTORA_MAS_ARTISTAS": {
        const r = await sparql(`${PREFIX}
SELECT ?productora (COUNT(DISTINCT ?ag) AS ?total)
WHERE { ?ag :perteneceAProductora ?productora . }
GROUP BY ?productora ORDER BY DESC(?total) LIMIT 3`);
        const lista = r.map((b, i) => `${i + 1}. ${iri2label(b.productora.value)} — ${b.total.value} artistas`).join("\n");
        return res.json({ respuesta: `Productoras con más artistas:\n${lista}` });
      }
      case "PRODUCTORA_MAS_MUSICA": {
        const r = await sparql(`${PREFIX}
SELECT ?productora (COUNT(DISTINCT ?c) AS ?total)
WHERE { ?ag :perteneceAProductora ?productora ; :interpreta ?c . }
GROUP BY ?productora ORDER BY DESC(?total) LIMIT 3`);
        const lista = r.map((b, i) => `${i + 1}. ${iri2label(b.productora.value)} — ${b.total.value} canciones`).join("\n");
        return res.json({ respuesta: `Productoras con más música:\n${lista}` });
      }
      case "PRODUCTORA_MAS_ALBUMES": {
        const r = await sparql(`${PREFIX}
SELECT ?productora (COUNT(DISTINCT ?al) AS ?total)
WHERE { ?ag :perteneceAProductora ?productora ; :tieneAlbum ?al . }
GROUP BY ?productora ORDER BY DESC(?total) LIMIT 3`);
        const lista = r.map((b, i) => `${i + 1}. ${iri2label(b.productora.value)} — ${b.total.value} álbumes`).join("\n");
        return res.json({ respuesta: `Productoras con más álbumes:\n${lista}` });
      }
      case "PRODUCTORA_DE_ARTISTA": {
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        if (!aIRI) return res.json({ respuesta: "No reconocí el artista." });
        const r = await sparql(`${PREFIX}
SELECT ?productora WHERE { :${aIRI} :perteneceAProductora ?productora . }`);
        if (!r.length) return res.json({ respuesta: `No encontré la productora de ${aIRI}.` });
        return res.json({ respuesta: `${aIRI} pertenece a: ${iri2label(r[0].productora.value)}` });
      }

      // ── PREMIOS ──────────────────────────────────────────────
      case "PREMIOS": {
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        const filtro = aIRI ? `?premio :reconoceArtista :${aIRI} .` : "";
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?categoria ?obraRelacionada ?artistaRelacionado ?nivel ?fecha
WHERE {
  ?premio a :Reconocimiento .
  ${filtro}
  OPTIONAL { ?premio :nombre ?nombre . }
  OPTIONAL { ?premio :categoria ?categoria . }
  OPTIONAL { ?premio :obraRelacionada ?obraRelacionada . }
  OPTIONAL { ?premio :artistaRelacionado ?artistaRelacionado . }
  OPTIONAL { ?premio :nivel ?nivel . }
  OPTIONAL { ?premio :fecha ?fecha . }
} ORDER BY DESC(?fecha) LIMIT 15`);
        if (!r.length) return res.json({ respuesta: "No encontré premios en la ontología." });
        const lista = r.map((b, i) => {
          let t = `${i + 1}. ${b.nombre?.value || "Premio"}`;
          if (b.artistaRelacionado?.value) t += ` → ${b.artistaRelacionado.value}`;
          if (b.obraRelacionada?.value) t += ` — "${b.obraRelacionada.value}"`;
          if (b.categoria?.value) t += ` (${b.categoria.value})`;
          if (b.fecha?.value) t += ` [${b.fecha.value}]`;
          if (b.nivel?.value) t += ` · ${b.nivel.value}`;
          return t;
        }).join("\n");
        return res.json({ respuesta: `Reconocimientos:\n${lista}` });
      }

      case "LISTAR_PREMIOS": {
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?artistaRelacionado ?categoria ?fecha
WHERE {
  ?p a :Reconocimiento .
  OPTIONAL { ?p :nombre ?nombre . }
  OPTIONAL { ?p :artistaRelacionado ?artistaRelacionado . }
  OPTIONAL { ?p :categoria ?categoria . }
  OPTIONAL { ?p :fecha ?fecha . }
} ORDER BY DESC(?fecha)`);
        const lista = r.map((b, i) => {
          const ar = b.artistaRelacionado?.value || "";
          const cat = b.categoria?.value || "";
          return `${i + 1}. ${b.nombre?.value || "?"}${ar ? ` → ${ar}` : ""}${cat ? ` (${cat})` : ""}`;
        }).join("\n");
        return res.json({ respuesta: `Todos los premios:\n${lista}` });
      }

      // ── VESTIMENTA ───────────────────────────────────────────
      case "VESTIMENTA": {
        const aIRI = extraerEntidad(consultaOriginal, "artista");
        const gIRI = extraerEntidad(consultaOriginal, "genero");
        if (aIRI) {
          const r = await sparql(`${PREFIX}
SELECT ?vestimenta WHERE { :${aIRI} :vestimentaPrincipal ?vestimenta . }`);
          if (r.length) return res.json({ respuesta: `Vestimenta de ${aIRI}: ${r[0].vestimenta.value}` });
        }
        if (gIRI) {
          const r = await sparql(`${PREFIX}
SELECT ?vestimenta WHERE { :${gIRI} :vestimentaComun ?vestimenta . }`);
          if (r.length) return res.json({ respuesta: `Vestimenta típica del género ${gIRI}: ${r[0].vestimenta.value}` });
        }
        return res.json({ respuesta: "No reconocí el artista o género. Prueba: 'vestimenta de Shakira' o 'vestimenta del jazz'." });
      }

      // ── TEMPO / AFINACIÓN / DURACIÓN ─────────────────────────
      case "TEMPO_CANCION": {
        const cIRI = extraerEntidad(consultaOriginal, "cancion");
        if (!cIRI) return res.json({ respuesta: "No reconocí la canción." });
        const r = await sparql(`${PREFIX}
SELECT ?titulo ?tempo WHERE { :${cIRI} :tempoBPM ?tempo . OPTIONAL { :${cIRI} :titulo ?titulo . } }`);
        if (!r.length) return res.json({ respuesta: `No encontré el tempo de ${cIRI}.` });
        const b = r[0];
        return res.json({ respuesta: `"${b.titulo?.value || cIRI}" tiene un tempo de ${b.tempo.value} BPM.` });
      }
      case "AFINACION_CANCION": {
        const cIRI = extraerEntidad(consultaOriginal, "cancion");
        if (!cIRI) return res.json({ respuesta: "No reconocí la canción." });
        const r = await sparql(`${PREFIX}
SELECT ?titulo ?afinacion WHERE { :${cIRI} :afinacion ?afinacion . OPTIONAL { :${cIRI} :titulo ?titulo . } }`);
        if (!r.length) return res.json({ respuesta: `No encontré la afinación de ${cIRI}.` });
        const b = r[0];
        return res.json({ respuesta: `"${b.titulo?.value || cIRI}" está en afinación ${b.afinacion.value}.` });
      }
      case "DURACION": {
        const cIRI = extraerEntidad(consultaOriginal, "cancion");
        const eIRI = extraerEntidad(consultaOriginal, "evento");
        const gIRI = extraerEntidad(consultaOriginal, "gira");

        // Intento 1: cancion por IRI del mapa
        if (cIRI) {
          const r = await sparql(`${PREFIX}
SELECT ?titulo ?duracion WHERE {
  :${cIRI} a :Cancion ; :duracion ?duracion .
  OPTIONAL { :${cIRI} :titulo ?titulo . }
}`);
          if (r.length) {
            const b = r[0];
            return res.json({ respuesta: `"${b.titulo?.value || cIRI}" tiene una duración de ${b.duracion.value} segundos.` });
          }
        }

        // Intento 2: evento/gira por IRI del mapa
        const eventoIRI = eIRI || gIRI;
        if (eventoIRI) {
          const r = await sparql(`${PREFIX}
SELECT ?nombre ?duracion WHERE {
  :${eventoIRI} :duracion ?duracion .
  OPTIONAL { :${eventoIRI} :nombre ?nombre . }
}`);
          if (r.length) {
            const b = r[0];
            return res.json({ respuesta: `${b.nombre?.value || eventoIRI} tiene una duración de ${b.duracion.value} minutos.` });
          }
        }

        // Intento 3: buscar por texto libre en nombre del evento
        const termino = norm(consultaOriginal)
          .replace(/duracion|cuanto dura|cuanto duro|del?|[?¿]/g, "").trim();
        const r3 = await sparql(`${PREFIX}
SELECT ?nombre ?duracion WHERE {
  { ?e a :Concierto . } UNION { ?e a :Festival . } UNION { ?e a :GiraMusical . }
  ?e :nombre ?nombre ; :duracion ?duracion .
  FILTER(CONTAINS(LCASE(STR(?nombre)), "${termino}"))
} LIMIT 1`);
        if (r3.length) {
          const b = r3[0];
          return res.json({ respuesta: `${b.nombre.value} tiene una duración de ${b.duracion.value} minutos.` });
        }

        return res.json({ respuesta: `No encontré la duración. Prueba: "duración del Vive Latino" o "duración de Smells Like Teen Spirit".` });
      }

      // ── LISTAR ARTISTAS / CANCIONES ──────────────────────────
      case "LISTAR_ARTISTAS": {
        const r = await sparql(`${PREFIX}
SELECT ?nombre ?pais WHERE {
  { ?a a :Artista . } UNION { ?a a :GrupoMusical . }
  OPTIONAL { ?a :nombre ?nombre . }
  OPTIONAL { ?a :paisOrigen ?pais . }
} ORDER BY ?nombre`);
        const lista = r.map((b, i) => `${i + 1}. ${b.nombre?.value || "?"}${b.pais?.value ? ` (${b.pais.value})` : ""}`).join("\n");
        return res.json({ respuesta: `Artistas y grupos en la ontología:\n${lista}` });
      }
      case "LISTAR_CANCIONES": {
        const r = await sparql(`${PREFIX}
SELECT ?titulo ?generoNombre WHERE {
  ?c a :Cancion .
  OPTIONAL { ?c :titulo ?titulo . }
  OPTIONAL { ?c :perteneceAGenero ?g . ?g :nombre ?generoNombre . }
} ORDER BY ?titulo LIMIT 50`);
        const lista = r.map((b, i) => `${i + 1}. ${b.titulo?.value || "?"}${b.generoNombre?.value ? ` — ${b.generoNombre.value}` : ""}`).join("\n");
        return res.json({ respuesta: `Canciones en la ontología:\n${lista}` });
      }

      // ── BÚSQUEDA GENERAL (fallback) ──────────────────────────
      default: {
        const termino = norm(consultaOriginal).replace(/[?¿]/g, "").trim();
        const r = await sparql(`${PREFIX}
SELECT DISTINCT ?s ?p ?o WHERE {
  ?s ?p ?o .
  FILTER(CONTAINS(LCASE(STR(?s)), "${termino}") || CONTAINS(LCASE(STR(?o)), "${termino}"))
} LIMIT 20`);
        if (!r.length) return res.json({
          respuesta: `No encontré resultados para "${consultaOriginal}".\n\nPuedes preguntar:\n• canciones del género salsa\n• artistas del género grunge\n• concierto con más público\n• artista con más hits\n• origen del Jazz\n• información del Foro Sol\n• eventos en el Teatro Colón\n• artistas en el Vive Latino\n• giras de Soda Stereo\n• premios de Nirvana`
        });
        const lista = r.map(b =>
          `${iri2label(b.s.value)} → ${iri2label(b.p.value)}: ${iri2label(b.o.value)}`
        ).join("\n");
        return res.json({ respuesta: `Resultados para "${consultaOriginal}":\n${lista}` });
      }
    }
  } catch (error) {
    console.error("Error:", error.message);
    res.status(500).json({ respuesta: `Error al consultar la ontología: ${error.message}` });
  }
});

app.listen(PORT, () => {
  console.log(`
═══════════════════════════════════════════
  BUSCADOR SEMÁNTICO MUSICAL
  http://localhost:${PORT}
  Fuseki: ${FUSEKI_URL}
═══════════════════════════════════════════`);
});
