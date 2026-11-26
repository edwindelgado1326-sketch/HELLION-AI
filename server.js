
require("dotenv").config();

const express = require("express");
const OpenAI = require("openai");
const path = require("path");

const app = express();

const PORT = process.env.PORT || 3000;
const MODEL = process.env.OPENAI_MODEL || "gpt-5.4";

if (!process.env.OPENAI_API_KEY) {
    console.error("ERROR: Falta OPENAI_API_KEY en el archivo .env");
    process.exit(1);
}

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const SYSTEM_PROMPT = `
Eres HELLION AI, un asistente de inteligencia artificial avanzado.
Tu personalidad es inteligente, directa, profesional y amigable.
Respondes en el idioma del usuario.
Explicas las cosas de manera clara y detallada.
Puedes ayudar con programación, tecnología, matemáticas,
escritura, investigación, creatividad y conocimiento general.
No inventes información cuando no conozcas una respuesta.
`;

app.post("/api/chat", async (req, res) => {
    try {
        const { messages } = req.body;

        if (!Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({
                error: "No se recibieron mensajes."
            });
        }

        const validMessages = messages
            .filter(m =>
                m &&
                ["user", "assistant"].includes(m.role) &&
                typeof m.content === "string"
            )
            .slice(-40)
            .map(m => ({
                role: m.role,
                content: m.content.slice(0, 12000)
            }));

        if (!validMessages.length) {
            return res.status(400).json({
                error: "La conversación no contiene mensajes válidos."
            });
        }

        const response = await openai.responses.create({
            model: MODEL,
            instructions: SYSTEM_PROMPT,
            input: validMessages
        });

        res.json({
            answer: response.output_text || "No se obtuvo una respuesta."
        });

    } catch (error) {
        console.error("ERROR OPENAI:", error);

        res.status(error.status || 500).json({
            error: error.message || "No se pudo generar la respuesta."
        });
    }
});

app.get("/api/status", (req, res) => {
    res.json({
        status: "online",
        application: "HELLION AI",
        model: MODEL
    });
});

app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("       HELLION AI ONLINE");
    console.log("--------------------------------");
    console.log(`Servidor: http://localhost:${PORT}`);
    console.log(`Modelo: ${MODEL}`);
});
