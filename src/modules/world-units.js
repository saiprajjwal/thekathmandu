export const METRES_PER_UNIT=12;
export const ORIGIN=Object.freeze({lat:27.70426,lon:85.30617,yOffset:1.9});
export const metresToUnits=metres=>metres/METRES_PER_UNIT;
export const unitsToMetres=units=>units*METRES_PER_UNIT;
export function geographicToRenderer(lat,lon,heightMetres=0){return {x:(lon-ORIGIN.lon)*98560/METRES_PER_UNIT,y:metresToUnits(heightMetres),z:-((lat-ORIGIN.lat)*110900/METRES_PER_UNIT+ORIGIN.yOffset)};}
