
import { supabase } from './supabase';

export interface TrackingEvent {
    event_name: string;
    page_url?: string;
    element_id?: string;
    event_data?: any;
    user_id?: string;
}

export async function trackEvent(event: TrackingEvent) {
    // In a real app, you might batch these or use a beacon
    try {
        await supabase.from('tracking_events').insert({
            event_name: event.event_name,
            page_url: typeof window !== 'undefined' ? window.location.href : '',
            element_id: event.element_id,
            event_data: event.event_data,
            user_id: event.user_id
        });
    } catch (e) {
        console.error('Failed to track event', e);
    }
}
