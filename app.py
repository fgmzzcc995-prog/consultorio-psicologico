from flask import Flask, render_template, request, redirect, url_for, jsonify
import os
import re
import sqlite3
from datetime import datetime

app = Flask(__name__)

BD = "consultorio.db"


# --- FUNCIÓN PARA INICIALIZAR LA BASE DE DATOS ---
def inicializar_bd():
    conexion = sqlite3.connect(BD)
    cursor = conexion.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS pacientes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            edad INTEGER NOT NULL,
            motivo TEXT NOT NULL
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS leads_fibra (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            telefono TEXT NOT NULL,
            email TEXT NOT NULL,
            tipo TEXT NOT NULL,
            direccion TEXT,
            mensaje TEXT,
            creado_en TEXT NOT NULL
        )
    """)
    conexion.commit()
    conexion.close()


# Ejecutamos la creación de las tablas al arrancar
inicializar_bd()


# ============================================================
#  WEB PÚBLICA — LUMEN FIBRA
# ============================================================

@app.route("/")
def landing_fibra():
    return render_template("fibra/index.html")


# --- MAPA DE COBERTURA (datos de demostración) ---
# Sustituir por la consulta real al inventario de red (API/GIS) cuando exista.
COBERTURA = {
    "disponible": {
        "cps": {"46001", "46002", "46004", "46010", "28001", "28004", "28013",
                "08001", "08003", "50001", "50008", "41001", "41004"},
        "prefijos": ("460", "280", "080"),
    },
    "proximamente": {
        "cps": {"46020", "46023", "28035", "08030", "50015", "41020"},
        "prefijos": ("461", "281", "081"),
        "fecha": "Q4 2026",
    },
}

# CPs con red de 10 Gb ya desplegada
CPS_10G = {"46001", "46002", "28004", "08001", "50001"}


def _extraer_cp(texto):
    """Devuelve el primer código postal español de 5 dígitos que aparezca."""
    encontrado = re.search(r"\b(\d{5})\b", texto)
    return encontrado.group(1) if encontrado else None


def _clasificar(cp, texto):
    """Decide el estado de cobertura. Con CP usa el mapa; sin CP, un reparto estable."""
    if cp:
        if cp in COBERTURA["disponible"]["cps"]:
            return "disponible"
        if cp in COBERTURA["proximamente"]["cps"]:
            return "proximamente"
        if cp.startswith(COBERTURA["disponible"]["prefijos"]):
            return "disponible"
        if cp.startswith(COBERTURA["proximamente"]["prefijos"]):
            return "proximamente"
        return "sin_cobertura"

    # Sin código postal: resultado estable para la misma dirección
    semilla = sum(ord(c) for c in texto.lower())
    resto = semilla % 10
    if resto <= 6:
        return "disponible"
    if resto <= 8:
        return "proximamente"
    return "sin_cobertura"


@app.route("/api/cobertura", methods=["POST"])
def comprobar_cobertura():
    datos = request.get_json(silent=True) or {}
    direccion = (datos.get("direccion") or "").strip()

    if len(direccion) < 4:
        return jsonify({
            "ok": False,
            "error": "Indica una dirección completa o un código postal de 5 dígitos."
        }), 400

    cp = _extraer_cp(direccion)
    estado = _clasificar(cp, direccion)
    zona = f"CP {cp}" if cp else "tu zona"

    if estado == "disponible":
        respuesta = {
            "ok": True,
            "estado": "disponible",
            "zona": zona,
            "velocidad_max": 10000 if (cp in CPS_10G) else 1000,
            "tecnologia": "FTTH XGS-PON",
            "instalacion_horas": 48,
        }
    elif estado == "proximamente":
        respuesta = {
            "ok": True,
            "estado": "proximamente",
            "zona": zona,
            "velocidad_max": 1000,
            "tecnologia": "FTTH en despliegue",
            "fecha_estimada": COBERTURA["proximamente"]["fecha"],
        }
    else:
        respuesta = {
            "ok": True,
            "estado": "sin_cobertura",
            "zona": zona,
            "alternativa": "Radioenlace dedicado 300/300 Mb",
        }

    return jsonify(respuesta)


@app.route("/api/contacto", methods=["POST"])
def registrar_contacto():
    datos = request.get_json(silent=True) or {}

    nombre = (datos.get("nombre") or "").strip()
    telefono = (datos.get("telefono") or "").strip()
    email = (datos.get("email") or "").strip()
    tipo = (datos.get("tipo") or "hogar").strip()
    direccion = (datos.get("direccion") or "").strip()
    mensaje = (datos.get("mensaje") or "").strip()

    errores = []
    if len(nombre) < 2:
        errores.append("nombre")
    if not re.match(r"^[+\d][\d\s.\-()]{7,}$", telefono):
        errores.append("telefono")
    if not re.match(r"^[^@\s]+@[^@\s.]+\.[^@\s]{2,}$", email):
        errores.append("email")

    if errores:
        return jsonify({
            "ok": False,
            "error": "Faltan datos válidos: " + ", ".join(errores),
            "campos": errores,
        }), 400

    conexion = sqlite3.connect(BD)
    cursor = conexion.cursor()
    cursor.execute(
        """INSERT INTO leads_fibra
           (nombre, telefono, email, tipo, direccion, mensaje, creado_en)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (nombre[:120], telefono[:40], email[:160], tipo[:40],
         direccion[:240], mensaje[:1000], datetime.now().isoformat(timespec="seconds"))
    )
    conexion.commit()
    lead_id = cursor.lastrowid
    conexion.close()

    print(f"📞 Nueva solicitud de fibra #{lead_id}: {nombre} ({telefono})")
    return jsonify({"ok": True, "id": lead_id}), 201


