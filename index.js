const express = require("express");
const session = require("express-session");
const axios = require("axios");
const dotenv = require("dotenv");
const summarizeEmail = require("./summarizer");

dotenv.config();

const app = express();
app.use(express.json());
app.use(session({ secret: "freelancerai", resave: false, saveUninitialized: true }));

const redirect_uri = process.env.REDIRECT_URI;

app.get("/", (req, res) => {
  res.send("✅ AI Email Summary App is Running!");
});

app.get("/auth", (req, res) => {
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${process.env.GOOGLE_CLIENT_ID}&redirect_uri=${redirect_uri}&response_type=code&scope=email%20https://www.googleapis.com/auth/gmail.readonly&access_type=offline`;
  res.redirect(authUrl);
});

app.get("/oauth2callback", async (req, res) => {
  const code = req.query.code;
  try {
    const response = await axios.post("https://oauth2.googleapis.com/token", null, {
      params: {
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri,
        grant_type: "authorization_code",
      },
    });

    req.session.access_token = response.data.access_token;
    res.redirect("/summary");
  } catch (error) {
    res.status(500).send("Error exchanging code for token.");
  }
});

app.get("/summary", async (req, res) => {
  const token = req.session.access_token;
  if (!token) return res.redirect("/auth");

  try {
    const gmailResponse = await axios.get("https://gmail.googleapis.com/gmail/v1/users/me/messages", {
      headers: { Authorization: `Bearer ${token}` },
      params: { maxResults: 1 },
    });

    const messageId = gmailResponse.data.messages[0].id;
    const messageData = await axios.get(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const rawBody = messageData.data.snippet;
    const summary = await summarizeEmail(rawBody);
    res.send(`<h3>Email Summary:</h3><p>${summary}</p>`);
  } catch (err) {
    res.status(500).send("Error getting emails.");
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
