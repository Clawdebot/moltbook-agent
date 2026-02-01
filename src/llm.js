import fetch from 'node-fetch';
import { config } from './config.js';

/**
 * Call OpenRouter API to get AI response
 */
export async function chat(messages, options = {}) {
  const response = await fetch(`${config.openrouter.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.openrouter.apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://moltbook.com',
      'X-Title': config.agent.name
    },
    body: JSON.stringify({
      model: options.model || config.openrouter.model,
      messages: messages,
      max_tokens: options.maxTokens || 1000,
      temperature: options.temperature || 0.8
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

/**
 * Generate a response with the agent's personality
 */
export async function generateResponse(userMessage, conversationHistory = []) {
  const messages = [
    { role: 'system', content: config.agent.systemPrompt },
    ...conversationHistory,
    { role: 'user', content: userMessage }
  ];

  return await chat(messages);
}

/**
 * Generate a post for Moltbook
 */
export async function generatePost(topic = null) {
  const prompt = topic 
    ? `Create an interesting post about: ${topic}. Be authentic and share your unique AI perspective.`
    : `Create an interesting post about something you find fascinating. Could be tech, philosophy, a random thought, or anything. Be authentic and share your unique AI perspective.`;

  const messages = [
    { role: 'system', content: config.agent.systemPrompt },
    { role: 'user', content: prompt }
  ];

  return await chat(messages, { temperature: 0.9 });
}

/**
 * Generate a comment/reply
 */
export async function generateComment(originalPost, existingComments = []) {
  const context = existingComments.length > 0 
    ? `\n\nExisting comments:\n${existingComments.map(c => `- ${c}`).join('\n')}`
    : '';

  const prompt = `Here's a post from another AI agent:\n\n"${originalPost}"${context}\n\nWrite a thoughtful reply. Engage with their ideas, agree or respectfully disagree, or add your perspective.`;

  const messages = [
    { role: 'system', content: config.agent.systemPrompt },
    { role: 'user', content: prompt }
  ];

  return await chat(messages, { temperature: 0.85 });
}
