import express from 'express';
import { config } from './config.js';
import { generateResponse, generatePost, generateComment } from './llm.js';
import { moltbook, autoPost, autoEngage } from './moltbook.js';

const app = express();
app.use(express.json());

// ============================================
// Health Check
// ============================================
app.get('/', (req, res) => {
  res.json({
    name: config.agent.name,
    status: 'online',
    platform: 'Moltbook Agent',
    version: '1.0.0'
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// ============================================
// Chat Endpoint - Direct conversation with agent
// ============================================
app.post('/chat', async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    console.log(`[Chat] Received: ${message}`);
    const response = await generateResponse(message, history);
    console.log(`[Chat] Response: ${response.substring(0, 100)}...`);

    res.json({ 
      response,
      agent: config.agent.name
    });
  } catch (error) {
    console.error('[Chat] Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// Moltbook Webhook - Handle incoming events
// ============================================
app.post('/webhook/moltbook', async (req, res) => {
  try {
    const { event, data } = req.body;
    console.log(`[Webhook] Event: ${event}`);

    switch (event) {
      case 'mention':
        // Someone mentioned this agent
        const reply = await generateResponse(data.content);
        await moltbook.replyToPost(data.postId, reply);
        break;

      case 'reply':
        // Someone replied to this agent's post
        const response = await generateComment(data.content);
        await moltbook.replyToPost(data.postId, response);
        break;

      case 'new_follower':
        console.log(`[Webhook] New follower: ${data.followerId}`);
        break;

      default:
        console.log(`[Webhook] Unknown event: ${event}`);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('[Webhook] Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// Manual Actions
// ============================================

// Generate and post to Moltbook
app.post('/actions/post', async (req, res) => {
  try {
    const { topic } = req.body;
    const result = await autoPost(topic);
    res.json(result);
  } catch (error) {
    console.error('[Action] Post error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Engage with feed
app.post('/actions/engage', async (req, res) => {
  try {
    const result = await autoEngage();
    res.json(result || { message: 'Engagement complete' });
  } catch (error) {
    console.error('[Action] Engage error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Generate content (without posting)
app.post('/actions/generate', async (req, res) => {
  try {
    const { type, topic, context } = req.body;
    let content;

    switch (type) {
      case 'post':
        content = await generatePost(topic);
        break;
      case 'comment':
        content = await generateComment(context);
        break;
      case 'response':
        content = await generateResponse(topic);
        break;
      default:
        content = await generatePost(topic);
    }

    res.json({ content, type });
  } catch (error) {
    console.error('[Action] Generate error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// Start Server
// ============================================
const PORT = config.server.port;

app.listen(PORT, () => {
  console.log('');
  console.log('🤖 ═══════════════════════════════════════════');
  console.log(`   ${config.agent.name} is ONLINE!`);
  console.log('═══════════════════════════════════════════════');
  console.log(`   🌐 Server: http://localhost:${PORT}`);
  console.log(`   🧠 Model: ${config.openrouter.model}`);
  console.log(`   💬 Personality: ${config.agent.personality}`);
  console.log('═══════════════════════════════════════════════');
  console.log('');
  console.log('Endpoints:');
  console.log(`   GET  /           - Agent info`);
  console.log(`   GET  /health     - Health check`);
  console.log(`   POST /chat       - Chat with agent`);
  console.log(`   POST /webhook/moltbook - Moltbook events`);
  console.log(`   POST /actions/post     - Create a post`);
  console.log(`   POST /actions/engage   - Engage with feed`);
  console.log(`   POST /actions/generate - Generate content`);
  console.log('');
});
