const API_KEY = "SECRETO_DE_PANADERIA";
const API_ENDPOINT = "/api/chat";
const userInput = document.getElementById("userInput");
const outputDiv = document.getElementById("output");
const statusDiv = document.getElementById("status");
const chatWindow = document.getElementById("chatWindow");

// --- Conexión WebSocket para Callbacks ---
const socket = io();

socket.on("connect", () => {
  // Mantener la visualización de estado de conexión en statusDiv o moverlo al chat
  statusDiv.innerHTML =
    '<span class="status-message">Conectado al servidor WebSocket.</span>';
});

// Callback para notificaciones de estado
socket.on("status", (data) => {
  // Mantener la visualización de estado en statusDiv o moverlo al chat
  statusDiv.innerHTML = `<span class="status-message">Estado: ${data}</span>`;
});

// Callback para el resultado final (serialización implícita del JSON)
socket.on("result", (data) => {
  appendMessage(data.message, "server-message");
  statusDiv.innerHTML = ""; // Elimina el mensaje temporal 'outputDiv.innerHTML' si existe
  outputDiv.innerHTML = "";
});

// Callback para errores remotos (desde WebSocket)
socket.on("error", (data) => {
  appendMessage(
    `Error de WebSocket: ${data.message}`,
    "server-message error-message"
  );
  statusDiv.innerHTML = "";
});

// Funcion para añadir un mensaje al chat
function appendMessage(text, senderClass) {
  const messageDiv = document.createElement("div");
  messageDiv.classList.add("message", senderClass);
  messageDiv.textContent = text;
  chatWindow.appendChild(messageDiv); // Desplaza el chat hacia abajo automáticamente
  chatWindow.scrollTop = chatWindow.scrollHeight;
}
// --- Invocación Remota (API REST) ---
async function sendQuery() {
  const content = userInput.value.trim();
  if (!content) {
    return;
  }
  const socketId = socket.id;

  if (!socketId) {
    
    appendMessage(
      "Error: Conexión WebSocket no establecida.",
      "server-message error-message"
    );
    return;
  } // Añadir el mensaje del usuario al chat ANTES de la llamada
  appendMessage(content, "user-message"); // Limpiar el input después de enviar
  userInput.value = "";
  userInput.disabled = true;

  try {
    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": API_KEY,
      }, // El valor 'socketId' es la variable corregida
      body: JSON.stringify({ content: content, socketId: socketId }),
    }); // Manejo de Errores Remotos (HTTP Status)

    if (!response.ok) {
      const errorData = await response.json();
      appendMessage(
        `Error ${response.status}: ${errorData.error}`,
        "server-message error-message"
      );
      throw new Error(
        `Error ${response.status}: ${errorData.error} - ${
          errorData.details || ""
        }`
      );
    }
  } catch (error) {
    //manejo de errores de red u otros
    if (!error.message.startsWith("Error ")) {
      appendMessage(
        `Error de red: ${error.message}`,
        "server-message error-message"
      );
    }
    console.error("Fallo en la llamada API:", error);
  } finally {
    userInput.disabled = false;
  }
}
