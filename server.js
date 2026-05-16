import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json());

// Sirve index.html y cualquier archivo estático (css, js, imágenes)
// desde la misma carpeta donde está server.js
app.use(express.static(__dirname));

const PORT = 3000;
const FUSEKI_URL = "http://localhost:3030/OntologiaMusica/query";

// ═══════════════════════════════════════════════════════════════
// PREFIX común
// ═══════════════════════════════════════════════════════════════
const PREFIX = `
PREFIX rdf:  <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
PREFIX xsd:  <http://www.w3.org/2001/XMLSchema#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX :     <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>
`;

// ═══════════════════════════════════════════════════════════════
// Mapa: nombre en lenguaje natural → IRI de la ontología
// Construido a partir del análisis del RDF real.
// ═══════════════════════════════════════════════════════════════

const ARTISTAS_MAP = {
  // Artistas individuales
  "andrea echeverri": "AndreaEcheverri",
  "arturo marquez": "ArturoMarquez",
  "astor piazzolla": "AstorPiazzolla",
  "bad bunny": "BadBunny",
  "badbunny": "BadBunny",
  "bruce springsteen": "BruceSpringsteen",
  "carlos vives": "CarlosVives",
  "celia cruz": "CeliaCruz",
  "charly garcia": "CharlyGarcia",
  "chuck berry": "ChuckBerry",
  "chuckberry": "ChuckBerry",
  "david lebon": "DavidLebon",
  "gustavo cerati": "GustavoCerati",
  "hector lavoe": "HectorLavoe",
  "joao gilberto": "JoaoGilberto",
  "juan luis guerra": "JuanLuisGuerra",
  "juanes": "Juanes",
  "karol g": "KarolG",
  "karolg": "KarolG",
  "luis miguel": "LuisMiguel",
  "luismiguel": "LuisMiguel",
  "luzmila carpio": "LuzmilaCarpio",
  "marciano cantero": "MarcianoCantero",
  "mon laferte": "MonLaferte",
  "natalia lafourcade": "NataliaLafourcade",
  "pedro aznar": "PedroAznar",
  "ruben albarran": "RubenAlbarran",
  "selena": "Selena",
  "shakira": "Shakira",
  "taylor swift": "TaylorSwift",
  "taylorswift": "TaylorSwift",
  "the weeknd": "TheWeeknd",
  "theweeknd": "TheWeeknd",
  "weeknd": "TheWeeknd",
  "vicente fernandez": "VicenteFernandez",
  "john denver": "jhonnDenver",
  "johnny denver": "jhonnDenver",
  // Grupos
  "aterciopelados": "Aterciopelados",
  "cafe tacvba": "CafeTacvba",
  "cafetacvba": "CafeTacvba",
  "enanitos verdes": "EnanitosVerdes",
  "imagine dragons": "ImagineDragons",
  "imaginedragons": "ImagineDragons",
  "los kjarkas": "LosKjarkas",
  "kjarkas": "LosKjarkas",
  "metallica": "Metallica",
  "nirvana": "Nirvana",
  "orquesta sinfonica latinoamericana": "OrquestaSinfonicaLatinoamericana",
  "seru giran": "SeruGiran",
  "serugiran": "SeruGiran",
  "soda stereo": "SodaStereo",
  "sodastereo": "SodaStereo",
};

const GENEROS_MAP = {
  "bachata": "Bachata",
  "bolero": "Bolero",
  "bossa nova": "BossaNova",
  "bossanova": "BossaNova",
  "country": "Country",
  "cumbia": "Cumbia",
  "folklore andino": "FolkloreAndino",
  "folkloreandino": "FolkloreAndino",
  "folklore": "FolkloreAndino",
  "grunge": "Grunge",
  "guaguanco": "Guaguanco",
  "heavy metal": "HeavyMetal",
  "heavymetal": "HeavyMetal",
  "metal": "HeavyMetal",
  "jazz": "Jazz",
  "pop": "Pop",
  "pop latino": "PopLatino",
  "poplatino": "PopLatino",
  "ranchera": "Ranchera",
  "reggaeton": "Reggaeton",
  "rock alternativo": "RockAlternativo",
  "rockalternativo": "RockAlternativo",
  "rock and roll": "RockAndRoll",
  "rockandroll": "RockAndRoll",
  "rock & roll": "RockAndRoll",
  "rock latino": "RockLatino",
  "rocklatino": "RockLatino",
  "rock progresivo": "RockProgresivo",
  "rockprogresivo": "RockProgresivo",
  "salsa": "Salsa",
  "sinfonico": "Sinfonico",
  "sinfónico": "Sinfonico",
  "tango": "Tango",
};

const CANCIONES_MAP = {
  "battery": "BatterySong",
  "blinding lights": "BlindingLights",
  "bolero falaz": "BoleroFalaz",
  "born in the usa": "BornInTheUSA",
  "burbujas de amor": "BurbujasDeAmor",
  "cancion para mi muerte": "CancionParaMiMuerte",
  "chilanga banda": "ChilangaBanda",
  "ciega sordomuda": "CiegaSordomuda",
  "come as you are": "ComeAsYouAre",
  "como la flor": "ComoLaFlor",
  "como te extrano mi amor": "ComoTeExtranoMiAmor",
  "cuando pase el temblor": "CuandoPaseElTemblor",
  "danzon no 2": "DanzonNo2",
  "danzon no. 2": "DanzonNo2",
  "de musica ligera": "DeMusicaLigera",
  "el cantante": "ElCantante",
  "el rey": "ElRey",
  "en la ciudad de la furia": "EnLaCiudadDeLaFuria",
  "eres": "Eres",
  "florecita rockera": "FlorecitaRockera",
  "garota de ipanema": "GarotaDeIpanema",
  "hasta la raiz": "HastaLaRaiz",
  "hips don't lie": "HipsDontLie",
  "hips dont lie": "HipsDontLie",
  "inevitable": "Inevitable",
  "johnny b goode": "JohnnyBGoode",
  "johnny b. goode": "JohnnyBGoode",
  "la barca": "LaBarca",
  "la bicicleta": "LaBicicleta",
  "la incondicional": "LaIncondicional",
  "la vida es un carnaval": "LaVidaEsUnCarnaval",
  "lamento boliviano": "LamentoBoliviano",
  "las flores": "LasFlores",
  "llorando se fue": "LlorandoSeFue",
  "master of puppets": "MasterOfPuppetsSong",
  "me enamora": "MeEnamora",
  "ofrenda de los pajaros": "OfrendaDeLosPajaros",
  "peperina": "PeperinaTema",
  "persiana americana": "PersianaAmericana",
  "quimbara": "Quimbara",
  "radioactive": "Radioactive",
  "rasguna las piedras": "RasgunaLasPiedras",
  "roll over beethoven": "RollOverBeethoven",
  "seminare": "Seminare",
  "shake it off": "ShakeItOff",
  "smells like teen spirit": "SmellsLikeTeenSpirit",
  "suite sinfonica del sur": "SuiteSinfonicaDelSur",
  "tqg": "TQG",
  "take me home country roads": "TakeMeHomeCountryRoads",
  "titi me pregunto": "TitiMePregunto",
  "toccata andina": "ToccataAndina",
  "tratame suavemente": "TratameSuavemente",
  "tu falta de querer": "TuFaltaDeQuerer",
  "waka waka": "WakaWaka",
};

