from flask import Flask, render_template, request, redirect, url_for, jsonify
import sqlite3

app = Flask(__name__)

# --- FUNCIÓN PARA INICIALIZAR LA BASE DE DATOS ---
def inicializar_bd():
    conexion = sqlite3.connect("consultorio.db")
    cursor = conexion.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS pacientes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            edad INTEGER NOT NULL,
            motivo TEXT NOT NULL
        )
    """)
    conexion.commit()
    conexion.close()

# Ejecutamos la creación de la tabla al arrancar
inicializar_bd()


# --- RUTA PRINCIPAL (LEER REGISTROS) ---
@app.route("/")
def inicio():
    conexion = sqlite3.connect("consultorio.db")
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
        conexion = sqlite3.connect("consultorio.db")
        cursor = conexion.cursor()
        cursor.execute(
            "INSERT INTO pacientes (nombre, edad, motivo) VALUES (?, ?, ?)",
            (nombre, edad, motivo)
        )
        conexion.commit()
        conexion.close()
        print(f"💾 Guardado con éxito en consultorio.db: {nombre}")

    return redirect(url_for("inicio"))


# --- RUTA PARA ELIMINAR UN REGISTRO ---
@app.route("/eliminar_paciente/<int:paciente_id>", methods=["POST"])
def eliminar_paciente(paciente_id):
    conexion = sqlite3.connect("consultorio.db")
    cursor = conexion.cursor()
    cursor.execute("DELETE FROM pacientes WHERE id = ?", (paciente_id,))
    conexion.commit()
    conexion.close()
    print(f"🗑️ Paciente con ID {paciente_id} eliminado de la BD.")
    
    return redirect(url_for("inicio"))

# --- RUTA DE API REST (RETORNA JSON) ---
@app.route("/api/pacientes", methods=["GET"])
def obtener_pacientes_api():
    conexion = sqlite3.connect("consultorio.db")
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