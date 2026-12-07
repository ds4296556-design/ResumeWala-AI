require("dotenv").config();

console.log("Gemini API Key Loaded:", !!process.env.GEMINI_API_KEY);

const express = require("express");
const path = require("path");
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "ResumeWala AI server is running!"
    });
});

// AI CHATBOT
app.post("/api/chat", async (req, res) => {
   console.log("CHAT API HIT");
    try {
        const { question } = req.body;

        if (!question || !question.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter your question."
            });
        }

        const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: question,
    config: {
        systemInstruction: "You are ResumeWala AI, a professional resume-building assistant. Help users create resumes, write summaries, suggest skills, prepare career objectives and practice interviews. Give clear, helpful answers."
    }
});

res.json({
    success: true,
    answer: response.text
});
        res.json({
            success: true,
            answer: response.output_text
        });

    } catch (error) {
    console.error("Gemini Error:", error.message);

    res.status(500).json({
        success: false,
        message: "AI is temporarily unavailable. Please try again."
    });
}
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});