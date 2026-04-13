# OntoCancion2.0

## Resumen
- Archivo base: `Ontologia/OntoCancion2.0.rdf`
- Dominio: musica del continente americano
- Enfoque: artistas, grupos, canciones, albumes, generos, eventos, elementos culturales, productoras y reconocimientos

## Jerarquia de clases
- `Musica`: clase raiz
- `Agente`: entidad musical activa
- `Artista`: subclase de `Agente`
- `GrupoMusical`: subclase de `Agente`
- `ObraMusical`: obra musical abstracta
- `Cancion`: subclase de `Musica` y `ObraMusical`
- `Album`: subclase de `Cancion`
- `Single`: subclase de `Cancion`
- `Sencillo`: subclase de `Single`
- `LargaDuracion`: subclase de `Album`
- `ReproduccionExtendida`: subclase de `Album`
- `Grabacion`: subclase de `ObraMusical`
- `PlayList`: subclase de `ObraMusical`
- `ElementoCultural`: vestimenta, danza, coreografia y origen cultural
- `EspacioMusical`: estadio, teatro, arena, auditorio
- `EventoMusical`: clase general de eventos
- `Evento`: subclase de `EventoMusical`
- `Concierto`: subclase de `Evento`
- `Festival`: subclase de `Evento`
- `Ensayo`: subclase de `Evento`
- `GiraMusical`: subclase de `Evento`
- `GeneroMusical`: genero musical
- `Subgenero`: subclase de `GeneroMusical`
- `Organizacion`: organizacion musical
- `PlataformasStreaming`: subclase de `Organizacion`
- `Productora`: subclase de `Organizacion`
- `SelloDiscografico`: subclase de `Organizacion`
- `ProduccionMusical`: clase general de produccion
- `Produccion`: subclase de `ProduccionMusical`
- `Distribucion`: subclase de `ProduccionMusical`
- `MezclaMusical`: subclase de `ProduccionMusical`
- `Reconocimiento`: premios y distinciones

## Slots por clase

### Musica
- No tiene slots exclusivos. Funciona como raiz semantica.

### Agente
- `nombre`
- `sexo`
- `edad`
- `paisOrigen`
- `popularidad`
- `numeroHits`
- `vestimentaPrincipal`

### Artista
- Hereda los de `Agente`
- `rolArtista`

### GrupoMusical
- Hereda los de `Agente`
- `tipo`
- `cantidadMiembros`
- `fechaFundacion`
- `fechaFundacionGrupo`

### ObraMusical
- No tiene slots exclusivos; agrupa obras musicales

### Cancion
- `titulo`
- `tipoCancion`
- `duracion`
- `duracionCancion`
- `fecha`
- `tipoLanzamiento`
- `plataforma`
- `colaboracion`
- `afinacion`
- `tempoBPM`

### Album
- Hereda los de `Cancion`
- `agente`
- `agenteAlbum`
- `anioLanzamiento`
- `numeroCanciones`
- `duracionAlbum`
- `producidoPor`
- `producidoPorTexto`

### Single / Sencillo
- Heredan los de `Cancion`

### ElementoCultural
- `nombre`
- `coreografia`
- `danza`
- `origenGeografico`
- `vestimentaFolclorica`

### EspacioMusical
- `nombre`
- `tipo`
- `pais`
- `ciudad`
- `capacidad`

### EventoMusical
- `nombre`
- `duracion`
- `duracionEvento`
- `lugar`
- `cantidadDeArtistas`
- `cantidadPublico`
- `gira`
- `listaDeCanciones`

### Concierto
- Hereda los slots de `EventoMusical`

### Festival
- Hereda los slots de `EventoMusical`

### GiraMusical
- Hereda los slots de `EventoMusical`

### GeneroMusical
- `nombre`
- `origen`
- `ritmo`
- `ritmoDescripcion`
- `descripcion`
- `epoca`
- `vestimentaComun`

### Organizacion
- `nombre`
- `tipo`
- `descripcion`
- `pais`
- `anioFundacion`

