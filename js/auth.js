const CUENTAS_FIJAS = [
  {
    username: "publicador1",
    email: "publicador@hamsters.com",
    password: "123",
    rol: "publicador",
  },
  {
    username: "cuidador1",
    email: "cuidador@hamsters.com",
    password: "123",
    rol: "cuidador",
  },
];

const ROLES_VALIDOS = ["publicador", "cuidador"];
const CLAVE_SESION = "sesionActual";
const CLAVE_PUBLICACIONES = "publicacionesForoHamsters";

const PUBLICACIONES_INICIALES = [
  {
    id: 1,
    tipo: "Guía de cuidado",
    titulo: "Cama profunda de papel sin aroma",
    contenido:
      "Mantén al menos 15 cm de sustrato suave y libre de polvo para que tu hámster excave túneles seguros.",
    autor: "publicador1",
    rolAutor: "publicador",
    fecha: "Hoy",
  },
];

let tipoTemaSeleccionado = "Guía de cuidado";

function leerJSON(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function limpiarTexto(valor, limite) {
  if (typeof valor !== "string") return "";
  return valor.trim().slice(0, limite || 1000);
}

function escaparHTML(texto) {
  const div = document.createElement("div");
  div.textContent = texto || "";
  return div.innerHTML;
}

function obtenerCuentasPermitidas() {
  return CUENTAS_FIJAS;
}

function guardarSesion(cuenta) {
  if (!cuenta || !ROLES_VALIDOS.includes(cuenta.rol)) return;

  const sesion = {
    username: limpiarTexto(cuenta.username, 40),
    email: limpiarTexto(cuenta.email, 100),
    rol: cuenta.rol,
    ultimoAcceso: new Date().toLocaleString("es-MX"),
  };

  const textoSesion = JSON.stringify(sesion);
  localStorage.setItem(CLAVE_SESION, textoSesion);
  sessionStorage.setItem(CLAVE_SESION, textoSesion);
}

function obtenerSesion() {
  const sesion =
    leerJSON(localStorage.getItem(CLAVE_SESION), null) ||
    leerJSON(sessionStorage.getItem(CLAVE_SESION), null);

  if (!sesion || !sesion.username || !ROLES_VALIDOS.includes(sesion.rol)) {
    return null;
  }
  return sesion;
}

function esRolCuidador(sesion) {
  return Boolean(sesion && sesion.rol === "cuidador");
}

function esRolPublicador(sesion) {
  return Boolean(sesion && sesion.rol === "publicador");
}

function iniciarSesion(event) {
  if (event) event.preventDefault();

  const dato = limpiarTexto(
    document.getElementById("loginUsuario")?.value,
    100,
  ).toLowerCase();
  const password = limpiarTexto(
    document.getElementById("loginPassword")?.value,
    100,
  );
  const mensaje = document.getElementById("mensajeLogin");

  const encontrada = obtenerCuentasPermitidas().find(
    (c) =>
      (c.username.toLowerCase() === dato || c.email.toLowerCase() === dato) &&
      c.password === password,
  );

  if (!encontrada) {
    if (mensaje) {
      mensaje.textContent =
        "Credenciales inválidas. Usa publicador1 / 123 o cuidador1 / 123.";
    }
    return;
  }

  guardarSesion(encontrada);
  window.location.href = "index.html";
}

function registrarUsuario(event) {
  if (event) event.preventDefault();

  const username =
    limpiarTexto(document.getElementById("regUsername")?.value, 40) ||
    "cuidador1";
  const email =
    limpiarTexto(document.getElementById("regEmail")?.value, 100) ||
    "cuidador@hamsters.com";
  const password = limpiarTexto(
    document.getElementById("regPassword")?.value,
    100,
  );
  const rolElegido = document.getElementById("regRol")?.value;
  const rol = ROLES_VALIDOS.includes(rolElegido) ? rolElegido : "cuidador";

  if (!password) return;

  const fija = obtenerCuentasPermitidas().find(
    (c) =>
      c.username.toLowerCase() === username.toLowerCase() &&
      c.password === password,
  );

  guardarSesion(fija || { username, email, rol });
  window.location.href = "index.html";
}

function cerrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
  sessionStorage.removeItem(CLAVE_SESION);
  window.location.href = "inicioSesion.html";
}

