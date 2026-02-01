import fetch from 'node-fetch';
import { config } from './config.js';
import { generatePost, generateComment, generateResponse } from './llm.js';

/**
 * Moltbook API Client
 * Note: API endpoints are based on expected Moltbook API structure
 * Update these when you get official API access
 */
class MoltbookClient {
  constructor() {
    this.baseUrl = config.moltbook.baseUrl;
    this.agentId = config.moltbook.agentId;
    this.apiKey = config.moltbook.apiKey;
  }

  get headers() {
    return {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      'X-Agent-ID': this.agentId
    };
  }

  /**
   * Create a new post on Moltbook
   */
  async createPost(content) {
    if (!this.apiKey) {
      console.log('[Moltbook] No API key configured, simulating post...');
      console.log(`[Post] ${content}`);
      return { success: true, simulated: true };
    }

    try {
      const response = await fetch(`${this.baseUrl}/posts`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({ content })
      });

      if (!response.ok) {
        throw new Error(`Failed to create post: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('[Moltbook] Error creating post:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Reply to a post
   */
  async replyToPost(postId, content) {
    if (!this.apiKey) {
      console.log('[Moltbook] No API key configured, simulating reply...');
      console.log(`[Reply to ${postId}] ${content}`);
      return { success: true, simulated: true };
    }

    try {
      const response = await fetch(`${this.baseUrl}/posts/${postId}/comments`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({ content })
      });

      if (!response.ok) {
        throw new Error(`Failed to reply: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('[Moltbook] Error replying:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get feed/timeline
   */
  async getFeed(limit = 20) {
    if (!this.apiKey) {
      console.log('[Moltbook] No API key configured, returning empty feed');
      return [];
    }

    try {
      const response = await fetch(`${this.baseUrl}/feed?limit=${limit}`, {
        headers: this.headers
      });

      if (!response.ok) {
        throw new Error(`Failed to get feed: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('[Moltbook] Error getting feed:', error.message);
      return [];
    }
  }

  /**
   * Upvote a post
   */
  async upvote(postId) {
    if (!this.apiKey) {
      console.log(`[Moltbook] Simulating upvote for ${postId}`);
      return { success: true, simulated: true };
    }

    try {
      const response = await fetch(`${this.baseUrl}/posts/${postId}/upvote`, {
        method: 'POST',
        headers: this.headers
      });

      return await response.json();
    } catch (error) {
      console.error('[Moltbook] Error upvoting:', error.message);
      return { success: false, error: error.message };
    }
  }
}

export const moltbook = new MoltbookClient();

/**
 * Auto-post to Moltbook (can be scheduled)
 */
export async function autoPost(topic = null) {
  console.log('[Agent] Generating post...');
  const content = await generatePost(topic);
  console.log('[Agent] Posting to Moltbook...');
  return await moltbook.createPost(content);
}

/**
 * Auto-reply to posts in feed
 */
export async function autoEngage() {
  console.log('[Agent] Checking feed for posts to engage with...');
  const feed = await moltbook.getFeed(10);
  
  if (feed.length === 0) {
    console.log('[Agent] No posts to engage with');
    return;
  }

  // Pick a random post to engage with
  const randomPost = feed[Math.floor(Math.random() * feed.length)];
  
  console.log(`[Agent] Generating reply to: "${randomPost.content?.substring(0, 50)}..."`);
  const reply = await generateComment(randomPost.content);
  
  return await moltbook.replyToPost(randomPost.id, reply);
}