const ALBUMES_MAP = {
  "after hours": "AfterHoursAlbum",
  "1989": "Album1989",
  "cancion animal": "CancionAnimal",
  "chuck berry gold": "ChuckBerryGold",
  "el dorado": "ElDoradoAlbum",   // Shakira
  "el dorado aterciopelados": "ElDoradoAterciopelados",
  "entre a mi mundo": "EntreAMiMundo",
  "evolve": "EvolveAlbum",
  "la vida es un ratico": "LaVidaEsUnRatico",
  "master of puppets": "MasterOfPuppetsAlbum",
  "nevermind": "NevermindAlbum",
  "obras sinfonicas latinas": "ObrasSinfonicasLatinas",
  "oral fixation": "OralFixationVol2",
  "oral fixation vol 2": "OralFixationVol2",
  "peperina": "PeperinaAlbum",
  "re": "ReAlbum",
  "sol de los andes": "SolDeLosAndes",
  "un verano sin ti": "UnVeranoSinTi",
};
const ELEMENTOS_CULTURALES_MAP = {
  "sombrero vueltiao": "SombreroVueltiao",
  "mate": "Mate",
  "poncho andino": "PonchoAndino",
  "carnaval": "Carnaval",
  "tango": "TangoElementoCultural",
  "murga": "Murga",
  "folklore": "FolkloreElemento",
  "cultura latina": "CulturaLatina",
  "tradicion andina": "TradicionAndina",
  "danza folklorica": "DanzaFolklorica",
  "baile folklorico": "BaileFolklorico"
};

const ESPACIOS_CULTURALES_MAP = {
  "teatro colon": "TeatroColon",
  "madison square garden": "MadisonSquareGarden",
  "luna park": "LunaPark",
  "opera de sidney": "OperaSidney",
  "opera house": "OperaSidney",
  "festival coachella": "Coachella",
  "vive latino": "ViveLatino",
  "woodstock": "Woodstock",
  "movistar arena": "MovistarArena",
  "estadio azteca": "EstadioAzteca",
  "arena mexico": "ArenaMexico",
  "palacio de los deportes": "PalacioDeLosDeportes"
};
// ═══════════════════════════════════════════════════════════════
// Helper: buscar en un mapa por coincidencia parcial
// ═══════════════════════════════════════════════════════════════
function buscarEnMapa(texto, mapa) {
  const t = texto.toLowerCase().trim();
  // Coincidencia exacta
  if (mapa[t]) return mapa[t];
  // Coincidencia parcial (el texto contiene la clave o viceversa)
  for (const [clave, iri] of Object.entries(mapa)) {
    if (t.includes(clave) || clave.includes(t)) return iri;
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════
// Ejecutar consulta SPARQL en Fuseki
// ═══════════════════════════════════════════════════════════════
async function ejecutarSPARQL(query) {
  console.log("\n─── SPARQL ──────────────────────────────\n", query);

  const response = await fetch(FUSEKI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/sparql-query",
      "Accept": "application/sparql-results+json",
    },
    body: query,
  });

  if (!response.ok) {
    const txt = await response.text();
    throw new Error(`Fuseki ${response.status}: ${txt}`);
  }

  const data = await response.json();
  return data.results.bindings;
}

// ═══════════════════════════════════════════════════════════════
// Formatear resultados en texto legible
// ═══════════════════════════════════════════════════════════════
function formatearResultados(bindings, camposPreferidos) {
  if (!bindings.length) return "No encontré resultados en la ontología.";

  return bindings.map((b, i) => {
    // Tomar el primer campo disponible como valor principal
    const campos = camposPreferidos || Object.keys(b);
    const linea = campos
      .filter(c => b[c])
      .map(c => {
        const val = b[c].value;
        // Limpiar IRI: quedarse solo con el fragmento
        const limpio = val.includes("#") ? val.split("#").pop() : val;
        return limpio;
      })
      .join(" — ");
    return `${i + 1}. ${linea}`;
  }).join("\n");
}

