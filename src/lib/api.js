import { supabase } from './supabase';

/**
 * Unwrap a Supabase response and throw a normalized Error if it failed.
 */
function unwrap({ data, error }) {
  if (error) {
    throw new Error(error.message || 'Database request failed');
  }
  return data;
}

// ============================================================================
// PROFILES
// ============================================================================

export async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to load user profile');
  }
  return data;
}

export async function upsertProfile(profile) {
  const res = await supabase
    .from('profiles')
    .upsert(profile, { onConflict: 'id' })
    .select()
    .single();
  return unwrap(res);
}

export async function updateProfile(userId, updates) {
  const res = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();
  return unwrap(res);
}

// ============================================================================
// CUSTOMER QUERIES & MUTATIONS
// ============================================================================

export async function listAvailableMechanics({ area, vehicleType } = {}) {
  let query = supabase
    .from('mechanics')
    .select('*')
    .eq('is_available', true)
    .order('rating', { ascending: false });

  if (area && area !== 'All') {
    query = query.eq('area', area);
  }
  if (vehicleType && vehicleType !== 'All') {
    query = query.contains('vehicle_types', [vehicleType]);
  }

  return unwrap(await query);
}

export async function getMechanicById(mechanicId) {
  const res = await supabase
    .from('mechanics')
    .select('*')
    .eq('id', mechanicId)
    .single();
  return unwrap(res);
}

export async function createBooking(payload) {
  let mechanicLat = payload.mechanic_lat ?? null;
  let mechanicLng = payload.mechanic_lng ?? null;

  if (payload.mechanic_id && (mechanicLat == null || mechanicLng == null)) {
    const mech = await getMechanicById(payload.mechanic_id);
    mechanicLat = mech?.latitude ?? null;
    mechanicLng = mech?.longitude ?? null;
  }

  const res = await supabase
    .from('bookings')
    .insert({
      ...payload,
      customer_lat: payload.customer_lat ?? null,
      customer_lng: payload.customer_lng ?? null,
      mechanic_lat: mechanicLat,
      mechanic_lng: mechanicLng,
      status: 'pending',
    })
    .select(`
      *,
      mechanic:mechanics(id, name, phone, area, specialty, base_visit_fee, latitude, longitude)
    `)
    .single();
  return unwrap(res);
}

export async function listMyBookings(customerId) {
  const res = await supabase
    .from('bookings')
    .select(`
      *,
      mechanic:mechanics(id, name, phone, area, specialty, rating, base_visit_fee),
      review:reviews(id, rating, comment, created_at)
    `)
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });
  return unwrap(res);
}

export async function cancelBooking(bookingId, customerId) {
  const res = await supabase
    .from('bookings')
    .update({ status: 'cancelled' })
    .eq('id', bookingId)
    .eq('customer_id', customerId)
    .in('status', ['pending', 'accepted'])
    .select()
    .single();
  return unwrap(res);
}

export async function createReview(payload) {
  const res = await supabase
    .from('reviews')
    .insert(payload)
    .select()
    .single();
  return unwrap(res);
}

export async function listMechanicReviews(mechanicId) {
  const res = await supabase
    .from('reviews')
    .select(`
      *,
      customer:profiles(id, full_name)
    `)
    .eq('mechanic_id', mechanicId)
    .order('created_at', { ascending: false });
  return unwrap(res);
}

// ============================================================================
// MECHANIC QUERIES & MUTATIONS
// ============================================================================

export async function getMyMechanicProfile(profileId) {
  const { data, error } = await supabase
    .from('mechanics')
    .select('*')
    .eq('profile_id', profileId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to load mechanic profile');
  }
  return data;
}

