// The Earth-orbit catalogue's pure parts (`@johnmorrisdotca/chikyu-earth/catalogue`): the class of an orbit from its elements, the kind of an object, a colour and a legend for each, the fleets, the packed file a refresh script
// writes and a page reads (up to 200,000 records, six-digit catalogue numbers held), and the country of each owner code. No elements are here: they come from a source you choose, through the data door (`packedElementsFrom`). No DOM, no dependency.
export { OBJECT_KINDS, KIND_LABELS, KIND_COLOURS, CLASS_COLOURS, CLASS_LABELS, ORBIT_CLASSES, legend, readKind, type LegendEntry, type ObjectKind, type OrbitClass } from "./kinds.ts";
export { CLASS_LIMITS, GEO_ALTITUDE_KM, classOfElements, orbitClass, orbitShape, type OrbitShape } from "./orbit.ts";
export { FLEETS, countFleets, fleetOf, type Fleet } from "./fleets.ts";
export { MAX_PACKED, MAX_PACKED_BYTES, PackError, gzipBytes, packCatalogue, unpackAny, unpackCatalogue, type CatalogueRecord, type PackedCatalogue, type RadarSize, type TaggedCatalogueRecord } from "./pack.ts";
export { TAGS, type CatalogueTag } from "./tags.ts";
export { findCatalogueTags } from "./tag-search.ts";
export { readCatalogueRecords, type CatalogueRead } from "./omm.ts";
export { OWNER_COUNTRIES, ownerCountry } from "../satellites/owners.ts";
