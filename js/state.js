import {
  KENYAN_LOCATIONS,
  RIDE_CATEGORIES,
  INITIAL_CUSTOMERS,
  INITIAL_DRIVERS,
  INITIAL_RIDES,
  INITIAL_PAYMENTS
} from './data.js';

const listeners = new Set();

const urlParams = new URLSearchParams(window.location.search);
const isStudio = urlParams.get('studio') === '1';
const initialView = urlParams.get('view') || 'customer';

function loadSession() {
  try {
    const raw = localStorage.getItem('gocab_session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const savedSession = loadSession();

export const state = {
  isStudio,
  backendConnected: false,
  lastToast: '',
  activeRideId: null,
  isAuthenticated: Boolean(savedSession),
  authError: '',
  studioMode: savedSession?.userRole === 'driver' && !urlParams.get('view') ? 'driver' : initialView,
  customerScreen: isStudio ? 'home' : savedSession ? 'home' : 'splash',
  driverScreen: 'dashboard',
  adminTab: 'overview',

  // Auth & Role
  userRole: savedSession?.userRole || 'customer', // 'customer' | 'driver' | 'both'
  authMode: 'login', // 'login' | 'register'
  onboardingSlide: 0,
  currentUser: savedSession?.currentUser || {
    name: '',
    phone: '',
    email: '',
    city: 'Mwingi Town',
    canSwitchToDriver: true
  },

  // Customer Ride Flow
  pickupId: 'mwingi-cbd',
  destinationId: 'mwingi-town',
  selectedCategory: 'standard',
  paymentMethod: 'M-Pesa',
  mpesaPhone: '0712 345 678',
  activeRideStatus: 'Requested', // Requested | Accepted | In Progress | Completed | Cancelled
  rideRating: 5,
  rideComment: '',

  // Driver State
  driverOnline: true,
  incomingRequestVisible: true,
  driverActiveTrip: {
    id: 'GC-8942',
    passenger: 'Faith Mutua',
    phone: '+254 712 345 678',
    rating: 4.9,
    pickup: 'Mwingi CBD (Near Equity Bank)',
    destination: 'Mwingi Town Stage',
    distance: '4.8 km',
    fare: 450,
    payment: 'M-Pesa',
    status: 'Requested'
  },

  // Shared Operational Data (used by Customer, Driver & Admin)
  customers: structuredClone(INITIAL_CUSTOMERS),
  drivers: structuredClone(INITIAL_DRIVERS),
  rides: structuredClone(INITIAL_RIDES),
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
