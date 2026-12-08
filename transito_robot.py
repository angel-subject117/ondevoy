import json

# 1. Lee el archivo real de Aguas que ya tenés
with open('api/aguas.json', 'r', encoding='utf-8') as f:
    datos = json.load(f)

# 2. Los 4 filtros que vos pediste, mi rey
FILTROS = [
    "corte de calzada",
    "corte de transito",
    "corte de tránsito",
    "rotura en calzada",
    "asfalto",
    "obra en avenida",
    "obra en av.",
    "obra en calle"
]

# 3. Ciudades que NO son Capital y hay que sacar, papito
EXCLUIR = [
    "villa carlos paz", "río cuarto", "rio cuarto", "villa maría",
    "san francisco", "alta gracia", "jesús maría", "jesus maria",
    "cosquín", "cosquin", "la calera", "río primero", "rio primero",
    "villa del rosario", "malagueño", "unquillo", "mendiolaza"
]

eventos_transito = []

# La lista puede venir como datos["eventos"] o datos["cortes"]
lista = datos.get("eventos", datos.get("cortes", datos))

for e in lista:
    texto = f"{e.get('motivo','')} {e.get('detalle','')} {e.get('tipo','')} {e.get('calle','')} {e.get('descripcion','')}".lower()
    ciudad = f"{e.get('ciudad','')} {e.get('localidad','')} {e.get('zona','')}".lower()

    # FILTRO 1: Tiene que tener uno de los 4 filtros
    tiene_filtro = any(f in texto for f in FILTROS)

    # FILTRO 2: Solo Capital - si dice otra ciudad de la provincia, se descarta
    es_otra_ciudad = any(c in ciudad or c in texto for c in EXCLUIR)

    # FILTRO 3: Si dice "vereda" o "baja presion" sola, sin calzada, se descarta
    es_solo_vereda = "vereda" in texto and "calzada" not in texto
    es_solo_baja_presion = "baja presion" in texto or "baja presión" in texto
    if es_solo_baja_presion and not tiene_filtro:
        es_solo_vereda = True

    if tiene_filtro and not es_otra_ciudad and not es_solo_vereda:
        eventos_transito.append({
            "calle": e.get("calle", ""),
            "motivo": "Obras en calzada - posible afectación al tránsito",
            "detalle_original": e.get("motivo", "") + " " + e.get("detalle", ""),
            "desde": e.get("desde", ""),
            "hasta": e.get("hasta", ""),
            "zona": "Córdoba Capital"
        })

# 4. Guarda el transito.json
salida = {
    "actualizado": datos.get("actualizado", ""),
    "fuente": "Derivado de obras en calzada - Córdoba Capital",
    "eventos": eventos_transito
}

with open('api/transito.json', 'w', encoding='utf-8') as f:
    json.dump(salida, f, ensure_ascii=False, indent=2)

print(f"Listo mi rey: {len(eventos_transito)} eventos de tránsito en Capital")
