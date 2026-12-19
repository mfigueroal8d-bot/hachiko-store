import fs from 'fs';
import path from 'path';
import { Subscriber } from '@/types';
import { getSupabaseAdmin } from './supabase';

const SUBSCRIBERS_FILE = path.join(process.cwd(), 'data', 'subscribers.json');

function ensureLocalSubscribersFile() {
  const dir = path.dirname(SUBSCRIBERS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(SUBSCRIBERS_FILE)) {
    fs.writeFileSync(SUBSCRIBERS_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

export async function saveSubscriber(
  subscriber: Subscriber
): Promise<{ stored: boolean; alreadySubscribed: boolean }> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    try {
      ensureLocalSubscribersFile();
      const raw = JSON.parse(fs.readFileSync(SUBSCRIBERS_FILE, 'utf-8'));
      const list: Subscriber[] = Array.isArray(raw) ? raw : [];
      const existsIdx = list.findIndex((s) => s.email === subscriber.email);
      if (existsIdx >= 0) {
        return { stored: true, alreadySubscribed: true };
      }
      list.unshift(subscriber);
      fs.writeFileSync(SUBSCRIBERS_FILE, JSON.stringify(list, null, 2), 'utf-8');
      return { stored: true, alreadySubscribed: false };
    } catch {
      return { stored: false, alreadySubscribed: false };
    }
  }

  // Check if already subscribed to prevent duplicate email bombing
  const { data: existing } = await supabase
    .from('subscribers')
    .select('id')
    .eq('email', subscriber.email)
    .maybeSingle();

  if (existing) {
    return { stored: true, alreadySubscribed: true };
  }

  const { error } = await supabase.from('subscribers').upsert(
    {
      id: subscriber.id,
      email: subscriber.email,
      phone: subscriber.phone || null,
      source: subscriber.source,
      created_at: subscriber.createdAt,
    },
    { onConflict: 'email' }
  );

  if (error) {
    console.warn('Supabase subscribers table notice:', error.message);
    return { stored: false, alreadySubscribed: false };
  }

  return { stored: true, alreadySubscribed: false };
}

export async function getSubscribers(): Promise<{ subscribers: Subscriber[]; tableReady: boolean }> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    try {
      ensureLocalSubscribersFile();
      const raw = JSON.parse(fs.readFileSync(SUBSCRIBERS_FILE, 'utf-8'));
      return { subscribers: Array.isArray(raw) ? raw : [], tableReady: true };
    } catch {
      return { subscribers: [], tableReady: true };
    }
  }

  const { data, error } = await supabase
    .from('subscribers')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    return { subscribers: [], tableReady: false };
  }

  return {
    tableReady: true,
    subscribers: (data || []).map((row: any) => ({
      id: row.id,
      email: row.email,
      phone: row.phone || undefined,
      source: row.source === 'footer_newsletter' ? 'footer_newsletter' : 'welcome_popup',
      createdAt: row.created_at,
    })),
  };
}
