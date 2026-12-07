const CLAVE_LIBRETA_MASCOTA = "libretaCuidadoMascota";
const URL_API_MASCOTA = ""; 

const DATOS_LIBRETA_INICIALES = {
  mascota: {
    nombre: "Chiltepín",
    especie: "Hámster Sirio",
    edad: "8 meses",
    estado: "Saludable",
  },
  tareas: [
    {
      id: 1,
      categoria: "Vacunación / Control",
      detalle: "Revisión general y peso mensual",
      hecha: false,
    },
    {
      id: 2,
      categoria: "Turno / Hábitat",
      detalle: "Limpieza parcial de sustrato y baño de arena",
      hecha: true,
    },
    {
      id: 3,
      categoria: "Peluquería / Cuidado",
      detalle: "Revisión de uñas y pelaje",
      hecha: false,
    },
  ],
};

function leerLibretaGuardada(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !Array.isArray(parsed.tareas)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function obtenerLibretaMascota() {
  const guardada = leerLibretaGuardada(
    localStorage.getItem(CLAVE_LIBRETA_MASCOTA),
  );
  if (guardada) return guardada;

  const copia = {
    mascota: { ...DATOS_LIBRETA_INICIALES.mascota },
    tareas: DATOS_LIBRETA_INICIALES.tareas.map((t) => ({ ...t })),
  };
  localStorage.setItem(CLAVE_LIBRETA_MASCOTA, JSON.stringify(copia));
  return copia;
}

async function obtenerDatosMascota() {
  if (!URL_API_MASCOTA) {
    return obtenerLibretaMascota();
  }

  const res = await fetch(URL_API_MASCOTA, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error("Error al consultar la API de mascota");
  }

  const datos = await res.json();
  if (!datos || !Array.isArray(datos.tareas)) {
    throw new Error("Formato de datos no válido");
  }

  localStorage.setItem(CLAVE_LIBRETA_MASCOTA, JSON.stringify(datos));
  return datos;
}

function alternarTareaMascota(idTarea) {
  const sesion = typeof obtenerSesion === "function" ? obtenerSesion() : null;
  const estado = document.getElementById("estadoCuidadoMascota");

  // El cuidador solo puede ver en modo lectura
  if (sesion && sesion.rol === "cuidador") {
    if (estado) estado.textContent = "Solo lectura (Cuidador)";
    return;
  }

  const datos = obtenerLibretaMascota();
  datos.tareas = datos.tareas.map((tarea) =>
    Number(tarea.id) === Number(idTarea)
      ? { ...tarea, hecha: !tarea.hecha }
      : tarea,
  );
  localStorage.setItem(CLAVE_LIBRETA_MASCOTA, JSON.stringify(datos));
  cargarCuidadoMascota();
}

async function cargarCuidadoMascota() {
  const contenedor = document.getElementById("contenidoCuidadoMascota");
  const estado = document.getElementById("estadoCuidadoMascota");
  if (!contenedor) return;

  if (estado) estado.textContent = "Cargando...";

  let datos;
  let textoEstado = "Sincronizado";
  try {
    datos = await obtenerDatosMascota();
    if (URL_API_MASCOTA) textoEstado = "API conectada";
  } catch {
    datos = obtenerLibretaMascota();
    textoEstado = "Respaldo local";
  }

  const sesion = typeof obtenerSesion === "function" ? obtenerSesion() : null;
  const soloLectura = Boolean(sesion && sesion.rol === "cuidador");

  const mascota = datos.mascota || DATOS_LIBRETA_INICIALES.mascota;
  const tareas = Array.isArray(datos.tareas) ? datos.tareas : [];

  contenedor.innerHTML = `
    <div class="col-md-5">
      <div class="p-3 caja-oscura h-100">
        <span class="badge boton-gris mb-2">${escaparTextoLibreta(mascota.especie)}</span>
        <h3 class="fs-6 fw-bold mb-2">Ficha: ${escaparTextoLibreta(mascota.nombre)}</h3>
        <p class="small mb-1"><strong>Edad:</strong> ${escaparTextoLibreta(mascota.edad)}</p>
        <p class="small mb-0"><strong>Estado:</strong> ${escaparTextoLibreta(mascota.estado)}</p>
      </div>
    </div>
    <div class="col-md-7">
      <div class="p-3 caja-oscura h-100">
        <h3 class="fs-6 fw-bold mb-2">Turnos, Vacunas y Cuidados</h3>
        <ul class="list-unstyled small mb-0">
          ${tareas
            .map((t) => {
              const accion = soloLectura
                ? `<span class="badge boton-gris ms-2">${t.hecha ? "Hecha" : "Pendiente"}</span>`
                : `<button
                     type="button"
                     class="btn btn-sm boton-gris ms-2"
                     onclick="alternarTareaMascota(${Number(t.id)})"
                   >
                     ${t.hecha ? "Hecha" : "Pendiente"}
                   </button>`;

              return `
                <li class="d-flex justify-content-between align-items-center py-2 border-bottom">
                  <div>
                    <strong>${escaparTextoLibreta(t.categoria)}:</strong>
                    <span class="${t.hecha ? "text-decoration-line-through" : ""}">
                      ${escaparTextoLibreta(t.detalle)}
                    </span>
                  </div>
                  ${accion}
                </li>
              `;
            })
            .join("")}
        </ul>
      </div>
    </div>
  `;

  if (estado) estado.textContent = textoEstado;
}

function limpiarCuidadoMascota() {
  const contenedor = document.getElementById("contenidoCuidadoMascota");
  const estado = document.getElementById("estadoCuidadoMascota");
  if (contenedor) {
    contenedor.innerHTML = `
      <div class="col-12">
        <div class="p-3 caja-oscura">
          <p class="small mb-0">Panel oculto temporalmente. Haz clic en Cargar para mostrar la ficha y tareas.</p>
        </div>
      </div>
    `;
  }
  if (estado) estado.textContent = "Oculto";
}

function escaparTextoLibreta(valor) {
  const div = document.createElement("div");
  div.textContent = valor ?? "";
  return div.innerHTML;
}

document.addEventListener("DOMContentLoaded", cargarCuidadoMascota);