### Productora
- Hereda los slots de `Organizacion`

### SelloDiscografico
- Hereda los slots de `Organizacion`

### PlataformasStreaming
- Hereda los slots de `Organizacion`

### Reconocimiento
- `nombre`
- `resultado`
- `nivel`
- `fecha`
- `obraRelacionada`
- `categoria`
- `artistaRelacionado`

## Relaciones de objeto
- `interpreta (Agente -> Cancion)`: artista o grupo interpreta una cancion
- `crea (Artista -> Cancion)`: artista compositor crea una cancion
- `escritaPor (Cancion -> Agente)`: autor o agrupacion responsable de la composicion
- `contieneCancion (Album -> Cancion)`: cancion incluida en un album
- `tieneAlbum (Agente -> Album)`: albumes asociados a un artista o grupo
- `perteneceAGenero (Cancion -> GeneroMusical)`: genero o subgenero de una cancion
- `participaEnEvento (Agente -> EventoMusical)`: participacion de artista o grupo en evento
- `seRealizaEn (EventoMusical -> EspacioMusical)`: lugar fisico del evento
- `producidoPorOrganizacion (Album -> Organizacion)`: organizacion o productora asociada al album
- `reconoceObra (Reconocimiento -> ObraMusical)`: obra premiada
- `reconoceArtista (Reconocimiento -> Agente)`: artista o grupo premiado
- `colaboraCon (Agente -> Agente)`: colaboraciones entre artistas o grupos
- `perteneceAProductora (Agente -> Productora)`: afiliacion de artistas o grupos a una productora
- `perteneceAGrupo (Artista -> GrupoMusical)`: membresia de artista en grupo
- `tieneIntegrante (GrupoMusical -> Artista)`: integrantes de un grupo
- `formaParteDeGira (Concierto -> GiraMusical)`: concierto perteneciente a una gira
- `tieneCancionEnSetlist (Concierto -> Cancion)`: canciones interpretadas en un concierto
- `usaElementoCultural (Agente -> ElementoCultural)`: vestimenta o recurso cultural usado por un agente
- `asociadoAElementoCultural (GeneroMusical -> ElementoCultural)`: relacion entre un genero y un elemento cultural
- `influenciadoPorGenero (GeneroMusical -> GeneroMusical)`: influencia entre generos

## Slots analiticos agregados para consultas complejas
- `popularidad`: ranking comparativo de exito artistico o grupal
- `numeroHits`: numero de hits asignado a un artista o grupo
- `cantidadPublico`: asistencia a conciertos, festivales o giras
- `vestimentaComun`: vestimenta comun de un genero
- `vestimentaPrincipal`: vestimenta principal de un artista o grupo
- `afinacion`: afinacion usada por una cancion
- `tempoBPM`: tempo de una cancion en BPM
- `anioLanzamiento`: anio de lanzamiento de albumes

## Ejemplos de instancias relevantes
- Generos: `Jazz`, `RockAndRoll`, `RockLatino`, `RockProgresivo`, `HeavyMetal`, `FolkloreAndino`, `Reggaeton`
- Artistas: `Shakira`, `CarlosVives`, `Juanes`, `KarolG`, `ChuckBerry`, `GustavoCerati`, `CharlyGarcia`, `ArturoMarquez`
- Grupos: `SodaStereo`, `LosKjarkas`, `SeruGiran`, `Metallica`, `OrquestaSinfonicaLatinoamericana`, `ImagineDragons`
- Albumes: `ChuckBerryGold`, `MasterOfPuppetsAlbum`, `PeperinaAlbum`, `OralFixationVol2`, `CancionAnimal`
- Conciertos: `ConciertoShakiraMetLife`, `ConciertoSodaMonumental`, `ConciertoSinfonicoColon`
- Elementos culturales: `Diablada`, `Caporales`, `Tango`

## Observaciones
- Las consultas de ranking, conteo o maximo se responden mejor con `SPARQL`
- Las consultas de pertenencia, filtros y exploracion semantica funcionan bien en `DL Query`
