// /api/transito.js - Tránsito limpio desde Aguas Cordobesas
export default async function handler(req, res) {
  const ARCGIS_URL = "https://arcgis.aguascordobesas.com.ar/arcgis/rest/services/rmt_ctrl/GESTION_CORTES_WKID102100/MapServer/0/query?f=json&where=1=1&outFields=*&returnGeometry=false&resultRecordCount=100&orderByFields=Fecha_Inicio_Prevista%20DESC";
  try {
    const response = await fetch(ARCGIS_URL, {
      headers: { 'User-Agent': 'OnDeVoy-Cordoba/1.0', 'Referer': 'https://www.aguascordobesas.com.ar/' }
    });
    if (!response.ok) throw new Error(`ArcGIS error ${response.status}`);
    const data = await response.json();
    const features = data.features || [];
    const limpios = [];
    for (let i = 0; i < features.length; i++) {
      const a = features[i].attributes || {};
      const calle = (a.x_field_02 || "").toString();
      const numero = (a.x_field_03 || "").toString();
      const barrios = (a.Barrios_Afectados || "").toString();
      const afectacion = (a.afectacion || "").toString();
      const causante = (a.causante || "").toString();
      const subcausante = (a.subcausante || "").toString();
      const texto = (calle + " " + barrios + " " + causante + " " + subcausante).toLowerCase();
      const esAvenida = calle.toUpperCase().includes("AV.") || calle.toUpperCase().includes("AVENIDA") || calle.toUpperCase().includes("BV.") || calle.toUpperCase().includes("BLVD");
      if (!esAvenida) continue;
      const esSoloVereda = texto.includes("vereda") && !texto.includes("calzada");
      if (esSoloVereda) continue;
      limpios.push({
        calle: calle,
        numero: numero,
        barrios: barrios,
        inicio: a.Fecha_Inicio_Prevista || a.Fecha_Inicio_Real || null,
        fin: a.Fecha_Fin_Prevista || null,
        duracion: a.Duracion_Prevista || null,
        estado: a.Estado_Corte || "",
        afectacion: afectacion,
        causante: causante,
        subcausante: subcausante
      });
    }
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=60');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).json({ actualizado: new Date().toISOString(), total_original: features.length, total: limpios.length, eventos: limpios });
  } catch (error) {
    return res.status(500).json({ error: "No se pudo obtener tránsito", detail: error.message });
  }
}
