import express from "express";
import fetch from "node-fetch";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 3000;

// ⚠️ CAMBIA aquí si tu dataset tiene otro nombre
const FUSEKI_URL = "http://localhost:3030/OntologiaMusica/query";

// Prefix de tu ontología
const PREFIX = `
PREFIX : <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>

`;

// 🔠 Normalizador
const normalizar = (txt) => {
  return txt.split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join('');
};

// ===============================
// RUTA PRINCIPAL
// ===============================
app.get("/", (req, res) => {
  res.send("Servidor semántico funcionando 🚀");
});


// ===============================
// BUSCADOR SEMÁNTICO
// ===============================
// Se cambia app.get por app.post para coincidir con el fetch del frontend
app.post("/buscar", async (req, res) => {

  // Se extraen los datos desde req.body en lugar de req.query
  const { tipo, valor } = req.body;

  let query = "";
  
  switch (tipo) {

    // =========================================
    // Álbumes por género
    // =========================================
    case "albumPorGenero":

      query = `
      ${PREFIX}

      SELECT ?album
      WHERE {
        ?album a :Album .
        ?album :perteneceAGenero :${normalizar(valor)} .
      }
      `;

      break;


    // =========================================
    // Álbum más premiado
    // =========================================
    case "albumMasPremiado":

      query = `
      ${PREFIX}

      SELECT ?album (COUNT(?premio) AS ?cantidadPremios)
      WHERE {

        ?album a :Album .

        OPTIONAL {
          ?premio :reconoceObra ?album .
        }

      }

      GROUP BY ?album
      ORDER BY DESC(?cantidadPremios)
      LIMIT 1
      `;

      break;


    // =========================================
    // Origen de género musical
    // =========================================
    case "origenGenero":

      query = `
      ${PREFIX}

      SELECT ?origen
      WHERE {

        :${normalizar(valor)} :origen ?origen .

      }
      `;

      break;


    // =========================================
    // Canciones por género
    // =========================================
    case "cancionesPorGenero":

      query = `
      ${PREFIX}

      SELECT ?cancion
      WHERE {

        ?cancion a :Cancion ;
                  :perteneceAGenero :${normalizar(valor)} .

      }
      `;

      break;


    // =========================================
    // Álbumes de un artista
    // =========================================
    case "albumesDeArtista":

      query = `
      ${PREFIX}

      SELECT ?album
      WHERE {

        ?album a :Album ;
               :agenteAlbum "${valor}" .

      }
      `;

      break;


    // =========================================
    // Reconocimientos de un álbum
    // =========================================
    case "premiosAlbum":

      query = `
      ${PREFIX}

      SELECT ?premio
      WHERE {

        ?premio a :Reconocimiento ;
                 :reconoceObra :${normalizar(valor)} .

      }
      `;

      break;

      // =========================================
    // Canciones de un artista
    // =========================================
    case "cancionesDeArtista":

      query = `
      ${PREFIX}

      SELECT ?cancion
      WHERE {
        :${normalizar(valor)} :interpreta ?cancion .
      }
      `;

      break;

    // =========================================
    // Consulta inválida
    // =========================================
    default:
      return res.status(400).json({
        error: "Tipo de búsqueda no válido"
      });

  }

  try {

    console.log("Consulta SPARQL:");
    console.log(query);

    const url = FUSEKI_URL + "?query=" + encodeURIComponent(query);

    const response = await fetch(url, {
      headers: {
        "Accept": "application/sparql-results+json"
      }
    });

    const data = await response.json();

    res.json(data.results.bindings);

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: error.message
    });

  }

});


// ===============================
// INICIAR SERVIDOR
// ===============================
app.listen(PORT, () => {

  console.log(`🚀 Servidor ejecutándose en:
http://localhost:${PORT}`);

});