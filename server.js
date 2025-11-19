import 'dotenv/config';
import express from "express";
import http from "http";
import { Server } from "socket.io";
import { AzureOpenAI } from "openai";
// --- Configuración de Express y Socket.IO ---
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  // Permite que el cliente (UI) se conecte desde cualquier origen (CORS)
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});
const port = 3000;

app.use(express.json()); // Necesario para leer el cuerpo JSON de las peticiones POST
app.use(express.static("public"));

const apiKey =
  "api";
const endpoint = "url";
const deployment = "gpt-35-turbo";
const apiVersion = "2024-04-01-preview";

const options = { endpoint, apiKey, deployment, apiVersion };
const client = new AzureOpenAI(options);
// --- Manejo de conexiones Socket.IO ---
io.on("connection", (socket) => {
  console.log(`Cliente conectado: ${socket.id}`);
  socket.emit("status", "Conectado al servidor de chat."); // Envía un mensaje inicial
});

// Función para enviar notificaciones SOLAMENTE al socket especificado
function notifyClient(socketId, event, data) {
  if (io.sockets.sockets.get(socketId)) {
    io.to(socketId).emit(event, data);
  } else {
    console.warn(
      `Socket ID no encontrado: ${socketId}. No se pudo enviar el mensaje.`
    );
  }
}

// --- Método chat (Invocación Remota) ---
app.post("/api/chat", async (req, res) => {
  // Desestructuramos content y el socketId del cuerpo de la solicitud
  const { content, socketId } = req.body; // SEGURIDAD SIMPLE: Verifica un token simple en el header

  const requiredToken = "PAN";
  const clientToken = req.headers["x-api-key"]; // Verificar la clave de seguridad

  if (clientToken !== requiredToken) {
    // Si falla la autenticación, intentamos notificar al cliente, si tenemos el ID
    if (socketId) {
      notifyClient(socketId, "error", { message: "Fallo de autenticación." });
    }
    return res
      .status(401)
      .json({ error: "Acceso no autorizado. Clave API inválida." });
  } // Verificar que el contenido y el socketId estén presentes

  if (!content || !socketId) {
    // ERROR REMOTO (400 Solicitud Inválida)
    return res.status(400).json({
      error:
        'Faltan campos ("content" o "socketId") en el cuerpo de la solicitud.',
    });
  } // Enviamos el estado SOLAMENTE al socket que lo solicitó

  notifyClient(
    socketId,
    "status",
    "Solicitud recibida. Procesando en Azure..."
  );

  try {
    // CONCURRENCIA: Node.js maneja múltiples solicitudes
    const response = await client.chat.completions.create({
      messages: [
        {
          role: "system",
          content:
            "Eres un experto en diseño de interfaces web, ofreciendo combinaciones de colores.",
        },
        { role: "user", content: content },
      ],
      max_tokens: 1024,
      temperature: 1,
      model: deployment, // Usamos la variable deployment
    }); // SERIALIZACIÓN: Express y .json() serializan automáticamente el objeto JS a JSON.

    const chatResponse = response.choices[0].message.content; // CALLBACK: Envía el resultado final SOLAMENTE al socket que lo solicitó

    notifyClient(socketId, "result", { message: chatResponse }); // Respuesta HTTP (para clientes que no usan WebSockets)

    res.status(200).json({ message: "Respuesta enviada por WebSocket." });
  } catch (err) {
    console.error("Error de Azure:", err.message); // ERROR REMOTO (500 Error Interno del Servidor) - Enviado al socket que falló
    notifyClient(socketId, "error", {
      message: "Error interno al procesar la API de Azure.",
    });
    res.status(500).json({
      error: "Error interno del servidor.",
      details: err.message,
    });
  }
});

// Inicia el servidor
server.listen(port, () => {
  console.log(`Servidor de Chat escuchando en http://localhost:${port}`);
  console.log(`UI disponible en http://localhost:${port}/`);
});
