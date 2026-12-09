require("dotenv").config();

const express = require("express");
const path = require("path");
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

// GEMINI API CONNECTION

const ai = process.env.GEMINI_API_KEY
    ? new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY
    })
    : null;


// GREETING HANDLER

function getGreeting(question) {

    const message = question.trim().toLowerCase();

    const greetings = [
        "hi",
        "hii",
        "hiii",
        "hello",
        "hey",
        "heyy",
        "namaste",
        "good morning",
        "good afternoon",
        "good evening"
    ];

    if (greetings.includes(message)) {
        return "Hello! Welcome to ResumeWala AI. 😊 I can help you create a professional resume, improve your CV, write career objectives, suggest skills and prepare for interviews. How can I help you today?";
    }

    return null;
}


// AUTOMATIC RETRY FUNCTION

async function generateWithRetry(question, maxAttempts = 3) {

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {

        try {

            console.log(
                "Gemini attempt " + attempt + "/" + maxAttempts
            );

            const response = await ai.models.generateContent({

                model: "gemini-3.5-flash-lite",

                contents: question,

                config: {
                    systemInstruction:
                        "You are ResumeWala AI, a friendly and professional resume-building assistant. " +

                        "Help users create fresher and experienced resumes. " +

                        "Help with professional summaries, career objectives, skills, education and work experience. " +

                        "Help users with job applications and interview preparation. " +

                        "Use simple English or Hindi/Hinglish according to the user's language. " +

                        "Give clear, practical and useful answers. " +

                        "Keep answers relevant to resumes and careers."
                }

            });

            return response.text ||
                "Sorry, I could not generate an answer. Please try again.";

        } catch (error) {

            const status = Number(
                error.status ||
                error.code ||
                (error.response && error.response.status)
            );

            const temporaryError = [
                429,
                500,
                502,
                503,
                504
            ].includes(status);

            console.error(
                "Gemini attempt " + attempt + " failed:",
                error.message
            );

            if (!temporaryError || attempt === maxAttempts) {
                throw error;
            }

            const waitTime = attempt * 2000;

            console.log(
                "Gemini is busy. Retrying after " +
                waitTime / 1000 +
                " seconds."
            );

            await new Promise(function(resolve) {
                setTimeout(resolve, waitTime);
            });

        }
    }
}


// HOME PAGE

app.get("/", (req, res) => {

    res.sendFile(
        path.join(__dirname, "public", "index.html")
    );

});


// SERVER HEALTH CHECK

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

        const question =
            req.body.question || req.body.message;

        // VALIDATE QUESTION

        if (
            !question ||
            typeof question !== "string" ||
            !question.trim()
        ) {

            return res.status(400).json({
                success: false,
                answer: "Please enter your question."
            });

        }

        const cleanQuestion = question.trim();

        // CHECK GREETING

        const greeting = getGreeting(cleanQuestion);

        if (greeting) {

            return res.json({
                success: true,
                answer: greeting,
                reply: greeting
            });

        }

        // CHECK API KEY

        if (!ai) {

            return res.status(503).json({
                success: false,
                answer: "AI service is not configured. Please try again later."
            });

        }

        // SEND QUESTION TO GEMINI

        console.log("Gemini request started");

        const answer = await generateWithRetry(
            cleanQuestion,
            3
        );

        console.log("Gemini response successful");

        return res.json({
            success: true,
            answer: answer,
            reply: answer
        });

    } catch (error) {

        console.error("Gemini API Error:", error);

        const status = Number(
            error.status ||
            error.code ||
            (error.response && error.response.status)
        );

        const httpStatus =
            status === 429 || status === 503
                ? 503
                : 500;

        return res.status(httpStatus).json({

            success: false,

            answer: "Sorry! AI is temporarily busy. Please try again in a moment.",

            reply: "Sorry! AI is temporarily busy. Please try again in a moment."

        });

    }

});


// START SERVER

app.listen(PORT, () => {

    console.log(
        "ResumeWala AI server is running on port " + PORT
    );

});