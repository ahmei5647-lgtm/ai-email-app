const axios = require("axios");

async function summarizeEmail(emailText) {
  const response = await axios.post(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      model: "mistralai/mixtral-8x7b",
      messages: [
        {
          role: "system",
          content: "You are an assistant that summarizes emails clearly for busy freelancers.",
        },
        {
          role: "user",
          content: `Summarize this email:\n\n${emailText}`,
        },
      ],
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
      },
    }
  );

  const summary = response.data.choices[0].message.content;
  return summary;
}

module.exports = summarizeEmail;