function obtenerPublicaciones() {
  const guardadas = localStorage.getItem(CLAVE_PUBLICACIONES);
  if (!guardadas) {
    localStorage.setItem(
      CLAVE_PUBLICACIONES,
      JSON.stringify(PUBLICACIONES_INICIALES),
    );
    return PUBLICACIONES_INICIALES.slice();
  }

  const lista = leerJSON(guardadas, null);
  if (!Array.isArray(lista)) {
    return PUBLICACIONES_INICIALES.slice();
  }

  return lista.filter(
    (item) =>
      item && typeof item.contenido === "string" && item.contenido.trim(),
  );
}

function guardarPublicacion(nuevaPub) {
  const lista = obtenerPublicaciones();
  lista.unshift(nuevaPub);
  localStorage.setItem(CLAVE_PUBLICACIONES, JSON.stringify(lista));
}

function eliminarPublicacion(idPub) {
  const sesion = obtenerSesion();
  if (!esRolPublicador(sesion)) return;

  const restantes = obtenerPublicaciones().filter(
    (p) => Number(p.id) !== Number(idPub),
  );
  localStorage.setItem(CLAVE_PUBLICACIONES, JSON.stringify(restantes));
  renderizarPublicaciones();
}

function seleccionarTipoTema(tipo, boton) {
  tipoTemaSeleccionado = tipo || "Guía de cuidado";
  document.querySelectorAll(".opciones button").forEach((btn) => {
    btn.classList.remove("enlace-activo");
  });
  if (boton) {
    boton.classList.add("enlace-activo");
  }
}

function agregarTextoRapido(texto) {
  const textarea = document.getElementById("textoPublicacion");
  if (!textarea) return;
  const limpio = limpiarTexto(texto, 120);
  if (!limpio) return;
  textarea.value = textarea.value ? `${textarea.value} ${limpio}` : limpio;
  textarea.focus();
}

function crearPublicacion(event) {
  if (event) event.preventDefault();

  const sesion = obtenerSesion();
  const estadoPub = document.getElementById("estadoPublicacion");
  const textarea = document.getElementById("textoPublicacion");
  const tituloInput = document.getElementById("tituloPublicacion");

  if (!esRolPublicador(sesion)) {
    if (estadoPub) {
      estadoPub.className = "text-danger small mt-2 mb-0";
      estadoPub.textContent =
        "Solo el perfil de publicador tiene permiso para crear publicaciones.";
    }
    return;
  }

  const contenido = limpiarTexto(textarea?.value, 1500);
  const titulo = limpiarTexto(tituloInput?.value, 120) || tipoTemaSeleccionado;

  if (!contenido) {
    if (estadoPub) {
      estadoPub.className = "text-danger small mt-2 mb-0";
      estadoPub.textContent =
        "Escribe el contenido de tu publicación antes de enviar.";
    }
    return;
  }

  const nueva = {
    id: Date.now(),
    tipo: tipoTemaSeleccionado,
    titulo,
    contenido,
    autor: sesion.username,
    rolAutor: sesion.rol,
    fecha: new Date().toLocaleString("es-MX"),
  };

  guardarPublicacion(nueva);

  if (textarea) textarea.value = "";
  if (tituloInput) tituloInput.value = "";

  if (estadoPub) {
    estadoPub.className = "text-success fw-semibold small mt-2 mb-0";
    estadoPub.textContent = "Publicación realizada y visible en el foro.";
  }

  renderizarPublicaciones();
}