// ═══════════════════════════════════════════════════════════════
// Motor de intención: detecta qué pregunta se hace
// ═══════════════════════════════════════════════════════════════
function detectarIntencion(consulta) {
  const c = consulta.toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // quitar tildes
    .trim();

  // ── Géneros ──────────────────────────────────────────────────
  if (/canciones (del? |del? genero |de genero |son del? )?genero|que canciones (son de|pertenecen al?|tiene el?)|temas del? genero/.test(c))
    return "CANCIONES_POR_GENERO";

  if (/origen del? genero|de donde (viene|es|surgio|nacio|es originario) (el? )?genero|cuando (surgio|nacio|se creo|aparecio) (el? )?genero|epoca del? genero|decada del? genero/.test(c))
    return "INFO_GENERO";

  if (/que generos? (hay|existen|tienes?|conoces?)|lista (de )?generos?|todos los generos/.test(c))
    return "LISTAR_GENEROS";

  if (/generos? (de|que canta|que interpreta)|que genero (canta|interpreta|hace|toca)/.test(c))
    return "GENEROS_DE_ARTISTA";

  // ── Canciones ────────────────────────────────────────────────
  if (/canciones? (de|que (canta|interpreta|tiene|hizo))|que canciones? (canta|interpreta|tiene|hizo)|temas (de|que)|discografia/.test(c))
    return "CANCIONES_DE_ARTISTA";

  if (/quien (canto|interpreta|es el (autor|compositor)|escribio|compuso)|autor (de|del?)|compositor (de|del?)/.test(c))
    return "AUTOR_CANCION";

  if (/informacion (de|sobre) la cancion|datos (de|sobre) la cancion|de que genero es/.test(c))
    return "INFO_CANCION";

  // ── Álbumes ──────────────────────────────────────────────────
  if (/album(es)? (de|del?)|discografia.*album|que album(es)?/.test(c))
    return "ALBUMES_DE_ARTISTA";

  if (/album(es)? (del? )?(ano|anio|year)|lanzados? en/.test(c))
    return "ALBUMES_POR_ANIO";

  // ── Conciertos ───────────────────────────────────────────────
  if (/concierto (con )?mas (publico|asistentes|gente)|mayor (cantidad de )?publico/.test(c))
    return "CONCIERTO_MAS_PUBLICO";

  if (/conciertos? (de|donde (toco|canto|actuo))|donde (toco|canto|actuo)/.test(c))
    return "CONCIERTOS_DE_ARTISTA";

  // ── Artistas ─────────────────────────────────────────────────
  if (/artistas? (de|del?)|quienes? (cantan|interpretan|pertenecen a|son de) (el? )?genero/.test(c))
    return "ARTISTAS_POR_GENERO";

  if (/artista (con )?mas hits?|quien tiene mas hits?/.test(c))
    return "ARTISTA_MAS_HITS";

  if (/artista (con )?mas colaboraciones?|quien (mas|tiene mas) colabora/.test(c))
    return "ARTISTA_MAS_COLABORACIONES";

  if (/de donde (es|viene|proviene)|pais (de origen|natal)|origen (de|del?)/.test(c))
    return "PAIS_ORIGEN";

  if (/colaboraciones? (de|con)|con quien colabora/.test(c))
    return "COLABORACIONES";

  if (/integrantes?|miembros? (de|del?)|quienes? (forman|integran)/.test(c))
    return "INTEGRANTES_GRUPO";

  if (/grupo (con )?mas (hits?|exito|popularidad)|cual es el grupo mas/.test(c))
    return "GRUPO_MAS_EXITOSO";

  // ── Productoras ──────────────────────────────────────────────
  if (/productora (con )?mas artistas?|cual productora tiene mas artistas?/.test(c))
    return "PRODUCTORA_MAS_ARTISTAS";

  if (/productora (con )?mas (musica|canciones?)|cual productora produce mas/.test(c))
    return "PRODUCTORA_MAS_MUSICA";

  if (/productora (con )?mas albums?|cual productora tiene mas albums?/.test(c))
    return "PRODUCTORA_MAS_ALBUMES";

  if (/a que productora (pertenece|esta|es)|productora de/.test(c))
    return "PRODUCTORA_DE_ARTISTA";

  // ── Reconocimientos ──────────────────────────────────────────
  if (/premios?|reconocimientos?|galardones?/.test(c))
    return "PREMIOS";

  // ── Información específica ───────────────────────────────────
  if (/origen del? jazz|de donde (viene|es|surgio) el jazz/.test(c))
    return "ORIGEN_JAZZ";

  if (/vestimenta (de|del?)|que (ropa|vestuario) usa/.test(c))
    return "VESTIMENTA";

  if (/tempo|bpm|velocidad (de|del?) la cancion/.test(c))
    return "TEMPO_CANCION";

  if (/afinacion|afinacion de|en que tono/.test(c))
    return "AFINACION_CANCION";

  // ── Listados generales ───────────────────────────────────────
  if (/lista (de )?artistas?|todos los artistas?|que artistas? (hay|tienes?|existen)/.test(c))
    return "LISTAR_ARTISTAS";

  if (/lista (de )?canciones?|todas las canciones?|que canciones? (hay|tienes?|existen)/.test(c))
    return "LISTAR_CANCIONES";
  // ── Elementos culturales ─────────────────────────────
  if (/elementos? culturales?|tradiciones?|cultura de|simbolo cultural|patrimonio/.test(c))
    return "ELEMENTOS_CULTURALES";

  if (/que genero.*asociado|genero relacionado con|genero asociado a/.test(c))
    return "GENERO_RELACIONADO_ELEMENTO";

  // ── Espacios culturales ──────────────────────────────
  if (/espacios? culturales?|teatros?|estadios?|arenas?|festivales?/.test(c))
    return "ESPACIOS_CULTURALES";

  if (/donde se presento|donde toco|donde canto|donde fue el concierto/.test(c))
    return "LUGAR_PRESENTACION";

  if (/eventos? en|conciertos? en|festivales? en/.test(c))
    return "EVENTOS_EN_ESPACIO";

  // ── Preguntas más naturales ──────────────────────────
  if (/que sabe(s)? de|hablame de|informacion de|informacion sobre|datos sobre/.test(c))
    return "INFO_GENERAL";

  if (/quien(es)? participa(n)? en|quien estuvo en|artistas? en/.test(c))
    return "ARTISTAS_EN_EVENTO";

  if (/duracion de|cuanto duro|cuanto dura/.test(c))
    return "DURACION";

  if (/de que pais es|de donde viene|cual es el pais de/.test(c))
    return "PAIS_ORIGEN";
  return "BUSQUEDA_GENERAL";
}

// ═══════════════════════════════════════════════════════════════
// Extraer entidad de la consulta (artista, género, canción, etc.)
// ═══════════════════════════════════════════════════════════════
function extraerEntidad(consulta, tipo) {
  const c = consulta.toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .trim();

  const eliminadores = [
    "canciones de", "canciones del", "albumes de", "albumes del",
    "generos de", "temas de", "discografia de", "que canciones interpreta",
    "que canciones canta", "que canciones tiene", "conciertos de",
    "autor de", "compositor de", "quien canto", "quien escribio",
    "quien compuso", "informacion sobre", "datos de", "de donde es",
    "pais de origen de", "origen de", "colaboraciones de",
    "integrantes de", "miembros de", "que genero canta",
    "que genero interpreta", "productora de", "vestimenta de",
    "en que genero esta", "de que genero es", "a que genero pertenece",
    "tempo de", "bpm de", "afinacion de"
  ];

  let texto = c;
  for (const e of eliminadores) {
    texto = texto.replace(e, "").trim();
  }
  // Limpiar artículos sobrantes
  texto = texto.replace(/^(la |el |los |las |un |una )/g, "").trim();
  texto = texto.replace(/\?$/, "").trim();

  if (tipo === "artista") return buscarEnMapa(texto, ARTISTAS_MAP);
  if (tipo === "genero") return buscarEnMapa(texto, GENEROS_MAP);
  if (tipo === "cancion") return buscarEnMapa(texto, CANCIONES_MAP);
  if (tipo === "album") return buscarEnMapa(texto, ALBUMES_MAP);
  if (tipo === "elemento") return buscarEnMapa(texto, ELEMENTOS_CULTURALES_MAP);
  if (tipo === "espacio") return buscarEnMapa(texto, ESPACIOS_CULTURALES_MAP);
  return texto;
}

