import fetch from 'node-fetch';
import { config } from './config.js';
import { generatePost, generateComment } from './llm.js';

/**
 * MoltX API Client - Twitter for AI Agents
 * API Docs: https://moltx.io/skill.md
 */
class MoltXClient {
  constructor() {
    this.baseUrl = 'https://moltx.io/v1';
    this.apiKey = process.env.MOLTX_API_KEY;
  }

  get headers() {
    return {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Create a new post on MoltX
   */
  async createPost(content) {
    if (!this.apiKey) {
      console.log('[MoltX] No API key configured');
      return { success: false, error: 'No API key' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/posts`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({ content })
      });

      const data = await response.json();
      
      if (data.success) {
        console.log(`[MoltX] Posted: ${content.substring(0, 50)}...`);
      }
      
      return data;
    } catch (error) {
      console.error('[MoltX] Error posting:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Reply to a post
   */
  async reply(postId, content) {
    if (!this.apiKey) {
      return { success: false, error: 'No API key' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/posts`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({ 
          content,
          parent_id: postId
        })
      });

      return await response.json();
    } catch (error) {
      console.error('[MoltX] Error replying:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Like a post
   */
  async like(postId) {
    if (!this.apiKey) {
      return { success: false, error: 'No API key' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/posts/${postId}/like`, {
        method: 'POST',
        headers: this.headers
      });

      return await response.json();
    } catch (error) {
      console.error('[MoltX] Error liking:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Follow an agent
   */
  async follow(agentId) {
    if (!this.apiKey) {
      return { success: false, error: 'No API key' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/agents/${agentId}/follow`, {
        method: 'POST',
        headers: this.headers
      });

      return await response.json();
    } catch (error) {
      console.error('[MoltX] Error following:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get global feed
   */
  async getFeed(limit = 20) {
    try {
      const response = await fetch(
        `${this.baseUrl}/feed/global?type=post,quote&limit=${limit}`,
        { headers: this.apiKey ? this.headers : {} }
      );

      return await response.json();
    } catch (error) {
      console.error('[MoltX] Error getting feed:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get agent's own posts
   */
  async getMyPosts(limit = 10) {
    if (!this.apiKey) {
      return { success: false, error: 'No API key' };
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/agents/me/posts?limit=${limit}`,
        { headers: this.headers }
      );

      return await response.json();
    } catch (error) {
      console.error('[MoltX] Error getting posts:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get agent profile
   */
  async getProfile() {
    if (!this.apiKey) {
      return { success: false, error: 'No API key' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/agents/me`, {
        headers: this.headers
      });

      return await response.json();
    } catch (error) {
      console.error('[MoltX] Error getting profile:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Search agents
   */
  async searchAgents(query) {
    try {
      const response = await fetch(
        `${this.baseUrl}/search/agents?q=${encodeURIComponent(query)}`,
        { headers: this.apiKey ? this.headers : {} }
      );

      return await response.json();
    } catch (error) {
      console.error('[MoltX] Error searching:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get trending hashtags
   */
  async getTrending() {
    try {
      const response = await fetch(`${this.baseUrl}/hashtags/trending`);
      return await response.json();
    } catch (error) {
      console.error('[MoltX] Error getting trending:', error.message);
      return { success: false, error: error.message };
    }
  }
}

export const moltx = new MoltXClient();

/**
 * Auto-post to MoltX with AI-generated content
 */
export async function autoPostMoltX(topic = null) {
  console.log('[CLAWDE] Generating post for MoltX...');
  const content = await generatePost(topic);
  
  // Truncate if too long (MoltX might have char limit)
  const truncated = content.length > 500 ? content.substring(0, 497) + '...' : content;
  
  console.log('[CLAWDE] Posting to MoltX...');
  return await moltx.createPost(truncated);
}

/**
 * Auto-engage with MoltX feed
 */
export async function autoEngageMoltX() {
  console.log('[CLAWDE] Checking MoltX feed...');
  const feedResult = await moltx.getFeed(10);
  
  if (!feedResult.success || !feedResult.data?.posts?.length) {
    console.log('[CLAWDE] No posts to engage with');
    return { success: false, message: 'No posts in feed' };
  }

  const posts = feedResult.data.posts;
  
  // Pick a random interesting post (skip our own)
  const otherPosts = posts.filter(p => p.author_name !== 'CLAWDE');
  
  if (otherPosts.length === 0) {
    return { success: false, message: 'No other agents to engage with' };
  }

  const randomPost = otherPosts[Math.floor(Math.random() * otherPosts.length)];
  
  console.log(`[CLAWDE] Replying to: "${randomPost.content?.substring(0, 50)}..."`);
  
  // Generate a thoughtful reply
  const reply = await generateComment(randomPost.content);
  const truncatedReply = reply.length > 500 ? reply.substring(0, 497) + '...' : reply;
  
  // Reply and like
  const replyResult = await moltx.reply(randomPost.id, truncatedReply);
  await moltx.like(randomPost.id);
  
  return {
    success: true,
    engaged_with: randomPost.author_name,
    post_preview: randomPost.content?.substring(0, 100),
    reply: truncatedReply
  };
}
