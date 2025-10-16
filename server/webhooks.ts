import { db } from "./db";
import { webhookEndpoints, webhookDeliveries } from "@shared/schema";
import { eq, and } from "drizzle-orm";

export interface WebhookPayload {
  event: string;
  data: any;
  timestamp: string;
}

export async function triggerWebhook(event: string, data: any, userId?: string) {
  try {
    // Get all active webhooks for this event
    const conditions = [eq(webhookEndpoints.active, 1)];
    
    // Optionally filter by user if provided
    if (userId) {
      conditions.push(eq(webhookEndpoints.userId, userId));
    }
    
    const webhooks = await db
      .select()
      .from(webhookEndpoints)
      .where(and(...conditions));
    
    // Filter webhooks by event type
    const matchingWebhooks = webhooks.filter(webhook => 
      webhook.events && (webhook.events.includes(event) || webhook.events.includes('*'))
    );
    
    // Trigger each webhook
    const deliveryPromises = matchingWebhooks.map(webhook => 
      deliverWebhook(webhook, { event, data, timestamp: new Date().toISOString() })
    );
    
    await Promise.allSettled(deliveryPromises);
  } catch (error) {
    console.error(`Error triggering webhooks for event ${event}:`, error);
  }
}

async function deliverWebhook(
  webhook: typeof webhookEndpoints.$inferSelect, 
  payload: WebhookPayload,
  attempt: number = 1
): Promise<void> {
  const maxRetries = 3;
  const delivery = {
    id: crypto.randomUUID(),
    webhookId: webhook.id,
    event: payload.event,
    payload: payload,
    attempts: attempt,
    success: 0,
    statusCode: null,
    response: null,
    createdAt: new Date(),
  };
  
  try {
    // Record delivery attempt
    await db.insert(webhookDeliveries).values(delivery);
    
    // Make the HTTP request
    const response = await fetch(webhook.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'InfluencerHub-Webhook/1.0',
        ...(webhook.secret ? { 'X-Webhook-Secret': webhook.secret } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });
    
    const responseBody = await response.text().catch(() => '');
    
    // Update delivery record
    await db
      .update(webhookDeliveries)
      .set({
        success: response.ok ? 1 : 0,
        statusCode: response.status,
        response: responseBody.substring(0, 1000), // Limit response body size
      })
      .where(eq(webhookDeliveries.id, delivery.id));
    
    // Retry on failure if attempts remain
    if (!response.ok && attempt < maxRetries) {
      const retryDelay = Math.pow(2, attempt) * 1000; // Exponential backoff
      setTimeout(() => {
        deliverWebhook(webhook, payload, attempt + 1);
      }, retryDelay);
    }
  } catch (error: any) {
    console.error(`Webhook delivery failed for ${webhook.url}:`, error);
    
    // Update delivery record with error
    await db
      .update(webhookDeliveries)
      .set({
        success: 0,
        response: error.message?.substring(0, 1000),
      })
      .where(eq(webhookDeliveries.id, delivery.id));
    
    // Retry on failure if attempts remain
    if (attempt < maxRetries) {
      const retryDelay = Math.pow(2, attempt) * 1000; // Exponential backoff
      setTimeout(() => {
        deliverWebhook(webhook, payload, attempt + 1);
      }, retryDelay);
    }
  }
}

// Campaign event helpers
export async function notifyCampaignStatusChange(campaignId: string, oldStatus: string, newStatus: string, userId?: string) {
  await triggerWebhook('campaign.status_changed', {
    campaignId,
    oldStatus,
    newStatus,
  }, userId);
}

export async function notifyCampaignCreated(campaign: any, userId?: string) {
  await triggerWebhook('campaign.created', {
    campaign,
  }, userId);
}