@app.route("/api/leads", methods=["GET"])
def listar_leads():
    """Listado de solicitudes. Contiene datos personales, así que solo responde
    si se ha definido LEADS_TOKEN y la petición lo envía en la cabecera."""
    token = os.environ.get("LEADS_TOKEN")
    if not token:
        return jsonify({
            "ok": False,
            "error": "Endpoint desactivado. Define la variable de entorno LEADS_TOKEN."
        }), 404
    if request.headers.get("X-Leads-Token") != token:
        return jsonify({"ok": False, "error": "No autorizado."}), 401

    conexion = sqlite3.connect(BD)
    cursor = conexion.cursor()
    cursor.execute(
        """SELECT id, nombre, telefono, email, tipo, direccion, mensaje, creado_en
           FROM leads_fibra ORDER BY id DESC"""
    )
    registros = cursor.fetchall()
    conexion.close()

    campos = ["id", "nombre", "telefono", "email", "tipo", "direccion", "mensaje", "creado_en"]
    return jsonify([dict(zip(campos, fila)) for fila in registros])


# ============================================================
#  ÁREA INTERNA — CONSULTORIO (funcionalidad original)
# ============================================================

@app.route("/consultorio")
def consultorio():
    conexion = sqlite3.connect(BD)
    cursor = conexion.cursor()
    cursor.execute("SELECT id, nombre, edad, motivo FROM pacientes")
    registros = cursor.fetchall()
    conexion.close()

    lista_pacientes = []
    for fila in registros:
        lista_pacientes.append({
            "id": fila[0],
            "nombre": fila[1],
            "edad": fila[2],
            "motivo": fila[3]
        })

    return render_template("index.html", pacientes=lista_pacientes)


# --- RUTA PARA CREAR UN REGISTRO ---
@app.route("/guardar_paciente", methods=["POST"])
def guardar_paciente():
    nombre = request.form.get("nombre_paciente")
    edad = request.form.get("edad_paciente")
    motivo = request.form.get("motivo_paciente")

    if nombre and edad and motivo:
        conexion = sqlite3.connect(BD)
        cursor = conexion.cursor()
        cursor.execute(
            "INSERT INTO pacientes (nombre, edad, motivo) VALUES (?, ?, ?)",
            (nombre, edad, motivo)
        )
        conexion.commit()
        conexion.close()
        print(f"💾 Guardado con éxito en consultorio.db: {nombre}")

    return redirect(url_for("consultorio"))


# --- RUTA PARA ELIMINAR UN REGISTRO ---
@app.route("/eliminar_paciente/<int:paciente_id>", methods=["POST"])
def eliminar_paciente(paciente_id):
    conexion = sqlite3.connect(BD)
    cursor = conexion.cursor()
    cursor.execute("DELETE FROM pacientes WHERE id = ?", (paciente_id,))
    conexion.commit()
    conexion.close()
    print(f"🗑️ Paciente con ID {paciente_id} eliminado de la BD.")

    return redirect(url_for("consultorio"))


# --- RUTA DE API REST (RETORNA JSON) ---
@app.route("/api/pacientes", methods=["GET"])
def obtener_pacientes_api():
    conexion = sqlite3.connect(BD)
    cursor = conexion.cursor()
    cursor.execute("SELECT id, nombre, edad, motivo FROM pacientes")
    registros = cursor.fetchall()
    conexion.close()

    lista_pacientes = []
    for fila in registros:
        lista_pacientes.append({
            "id": fila[0],
            "nombre": fila[1],
            "edad": fila[2],
            "motivo": fila[3]
        })

    # Devuelve la lista estructurada en formato JSON puro
    return jsonify(lista_pacientes)


# --- EJECUCIÓN DEL SERVIDOR ---
if __name__ == "__main__":
    app.run(debug=True)