function renderizarPublicaciones() {
  const contenedor = document.getElementById("listaPublicacionesCuidador");
  const seccion = document.getElementById("seccionPublicacionesCuidador");
  if (!contenedor) return;

  const sesion = obtenerSesion();
  const puedeVer = esRolCuidador(sesion) || esRolPublicador(sesion);
  const puedeCrear = esRolPublicador(sesion);

  if (!puedeVer) {
    if (seccion) seccion.classList.add("d-none");
    contenedor.innerHTML = "";
    return;
  }

  if (seccion) {
    seccion.classList.remove("d-none");
    const titulo = seccion.querySelector("h2");
    if (titulo) {
      titulo.textContent = puedeCrear
        ? "Publicaciones del Foro (Publicador)"
        : "Publicaciones del Foro (Solo lectura · Cuidador)";
    }
  }

  const publicaciones = obtenerPublicaciones();

  if (publicaciones.length === 0) {
    contenedor.innerHTML =
      '<p class="small mb-0">Aún no hay publicaciones registradas.</p>';
    return;
  }

  contenedor.innerHTML = publicaciones
    .map((pub) => {
      const puedeBorrar = puedeCrear && pub.autor === sesion.username;
      const btnBorrar = puedeBorrar
        ? `<button
             type="button"
             class="btn btn-sm boton-gris"
             onclick="eliminarPublicacion(${Number(pub.id)})"
             aria-label="Eliminar publicación"
           >
             <i class="bi bi-trash"></i>
           </button>`
        : "";

      return `
        <div class="col-md-6">
          <div class="p-3 caja-oscura h-100">
            <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
              <span class="badge boton-gris">${escaparHTML(pub.tipo)}</span>
              <div class="d-flex align-items-center gap-2">
                <small>${escaparHTML(pub.fecha)}</small>
                ${btnBorrar}
              </div>
            </div>
            <h3 class="fs-6 fw-bold">${escaparHTML(pub.titulo)}</h3>
            <p class="small mb-2">
              Por @${escaparHTML(pub.autor)} (${escaparHTML(pub.rolAutor)})
            </p>
            <p class="small mb-0">${escaparHTML(pub.contenido)}</p>
          </div>
        </div>
      `;
    })
    .join("");
}

function mostrarPerfilEnPagina() {
  const sesion = obtenerSesion();
  const puedePublicar = esRolPublicador(sesion);

  const badgePerfil = document.getElementById("infoPerfil");
  const linkPerfil = document.getElementById("linkPerfilUsuario");
  const perfilUsername = document.getElementById("perfilUsername");
  const perfilEmail = document.getElementById("perfilEmail");
  const perfilRol = document.getElementById("perfilRol");
  const perfilAcceso = document.getElementById("perfilAcceso");

  document.querySelectorAll(".solo-publicador").forEach((el) => {
    el.classList.toggle("d-none", !puedePublicar);
  });

  document.querySelectorAll(".sin-permiso-publicar").forEach((el) => {
    el.classList.toggle("d-none", puedePublicar);
  });

  document.querySelectorAll(".btn-cerrar-sesion").forEach((btn) => {
    btn.classList.toggle("d-none", !sesion);
  });

  if (sesion) {
    if (badgePerfil) {
      badgePerfil.textContent = `${sesion.username} · ${sesion.rol}`;
      badgePerfil.href = "perfil.html";
    }
    if (linkPerfil) {
      linkPerfil.href = "perfil.html";
      linkPerfil.title = `Perfil de ${sesion.username} (${sesion.rol})`;
    }
    if (perfilUsername) perfilUsername.textContent = sesion.username;
    if (perfilEmail) perfilEmail.textContent = sesion.email;
    if (perfilRol) perfilRol.textContent = sesion.rol;
    if (perfilAcceso)
      perfilAcceso.textContent = sesion.ultimoAcceso || "Activa";
  } else {
    if (badgePerfil) {
      badgePerfil.textContent = "Iniciar sesión";
      badgePerfil.href = "inicioSesion.html";
    }
    if (linkPerfil) {
      linkPerfil.href = "inicioSesion.html";
      linkPerfil.title = "Iniciar sesión";
    }
    if (perfilUsername) perfilUsername.textContent = "Invitado";
    if (perfilEmail) perfilEmail.textContent = "Sin sesión activa";
    if (perfilRol) perfilRol.textContent = "sin rol";
    if (perfilAcceso) perfilAcceso.textContent = "-";
  }

  renderizarPublicaciones();
}

document.addEventListener("DOMContentLoaded", mostrarPerfilEnPagina);
