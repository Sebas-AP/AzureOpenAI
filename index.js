const apiKey = "sads";
const apiVersion = "2024-04-01-preview";
const endpoint = "sdaff";
const modelName = "gpt-35-turbo";
const deployment = "gpt-35-turbo";
const options = { endpoint, apiKey, deployment, apiVersion }

const client = new AzureOpenAI(options);

import { AzureOpenAI } from "openai";

export async function main() {

  const apiKey = "asdfg";
  const apiVersion = "2024-04-01-preview";
  const options = { endpoint, apiKey, deployment, apiVersion }

  const client = new AzureOpenAI(options);

  const response = await client.chat.completions.create({
    messages: [
      { role:"system", content: "Eres un experto en diseño de interfaces web" },
      { role:"user", content: "Que colores usarias para hacer una pagina web para una panaderia?" }
    ],
    max_tokens: 1024,
      temperature: 1,
      top_p: 1,
      model: modelName
  });

  if (response?.error !== undefined && response.status !== "200") {
    throw response.error;
  }
  console.log(response.choices[0].message.content);
}

main().catch((err) => {
  console.error("The sample encountered an error:", err);
});