export async function createMechanicProfile(payload) {
  const res = await supabase
    .from('mechanics')
    .insert({
      profile_id: payload.profile_id,
      name: payload.name,
      phone: payload.phone,
      area: payload.area,
      specialty: payload.specialty,
      vehicle_types: payload.vehicle_types,
      base_visit_fee: Number(payload.base_visit_fee ?? 199),
      experience_years: Number(payload.experience_years ?? 5),
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      is_available: true,
    })
    .select()
    .single();
  return unwrap(res);
}

export async function toggleMechanicAvailability(mechanicId, isAvailable) {
  const res = await supabase
    .from('mechanics')
    .update({ is_available: isAvailable })
    .eq('id', mechanicId)
    .select()
    .single();
  return unwrap(res);
}

export async function listMechanicBookings(mechanicId) {
  const res = await supabase
    .from('bookings')
    .select(`
      *,
      customer:profiles(id, full_name, phone, city)
    `)
    .or(`mechanic_id.eq.${mechanicId},and(status.eq.pending,mechanic_id.is.null)`)
    .order('created_at', { ascending: false });
  return unwrap(res);
}

export async function acceptBooking(bookingId, mechanicId, extra = {}) {
  const res = await supabase
    .from('bookings')
    .update({
      mechanic_id: mechanicId,
      status: 'accepted',
      ...extra,
    })
    .eq('id', bookingId)
    .eq('status', 'pending')
    .select(`
      *,
      customer:profiles(id, full_name, phone, city)
    `)
    .single();
  return unwrap(res);
}

export async function updateBookingStatus(bookingId, status, extra = {}) {
  const res = await supabase
    .from('bookings')
    .update({
      status,
      ...extra,
    })
    .eq('id', bookingId)
    .select(`
      *,
      customer:profiles(id, full_name, phone, city)
    `)
    .single();
  return unwrap(res);
}

// ============================================================================
// ADMIN QUERIES & MUTATIONS
// ============================================================================

export async function listAllProfiles() {
  const res = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  return unwrap(res);
}

export async function listAllMechanics() {
  const res = await supabase
    .from('mechanics')
    .select('*')
    .order('created_at', { ascending: false });
  return unwrap(res);
}

export async function createMechanic(payload) {
  const res = await supabase
    .from('mechanics')
    .insert(payload)
    .select()
    .single();
  return unwrap(res);
}

export async function updateMechanic(mechanicId, updates) {
  const res = await supabase
    .from('mechanics')
    .update(updates)
    .eq('id', mechanicId)
    .select()
    .single();
  return unwrap(res);
}

export async function deleteMechanic(mechanicId) {
  const { error } = await supabase
    .from('mechanics')
    .delete()
    .eq('id', mechanicId);

  if (error) {
    throw new Error(error.message || 'Failed to delete mechanic');
  }
  return true;
}

export async function listAllBookings() {
  const res = await supabase
    .from('bookings')
    .select(`
      *,
      customer:profiles(id, full_name, phone, city),
      mechanic:mechanics(id, name, phone, area, specialty)
    `)
    .order('created_at', { ascending: false });
  return unwrap(res);
}

export async function assignMechanicToBooking(bookingId, mechanicId) {
  const res = await supabase
    .from('bookings')
    .update({
      mechanic_id: mechanicId,
      status: 'accepted',
    })
    .eq('id', bookingId)
    .select(`
      *,
      customer:profiles(id, full_name, phone, city),
      mechanic:mechanics(id, name, phone, area, specialty)
    `)
    .single();
  return unwrap(res);
}

export async function adminUpdateBookingStatus(bookingId, status, extra = {}) {
  const res = await supabase
    .from('bookings')
    .update({
      status,
      ...extra,
    })
    .eq('id', bookingId)
    .select(`
      *,
      customer:profiles(id, full_name, phone, city),
      mechanic:mechanics(id, name, phone, area, specialty)
    `)
    .single();
  return unwrap(res);
}

