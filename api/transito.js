// /api/transito.js - Tránsito real derivado de obras en calzada
// Lee la misma fuente real de Aguas Cordobesas, sin datos de ejemplo
export default async function handler(req, res) {
  const ARCGIS_URL = "https://arcgis.aguascordobesas.com.ar/arcgis/rest/services/rmt_ctrl/GESTION_CORTES_WKID102100/MapServer/0/query?f=json&where=1=1&outFields=*&returnGeometry=false&resultRecordCount=100&orderByFields=Fecha_Inicio_Prevista%20DESC";

  try {
    const response = await fetch(ARCGIS_URL, {
      headers: {
        'User-Agent': 'OnDeVoy-Cordoba/1.0',
        'Referer': 'https://www.aguascordobesas.com.ar/'
      }
    });

    if (!response.ok) throw new Error(`ArcGIS error ${response.status}`);

    const data = await response.json();
    const features = data.features || [];

    // Los 4 filtros que vos pediste, mi rey
    const FILTROS = [
      "corte de calzada",
      "corte de transito",
      "corte de tránsito",
      "rotura en calzada",
      "asfalto",
      "obra en avenida"
    ];

    // Ciudades de la provincia que NO son Capital, para dejar solo Capital
    const EXCLUIR = [
      "carlos paz", "rio cuarto", "río cuarto", "villa maria",
      "villa maría", "san francisco", "alta gracia", "jesus maria",
      "jesús maría", "cosquin", "cosquín", "la calera",
      "malagueño", "unquillo", "mendiolaza", "villa allende"
    ];

    const filtrados = features.filter(f => {
      const a = f.attributes || {};
      const texto = JSON.stringify(a).toLowerCase();

      const tieneFiltro = FILTROS.some(filtro => texto.includes(filtro));
      if (!tieneFiltro) return false;

      const esOtraCiudad = EXCLUIR.some(c => texto.includes(c));
      if (esOtraCiudad) return false;

      // Si es solo vereda o solo baja presión, sin calzada, se descarta
      const esSoloVereda = texto.includes("vereda") && !texto.includes("calzada");
      if (esSoloVereda) return false;

      return true;
    });

    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=60');
    res.setHeader('Access-Control-Allow-Origin', '*');

    return res.status(200).json({
      actualizado: new Date().toISOString(),
      fuente: "Obras en calzada - Córdoba Capital",
      total: filtrados.length,
      features: filtrados
    });

  } catch (error) {
    return res.status(500).json({
      error: "No se pudo obtener tránsito",
      detail: error.message
    });
  }
}
