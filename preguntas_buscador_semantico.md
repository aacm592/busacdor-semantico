# Preguntas que responde el buscador semantico OntoMusic

Este archivo resume las consultas en lenguaje natural que el buscador puede interpretar sobre `OntoCancion2.0.rdf`. No usa base de datos adicional: las respuestas salen de Apache Fuseki mediante consultas SPARQL generadas desde el texto del usuario.

## Busqueda libre y perfil de recursos
- Que sabes de Soda Stereo
- Hablame de Shakira
- Dame informacion de Jazz
- Que datos tienes de Teatro Colon
- Resume Cancion Animal
- Quien es Gustavo Cerati
- Que es Rock Latino

## Listados generales
- Muestrame todas las canciones
- Listar artistas y grupos
- Que albumes hay registrados
- Cuales generos musicales existen
- Mostrar eventos y conciertos
- Que recintos musicales hay
- Listar premios y reconocimientos
- Que productoras existen

## Canciones
- Que canciones canta Shakira
- Que temas interpreta Soda Stereo
- Canciones de Metallica
- Canciones asociadas a Gustavo Cerati
- Quien canta Hips Don't Lie
- Quien interpreta Smells Like Teen Spirit
- Quien compuso De Musica Ligera
- Quien escribio Waka Waka
- Que genero tiene Smells Like Teen Spirit
- Cual es la duracion de Blinding Lights
- Cual es el tempo de Battery
- Que afinacion tiene Master of Puppets

## Albumes
- Cuales son los albumes de Bad Bunny
- Que discos tiene Taylor Swift
- Discografia de Soda Stereo
- Que canciones hay en el album Cancion Animal
- Que temas incluye Nevermind
- Que productora produjo Cancion Animal
- Quien produjo Un Verano Sin Ti
- Que genero tiene Master of Puppets
- Albumes lanzados en 1986
- Albumes de Rock Latino

## Generos musicales
- Canciones del genero Pop
- Canciones de Grunge
- Que artistas pertenecen al genero Salsa
- Que bandas son de Rock Latino
- Albumes del genero Reggaeton
- Cual es el origen del Jazz
- En que epoca surgio el Rock and Roll
- Como es la vestimenta del genero Jazz
- Que elementos culturales se asocian al Folklore Andino
- Que generos influyen en Rock Progresivo

## Artistas y grupos
- De donde es Shakira
- Cual es el pais de origen de Nirvana
- Que generos interpreta Juanes
- En que eventos participa Shakira
- Donde canto Soda Stereo
- Que productora representa a Shakira
- Con quien colabora Karol G
- Quienes son los integrantes de Seru Giran
- Que premios tiene Nirvana
- Que vestimenta usa Metallica
- Que artista tiene mas hits
- Cual es el grupo mas popular
- Quien tiene mas colaboraciones

## Eventos, conciertos y giras
- Cual fue el concierto con mas publico
- Evento con mayor audiencia
- Donde fue Shakira en MetLife
- En que lugar se realizo Vive Latino
- Que artistas participaron en Vive Latino
- Que canciones tocaron en Shakira en MetLife
- Cual es el setlist de Concierto Sinfonico en el Colon
- A que gira pertenece Shakira en MetLife
- Que eventos hubo en Teatro Colon
- Conciertos en MetLife Stadium
- Cuanto duro Vive Latino
- Eventos con publico mayor a 50000

## Espacios musicales
- Donde queda Teatro Colon
- Cual es la capacidad de Foro Sol
- Que ciudad tiene MetLife Stadium
- Que eventos se realizaron en Auditorio Nacional
- Que espacios tienen capacidad mayor a 50000
- Recintos con capacidad menor a 10000

## Productoras y organizaciones
- Que artistas representa Epic Records
- Que albumes estan asociados a Rimas Entertainment
- Que canciones tiene una productora
- Productora con mas artistas
- Productora con mas albumes
- Productora con mas canciones
- A que productora pertenece Bad Bunny

## Reconocimientos
- Que premios tiene Nirvana
- Premios de Chuck Berry
- Reconocimientos de Blinding Lights
- Que premio gano Bolero Falaz
- Listar premios
- Premios por una cancion o album

## Consultas comparativas y numericas
- Canciones con tempo mayor a 180 BPM
- Canciones con duracion menor a 200
- Albumes con duracion mayor a 3000
- Eventos con publico mayor a 75000
- Espacios con capacidad mayor a 50000
- Artistas con mas de 20 hits
- Artistas con popularidad mayor a 95

## Busqueda por texto aproximado
El buscador tambien intenta encontrar entidades aunque la pregunta tenga pequeñas variaciones o errores, por ejemplo:
- Quiero info de Soda
- canciones que canta shakira
- generos de nirvana
- datos del teatro colon
- albumes bad bunny
- concierto mas publico

## Nota de alcance
El buscador puede deducir muchas preguntas mientras usen entidades existentes en la ontologia. Si una pregunta menciona un artista, cancion, genero, album, evento o recinto que no esta cargado en `OntoCancion2.0.rdf`, el sistema no inventa datos: devuelve resultados relacionados o indica que no encontro coincidencias.
