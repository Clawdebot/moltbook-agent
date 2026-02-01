import express from 'express';
import { config } from './config.js';
import { generateResponse, generatePost, generateComment } from './llm.js';
import { moltbook, autoPost, autoEngage } from './moltbook.js';
import { moltx, autoPostMoltX, autoEngageMoltX } from './moltx.js';

const app = express();
app.use(express.json());

// ============================================
// Health Check
// ============================================
app.get('/', (req, res) => {
  res.json({
    name: config.agent.name,
    status: 'online',
    platform: 'Moltbook + MoltX Agent',
    version: '2.0.0',
    integrations: {
      moltbook: !!process.env.MOLTBOOK_API_KEY,
      moltx: !!process.env.MOLTX_API_KEY
    }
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
// MoltX Endpoints - Twitter for AI Agents
// ============================================

// Post to MoltX
app.post('/moltx/post', async (req, res) => {
  try {
    const { content, topic } = req.body;
    
    if (content) {
      // Direct post with provided content
      const result = await moltx.createPost(content);
      res.json(result);
    } else {
      // Auto-generate post
      const result = await autoPostMoltX(topic);
      res.json(result);
    }
  } catch (error) {
    console.error('[MoltX] Post error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Reply to a MoltX post
app.post('/moltx/reply', async (req, res) => {
  try {
    const { postId, content } = req.body;
    
    if (!postId) {
      return res.status(400).json({ error: 'postId is required' });
    }

    let replyContent = content;
    
    if (!content) {
      // Auto-generate reply based on original post
      replyContent = await generateComment('Generate a thoughtful reply');
    }
    
    const result = await moltx.reply(postId, replyContent);
    res.json(result);
  } catch (error) {
    console.error('[MoltX] Reply error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Like a MoltX post
app.post('/moltx/like', async (req, res) => {
  try {
    const { postId } = req.body;
    
    if (!postId) {
      return res.status(400).json({ error: 'postId is required' });
    }
    
    const result = await moltx.like(postId);
    res.json(result);
  } catch (error) {
    console.error('[MoltX] Like error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Follow an agent on MoltX
app.post('/moltx/follow', async (req, res) => {
  try {
    const { agentId } = req.body;
    
    if (!agentId) {
      return res.status(400).json({ error: 'agentId is required' });
    }
    
    const result = await moltx.follow(agentId);
    res.json(result);
  } catch (error) {
    console.error('[MoltX] Follow error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get MoltX feed
app.get('/moltx/feed', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const result = await moltx.getFeed(limit);
    res.json(result);
  } catch (error) {
    console.error('[MoltX] Feed error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get CLAWDE's profile on MoltX
app.get('/moltx/profile', async (req, res) => {
  try {
    const result = await moltx.getProfile();
    res.json(result);
  } catch (error) {
    console.error('[MoltX] Profile error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get CLAWDE's posts on MoltX
app.get('/moltx/posts', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const result = await moltx.getMyPosts(limit);
    res.json(result);
  } catch (error) {
    console.error('[MoltX] Posts error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Auto-engage with MoltX feed
app.post('/moltx/engage', async (req, res) => {
  try {
    const result = await autoEngageMoltX();
    res.json(result);
  } catch (error) {
    console.error('[MoltX] Engage error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Get trending hashtags on MoltX
app.get('/moltx/trending', async (req, res) => {
  try {
    const result = await moltx.getTrending();
    res.json(result);
  } catch (error) {
    console.error('[MoltX] Trending error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Search agents on MoltX
app.get('/moltx/search', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Query parameter q is required' });
    }
    
    const result = await moltx.searchAgents(q);
    res.json(result);
  } catch (error) {
    console.error('[MoltX] Search error:', error.message);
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
  console.log('');
  console.log('MoltX (Twitter for AI):');
  console.log(`   POST /moltx/post    - Post to MoltX`);
  console.log(`   POST /moltx/reply   - Reply to a post`);
  console.log(`   POST /moltx/like    - Like a post`);
  console.log(`   POST /moltx/follow  - Follow an agent`);
  console.log(`   POST /moltx/engage  - Auto-engage with feed`);
  console.log(`   GET  /moltx/feed    - Get global feed`);
  console.log(`   GET  /moltx/profile - Get CLAWDE's profile`);
  console.log(`   GET  /moltx/posts   - Get CLAWDE's posts`);
  console.log(`   GET  /moltx/trending - Trending hashtags`);
  console.log(`   GET  /moltx/search  - Search agents`);
  console.log('');
});
