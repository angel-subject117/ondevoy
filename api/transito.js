// /api/transito.js - V2 más abierto, sin frases exactas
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

    // FILTRO NUEVO - por palabras sueltas, no por frases exactas
    const PALABRAS = ["calzada", "asfalto", "pavimento", "avenida", "av.", "corte", "rotura", "bache", "zanja"];

    const EXCLUIR = [
      "carlos paz", "rio cuarto", "río cuarto", "villa maria",
      "villa maría", "san francisco", "alta gracia", "jesus maria",
      "jesús maría", "cosquin", "cosquín", "la calera",
      "malagueño", "unquillo", "mendiolaza", "villa allende"
    ];

    const filtrados = features.filter(f => {
      const a = f.attributes || {};
      const texto = JSON.stringify(a).toLowerCase();
      const tiene = PALABRAS.some(p => texto.includes(p));
      if (!tiene) return false;
      const esOtra = EXCLUIR.some(c => texto.includes(c));
      if (esOtra) return false;
      return true;
    });

    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=60');
    res.setHeader('Access-Control-Allow-Origin', '*');

    return res.status(200).json({
      actualizado: new Date().toISOString(),
      total_original: features.length,
      total: filtrados.length,
      // Para debug: te muestro 2 ejemplos reales de lo que viene
      muestra: features.slice(0, 2).map(f => f.attributes),
      features: filtrados
    });

  } catch (error) {
    return res.status(500).json({ error: "No se pudo obtener tránsito", detail: error.message });
  }
}
