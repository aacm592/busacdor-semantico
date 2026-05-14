import express from "express";
import cors from "cors";
import fetch from "node-fetch";

const app = express();

app.use(cors());

const PORT = 3000;

const FUSEKI_URL =
  "http://localhost:3030/OntologiaMusica/query";

app.get("/buscar", async (req, res) => {

  const consultaOriginal =
    req.query.consulta || "";

  const consulta =
    consultaOriginal.toLowerCase().trim();

  let query = "";

  // ==================================================
  // CANCIONES DE UN ARTISTA
  // ==================================================

  if (
    consulta.includes("canciones de") ||
    consulta.includes("que canciones interpreta") ||
    consulta.includes("temas de")
  ) {

    let artista = consulta;

    artista = artista
      .replace("canciones de", "")
      .replace("que canciones interpreta", "")
      .replace("temas de", "")
      .trim();

    query = `
PREFIX : <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>

SELECT ?cancion
WHERE {

  ?artista :interpreta ?cancion .

  FILTER(
    CONTAINS(
      LCASE(STR(?artista)),
      "${artista.toLowerCase()}"
    )
  )
}
`;
  }

  // ==================================================
  // ALBUMES DE ARTISTA
  // ==================================================

  else if (
    consulta.includes("albumes de") ||
    consulta.includes("álbumes de")
  ) {

    let artista = consulta;

    artista = artista
      .replace("albumes de", "")
      .replace("álbumes de", "")
      .trim();

    query = `
PREFIX : <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>

SELECT ?album
WHERE {

  ?artista :tieneAlbum ?album .

  FILTER(
    CONTAINS(
      LCASE(STR(?artista)),
      "${artista.toLowerCase()}"
    )
  )
}
`;
  }

  // ==================================================
  // GENEROS DE ARTISTA
  // ==================================================

  else if (
    consulta.includes("generos de") ||
    consulta.includes("géneros de") ||
    consulta.includes("que genero canta")
  ) {

    let artista = consulta;

    artista = artista
      .replace("generos de", "")
      .replace("géneros de", "")
      .replace("que genero canta", "")
      .trim();

    query = `
PREFIX : <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>

SELECT DISTINCT ?genero
WHERE {

  ?artista :interpreta ?cancion .

  ?cancion :perteneceAGenero ?genero .

  FILTER(
    CONTAINS(
      LCASE(STR(?artista)),
      "${artista.toLowerCase()}"
    )
  )
}
`;
  }

  // ==================================================
  // AUTOR DE CANCION
  // ==================================================

  else if (
    consulta.includes("autor de") ||
    consulta.includes("quien escribio") ||
    consulta.includes("compositor de")
  ) {

    let cancion = consulta;

    cancion = cancion
      .replace("autor de", "")
      .replace("quien escribio", "")
      .replace("compositor de", "")
      .trim();

    query = `
PREFIX : <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>

SELECT ?autor
WHERE {

  ?cancion :escritaPor ?autor .

  FILTER(
    CONTAINS(
      LCASE(STR(?cancion)),
      "${cancion.toLowerCase()}"
    )
  )
}
`;
  }

  // ==================================================
  // ORIGEN DEL JAZZ
  // ==================================================

  else if (
    consulta.includes("origen del jazz")
  ) {

    query = `
PREFIX : <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>

SELECT ?origen
WHERE {

  :Jazz :origen ?origen .
}
`;
  }

  // ==================================================
  // CONCIERTO CON MAS PUBLICO
  // ==================================================

  else if (
    consulta.includes("concierto con mas publico") ||
    consulta.includes("concierto más publico")
  ) {

    query = `
PREFIX : <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>

SELECT ?concierto ?publico
WHERE {

  ?concierto a :Concierto ;
              :cantidadPublico ?publico .
}
ORDER BY DESC(?publico)
LIMIT 1
`;
  }

  // ==================================================
  // PRODUCTORA CON MAS ARTISTAS
  // ==================================================

  else if (
    consulta.includes("productora con mas artistas")
  ) {

    query = `
PREFIX : <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>

SELECT ?productora (COUNT(?agente) AS ?totalArtistas)
WHERE {

  ?agente :perteneceAProductora ?productora .
}
GROUP BY ?productora
ORDER BY DESC(?totalArtistas)
LIMIT 1
`;
  }

  // ==================================================
  // ARTISTA CON MAS HITS
  // ==================================================

  else if (
    consulta.includes("artista con mas hits")
  ) {

    query = `
PREFIX : <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>

SELECT ?artista ?hits
WHERE {

  ?artista a :Artista ;
            :numeroHits ?hits .
}
ORDER BY DESC(?hits)
LIMIT 1
`;
  }

  // ==================================================
  // BUSQUEDA GENERAL
  // ==================================================

  else {

    query = `
PREFIX : <http://www.semanticweb.org/sarai/ontologies/2026/3/musica#>

SELECT ?s ?p ?o
WHERE {

  ?s ?p ?o .

  FILTER(
    CONTAINS(
      LCASE(STR(?s)),
      "${consulta}"
    )
    ||
    CONTAINS(
      LCASE(STR(?o)),
      "${consulta}"
    )
  )
}
LIMIT 20
`;
  }

  try {

    console.log("\n====================");
    console.log("CONSULTA:");
    console.log(consultaOriginal);

    console.log("\nSPARQL:");
    console.log(query);

    const response = await fetch(FUSEKI_URL, {

      method: "POST",

      headers: {
        "Content-Type": "application/sparql-query",
        "Accept": "application/sparql-results+json"
      },

      body: query
    });

    const data = await response.json();

    res.json(data.results.bindings);

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "Error consultando Fuseki"
    });
  }
});

app.listen(PORT, () => {

  console.log(
    `Servidor ejecutándose en http://localhost:${PORT}`
  );
});