export async function getAdminMetrics() {
  const [bookings, mechanics, profiles] = await Promise.all([
    listAllBookings(),
    listAllMechanics(),
    listAllProfiles(),
  ]);

  const completedBookings = bookings.filter((b) => b.status === 'completed');
  const totalRevenueInr = completedBookings.reduce(
    (sum, b) => sum + (b.final_price ?? b.estimated_price ?? 0),
    0
  );

  const completedCount = completedBookings.length;
  const totalBookings = bookings.length;
  const completedRate =
    totalBookings > 0 ? Math.round((completedCount / totalBookings) * 100) : 0;

  return {
    totalBookings,
    pendingBookings: bookings.filter((b) => b.status === 'pending').length,
    activeBookings: bookings.filter((b) =>
      ['accepted', 'in_progress'].includes(b.status)
    ).length,
    completedBookings: completedCount,
    completedRate,
    totalMechanics: mechanics.length,
    availableMechanics: mechanics.filter((m) => m.is_available).length,
    totalCustomers: profiles.filter((p) => p.role === 'customer').length,
    totalUsers: profiles.length,
    totalRevenueInr,
  };
}

// ============================================================================
// REALTIME SUBSCRIPTIONS
// ============================================================================

export function subscribeToCustomerBookings(customerId, onChange) {
  const channel = supabase
    .channel(`customer-bookings-${customerId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'bookings',
        filter: `customer_id=eq.${customerId}`,
      },
      (payload) => {
        if (onChange) {
          onChange(payload);
        }
      }
    )
    .subscribe();

  return channel;
}

export function subscribeToMechanicBookings(mechanicId, onChange) {
  const channel = supabase
    .channel(`mechanic-bookings-${mechanicId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'bookings',
        filter: `mechanic_id=eq.${mechanicId}`,
      },
      (payload) => {
        if (onChange) {
          onChange(payload);
        }
      }
    )
    .subscribe();

  return channel;
}

export function unsubscribeChannel(channel) {
  if (channel) {
    return supabase.removeChannel(channel);
  }
  return Promise.resolve('ok');
}

// ============================================================================
// GEOLOCATION, LIVE TRACKING & REAL-TIME CHAT
// ============================================================================

export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  if (
    lat1 == null ||
    lng1 == null ||
    lat2 == null ||
    lng2 == null
  ) {
    return null;
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function estimateEtaMinutes(distanceKm) {
  if (distanceKm == null) return null;
  return Math.max(4, Math.round(distanceKm * 5));
}

export async function updateMechanicLocation(mechanicId, lat, lng) {
  const res = await supabase
    .from('mechanics')
    .update({ latitude: lat, longitude: lng })
    .eq('id', mechanicId)
    .select()
    .single();
  return unwrap(res);
}

export async function updateBookingLocation(bookingId, role, lat, lng) {
  const coords =
    role === 'mechanic'
      ? { mechanic_lat: lat, mechanic_lng: lng }
      : { customer_lat: lat, customer_lng: lng };

  const res = await supabase
    .from('bookings')
    .update(coords)
    .eq('id', bookingId)
    .select()
    .single();
  return unwrap(res);
}

export async function getMessages(bookingId) {
  const res = await supabase
    .from('messages')
    .select(`
      *,
      sender:profiles(id, full_name, role)
    `)
    .eq('booking_id', bookingId)
    .order('created_at', { ascending: true });
  return unwrap(res);
}

export async function sendMessage(bookingId, senderId, content) {
  const res = await supabase
    .from('messages')
    .insert({
      booking_id: bookingId,
      sender_id: senderId,
      content: content.trim(),
    })
    .select(`
      *,
      sender:profiles(id, full_name, role)
    `)
    .single();
  return unwrap(res);
}

export function subscribeToBookingMessages(bookingId, onMessage) {
  const channel = supabase
    .channel(`booking-messages-${bookingId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `booking_id=eq.${bookingId}`,
      },
      (payload) => {
        if (onMessage) {
          onMessage(payload.new);
        }
      }
    )
    .subscribe();

  return channel;
}
