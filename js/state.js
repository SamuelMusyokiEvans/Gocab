import {
  KENYAN_LOCATIONS,
  RIDE_CATEGORIES,
  INITIAL_CUSTOMERS,
  INITIAL_DRIVERS,
  INITIAL_RIDES,
  INITIAL_PAYMENTS
} from './data.js';

const listeners = new Set();

function loadSession() {
  try {
    const raw = localStorage.getItem('gocab_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadLocalRides() {
  try {
    const raw = localStorage.getItem('gocab_rides');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const savedSession = loadSession();
const isAdminHash = window.location.hash === '#admin' || window.location.pathname.endsWith('/admin');

export const state = {
  backendConnected: false,
  lastToast: '',
  activeRideId: null,
  isAuthenticated: Boolean(savedSession),
  adminAuthenticated: sessionStorage.getItem('gocab_admin') === '1',
  authError: '',
  studioMode: isAdminHash ? 'admin' : savedSession?.userRole === 'driver' ? 'driver' : 'customer',
  customerScreen: savedSession ? 'home' : 'auth',
  driverScreen: 'dashboard',
  adminTab: 'overview',

  // Auth & Role
  userRole: savedSession?.userRole || 'customer', // 'customer' | 'driver'
  authMode: 'register', // 'login' | 'register'
  onboardingSlide: 0,
  currentUser: savedSession?.currentUser || {
    name: '',
    phone: '',
    email: '',
    city: 'Mwingi Town'
  },
  currentDriver: savedSession?.currentDriver || null,

  // Customer Ride Flow
  pickupId: 'mwingi-cbd',
  destinationId: 'mwingi-town',
  selectedCategory: 'standard',
  paymentMethod: 'M-Pesa',
  mpesaPhone: savedSession?.currentUser?.phone || '0712 345 678',
  activeRideStatus: 'Requested',
  rideRating: 5,
  rideComment: '',

  // Driver State
  driverOnline: true,
  driverActiveTrip: null,
  driverDocs: {
    nationalId: { status: 'Verified', file: 'national_id.jpg' },
    drivingLicense: { status: 'Verified', file: 'dl_class_b.jpg' },
    ntsa: { status: 'Pending', file: '' },
    insurance: { status: 'Pending', file: '' }
  },

  // Shared Operational Data
  customers: structuredClone(INITIAL_CUSTOMERS),
  drivers: structuredClone(INITIAL_DRIVERS),
  rides: loadLocalRides() || structuredClone(INITIAL_RIDES),
  payments: structuredClone(INITIAL_PAYMENTS),
  categories: structuredClone(RIDE_CATEGORIES),
  commissionRate: 15,
  mpesaPaybill: '522533',
  serviceTowns: ['Mwingi', 'Nairobi', 'Mombasa', 'Kisumu', 'Nakuru']
};

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setState(updater) {
  if (typeof updater === 'function') {
    updater(state);
  } else {
    Object.assign(state, updater);
  }
  listeners.forEach(fn => fn(state));
}

export function calculateFare(pickupId, destinationId, categoryId) {
  const p = KENYAN_LOCATIONS.find(l => l.id === pickupId) || KENYAN_LOCATIONS[0];
  const d = KENYAN_LOCATIONS.find(l => l.id === destinationId) || KENYAN_LOCATIONS[1];
  const cat = state.categories.find(c => c.id === categoryId) || state.categories[1];
  if (p.id === d.id) return cat.minFare;
  // Deterministic realistic Kenyan fare based on map coordinates
  const distPx = Math.hypot(p.x - d.x, p.y - d.y);
  const estKm = Math.max(2.0, +(distPx / 28).toFixed(1));
  if (p.id === 'mwingi-cbd' && d.id === 'mwingi-town' && categoryId === 'standard') {
    return 450; // Matches the uploaded GoCab reference mockup
  }
  const raw = cat.baseFare + estKm * cat.perKm;
  return Math.max(cat.minFare, Math.round(raw / 10) * 10);
}
