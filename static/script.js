// 1. Creamos la lista vacía al principio del archivo (fuera de las funciones)
let listaPacientes = [];

function notificarRegistro() {
    let campoNombre = document.getElementById("nombre_paciente");
    let nombre = campoNombre.value;
    let elementoMensaje = document.getElementById("mensaje_paciente");

    if (nombre === "") {
        elementoMensaje.innerText = "⚠️ Por favor, escribe el nombre del paciente.";
        elementoMensaje.style.color = "#c0392b";
    } else {
        // 2. Guardamos el nombre en nuestra lista
        listaPacientes.push(nombre);

        // 3. Informamos cuántos pacientes van guardados en total
        elementoMensaje.innerText = "✅ ¡Paciente " + nombre + " guardado! Total en lista: " + listaPacientes.length;
        elementoMensaje.style.color = "#27ae60";

        // 4. Limpiamos el cuadro de texto para el próximo paciente
        campoNombre.value = "";
    }
}

function notificarTurno() {
    let campoTurno = document.getElementById("nombre_turno");
    let nombreTurno = campoTurno.value;
    let elementoMensaje = document.getElementById("mensaje_turno");

    if (nombreTurno === "") {
        elementoMensaje.innerText = "⚠️ Por favor, ingresa un nombre para el turno.";
        elementoMensaje.style.color = "#c0392b";
    } else {
        elementoMensaje.innerText = "✅ Turno reservado con éxito para: " + nombreTurno;
        elementoMensaje.style.color = "#27ae60";
        campoTurno.value = "";
    }
}