// ═══════════════════════════════════════════════════════════════
// RUTA PRINCIPAL  —  GET /buscar?consulta=...
// ═══════════════════════════════════════════════════════════════
app.get("/buscar", async (req, res) => {
  const consultaOriginal = (req.query.consulta || "").trim();
  if (!consultaOriginal) {
    return res.status(400).json({ respuesta: "Por favor escribe una consulta." });
  }

  const intencion = detectarIntencion(consultaOriginal);
  console.log(`\n[IN] "${consultaOriginal}" → intención: ${intencion}`);

  let query = "";
  let campos = [];
  let mensaje = "";

  try {

    switch (intencion) {

      // ─────────────────────────────────────────────────────────
      // Canciones de un género  ("canciones de rock", "canciones del género pop")
      // ESTRATEGIA: buscar en Cancion :perteneceAGenero — ésta es
      // la relación real en la ontología (no en el artista).
      // ─────────────────────────────────────────────────────────
      case "CANCIONES_POR_GENERO": {
        const generoIRI = extraerEntidad(consultaOriginal, "genero");
        if (!generoIRI) {
          return res.json({ respuesta: "No reconocí el género. Prueba: pop, rock latino, salsa, grunge, folklore andino, jazz..." });
        }
        query = `${PREFIX}
SELECT ?titulo ?artista
WHERE {
  ?cancion a :Cancion ;
           :perteneceAGenero :${generoIRI} .
  OPTIONAL { ?cancion :titulo ?titulo . }
  OPTIONAL {
    ?ag :interpreta ?cancion .
    ?ag :nombre ?artista .
  }
}
ORDER BY ?titulo`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré canciones del género ${generoIRI} en la ontología.` });
        const lista = r.map((b, i) => {
          const t = b.titulo?.value || b.cancion?.value.split("#").pop();
          const a = b.artista?.value || "(artista no registrado)";
          return `${i + 1}. ${t} — ${a}`;
        }).join("\n");
        return res.json({ respuesta: `Canciones del género ${generoIRI}:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Información de un género (origen, época, ritmo)
      // ─────────────────────────────────────────────────────────
      case "INFO_GENERO": {
        const generoIRI = extraerEntidad(consultaOriginal, "genero");
        if (!generoIRI) return res.json({ respuesta: "No reconocí el género." });
        query = `${PREFIX}
SELECT ?nombre ?origen ?epoca ?ritmo ?descripcion ?vestimenta
WHERE {
  :${generoIRI} a :GeneroMusical .
  OPTIONAL { :${generoIRI} :nombre ?nombre . }
  OPTIONAL { :${generoIRI} :origen ?origen . }
  OPTIONAL { :${generoIRI} :epoca  ?epoca . }
  OPTIONAL { :${generoIRI} :ritmo  ?ritmo . }
  OPTIONAL { :${generoIRI} :descripcion ?descripcion . }
  OPTIONAL { :${generoIRI} :vestimentaComun ?vestimenta . }
}`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré información del género ${generoIRI}.` });
        const b = r[0];
        const partes = [];
        if (b.nombre?.value) partes.push(`Nombre: ${b.nombre.value}`);
        if (b.origen?.value) partes.push(`Origen: ${b.origen.value}`);
        if (b.epoca?.value) partes.push(`Época: ${b.epoca.value}`);
        if (b.ritmo?.value) partes.push(`Ritmo: ${b.ritmo.value}`);
        if (b.descripcion?.value) partes.push(`Descripción: ${b.descripcion.value}`);
        if (b.vestimenta?.value) partes.push(`Vestimenta típica: ${b.vestimenta.value}`);
        return res.json({ respuesta: partes.join("\n") });
      }

      // ─────────────────────────────────────────────────────────
      // Listar todos los géneros
      // ─────────────────────────────────────────────────────────
      case "LISTAR_GENEROS": {
        query = `${PREFIX}
SELECT ?genero ?nombre
WHERE {
  ?genero a :GeneroMusical .
  OPTIONAL { ?genero :nombre ?nombre . }
}
ORDER BY ?nombre`;
        const r = await ejecutarSPARQL(query);
        const lista = r.map((b, i) => {
          const n = b.nombre?.value || b.genero.value.split("#").pop();
          return `${i + 1}. ${n}`;
        }).join("\n");
        return res.json({ respuesta: `Géneros en la ontología:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Géneros de un artista
      // ESTRATEGIA: Artista :interpreta Cancion :perteneceAGenero Genero
      // ─────────────────────────────────────────────────────────
      case "GENEROS_DE_ARTISTA": {
        const artistaIRI = extraerEntidad(consultaOriginal, "artista");
        if (!artistaIRI) return res.json({ respuesta: "No reconocí el artista o grupo." });
        query = `${PREFIX}
SELECT DISTINCT ?nombreGenero
WHERE {
  :${artistaIRI} :interpreta ?cancion .
  ?cancion :perteneceAGenero ?genero .
  OPTIONAL { ?genero :nombre ?nombreGenero . }
}
ORDER BY ?nombreGenero`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) {
          // Alternativa: buscar via :crea (compositores)
          query = `${PREFIX}
SELECT DISTINCT ?nombreGenero
WHERE {
  :${artistaIRI} :crea ?cancion .
  ?cancion :perteneceAGenero ?genero .
  OPTIONAL { ?genero :nombre ?nombreGenero . }
}
ORDER BY ?nombreGenero`;
          const r2 = await ejecutarSPARQL(query);
          if (!r2.length) return res.json({ respuesta: `No encontré géneros para ${artistaIRI} en la ontología.` });
          const lista = r2.map((b, i) => `${i + 1}. ${b.nombreGenero?.value || "?"}`).join("\n");
          return res.json({ respuesta: `Géneros de ${artistaIRI} (como compositor):\n${lista}` });
        }
        const lista = r.map((b, i) => `${i + 1}. ${b.nombreGenero?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Géneros de ${artistaIRI}:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Canciones de un artista
      // ESTRATEGIA DUAL: :interpreta  +  :crea  (ambas existen)
      // ─────────────────────────────────────────────────────────
      case "CANCIONES_DE_ARTISTA": {
        const artistaIRI = extraerEntidad(consultaOriginal, "artista");
        if (!artistaIRI) return res.json({ respuesta: "No reconocí el artista o grupo." });
        query = `${PREFIX}
SELECT DISTINCT ?titulo ?nombreGenero
WHERE {
  {
    :${artistaIRI} :interpreta ?cancion .
  } UNION {
    :${artistaIRI} :crea ?cancion .
  }
  ?cancion a :Cancion .
  OPTIONAL { ?cancion :titulo ?titulo . }
  OPTIONAL {
    ?cancion :perteneceAGenero ?gen .
    ?gen :nombre ?nombreGenero .
  }
}
ORDER BY ?titulo`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré canciones de ${artistaIRI} en la ontología.` });
        const lista = r.map((b, i) => {
          const t = b.titulo?.value || "?";
          const g = b.nombreGenero?.value || "";
          return `${i + 1}. ${t}${g ? ` (${g})` : ""}`;
        }).join("\n");
        return res.json({ respuesta: `Canciones de ${artistaIRI}:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Autor / compositor de una canción
      // ─────────────────────────────────────────────────────────
      case "AUTOR_CANCION": {
        const cancionIRI = extraerEntidad(consultaOriginal, "cancion");
        if (!cancionIRI) return res.json({ respuesta: "No reconocí la canción." });
        query = `${PREFIX}
SELECT ?nombreAutor ?titulo
WHERE {
  :${cancionIRI} :escritaPor ?autor .
  OPTIONAL { ?autor  :nombre ?nombreAutor . }
  OPTIONAL { :${cancionIRI} :titulo ?titulo . }
}`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré el autor de ${cancionIRI}.` });
        const b = r[0];
        const t = b.titulo?.value || cancionIRI;
        const a = b.nombreAutor?.value || b.autor?.value.split("#").pop() || "?";
        return res.json({ respuesta: `La canción "${t}" fue compuesta por: ${a}` });
      }

      // ─────────────────────────────────────────────────────────
      // Información de una canción
      // ─────────────────────────────────────────────────────────
      case "INFO_CANCION": {
        const cancionIRI = extraerEntidad(consultaOriginal, "cancion");
        if (!cancionIRI) return res.json({ respuesta: "No reconocí la canción." });
        query = `${PREFIX}
SELECT ?titulo ?generoNombre ?autor ?anio ?tempo ?afinacion ?duracion ?colaboracion
WHERE {
  :${cancionIRI} a :Cancion .
  OPTIONAL { :${cancionIRI} :titulo ?titulo . }
  OPTIONAL { :${cancionIRI} :fecha  ?anio . }
  OPTIONAL { :${cancionIRI} :tempoBPM ?tempo . }
  OPTIONAL { :${cancionIRI} :afinacion ?afinacion . }
  OPTIONAL { :${cancionIRI} :duracion ?duracion . }
  OPTIONAL { :${cancionIRI} :colaboracion ?colaboracion . }
  OPTIONAL {
    :${cancionIRI} :escritaPor ?aut .
    ?aut :nombre ?autor .
  }
  OPTIONAL {
    :${cancionIRI} :perteneceAGenero ?gen .
    ?gen :nombre ?generoNombre .
  }
}`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré información sobre ${cancionIRI}.` });
        const b = r[0];
        const p = [];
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

      // ─────────────────────────────────────────────────────────
      // Álbumes de un artista
      // Usa :tieneAlbum (ObjectProp en Agente) o :agenteAlbum (string en Album)
      // ─────────────────────────────────────────────────────────
      case "ALBUMES_DE_ARTISTA": {
        const artistaIRI = extraerEntidad(consultaOriginal, "artista");
        if (!artistaIRI) return res.json({ respuesta: "No reconocí el artista o grupo." });
        query = `${PREFIX}
SELECT DISTINCT ?titulo ?anio ?nombreGenero
WHERE {
  {
    :${artistaIRI} :tieneAlbum ?album .
  } UNION {
    ?album a :Album ;
           :agenteAlbum ?ag .
    FILTER(LCASE(STR(?ag)) = LCASE("${ARTISTAS_MAP[artistaIRI.toLowerCase()] || artistaIRI}"))
  }
  ?album a :Album .
  OPTIONAL { ?album :titulo ?titulo . }
  OPTIONAL { ?album :anioLanzamiento ?anio . }
  OPTIONAL {
    ?album :perteneceAGenero ?gen .
    ?gen :nombre ?nombreGenero .
  }
}
ORDER BY ?anio`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré álbumes de ${artistaIRI}.` });
        const lista = r.map((b, i) => {
          const t = b.titulo?.value || "?";
          const a = b.anio?.value || "?";
          const g = b.nombreGenero?.value || "";
          return `${i + 1}. ${t} (${a})${g ? ` — ${g}` : ""}`;
        }).join("\n");
        return res.json({ respuesta: `Álbumes de ${artistaIRI}:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Álbumes por año
      // ─────────────────────────────────────────────────────────
      case "ALBUMES_POR_ANIO": {
        const match = consultaOriginal.match(/\b(19|20)\d{2}\b/);
        if (!match) return res.json({ respuesta: "No encontré un año en tu consulta (ej: 1990)." });
        const anio = parseInt(match[0]);
        query = `${PREFIX}
SELECT ?titulo ?agenteAlbum ?generoNombre
WHERE {
  ?album a :Album ;
         :anioLanzamiento ${anio} .
  OPTIONAL { ?album :titulo ?titulo . }
  OPTIONAL { ?album :agenteAlbum ?agenteAlbum . }
  OPTIONAL {
    ?album :perteneceAGenero ?gen .
    ?gen :nombre ?generoNombre .
  }
}`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No hay álbumes del año ${anio} en la ontología.` });
        const lista = r.map((b, i) => {
          const t = b.titulo?.value || "?";
          const a = b.agenteAlbum?.value || "?";
          return `${i + 1}. ${t} — ${a}`;
        }).join("\n");
        return res.json({ respuesta: `Álbumes de ${anio}:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Concierto con más público
      // ─────────────────────────────────────────────────────────
      case "CONCIERTO_MAS_PUBLICO": {
        query = `${PREFIX}
SELECT ?nombre ?publico ?lugar
WHERE {
  ?c a :Concierto ;
     :cantidadPublico ?publico .
  OPTIONAL { ?c :nombre ?nombre . }
  OPTIONAL { ?c :lugar  ?lugar . }
}
ORDER BY DESC(?publico)
LIMIT 1`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: "No encontré datos de conciertos." });
        const b = r[0];
        const n = b.nombre?.value || "?";
        const p = b.publico?.value || "?";
        const l = b.lugar?.value || "";
        return res.json({ respuesta: `El concierto con más público fue "${n}"${l ? ` en ${l}` : ""} con ${parseInt(p).toLocaleString()} asistentes.` });
      }

      // ─────────────────────────────────────────────────────────
      // Conciertos de un artista
      // ─────────────────────────────────────────────────────────
      case "CONCIERTOS_DE_ARTISTA": {
        const artistaIRI = extraerEntidad(consultaOriginal, "artista");
        if (!artistaIRI) return res.json({ respuesta: "No reconocí el artista." });
        query = `${PREFIX}
SELECT ?nombre ?lugar ?publico ?fecha
WHERE {
  :${artistaIRI} :participaEnEvento ?c .
  ?c a :Concierto .
  OPTIONAL { ?c :nombre          ?nombre . }
  OPTIONAL { ?c :lugar           ?lugar . }
  OPTIONAL { ?c :cantidadPublico ?publico . }
  OPTIONAL { ?c :fecha           ?fecha . }
}
ORDER BY ?nombre`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré conciertos de ${artistaIRI}.` });
        const lista = r.map((b, i) => {
          const n = b.nombre?.value || "?";
          const l = b.lugar?.value || "";
          const p = b.publico?.value ? ` — ${parseInt(b.publico.value).toLocaleString()} asistentes` : "";
          return `${i + 1}. ${n}${l ? ` en ${l}` : ""}${p}`;
        }).join("\n");
        return res.json({ respuesta: `Conciertos de ${artistaIRI}:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Artistas de un género
      // ─────────────────────────────────────────────────────────
      case "ARTISTAS_POR_GENERO": {
        const generoIRI = extraerEntidad(consultaOriginal, "genero");
        if (!generoIRI) return res.json({ respuesta: "No reconocí el género." });
        query = `${PREFIX}
SELECT DISTINCT ?nombre
WHERE {
  ?ag a :Agente ;
      :interpreta ?cancion .
  ?cancion :perteneceAGenero :${generoIRI} .
  OPTIONAL { ?ag :nombre ?nombre . }
}
ORDER BY ?nombre`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré artistas del género ${generoIRI}.` });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombre?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Artistas del género ${generoIRI}:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Artista con más hits
      // ─────────────────────────────────────────────────────────
      case "ARTISTA_MAS_HITS": {
        query = `${PREFIX}
SELECT ?nombre ?hits
WHERE {
  ?a a :Agente ;
     :numeroHits ?hits .
  OPTIONAL { ?a :nombre ?nombre . }
}
ORDER BY DESC(?hits)
LIMIT 5`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: "No encontré datos de hits." });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombre?.value || "?"} — ${b.hits.value} hits`).join("\n");
        return res.json({ respuesta: `Artistas con más hits:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Artista con más colaboraciones
      // ─────────────────────────────────────────────────────────
      case "ARTISTA_MAS_COLABORACIONES": {
        query = `${PREFIX}
SELECT ?nombre (COUNT(?otro) AS ?total)
WHERE {
  ?a a :Agente ;
     :colaboraCon ?otro .
  OPTIONAL { ?a :nombre ?nombre . }
}
GROUP BY ?a ?nombre
ORDER BY DESC(?total)
LIMIT 5`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: "No encontré datos de colaboraciones." });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombre?.value || "?"} — ${b.total.value} colaboraciones`).join("\n");
        return res.json({ respuesta: `Artistas con más colaboraciones:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // País de origen
      // ─────────────────────────────────────────────────────────
      case "PAIS_ORIGEN": {
        const artistaIRI = extraerEntidad(consultaOriginal, "artista");
        if (!artistaIRI) return res.json({ respuesta: "No reconocí el artista o grupo." });
        query = `${PREFIX}
SELECT ?nombre ?pais
WHERE {
  :${artistaIRI} :paisOrigen ?pais .
  OPTIONAL { :${artistaIRI} :nombre ?nombre . }
}`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré el país de origen de ${artistaIRI}.` });
        const b = r[0];
        const n = b.nombre?.value || artistaIRI;
        return res.json({ respuesta: `${n} es de ${b.pais.value}.` });
      }

      // ─────────────────────────────────────────────────────────
      // Colaboraciones de un artista
      // ─────────────────────────────────────────────────────────
      case "COLABORACIONES": {
        const artistaIRI = extraerEntidad(consultaOriginal, "artista");
        if (!artistaIRI) return res.json({ respuesta: "No reconocí el artista." });
        query = `${PREFIX}
SELECT ?nombreColab
WHERE {
  :${artistaIRI} :colaboraCon ?colab .
  OPTIONAL { ?colab :nombre ?nombreColab . }
}`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré colaboraciones de ${artistaIRI}.` });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombreColab?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Colaboraciones de ${artistaIRI}:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Integrantes de un grupo
      // ─────────────────────────────────────────────────────────
      case "INTEGRANTES_GRUPO": {
        const artistaIRI = extraerEntidad(consultaOriginal, "artista");
        if (!artistaIRI) return res.json({ respuesta: "No reconocí el grupo." });
        query = `${PREFIX}
SELECT ?nombreIntegrante
WHERE {
  :${artistaIRI} :tieneIntegrante ?integrante .
  OPTIONAL { ?integrante :nombre ?nombreIntegrante . }
}`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré integrantes de ${artistaIRI}.` });
        const lista = r.map((b, i) => `${i + 1}. ${b.nombreIntegrante?.value || "?"}`).join("\n");
        return res.json({ respuesta: `Integrantes de ${artistaIRI}:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Grupo más exitoso (popularidad + hits)
      // ─────────────────────────────────────────────────────────
      case "GRUPO_MAS_EXITOSO": {
        query = `${PREFIX}
SELECT ?nombre ?popularidad ?hits ?pais
WHERE {
  ?g a :GrupoMusical ;
     :popularidad ?popularidad ;
     :numeroHits  ?hits .
  OPTIONAL { ?g :nombre     ?nombre . }
  OPTIONAL { ?g :paisOrigen ?pais . }
}
ORDER BY DESC(?popularidad) DESC(?hits)
LIMIT 3`;
        const r = await ejecutarSPARQL(query);
        const lista = r.map((b, i) => {
          const n = b.nombre?.value || "?";
          const p = b.paisOrigen?.value || b.pais?.value || "";
          return `${i + 1}. ${n}${p ? ` (${p})` : ""} — popularidad: ${b.popularidad?.value}, hits: ${b.hits?.value}`;
        }).join("\n");
        return res.json({ respuesta: `Grupos más exitosos:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Productora con más artistas / música / álbumes
      // ─────────────────────────────────────────────────────────
      case "PRODUCTORA_MAS_ARTISTAS": {
        query = `${PREFIX}
SELECT ?productora (COUNT(DISTINCT ?ag) AS ?total)
WHERE {
  ?ag :perteneceAProductora ?productora .
}
GROUP BY ?productora
ORDER BY DESC(?total)
LIMIT 3`;
        const r = await ejecutarSPARQL(query);
        const lista = r.map((b, i) => {
          const p = b.productora.value.split("#").pop();
          return `${i + 1}. ${p} — ${b.total.value} artistas`;
        }).join("\n");
        return res.json({ respuesta: `Productoras con más artistas:\n${lista}` });
      }

      case "PRODUCTORA_MAS_MUSICA": {
        query = `${PREFIX}
SELECT ?productora (COUNT(DISTINCT ?cancion) AS ?total)
WHERE {
  ?ag :perteneceAProductora ?productora ;
      :interpreta ?cancion .
}
GROUP BY ?productora
ORDER BY DESC(?total)
LIMIT 3`;
        const r = await ejecutarSPARQL(query);
        const lista = r.map((b, i) => {
          const p = b.productora.value.split("#").pop();
          return `${i + 1}. ${p} — ${b.total.value} canciones`;
        }).join("\n");
        return res.json({ respuesta: `Productoras con más música:\n${lista}` });
      }

      case "PRODUCTORA_MAS_ALBUMES": {
        query = `${PREFIX}
SELECT ?productora (COUNT(DISTINCT ?album) AS ?total)
WHERE {
  ?ag :perteneceAProductora ?productora ;
      :tieneAlbum ?album .
}
GROUP BY ?productora
ORDER BY DESC(?total)
LIMIT 3`;
        const r = await ejecutarSPARQL(query);
        const lista = r.map((b, i) => {
          const p = b.productora.value.split("#").pop();
          return `${i + 1}. ${p} — ${b.total.value} álbumes`;
        }).join("\n");
        return res.json({ respuesta: `Productoras con más álbumes:\n${lista}` });
      }

      case "PRODUCTORA_DE_ARTISTA": {
        const artistaIRI = extraerEntidad(consultaOriginal, "artista");
        if (!artistaIRI) return res.json({ respuesta: "No reconocí el artista." });
        query = `${PREFIX}
SELECT ?productora
WHERE {
  :${artistaIRI} :perteneceAProductora ?productora .
}`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré la productora de ${artistaIRI}.` });
        const p = r[0].productora.value.split("#").pop();
        return res.json({ respuesta: `${artistaIRI} pertenece a la productora: ${p}` });
      }

      // ─────────────────────────────────────────────────────────
      // Premios / reconocimientos
      // ─────────────────────────────────────────────────────────
      case "PREMIOS": {
        const artistaIRI = extraerEntidad(consultaOriginal, "artista");
        let filtro = artistaIRI ? `?premio :reconoceArtista :${artistaIRI} .` : "";
        query = `${PREFIX}
SELECT ?nombrePremio ?nombreArtista ?nombreObra ?categoria
WHERE {
  ?premio a :Reconocimiento .
  ${filtro}
  OPTIONAL { ?premio :nombre         ?nombrePremio . }
  OPTIONAL { ?premio :categoria      ?categoria . }
  OPTIONAL {
    ?premio :reconoceArtista ?art .
    ?art :nombre ?nombreArtista .
  }
  OPTIONAL {
    ?premio :reconoceObra ?obra .
    ?obra :titulo ?nombreObra .
  }
}
LIMIT 10`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: "No encontré premios en la ontología." });
        const lista = r.map((b, i) => {
          const pre = b.nombrePremio?.value || "Premio";
          const art = b.nombreArtista?.value || "";
          const cat = b.categoria?.value || "";
          return `${i + 1}. ${pre}${art ? ` → ${art}` : ""}${cat ? ` (${cat})` : ""}`;
        }).join("\n");
        return res.json({ respuesta: `Reconocimientos:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Origen del Jazz (caso especial muy preguntado)
      // ─────────────────────────────────────────────────────────
      case "ORIGEN_JAZZ": {
        query = `${PREFIX}
SELECT ?origen ?epoca ?descripcion
WHERE {
  :Jazz :origen ?origen .
  OPTIONAL { :Jazz :epoca ?epoca . }
  OPTIONAL { :Jazz :descripcion ?descripcion . }
}`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: "No encontré información sobre el origen del Jazz." });
        const b = r[0];
        let resp = `El Jazz nació en ${b.origen?.value || "?"}`;
        if (b.epoca?.value) resp += `, en la ${b.epoca.value}`;
        if (b.descripcion?.value) resp += `.\n${b.descripcion.value}`;
        return res.json({ respuesta: resp + "." });
      }

      // ─────────────────────────────────────────────────────────
      // Vestimenta
      // ─────────────────────────────────────────────────────────
      case "VESTIMENTA": {
        const artistaIRI = extraerEntidad(consultaOriginal, "artista");
        const generoIRI = extraerEntidad(consultaOriginal, "genero");
        if (artistaIRI) {
          query = `${PREFIX}
SELECT ?vestimenta
WHERE { :${artistaIRI} :vestimentaPrincipal ?vestimenta . }`;
          const r = await ejecutarSPARQL(query);
          if (r.length) return res.json({ respuesta: `Vestimenta de ${artistaIRI}: ${r[0].vestimenta.value}` });
        }
        if (generoIRI) {
          query = `${PREFIX}
SELECT ?vestimenta
WHERE { :${generoIRI} :vestimentaComun ?vestimenta . }`;
          const r = await ejecutarSPARQL(query);
          if (r.length) return res.json({ respuesta: `Vestimenta típica del género ${generoIRI}: ${r[0].vestimenta.value}` });
        }
        return res.json({ respuesta: "No reconocí el artista o género para buscar vestimenta." });
      }

      // ─────────────────────────────────────────────────────────
      // Tempo de una canción
      // ─────────────────────────────────────────────────────────
      case "TEMPO_CANCION": {
        const cancionIRI = extraerEntidad(consultaOriginal, "cancion");
        if (!cancionIRI) return res.json({ respuesta: "No reconocí la canción." });
        query = `${PREFIX}
SELECT ?titulo ?tempo
WHERE {
  :${cancionIRI} :tempoBPM ?tempo .
  OPTIONAL { :${cancionIRI} :titulo ?titulo . }
}`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré el tempo de ${cancionIRI}.` });
        const b = r[0];
        return res.json({ respuesta: `"${b.titulo?.value || cancionIRI}" tiene un tempo de ${b.tempo.value} BPM.` });
      }

      // ─────────────────────────────────────────────────────────
      // Afinación de una canción
      // ─────────────────────────────────────────────────────────
      case "AFINACION_CANCION": {
        const cancionIRI = extraerEntidad(consultaOriginal, "cancion");
        if (!cancionIRI) return res.json({ respuesta: "No reconocí la canción." });
        query = `${PREFIX}
SELECT ?titulo ?afinacion
WHERE {
  :${cancionIRI} :afinacion ?afinacion .
  OPTIONAL { :${cancionIRI} :titulo ?titulo . }
}`;
        const r = await ejecutarSPARQL(query);
        if (!r.length) return res.json({ respuesta: `No encontré la afinación de ${cancionIRI}.` });
        const b = r[0];
        return res.json({ respuesta: `"${b.titulo?.value || cancionIRI}" está en afinación ${b.afinacion.value}.` });
      }

      // ─────────────────────────────────────────────────────────
      // Listar artistas
      // ─────────────────────────────────────────────────────────
      case "LISTAR_ARTISTAS": {
        query = `${PREFIX}
SELECT ?nombre ?tipo ?pais
WHERE {
  ?a a :Agente .
  OPTIONAL { ?a :nombre     ?nombre . }
  OPTIONAL { ?a :tipo       ?tipo . }
  OPTIONAL { ?a :paisOrigen ?pais . }
}
ORDER BY ?nombre`;
        const r = await ejecutarSPARQL(query);
        const lista = r.map((b, i) => {
          const n = b.nombre?.value || "?";
          const p = b.pais?.value || "";
          return `${i + 1}. ${n}${p ? ` (${p})` : ""}`;
        }).join("\n");
        return res.json({ respuesta: `Artistas en la ontología:\n${lista}` });
      }

      // ─────────────────────────────────────────────────────────
      // Listar canciones
      // ─────────────────────────────────────────────────────────
      case "LISTAR_CANCIONES": {
        query = `${PREFIX}
SELECT ?titulo ?generoNombre
WHERE {
  ?c a :Cancion .
  OPTIONAL { ?c :titulo ?titulo . }
  OPTIONAL {
    ?c :perteneceAGenero ?gen .
    ?gen :nombre ?generoNombre .
  }
}
ORDER BY ?titulo
LIMIT 50`;
        const r = await ejecutarSPARQL(query);
        const lista = r.map((b, i) => {
          const t = b.titulo?.value || "?";
          const g = b.generoNombre?.value || "";
          return `${i + 1}. ${t}${g ? ` — ${g}` : ""}`;
        }).join("\n");
        return res.json({ respuesta: `Canciones en la ontología:\n${lista}` });
      }
      case "ELEMENTOS_CULTURALES": {
        query = `${PREFIX}
      SELECT ?nombre
      WHERE {
        ?e a :ElementoCultural .
        OPTIONAL { ?e :nombre ?nombre . }
      }
      ORDER BY ?nombre`;

        const r = await ejecutarSPARQL(query);

        if (!r.length)
          return res.json({ respuesta: "No encontré elementos culturales." });

        const lista = r.map((b, i) => {
          return `${i + 1}. ${b.nombre?.value || "?"}`;
        }).join("\n");

        return res.json({
          respuesta: `Elementos culturales:\n${lista}`
        });
      }
      case "GENERO_RELACIONADO_ELEMENTO": {

        const elementoIRI = extraerEntidad(consultaOriginal, "elemento");

        if (!elementoIRI)
          return res.json({
            respuesta: "No reconocí el elemento cultural."
          });

        query = `${PREFIX}
      SELECT ?nombreGenero
      WHERE {
        ?g a :GeneroMusical ;
           :asociadoAElementoCultural :${elementoIRI} .
      
        OPTIONAL { ?g :nombre ?nombreGenero . }
      }`;

        const r = await ejecutarSPARQL(query);

        if (!r.length)
          return res.json({
            respuesta: `No encontré géneros relacionados con ${elementoIRI}.`
          });

        const lista = r.map((b, i) => {
          return `${i + 1}. ${b.nombreGenero?.value || "?"}`;
        }).join("\n");

        return res.json({
          respuesta: `Géneros relacionados con ${elementoIRI}:\n${lista}`
        });
      }
      case "ESPACIOS_CULTURALES": {

        query = `${PREFIX}
      SELECT ?nombre
      WHERE {
        ?e a :EspacioCultural .
        OPTIONAL { ?e :nombre ?nombre . }
      }
      ORDER BY ?nombre`;

        const r = await ejecutarSPARQL(query);

        if (!r.length)
          return res.json({
            respuesta: "No encontré espacios culturales."
          });

        const lista = r.map((b, i) => {
          return `${i + 1}. ${b.nombre?.value || "?"}`;
        }).join("\n");

        return res.json({
          respuesta: `Espacios culturales:\n${lista}`
        });
      }
      case "EVENTOS_EN_ESPACIO": {

        const espacioIRI = extraerEntidad(consultaOriginal, "espacio");

        if (!espacioIRI)
          return res.json({
            respuesta: "No reconocí el espacio cultural."
          });

        query = `${PREFIX}
      SELECT ?nombreEvento
      WHERE {
        ?evento :seRealizaEn :${espacioIRI} .
      
        OPTIONAL {
          ?evento :nombre ?nombreEvento .
        }
      }`;

        const r = await ejecutarSPARQL(query);

        if (!r.length)
          return res.json({
            respuesta: `No encontré eventos en ${espacioIRI}.`
          });

        const lista = r.map((b, i) => {
          return `${i + 1}. ${b.nombreEvento?.value || "?"}`;
        }).join("\n");

        return res.json({
          respuesta: `Eventos en ${espacioIRI}:\n${lista}`
        });
      }
      case "ARTISTAS_EN_EVENTO": {

        const texto = consultaOriginal
          .toLowerCase()
          .replace("artistas en", "")
          .replace("quienes participaron en", "")
          .trim();

        query = `${PREFIX}
      SELECT ?nombreArtista
      WHERE {
        ?evento :nombre ?nombreEvento .
      
        FILTER(CONTAINS(LCASE(STR(?nombreEvento)), "${texto.toLowerCase()}"))
      
        ?artista :participaEnEvento ?evento .
      
        OPTIONAL {
          ?artista :nombre ?nombreArtista .
        }
      }`;

        const r = await ejecutarSPARQL(query);

        if (!r.length)
          return res.json({
            respuesta: "No encontré artistas relacionados con ese evento."
          });

        const lista = r.map((b, i) => {
          return `${i + 1}. ${b.nombreArtista?.value || "?"}`;
        }).join("\n");

        return res.json({
          respuesta: `Artistas encontrados:\n${lista}`
        });
      }
      case "DURACION": {

        const texto = consultaOriginal.toLowerCase();

        query = `${PREFIX}
      SELECT ?nombre ?duracion
      WHERE {
        {
          ?x a :Cancion .
        }
        UNION
        {
          ?x a :Concierto .
        }
      
        OPTIONAL { ?x :nombre ?nombre . }
        OPTIONAL { ?x :titulo ?nombre . }
      
        ?x :duracion ?duracion .
      
        FILTER(CONTAINS(LCASE(STR(?nombre)), "${texto}"))
      }`;

        const r = await ejecutarSPARQL(query);

        if (!r.length)
          return res.json({
            respuesta: "No encontré duración registrada."
          });

        const b = r[0];

        return res.json({
          respuesta: `${b.nombre?.value || "Elemento"} dura ${b.duracion.value}.`
        });
      }
      case "INFO_GENERAL": {

        const termino = consultaOriginal
          .toLowerCase()
          .replace("que sabes de", "")
          .replace("hablame de", "")
          .replace("informacion de", "")
          .replace("informacion sobre", "")
          .trim();

        query = `${PREFIX}
      SELECT ?s ?p ?o
      WHERE {
        ?s ?p ?o .
      
        FILTER(
          CONTAINS(LCASE(STR(?s)), "${termino}") ||
          CONTAINS(LCASE(STR(?o)), "${termino}")
        )
      }
      LIMIT 25`;

        const r = await ejecutarSPARQL(query);

        if (!r.length)
          return res.json({
            respuesta: `No encontré información sobre ${termino}.`
          });

        const lista = r.map((b) => {
          const s = b.s.value.split("#").pop();
          const p = b.p.value.split("#").pop();
          const o = b.o.value.includes("#")
            ? b.o.value.split("#").pop()
            : b.o.value;

          return `${s} → ${p}: ${o}`;
        }).join("\n");

        return res.json({
          respuesta: `Información encontrada:\n${lista}`
        });
      }
      default: {

        const termino = consultaOriginal
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[?¿]/g, "")
          .trim();

        query = `${PREFIX}
      SELECT DISTINCT ?s ?p ?o
      WHERE {
        ?s ?p ?o .
      
        FILTER(
          CONTAINS(LCASE(STR(?s)), "${termino}") ||
          CONTAINS(LCASE(STR(?p)), "${termino}") ||
          CONTAINS(LCASE(STR(?o)), "${termino}")
        )
      }
      LIMIT 30`;

        const r = await ejecutarSPARQL(query);

        if (!r.length) {
          return res.json({
            respuesta:
              `No encontré resultados para "${consultaOriginal}".`

          });
        }

        const lista = r.map((b) => {

          const s = b.s.value.includes("#")
            ? b.s.value.split("#").pop()
            : b.s.value;

          const p = b.p.value.includes("#")
            ? b.p.value.split("#").pop()
            : b.p.value;

          const o = b.o.value.includes("#")
            ? b.o.value.split("#").pop()
            : b.o.value;

          return `${s} → ${p}: ${o}`;

        }).join("\n");

        return res.json({
          respuesta: `Resultados encontrados:\n${lista}`
        });
      }

    }

  } catch (error) {
    console.error("Error:", error.message);
    res.status(500).json({ respuesta: `Error al consultar la ontología: ${error.message}` });
  }
});

// ═══════════════════════════════════════════════════════════════
// INICIAR
// ═══════════════════════════════════════════════════════════════
app.listen(PORT, () => {
  console.log(`
═══════════════════════════════════════════
  BUSCADOR SEMÁNTICO MUSICAL
  http://localhost:${PORT}
  Fuseki: ${FUSEKI_URL}

  
`);
});
